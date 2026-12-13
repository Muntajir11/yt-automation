import { randomBytes } from "node:crypto"
import { createReadStream } from "node:fs"
import { stat } from "node:fs/promises"
import { join } from "node:path"
import type { IncomingMessage, ServerResponse } from "node:http"
import { clearEnvValues, saveEnvValues } from "../../env-file.js"
import { episodeFields, fieldsHash, GROUPS, isItem, ITEMS, LIMITS, validateFields, writePlatforms, type Group } from "./fields.js"
import { checkFormat, probeMedia, sourceName } from "./format.js"
import { JobConflict, JobRegistry } from "./jobs.js"
import { episodeSummary, forgetUpload, jobKey, listEpisodes, resolveEpisode, uploadRecord } from "./library.js"
import { checkConnection, completeLogin, defaultTransport, envForInstagram, envForPage, igQuota, instagramAccount, loginUrl, looksLikeInstagramToken, metaConfig, redact, renewInstagramToken, type MetaTransport, type PageChoice } from "./meta.js"
import { addPagePost, imageType, PHOTO_MAX_BYTES, PHOTO_TEXT_MAX, photoHash, readPagePosts } from "./page-posts.js"
import { readPosts, type MetaItem } from "./posts.js"
import { defaultDeps, preflight, PublishRefused, runItem, type PublishDeps } from "./publish.js"

/**
 * Library / publishing API used by the dashboard. Every route sits behind the server's Basic auth.
 *
 *   GET    /api/library                              all episode folders + connection summary
 *   GET    /api/library/:folder                      detail: fields, suggestions, issues, statuses, records
 *   GET    /api/library/:folder/media/:name          stream a whitelisted file (Range supported)
 *   GET    /api/library/:folder/format               platform format checks for the Reels and the Facebook video
 *   PUT    /api/library/:folder/fields               {group, fields}  save edits (null = reset a field)
 *   DELETE /api/library/:folder/fields/:group        reset a whole platform to the suggestions
 *   POST   /api/library/:folder/post/:item           {confirm, fieldsHash}  start an upload/post job
 *   GET    /api/library/:folder/status               item statuses (cheap polling)
 *   GET    /api/meta/status                          Instagram + Facebook connection state (tokens never returned)
 *   GET    /api/meta/connect | callback              Facebook Login for the Page
 *   POST   /api/meta/select-page {pageId}            pick the Page when the account manages several
 *   POST   /api/meta/instagram {token}               connect Instagram with a token from the Meta app dashboard
 *   POST   /api/meta/test {platform}                 check the facebook or instagram connection
 *   POST   /api/meta/disconnect {platform}           forget the facebook or instagram connection
 *   POST   /api/meta/photo {image, message, confirm} public picture post on the Facebook Page (image = base64 PNG/JPEG)
 *   GET    /api/meta/photos                          recent picture posts
 */

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

export interface SocialContext {
  send: (res: ServerResponse, status: number, body: Record<string, unknown> | unknown[] | null) => void
  readJson: (req: IncomingMessage, limit?: number) => Promise<Record<string, unknown>>
  envPath?: string
  deps?: PublishDeps
}

const jobs = new JobRegistry()
export const socialJobs = jobs

const MEDIA: Record<string, string> = {
  "video.mp4": "video.mp4",
  "short.mp4": "short.mp4",
  "thumbnail.jpg": "thumbnail.jpg",
  "thumbnail-b.jpg": "thumbnail-b.jpg",
  "thumbnail-c.jpg": "thumbnail-c.jpg",
  "narration.srt": "narration.srt",
  "platform-instagram_reel.mp4": "platform/instagram_reel.mp4",
  "platform-facebook_reel.mp4": "platform/facebook_reel.mp4",
  "platform-facebook_video.mp4": "platform/facebook_video.mp4",
}
const TYPES: Record<string, string> = { mp4: "video/mp4", jpg: "image/jpeg", srt: "text/plain; charset=utf-8" }

const metaStates = new Map<string, number>() // state -> expiry
let pendingPages: { pages: PageChoice[]; until: number } | null = null
const lastTest = new Map<string, number>()
let lastRenewTry = 0
let photoBusy = false

/** Keeps the 60-day Instagram token alive: at most one refresh attempt an hour, and only when a week old. */
async function renewInstagram(envPath: string, t: MetaTransport): Promise<void> {
  if (Date.now() - lastRenewTry < 3600_000) return
  lastRenewTry = Date.now()
  const values = await renewInstagramToken(metaConfig(), t)
  if (values) await saveEnvValues(values, envPath)
}

function youtubeStatus() {
  return {
    configured: Boolean((process.env.GOOGLE_CLIENT_ID ?? "").trim() && (process.env.GOOGLE_CLIENT_SECRET ?? "").trim()),
    connected: Boolean((process.env.YOUTUBE_REFRESH_TOKEN ?? "").trim()),
    redirectUri: (process.env.YOUTUBE_REDIRECT_URI ?? "").trim(),
  }
}

function metaStatus() {
  const c = metaConfig()
  const pending = pendingPages && pendingPages.until > Date.now() ? pendingPages.pages.map((p) => ({ id: p.id, name: p.name, canPublish: p.canPublish })) : null
  return {
    configured: Boolean(c.appId && c.appSecret),
    connected: Boolean(c.pageId && c.pageToken),
    pageId: c.pageId,
    pageName: c.pageName,
    instagramConnected: Boolean(c.igToken && c.igUserId),
    igUsername: c.igUsername,
    igRenewedAt: c.igTokenRenewedAt,
    redirectUri: c.redirectUri,
    pending,
  }
}

async function streamFile(req: IncomingMessage, res: ServerResponse, path: string): Promise<void> {
  const st = await stat(path).catch(() => null)
  if (!st || !st.isFile()) throw new HttpError(404, "file not found")
  const type = TYPES[path.split(".").pop() ?? ""] ?? "application/octet-stream"
  const range = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range ?? ""))
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, st.size - Number(range[2]))
    const end = range[1] && range[2] ? Math.min(Number(range[2]), st.size - 1) : st.size - 1
    if (start >= st.size || start > end) {
      res.writeHead(416, { "content-range": `bytes */${st.size}` })
      res.end()
      return
    }
    res.writeHead(206, { "content-type": type, "content-length": end - start + 1, "content-range": `bytes ${start}-${end}/${st.size}`, "accept-ranges": "bytes", "cache-control": "no-store" })
    createReadStream(path, { start, end }).pipe(res)
    return
  }
  res.writeHead(200, { "content-type": type, "content-length": st.size, "accept-ranges": "bytes", "cache-control": "no-store" })
  createReadStream(path).pipe(res)
}

/** Blocks a hostile web page from making the browser (which sends Basic auth by itself) post on the user's behalf. */
function assertSameOrigin(req: IncomingMessage): void {
  const site = String(req.headers["sec-fetch-site"] ?? "")
  const origin = String(req.headers.origin ?? "")
  const host = String(req.headers.host ?? "")
  if (site && site !== "same-origin" && site !== "none") throw new HttpError(403, "cross-site request refused")
  if (origin && origin !== "null") {
    let o = ""
    try {
      o = new URL(origin).host
    } catch {
      /* invalid */
    }
    if (o !== host) throw new HttpError(403, "cross-origin request refused")
  }
}

async function detail(folder: string, dir: string) {
  const summary = await episodeSummary(folder, jobs)
  const { suggested, fields, edited } = await episodeFields(dir)
  const issues = Object.fromEntries(ITEMS.map((i) => [i, validateFields(i, fields)]))
  const hashes = Object.fromEntries(ITEMS.map((i) => [i, fieldsHash(i, fields)]))
  return { summary, fields, suggested, edited, issues, hashes, limits: LIMITS, upload: await uploadRecord(dir), posts: await readPosts(dir), connections: { youtube: youtubeStatus(), meta: metaStatus() } }
}

/** Returns true when the route was handled. */
export async function handleSocialRoute(req: IncomingMessage, res: ServerResponse, url: URL, path: string, method: string, ctx: SocialContext): Promise<boolean> {
  if (!path.startsWith("/api/library") && !path.startsWith("/api/meta/")) return false
  const deps = ctx.deps ?? defaultDeps()
  const transport = deps.transport ?? defaultTransport()
  const envPath = ctx.envPath ?? ".env"
  if (method !== "GET") assertSameOrigin(req)
  let m: RegExpMatchArray | null

  // ---------- Meta connection ----------
  if (method === "GET" && path === "/api/meta/status") {
    ctx.send(res, 200, metaStatus())
    return true
  }
  if (method === "GET" && path === "/api/meta/connect") {
    const c = metaConfig()
    if (!c.appId || !c.appSecret) throw new HttpError(400, "Add META_APP_ID and META_APP_SECRET to .env and restart the dashboard first.")
    const state = randomBytes(16).toString("hex")
    for (const [s, until] of metaStates) if (until < Date.now()) metaStates.delete(s)
    metaStates.set(state, Date.now() + 10 * 60_000)
    res.writeHead(302, { location: loginUrl(state, c) })
    res.end()
    return true
  }
  if (method === "GET" && path === "/api/meta/callback") {
    const state = url.searchParams.get("state") ?? ""
    const until = metaStates.get(state)
    metaStates.delete(state)
    const page = (msg: string, ok: boolean) => {
      res.writeHead(ok ? 200 : 400, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" })
      res.end(`<!doctype html><meta charset="utf-8"><title>Facebook</title><body style="font-family:system-ui,sans-serif;padding:40px;max-width:560px"><h2>${ok ? "Connected" : "Not connected"}</h2><p>${msg}</p><p><a href="/#/connections">Back to the dashboard</a></p></body>`)
    }
    if (!until || until < Date.now()) {
      page("This sign-in link expired or was not started here. Press Connect Facebook again.", false)
      return true
    }
    const code = url.searchParams.get("code") ?? ""
    if (!code) {
      page("Facebook did not grant access (the dialog was cancelled or a permission was refused).", false)
      return true
    }
    try {
      const pages = await completeLogin(code, metaConfig())
      if (!pages.length) {
        page("Your Facebook account manages no Pages, or the Page was not ticked in the Facebook dialog. Create or tick the Page and connect again.", false)
        return true
      }
      if (pages.length === 1) {
        await saveEnvValues(envForPage(pages[0]!), envPath)
        pendingPages = null
        page(`Connected to the Page <b>${escapeHtml(pages[0]!.name)}</b>.`, true)
      } else {
        pendingPages = { pages, until: Date.now() + 10 * 60_000 }
        page("Signed in. Go back to the dashboard and choose which Page to use.", true)
      }
    } catch (err) {
      page(escapeHtml(redact(err instanceof Error ? err.message : String(err))), false)
    }
    return true
  }
  if (method === "POST" && path === "/api/meta/select-page") {
    const body = await ctx.readJson(req, 10_000)
    const choice = pendingPages && pendingPages.until > Date.now() ? pendingPages.pages.find((p) => p.id === body.pageId) : undefined
    if (!choice) throw new HttpError(400, "That choice expired; press Connect again.")
    await saveEnvValues(envForPage(choice), envPath)
    pendingPages = null
    ctx.send(res, 200, metaStatus())
    return true
  }
  if (method === "POST" && path === "/api/meta/instagram") {
    const body = await ctx.readJson(req, 10_000)
    const token = typeof body.token === "string" ? body.token.trim() : ""
    if (!looksLikeInstagramToken(token)) throw new HttpError(400, "That does not look like an Instagram token. Copy the whole token from Generate token in your Meta app.")
    let account: { userId: string; username: string }
    try {
      account = await instagramAccount(token, transport)
    } catch (err) {
      throw new HttpError(400, `Instagram did not accept this token: ${redact(err instanceof Error ? err.message : String(err), [token])}`)
    }
    await saveEnvValues(envForInstagram(token, account), envPath)
    ctx.send(res, 200, metaStatus())
    return true
  }
  if (method === "POST" && path === "/api/meta/test") {
    const body = await ctx.readJson(req, 10_000)
    const platform = body.platform === "instagram" ? "instagram" : "facebook"
    if (Date.now() - (lastTest.get(platform) ?? 0) < 15_000) throw new HttpError(429, "Wait a few seconds before testing again.")
    lastTest.set(platform, Date.now())
    try {
      if (platform === "instagram") {
        const c = metaConfig()
        if (!c.igToken) throw new Error("Instagram is not connected.")
        const account = await instagramAccount(c.igToken, transport)
        ctx.send(res, 200, { valid: true, missingScopes: [], username: account.username, quota: await igQuota(c, transport).catch(() => null) })
      } else {
        ctx.send(res, 200, await checkConnection(metaConfig(), transport))
      }
    } catch (err) {
      ctx.send(res, 200, { valid: false, missingScopes: [], error: err instanceof Error ? err.message : String(err) })
    }
    return true
  }
  if (method === "POST" && path === "/api/meta/disconnect") {
    const body = await ctx.readJson(req, 10_000)
    if (body.platform === "instagram") await clearEnvValues(["INSTAGRAM_TOKEN", "INSTAGRAM_USER_ID", "INSTAGRAM_USERNAME", "INSTAGRAM_TOKEN_RENEWED_AT"], envPath)
    else if (body.platform === "facebook") {
      await clearEnvValues(["META_PAGE_ID", "META_PAGE_TOKEN", "META_PAGE_NAME"], envPath)
      pendingPages = null
    } else throw new HttpError(400, "platform must be instagram or facebook")
    ctx.send(res, 200, metaStatus())
    return true
  }

  // ---------- Facebook picture posts ----------
  if (method === "GET" && path === "/api/meta/photos") {
    ctx.send(res, 200, { posts: (await readPagePosts()).slice(0, 20).map(({ postId, permalink, postedAt, text }) => ({ postId, permalink, postedAt, text })) })
    return true
  }
  if (method === "POST" && path === "/api/meta/photo") {
    const body = await ctx.readJson(req, 15_000_000)
    if (body.confirm !== true) throw new HttpError(400, "Picture posts are public; confirm it in the dialog first.")
    const message = typeof body.message === "string" ? body.message.trim() : ""
    if (message.length > PHOTO_TEXT_MAX) throw new HttpError(400, `The text is longer than ${PHOTO_TEXT_MAX} characters.`)
    const image = typeof body.image === "string" ? Buffer.from(body.image, "base64") : Buffer.alloc(0)
    if (!image.length) throw new HttpError(400, "Choose a picture first.")
    if (image.length > PHOTO_MAX_BYTES) throw new HttpError(400, "The picture is over 10 MB. Use a smaller one.")
    const mime = imageType(image)
    if (!mime) throw new HttpError(400, "Only PNG or JPEG pictures can be posted.")
    const cfg = deps.config()
    if (!cfg.pageToken || !cfg.pageId) throw new HttpError(409, "Facebook is not connected. Open Connections and press Connect Facebook.")
    if (photoBusy) throw new HttpError(409, "A picture post is already being sent.")
    const hash = photoHash(image, message)
    const dup = (await readPagePosts()).find((p) => p.hash === hash && Date.now() - Date.parse(p.postedAt) < 24 * 3600_000)
    if (dup) throw new HttpError(409, `This picture with this text was already posted: ${dup.permalink}`)
    photoBusy = true
    try {
      const r = await deps.facebookPhoto({ image, mime, fileName: mime === "image/png" ? "post.png" : "post.jpg", message }, cfg, transport)
      await addPagePost({ postId: r.postId, permalink: r.permalink, postedAt: new Date().toISOString(), hash, text: message.slice(0, 200) })
      ctx.send(res, 200, r)
    } catch (err) {
      throw new HttpError(502, redact(err instanceof Error ? err.message : String(err)))
    } finally {
      photoBusy = false
    }
    return true
  }

  // ---------- library ----------
  if (method === "GET" && path === "/api/library") {
    void renewInstagram(envPath, transport).catch(() => undefined)
    ctx.send(res, 200, { episodes: await listEpisodes(jobs), connections: { youtube: youtubeStatus(), meta: metaStatus() } })
    return true
  }
  if (!(m = path.match(/^\/api\/library\/([^/]+)(\/.*)?$/))) throw new HttpError(404, "not found")
  const folder = decodeURIComponent(m[1]!)
  const rest = m[2] ?? ""
  const dir = await resolveEpisode(folder)
  if (!dir) throw new HttpError(404, "episode not found")

  if (method === "GET" && rest === "") {
    ctx.send(res, 200, await detail(folder, dir))
    return true
  }
  if (method === "GET" && rest === "/status") {
    ctx.send(res, 200, { items: (await episodeSummary(folder, jobs)).items })
    return true
  }
  if (method === "GET" && (m = rest.match(/^\/media\/([a-z0-9_.-]+)$/))) {
    const rel = MEDIA[m[1]!]
    if (!rel) throw new HttpError(404, "file not found")
    await streamFile(req, res, join(dir, rel))
    return true
  }
  if (method === "GET" && rest === "/format") {
    const out: Record<string, unknown> = {}
    for (const item of ["instagram_reel", "facebook_reel", "facebook_video"] as MetaItem[]) {
      try {
        const probe = await probeMedia(join(dir, sourceName(item)))
        const checks = checkFormat(item, probe)
        out[item] = { file: sourceName(item), probe, checks }
      } catch (err) {
        out[item] = { file: sourceName(item), error: err instanceof Error ? err.message : String(err) }
      }
    }
    ctx.send(res, 200, out)
    return true
  }
  if (method === "PUT" && rest === "/fields") {
    const body = await ctx.readJson(req, 64_000)
    const group = String(body.group ?? "") as Group
    if (!GROUPS.includes(group)) throw new HttpError(400, `"group" must be one of ${GROUPS.join(", ")}`)
    if (!body.fields || typeof body.fields !== "object" || Array.isArray(body.fields)) throw new HttpError(400, '"fields" must be an object')
    try {
      await writePlatforms(dir, group, body.fields as Record<string, unknown>)
    } catch (err) {
      throw new HttpError(400, err instanceof Error ? err.message : String(err))
    }
    ctx.send(res, 200, await detail(folder, dir))
    return true
  }
  if (method === "DELETE" && (m = rest.match(/^\/fields\/([a-z_]+)$/))) {
    const group = m[1] as Group
    if (!GROUPS.includes(group)) throw new HttpError(400, "unknown platform")
    const { fields } = await episodeFields(dir)
    await writePlatforms(dir, group, Object.fromEntries(Object.keys(fields[group]).map((k) => [k, null])))
    ctx.send(res, 200, await detail(folder, dir))
    return true
  }
  if (method === "POST" && (m = rest.match(/^\/reupload\/(youtube_video|youtube_short)$/))) {
    const item = m[1] as "youtube_video" | "youtube_short"
    const body = await ctx.readJson(req, 10_000)
    if (body.confirm !== true) throw new HttpError(400, "confirm that the old video was deleted on YouTube first")
    if ((["youtube_video", "youtube_short"] as const).some((i) => jobs.get(jobKey(folder, i))?.status === "running")) throw new HttpError(409, "a YouTube upload for this episode is running; wait for it to finish")
    try {
      await forgetUpload(dir, item)
    } catch (err) {
      throw new HttpError(409, err instanceof Error ? err.message : String(err))
    }
    ctx.send(res, 200, await detail(folder, dir))
    return true
  }
  if (method === "POST" && (m = rest.match(/^\/post\/([a-z_]+)$/))) {
    const item = m[1]!
    if (!isItem(item)) throw new HttpError(400, "unknown platform item")
    const body = await ctx.readJson(req, 10_000)
    if (item === "instagram_reel") await renewInstagram(envPath, transport).catch(() => undefined)
    try {
      await preflight(dir, item, { confirm: body.confirm === true, fieldsHash: typeof body.fieldsHash === "string" ? body.fieldsHash : undefined }, deps)
      const lock = item.startsWith("youtube") ? `${folder}:youtube` : jobKey(folder, item)
      const job = jobs.start(jobKey(folder, item), lock, (report) => runItem(dir, item, report, deps))
      ctx.send(res, 202, { job })
    } catch (err) {
      if (err instanceof PublishRefused) throw new HttpError(err.status, err.message)
      if (err instanceof JobConflict) throw new HttpError(409, err.message)
      throw err
    }
    return true
  }
  throw new HttpError(404, "not found")
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)
}
