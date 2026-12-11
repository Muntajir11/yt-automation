import { createHmac } from "node:crypto"
import { readFile, stat } from "node:fs/promises"
import { basename } from "node:path"

/**
 * Our own Instagram + Facebook publishing client (Meta Graph API), no paid posting service.
 * Verified against Meta's docs (2026-12): Graph API v27.0; IG Reels = container with upload_type=resumable, binary
 * upload to rupload.facebook.com/ig-api-upload, poll status_code, media_publish; FB Reels = /{page}/video_reels
 * start -> rupload -> finish(video_state=PUBLISHED); FB video = /{page}/videos with a "source" file.
 * Instagram and Facebook are connected separately, so the accounts never need linking: Instagram uses the
 * "Instagram API with Instagram Login" (graph.instagram.com, its own 60-day token, renewed by refresh_access_token);
 * Facebook uses Facebook Login and a non-expiring Page token.
 * Tokens are only ever sent to Meta; every error message passes through redact().
 */

export const META_GRAPH_VERSION = "v27.0"
const GRAPH = `https://graph.facebook.com/${META_GRAPH_VERSION}`
const GRAPH_VIDEO = `https://graph-video.facebook.com/${META_GRAPH_VERSION}`
const IG_GRAPH = `https://graph.instagram.com/${META_GRAPH_VERSION}`
export const META_SCOPES = ["pages_show_list", "pages_read_engagement", "pages_manage_posts", "business_management"]

export interface MetaTransport {
  fetchImpl: typeof fetch
  sleep: (ms: number) => Promise<void>
}
export const defaultTransport = (): MetaTransport => ({ fetchImpl: fetch, sleep: (ms) => new Promise((r) => setTimeout(r, ms)) })

export interface MetaConfig {
  appId: string
  appSecret: string
  pageId: string
  pageToken: string
  igUserId: string
  pageName: string
  igUsername: string
  redirectUri: string
  /** Instagram Login token (its own, not the Page token) and when it was last renewed (ISO). */
  igToken: string
  igTokenRenewedAt: string
}

export function metaConfig(env: NodeJS.ProcessEnv = process.env): MetaConfig {
  const v = (k: string) => (env[k] ?? "").trim()
  return {
    appId: v("META_APP_ID"),
    appSecret: v("META_APP_SECRET"),
    pageId: v("META_PAGE_ID"),
    pageToken: v("META_PAGE_TOKEN"),
    igUserId: v("INSTAGRAM_USER_ID"),
    pageName: v("META_PAGE_NAME"),
    igUsername: v("INSTAGRAM_USERNAME"),
    redirectUri: v("META_REDIRECT_URI") || `http://localhost:${v("PORT") || "3000"}/api/meta/callback`,
    igToken: v("INSTAGRAM_TOKEN"),
    igTokenRenewedAt: v("INSTAGRAM_TOKEN_RENEWED_AT"),
  }
}

export class MetaError extends Error {
  constructor(
    message: string,
    readonly code?: number,
    readonly subcode?: number,
    readonly reconnect = false,
    readonly retryable = false,
  ) {
    super(message)
  }
}

const secrets = (): string[] => [process.env.META_PAGE_TOKEN, process.env.META_APP_SECRET, process.env.INSTAGRAM_TOKEN].map((s) => (s ?? "").trim()).filter((s) => s.length > 8)

export function redact(text: string, extra: string[] = []): string {
  let out = text.replace(/(access_token|client_secret|appsecret_proof|fb_exchange_token|input_token)=[^&\s"']+/gi, "$1=***")
  for (const s of [...secrets(), ...extra]) if (s && s.length > 8) out = out.split(s).join("***")
  return out
}

interface GraphErrorBody {
  error?: { message?: string; code?: number; error_subcode?: number; type?: string; error_user_msg?: string }
}

export function mapMetaError(body: GraphErrorBody | undefined, httpStatus: number, extraSecrets: string[] = []): MetaError {
  const e = body?.error ?? {}
  const code = e.code
  const sub = e.error_subcode
  const raw = redact(`${e.error_user_msg || e.message || `HTTP ${httpStatus}`}`, extraSecrets).slice(0, 300)
  if (code === 190 || httpStatus === 401) return new MetaError("The saved sign-in expired or was revoked. Connect it again on the Connections page.", code, sub, true)
  if (code === 10 || (code !== undefined && code >= 200 && code <= 299)) return new MetaError(`The app is missing a permission: ${raw}. Reconnect and allow every permission (see the setup checklist).`, code, sub, true)
  if (code === 4 || code === 17 || code === 32 || code === 613 || httpStatus === 429) return new MetaError("Meta's rate limit was reached. Try again in about an hour.", code, sub, false, true)
  if (sub === 2207042) return new MetaError("Instagram's daily API posting limit is reached. Try again tomorrow.", code, sub)
  if (sub === 2207026) return new MetaError("Instagram rejected the video format.", code, sub)
  if (code === 368 || sub === 2207050) return new MetaError("Meta has temporarily restricted this account from posting. Check the Facebook or Instagram app for a notice.", code, sub)
  if (/instagram.*(business|professional)/i.test(raw)) return new MetaError("This Instagram account is not a professional account. Switch it to Creator or Business in the Instagram app, then connect it again.", code, sub, true)
  if (httpStatus >= 500) return new MetaError("Meta is not responding right now. Nothing was posted; try again.", code, sub, false, true)
  return new MetaError(`Meta said: ${raw}${code ? ` (code ${code}${sub ? `/${sub}` : ""})` : ""}`, code, sub)
}

const proof = (token: string, secret: string) => (secret ? createHmac("sha256", secret).update(token).digest("hex") : "")

async function parse(res: Response, extra: string[]): Promise<Record<string, unknown>> {
  const text = await res.text()
  let body: Record<string, unknown> = {}
  try {
    body = text ? (JSON.parse(text) as Record<string, unknown>) : {}
  } catch {
    if (!res.ok) throw mapMetaError(undefined, res.status, extra)
  }
  if (!res.ok || body.error) throw mapMetaError(body as GraphErrorBody, res.status, extra)
  return body
}

/** One Graph call; GETs retry on network errors and 5xx. GET params go in the query, POST params in the body. */
async function graph(t: MetaTransport, method: "GET" | "POST", url: string, params: Record<string, string>, token: string, appSecret: string): Promise<Record<string, unknown>> {
  const all = new URLSearchParams({ ...params, access_token: token })
  const p = proof(token, appSecret)
  if (p) all.set("appsecret_proof", p)
  for (let attempt = 1; ; attempt++) {
    try {
      const res =
        method === "GET"
          ? await t.fetchImpl(`${url}${url.includes("?") ? "&" : "?"}${all}`)
          : await t.fetchImpl(url, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: all })
      return await parse(res, [token])
    } catch (err) {
      // Retry network failures and 5xx; never a rate limit (retrying makes it worse).
      const retry = !(err instanceof MetaError) || (err.retryable && !/rate limit/.test(err.message))
      // POSTs are never repeated: a lost response may still have created or published something.
      if (method === "POST" || !retry || attempt >= 3) throw err instanceof MetaError ? err : new MetaError(`Could not reach Meta: ${redact(err instanceof Error ? err.message : String(err), [token])}`, undefined, undefined, false, true)
      await t.sleep(attempt * 2000)
    }
  }
}

// ------------------------------------------------------------------ connect (Facebook Login)

export function loginUrl(state: string, cfg: MetaConfig = metaConfig()): string {
  const u = new URL(`https://www.facebook.com/${META_GRAPH_VERSION}/dialog/oauth`)
  u.searchParams.set("client_id", cfg.appId)
  u.searchParams.set("redirect_uri", cfg.redirectUri)
  u.searchParams.set("state", state)
  u.searchParams.set("response_type", "code")
  const configId = (process.env.META_LOGIN_CONFIG_ID ?? "").trim()
  if (configId) u.searchParams.set("config_id", configId)
  else u.searchParams.set("scope", META_SCOPES.join(","))
  return u.toString()
}

export interface PageChoice {
  id: string
  name: string
  token: string
  canPublish: boolean
}

/** code -> short-lived user token -> long-lived user token -> the Pages it manages (with non-expiring Page tokens). */
export async function completeLogin(code: string, cfg: MetaConfig = metaConfig(), t: MetaTransport = defaultTransport()): Promise<PageChoice[]> {
  const hide = [cfg.appSecret, code]
  const tokenUrl = (q: Record<string, string>) => `${GRAPH}/oauth/access_token?${new URLSearchParams({ client_id: cfg.appId, client_secret: cfg.appSecret, ...q })}`
  const short = await parse(await t.fetchImpl(tokenUrl({ redirect_uri: cfg.redirectUri, code })), hide)
  const shortToken = String(short.access_token ?? "")
  if (!shortToken) throw new MetaError("Facebook returned no access token")
  const long = await parse(await t.fetchImpl(tokenUrl({ grant_type: "fb_exchange_token", fb_exchange_token: shortToken })), [...hide, shortToken])
  const userToken = String(long.access_token ?? shortToken)
  const accounts = await graph(t, "GET", `${GRAPH}/me/accounts`, { fields: "id,name,tasks,access_token", limit: "100" }, userToken, cfg.appSecret)
  const data = (accounts.data ?? []) as { id: string; name: string; tasks?: string[]; access_token?: string }[]
  return data
    .filter((p) => p.access_token)
    .map((p) => ({
      id: p.id,
      name: p.name,
      token: p.access_token!,
      canPublish: !p.tasks || p.tasks.includes("CREATE_CONTENT") || p.tasks.includes("MANAGE"),
    }))
}

/** Values written to .env when a Page is chosen (the user token is never kept). */
export function envForPage(p: PageChoice): Record<string, string> {
  return { META_PAGE_ID: p.id, META_PAGE_TOKEN: p.token, META_PAGE_NAME: p.name.replace(/[\r\n]/g, " ") }
}

// ------------------------------------------------------------------ connect (Instagram Login, no Page needed)

/** A token generated in the Meta app dashboard (Instagram > API setup with Instagram login > Generate token). */
export function looksLikeInstagramToken(token: string): boolean {
  return /^[A-Za-z0-9._|-]{40,1000}$/.test(token)
}

/** Which professional account a token belongs to (user_id is the id the publishing endpoints take). */
export async function instagramAccount(token: string, t: MetaTransport = defaultTransport()): Promise<{ userId: string; username: string }> {
  const me = await graph(t, "GET", `${IG_GRAPH}/me`, { fields: "user_id,username" }, token, "")
  const userId = String(me.user_id ?? me.id ?? "")
  if (!userId) throw new MetaError("Instagram did not say which account this token belongs to.")
  return { userId, username: String(me.username ?? "") }
}

export function envForInstagram(token: string, account: { userId: string; username: string }, now = new Date()): Record<string, string> {
  return { INSTAGRAM_TOKEN: token, INSTAGRAM_USER_ID: account.userId, INSTAGRAM_USERNAME: account.username.replace(/[\r\n]/g, ""), INSTAGRAM_TOKEN_RENEWED_AT: now.toISOString() }
}

const RENEW_AFTER_MS = 7 * 24 * 3600_000

/**
 * Instagram tokens last 60 days; refreshing returns a new 60-day token (allowed once it is a day old). Renewed when the
 * last renewal is over 7 days old, so a dashboard used at least every ~7 weeks never loses the connection. Returns the
 * values to save, or null when nothing was due or the refresh failed (the current token stays in use).
 */
export async function renewInstagramToken(cfg: MetaConfig = metaConfig(), t: MetaTransport = defaultTransport(), now = Date.now()): Promise<Record<string, string> | null> {
  if (!cfg.igToken) return null
  const last = Date.parse(cfg.igTokenRenewedAt)
  if (Number.isFinite(last) && now - last < RENEW_AFTER_MS) return null
  try {
    const body = await graph(t, "GET", "https://graph.instagram.com/refresh_access_token", { grant_type: "ig_refresh_token" }, cfg.igToken, "")
    const next = String(body.access_token ?? "")
    return looksLikeInstagramToken(next) ? { INSTAGRAM_TOKEN: next, INSTAGRAM_TOKEN_RENEWED_AT: new Date(now).toISOString() } : null
  } catch {
    return null
  }
}

export async function igQuota(cfg: MetaConfig = metaConfig(), t: MetaTransport = defaultTransport()): Promise<{ used: number; limit: number } | null> {
  if (!cfg.igUserId || !cfg.igToken) return null
  const body = await graph(t, "GET", `${IG_GRAPH}/${cfg.igUserId}/content_publishing_limit`, { fields: "quota_usage,config" }, cfg.igToken, "")
  const row = ((body.data ?? []) as { quota_usage?: number; config?: { quota_total?: number } }[])[0]
  return row ? { used: row.quota_usage ?? 0, limit: row.config?.quota_total ?? 50 } : null
}

// ------------------------------------------------------------------ publishing

export interface Progress {
  (percent: number, message: string): void
}

async function rupload(t: MetaTransport, url: string, token: string, filePath: string, onProgress: Progress, from: number, to: number): Promise<void> {
  const size = (await stat(filePath)).size
  const body = new Uint8Array(await readFile(filePath))
  for (let attempt = 1; ; attempt++) {
    onProgress(from, `Uploading ${(size / 1024 / 1024).toFixed(1)} MB${attempt > 1 ? ` (try ${attempt})` : ""}`)
    try {
      const res = await t.fetchImpl(url, { method: "POST", headers: { authorization: `OAuth ${token}`, offset: "0", file_size: String(size), "content-type": "application/octet-stream" }, body })
      const out = await parse(res, [token])
      if (out.success === false) throw new MetaError("Meta did not accept the uploaded file", undefined, undefined, false, true)
      onProgress(to, "Uploaded")
      return
    } catch (err) {
      const retry = !(err instanceof MetaError) || err.retryable
      if (!retry || attempt >= 3) throw err instanceof MetaError ? err : new MetaError(`Upload failed: ${redact(err instanceof Error ? err.message : String(err), [token])}`)
      await t.sleep(attempt * 3000)
    }
  }
}

export interface IgResult {
  mediaId: string
  permalink: string
}

export async function publishInstagramReel(
  a: { filePath: string; caption: string; shareToFeed: boolean; coverAtSec: number; resumeContainerId?: string; onContainer: (id: string) => Promise<void> | void; onProgress: Progress },
  cfg: MetaConfig = metaConfig(),
  t: MetaTransport = defaultTransport(),
): Promise<IgResult> {
  if (!cfg.igToken || !cfg.igUserId) throw new MetaError("Instagram is not connected. Open Connections and connect Instagram.", undefined, undefined, true)
  const g = (method: "GET" | "POST", path: string, params: Record<string, string> = {}) => graph(t, method, `${IG_GRAPH}/${path}`, params, cfg.igToken, "")

  const latestMedia = async (): Promise<IgResult> => {
    const list = await g("GET", `${cfg.igUserId}/media`, { fields: "id,permalink", limit: "1" })
    const m = ((list.data ?? []) as { id: string; permalink?: string }[])[0]
    return { mediaId: m?.id ?? "", permalink: m?.permalink ?? `https://www.instagram.com/${cfg.igUsername}/` }
  }
  const status = async (id: string) => String((await g("GET", id, { fields: "status_code,status" })).status_code ?? "")
  const waitFinished = async (id: string) => {
    for (let i = 0; i < 60; i++) {
      const s = await status(id)
      if (s === "FINISHED" || s === "PUBLISHED") return s
      if (s === "ERROR" || s === "EXPIRED") {
        const detail = String((await g("GET", id, { fields: "status" })).status ?? "")
        throw new MetaError(`Instagram could not process the video (${s}${detail ? `: ${redact(detail).slice(0, 200)}` : ""})`, undefined, /format|codec|aspect|resolution|duration/i.test(detail) ? 2207026 : undefined)
      }
      a.onProgress(60 + Math.min(30, i), "Instagram is processing the video")
      await t.sleep(5000)
    }
    throw new MetaError("Instagram is still processing the video after 5 minutes. Press Check again in a few minutes.", undefined, undefined, false, true)
  }
  const publish = async (containerId: string): Promise<IgResult> => {
    a.onProgress(92, "Publishing")
    const pub = await g("POST", `${cfg.igUserId}/media_publish`, { creation_id: containerId })
    const mediaId = String(pub.id ?? "")
    const info = mediaId ? await g("GET", mediaId, { fields: "permalink" }).catch(() => ({}) as Record<string, unknown>) : {}
    return { mediaId, permalink: String(info.permalink ?? `https://www.instagram.com/${cfg.igUsername}/`) }
  }

  if (a.resumeContainerId) {
    const s = await status(a.resumeContainerId).catch(() => "")
    if (s === "PUBLISHED") return latestMedia()
    if (s === "FINISHED") return publish(a.resumeContainerId)
    if (s === "IN_PROGRESS") {
      const done = await waitFinished(a.resumeContainerId)
      return done === "PUBLISHED" ? latestMedia() : publish(a.resumeContainerId)
    }
  }

  a.onProgress(5, "Checking Instagram's daily posting limit")
  const quota = await igQuota(cfg, t).catch(() => null)
  if (quota && quota.used >= quota.limit) throw new MetaError(`Instagram's daily API posting limit is reached (${quota.used} of ${quota.limit} in 24 hours).`)

  a.onProgress(10, "Creating the Reel on Instagram")
  const container = await g("POST", `${cfg.igUserId}/media`, {
    media_type: "REELS",
    upload_type: "resumable",
    caption: a.caption,
    share_to_feed: String(a.shareToFeed),
    thumb_offset: String(Math.round(Math.max(0, a.coverAtSec) * 1000)),
  })
  const containerId = String(container.id ?? "")
  if (!containerId) throw new MetaError("Instagram did not return an upload container")
  await a.onContainer(containerId)
  await rupload(t, `https://rupload.facebook.com/ig-api-upload/${META_GRAPH_VERSION}/${containerId}`, cfg.igToken, a.filePath, a.onProgress, 15, 60)
  const done = await waitFinished(containerId)
  return done === "PUBLISHED" ? latestMedia() : publish(containerId)
}

export interface FbResult {
  videoId: string
  permalink: string
  processing: boolean
}

async function fbPermalink(t: MetaTransport, cfg: MetaConfig, videoId: string, reel: boolean): Promise<string> {
  const info = await graph(t, "GET", `${GRAPH}/${videoId}`, { fields: "permalink_url" }, cfg.pageToken, cfg.appSecret).catch(() => ({}) as Record<string, unknown>)
  const p = String(info.permalink_url ?? "")
  if (p) return p.startsWith("http") ? p : `https://www.facebook.com${p}`
  return reel ? `https://www.facebook.com/reel/${videoId}` : `https://www.facebook.com/${cfg.pageId}/videos/${videoId}`
}

interface FbStatus {
  video_status?: string
  uploading_phase?: { status?: string }
  processing_phase?: { status?: string }
  publishing_phase?: { status?: string }
}

async function fbStatus(t: MetaTransport, cfg: MetaConfig, videoId: string): Promise<FbStatus> {
  const s = await graph(t, "GET", `${GRAPH}/${videoId}`, { fields: "status" }, cfg.pageToken, cfg.appSecret)
  return (s.status ?? {}) as FbStatus
}

const fbDone = (s: FbStatus) => s.publishing_phase?.status === "complete" || (s.video_status === "ready" && s.publishing_phase?.status !== "not_started")

async function fbWait(t: MetaTransport, cfg: MetaConfig, videoId: string, onProgress: Progress): Promise<boolean> {
  for (let i = 0; i < 60; i++) {
    const s = await fbStatus(t, cfg, videoId)
    if (fbDone(s)) return true
    if (s.video_status === "error" || s.processing_phase?.status === "error") throw new MetaError("Facebook could not process the video.", undefined, undefined)
    onProgress(80 + Math.min(18, i), "Facebook is processing the video")
    await t.sleep(5000)
  }
  return false
}

export async function publishFacebookReel(
  a: { filePath: string; description: string; resumeVideoId?: string; onVideo: (id: string) => Promise<void> | void; onProgress: Progress },
  cfg: MetaConfig = metaConfig(),
  t: MetaTransport = defaultTransport(),
): Promise<FbResult> {
  if (!cfg.pageToken || !cfg.pageId) throw new MetaError("Facebook is not connected. Open Connections and press Connect Facebook.", undefined, undefined, true)
  const reels = `${GRAPH}/${cfg.pageId}/video_reels`
  const finish = async (videoId: string) => {
    a.onProgress(70, "Publishing the Reel")
    await graph(t, "POST", reels, { upload_phase: "finish", video_id: videoId, video_state: "PUBLISHED", description: a.description }, cfg.pageToken, cfg.appSecret)
    const ready = await fbWait(t, cfg, videoId, a.onProgress)
    return { videoId, permalink: await fbPermalink(t, cfg, videoId, true), processing: !ready }
  }

  if (a.resumeVideoId) {
    const s = await fbStatus(t, cfg, a.resumeVideoId).catch(() => null)
    if (s && fbDone(s)) return { videoId: a.resumeVideoId, permalink: await fbPermalink(t, cfg, a.resumeVideoId, true), processing: false }
    if (s && s.uploading_phase?.status === "complete") return finish(a.resumeVideoId)
  }

  a.onProgress(5, "Starting the Reel upload")
  const start = await graph(t, "POST", reels, { upload_phase: "start" }, cfg.pageToken, cfg.appSecret)
  const videoId = String(start.video_id ?? "")
  if (!videoId) throw new MetaError("Facebook did not return a video id")
  await a.onVideo(videoId)
  const uploadUrl = String(start.upload_url ?? `https://rupload.facebook.com/video-upload/${META_GRAPH_VERSION}/${videoId}`)
  await rupload(t, uploadUrl, cfg.pageToken, a.filePath, a.onProgress, 10, 65)
  return finish(videoId)
}

export async function publishFacebookVideo(
  a: { filePath: string; title: string; description: string; thumbPath?: string; resumeVideoId?: string; onVideo: (id: string) => Promise<void> | void; onProgress: Progress },
  cfg: MetaConfig = metaConfig(),
  t: MetaTransport = defaultTransport(),
): Promise<FbResult> {
  if (!cfg.pageToken || !cfg.pageId) throw new MetaError("Facebook is not connected. Open Connections and press Connect Facebook.", undefined, undefined, true)
  if (a.resumeVideoId) {
    const s = await fbStatus(t, cfg, a.resumeVideoId).catch(() => null)
    if (s) {
      const ready = fbDone(s) || (await fbWait(t, cfg, a.resumeVideoId, a.onProgress))
      return { videoId: a.resumeVideoId, permalink: await fbPermalink(t, cfg, a.resumeVideoId, false), processing: !ready }
    }
  }
  const size = (await stat(a.filePath)).size
  a.onProgress(10, `Uploading ${(size / 1024 / 1024).toFixed(1)} MB to Facebook`)
  const form = new FormData()
  form.set("access_token", cfg.pageToken)
  const p = proof(cfg.pageToken, cfg.appSecret)
  if (p) form.set("appsecret_proof", p)
  form.set("title", a.title)
  form.set("description", a.description)
  form.set("published", "true")
  form.set("source", new Blob([new Uint8Array(await readFile(a.filePath))], { type: "video/mp4" }), basename(a.filePath))
  if (a.thumbPath) form.set("thumb", new Blob([new Uint8Array(await readFile(a.thumbPath))], { type: "image/jpeg" }), basename(a.thumbPath))
  const res = await t.fetchImpl(`${GRAPH_VIDEO}/${cfg.pageId}/videos`, { method: "POST", body: form })
  const out = await parse(res, [cfg.pageToken])
  const videoId = String(out.id ?? "")
  if (!videoId) throw new MetaError("Facebook did not return a video id")
  await a.onVideo(videoId)
  a.onProgress(75, "Uploaded; Facebook is processing it")
  const ready = await fbWait(t, cfg, videoId, a.onProgress)
  return { videoId, permalink: await fbPermalink(t, cfg, videoId, false), processing: !ready }
}

/** A picture post on the Page, public at once. Sent once and never retried: a lost reply may still have posted it. */
export async function publishFacebookPhoto(
  a: { image: Uint8Array; mime: "image/png" | "image/jpeg"; fileName: string; message: string },
  cfg: MetaConfig = metaConfig(),
  t: MetaTransport = defaultTransport(),
): Promise<{ postId: string; permalink: string }> {
  if (!cfg.pageToken || !cfg.pageId) throw new MetaError("Facebook is not connected. Open Connections and press Connect Facebook.", undefined, undefined, true)
  const form = new FormData()
  form.set("access_token", cfg.pageToken)
  const p = proof(cfg.pageToken, cfg.appSecret)
  if (p) form.set("appsecret_proof", p)
  form.set("message", a.message)
  form.set("published", "true")
  form.set("source", new Blob([new Uint8Array(a.image)], { type: a.mime }), a.fileName)
  let res: Response
  try {
    res = await t.fetchImpl(`${GRAPH}/${cfg.pageId}/photos`, { method: "POST", body: form })
  } catch (err) {
    throw new MetaError(`The connection to Facebook dropped (${redact(err instanceof Error ? err.message : String(err), [cfg.pageToken])}). Check your Page before trying again: the post may already be up.`)
  }
  const out = await parse(res, [cfg.pageToken])
  const postId = String(out.post_id ?? out.id ?? "")
  if (!postId) throw new MetaError("Facebook did not return the post id. Check your Page before trying again.")
  const info = await graph(t, "GET", `${GRAPH}/${postId}`, { fields: "permalink_url" }, cfg.pageToken, cfg.appSecret).catch(() => ({}) as Record<string, unknown>)
  return { postId, permalink: String(info.permalink_url ?? `https://www.facebook.com/${postId}`) }
}

/** For the Test connection button: is the Page token valid, and which permissions does it carry? */
export async function checkConnection(cfg: MetaConfig = metaConfig(), t: MetaTransport = defaultTransport()): Promise<{ valid: boolean; missingScopes: string[] }> {
  if (!cfg.pageToken || !cfg.appId || !cfg.appSecret) return { valid: false, missingScopes: [] }
  const url = `${GRAPH}/debug_token?${new URLSearchParams({ input_token: cfg.pageToken, access_token: `${cfg.appId}|${cfg.appSecret}` })}`
  const body = await parse(await t.fetchImpl(url), [cfg.pageToken, cfg.appSecret])
  const data = (body.data ?? {}) as { is_valid?: boolean; scopes?: string[] }
  const scopes = data.scopes ?? []
  const needed = META_SCOPES.filter((s) => s !== "business_management")
  return { valid: Boolean(data.is_valid), missingScopes: needed.filter((s) => !scopes.includes(s)) }
}
