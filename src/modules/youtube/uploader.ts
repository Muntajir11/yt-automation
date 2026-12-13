import { existsSync } from "node:fs"
import { open, readFile, stat, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { saveEnvValues } from "../../env-file.js"
import type { YouTubeMeta } from "../publish/index.js"
import { readPlatforms, THUMBNAILS } from "../social/fields.js"

/**
 * Manual, click-to-start upload of a finished episode folder (the one export writes): main video with every field,
 * thumbnail, English captions, then the Short. Always PRIVATE: you publish in YouTube Studio after watching it.
 * Progress is reported through a callback; results are saved to upload.json so a second click never uploads twice.
 */

export interface UploadProgress {
  phase: "starting" | "video" | "thumbnail" | "captions" | "short" | "done" | "error"
  /** 0-100 for the whole job. */
  percent: number
  message: string
}

export interface UploadRecord {
  video?: { id: string; url: string; uploadedAt: string }
  thumbnail?: { setAt: string } | { error: string }
  captions?: { id: string } | { error: string }
  short?: { id: string; url: string; uploadedAt: string }
  /** The Short's own cover (YouTube crops it to 9:16 and applies it only after processing). */
  shortThumbnail?: { setAt: string; file: string } | { error: string }
}

const CHUNK = 8 * 1024 * 1024 // multiple of 256 KiB, as resumable uploads require

export async function googleAccessToken(fetchImpl: typeof fetch = fetch, signal?: AbortSignal): Promise<string> {
  const client_id = (process.env.GOOGLE_CLIENT_ID ?? "").trim()
  const client_secret = (process.env.GOOGLE_CLIENT_SECRET ?? "").trim()
  const refresh_token = (process.env.YOUTUBE_REFRESH_TOKEN ?? "").trim()
  if (!client_id || !client_secret) throw new Error("GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are not set in .env")
  if (!refresh_token) throw new Error("YouTube is not connected yet: press Connect YouTube on the dashboard first")
  const res = await fetchImpl("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id, client_secret, refresh_token, grant_type: "refresh_token" }),
    signal,
  })
  if (!res.ok) throw new Error(`Google sign-in failed (HTTP ${res.status}): ${(await res.text()).slice(0, 200)}. Try Connect YouTube again.`)
  const body = (await res.json()) as { access_token?: string }
  if (!body.access_token) throw new Error("Google returned no access token")
  return body.access_token
}

/** Snippet + status for videos.insert. Privacy is fixed to private. */
export function videoResource(title: string, description: string, tags: string[], categoryId: string): Record<string, unknown> {
  return {
    snippet: {
      title: title.slice(0, 100),
      description: description.slice(0, 5000),
      tags: tags.slice(0, 40),
      categoryId,
      defaultLanguage: "en",
      defaultAudioLanguage: "en",
    },
    status: { privacyStatus: "private", selfDeclaredMadeForKids: false, embeddable: true },
  }
}

/** Resumable upload in 8 MB chunks so progress can be shown; retries a chunk on network or 5xx errors. */
export async function resumableUpload(args: {
  token: string
  resource: Record<string, unknown>
  filePath: string
  onBytes: (sent: number, total: number) => void
  fetchImpl?: typeof fetch
  signal?: AbortSignal
}): Promise<string> {
  const fetchImpl = args.fetchImpl ?? fetch
  const total = (await stat(args.filePath)).size
  const init = await fetchImpl("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
    method: "POST",
    headers: {
      authorization: `Bearer ${args.token}`,
      "content-type": "application/json; charset=UTF-8",
      "x-upload-content-length": String(total),
      "x-upload-content-type": "video/mp4",
    },
    body: JSON.stringify(args.resource),
    signal: args.signal,
  })
  if (!init.ok) throw new Error(`YouTube refused the upload (HTTP ${init.status}): ${(await init.text()).slice(0, 300)}`)
  const session = init.headers.get("location")
  if (!session) throw new Error("YouTube did not return an upload session")

  const fh = await open(args.filePath, "r")
  try {
    let sent = 0
    while (sent < total) {
      const len = Math.min(CHUNK, total - sent)
      const buf = Buffer.alloc(len)
      await fh.read(buf, 0, len, sent)
      let res: Response | undefined
      for (let attempt = 1; attempt <= 4; attempt++) {
        try {
          res = await fetchImpl(session, {
            method: "PUT",
            headers: { "content-length": String(len), "content-range": `bytes ${sent}-${sent + len - 1}/${total}` },
            body: new Uint8Array(buf),
            signal: args.signal,
          })
          if (res.status < 500) break
        } catch (err) {
          if (args.signal?.aborted || attempt === 4) throw err
        }
        await new Promise((r) => setTimeout(r, attempt * 2000))
      }
      if (!res) throw new Error("upload chunk failed")
      if (res.status === 308) {
        const range = res.headers.get("range")
        sent = range ? Number(range.split("-")[1]) + 1 : sent + len
        args.onBytes(sent, total)
        continue
      }
      if (res.ok) {
        args.onBytes(total, total)
        const body = (await res.json()) as { id?: string }
        if (!body.id) throw new Error("YouTube finished the upload but returned no video id")
        return body.id
      }
      throw new Error(`upload chunk failed (HTTP ${res.status}): ${(await res.text()).slice(0, 300)}`)
    }
    throw new Error("upload ended without a final response")
  } finally {
    await fh.close()
  }
}

export async function setThumbnail(token: string, videoId: string, path: string, fetchImpl: typeof fetch = fetch): Promise<void> {
  const res = await fetchImpl(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${encodeURIComponent(videoId)}&uploadType=media`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "image/jpeg" },
    body: new Uint8Array(await readFile(path)),
  })
  // 403 here usually means the channel is not verified for custom thumbnails (phone verification in YouTube).
  if (!res.ok) throw new Error(`thumbnail not set (HTTP ${res.status}): ${(await res.text()).slice(0, 200)}`)
}

/** Waits until YouTube has processed a video: a thumbnail set earlier may be silently dropped on a Short. */
export async function waitProcessed(
  token: string, videoId: string, fetchImpl: typeof fetch = fetch, opts: { pollMs?: number; timeoutMs?: number; signal?: AbortSignal } = {},
): Promise<void> {
  const pollMs = opts.pollMs ?? 10_000, deadline = Date.now() + (opts.timeoutMs ?? 10 * 60_000)
  for (;;) {
    const res = await fetchImpl(`https://www.googleapis.com/youtube/v3/videos?part=processingDetails,status&id=${encodeURIComponent(videoId)}`, { headers: { authorization: `Bearer ${token}` }, signal: opts.signal })
    if (!res.ok) throw new Error(`could not check processing (HTTP ${res.status}): ${(await res.text()).slice(0, 200)}`)
    const item = ((await res.json()) as { items?: { processingDetails?: { processingStatus?: string }; status?: { uploadStatus?: string } }[] }).items?.[0]
    const proc = item?.processingDetails?.processingStatus, up = item?.status?.uploadStatus
    if (proc === "succeeded" || up === "processed") return
    if (proc === "failed" || proc === "terminated" || up === "failed" || up === "rejected") throw new Error(`YouTube could not process the video (${proc ?? up})`)
    if (Date.now() + pollMs > deadline) throw new Error("the Short is still processing on YouTube; run the upload again later to set its thumbnail")
    await new Promise((r) => setTimeout(r, pollMs))
  }
}

export async function insertCaptions(token: string, videoId: string, srtPath: string, fetchImpl: typeof fetch = fetch): Promise<string> {
  const boundary = `yf${Date.now().toString(36)}`
  const meta = JSON.stringify({ snippet: { videoId, language: "en", name: "English", isDraft: false } })
  const srt = await readFile(srtPath)
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\ncontent-type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\ncontent-type: application/octet-stream\r\n\r\n`),
    srt,
    Buffer.from(`\r\n--${boundary}--`),
  ])
  const res = await fetchImpl("https://www.googleapis.com/upload/youtube/v3/captions?uploadType=multipart&part=snippet", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": `multipart/related; boundary=${boundary}` },
    body: new Uint8Array(body),
  })
  if (!res.ok) throw new Error(`captions not added (HTTP ${res.status}): ${(await res.text()).slice(0, 200)}`)
  const json = (await res.json()) as { id?: string }
  return json.id ?? ""
}

/**
 * Uploads one exported episode folder. Parts already in upload.json are skipped, so retrying resumes safely.
 * Fields the user edited in the dashboard (platforms.json) override youtube.json. `only` limits the run to the main
 * video (with its thumbnail and captions) or the Short.
 */
export async function uploadEpisodeFolder(
  folder: string,
  onProgress: (p: UploadProgress) => void,
  opts: { fetchImpl?: typeof fetch; signal?: AbortSignal; only?: "video" | "short"; pollMs?: number; processingTimeoutMs?: number } = {},
): Promise<UploadRecord> {
  const fetchImpl = opts.fetchImpl ?? fetch
  const recordPath = join(folder, "upload.json")
  const record: UploadRecord = existsSync(recordPath) ? (JSON.parse(await readFile(recordPath, "utf8")) as UploadRecord) : {}
  const save = () => writeFile(recordPath, JSON.stringify(record, null, 2), "utf8")
  if (!existsSync(join(folder, "youtube.json"))) {
    throw new Error("This episode was exported before the YouTube fields step existed, so it has no title/description/tags to upload. Use an episode made with the current pipeline.")
  }
  const doVideo = opts.only !== "short"
  const doShort = opts.only !== "video"
  if (doVideo && !existsSync(join(folder, "video.mp4"))) throw new Error("video.mp4 is missing from the episode folder")
  if (opts.only === "short" && !existsSync(join(folder, "short.mp4"))) throw new Error("short.mp4 is missing from the episode folder")
  const meta = JSON.parse(await readFile(join(folder, "youtube.json"), "utf8")) as YouTubeMeta
  const edits = (await readPlatforms(folder)).youtube ?? {}
  const title = edits.title ?? meta.titles[0] ?? "Untitled"
  const description = edits.description ?? meta.description
  const tags = edits.tags ?? meta.tags
  const thumbnail = edits.thumbnail && (THUMBNAILS as readonly string[]).includes(edits.thumbnail) && existsSync(join(folder, edits.thumbnail)) ? edits.thumbnail : "thumbnail.jpg"
  const shortTitle = edits.shortTitle ?? meta.short.title
  const shortDescription = edits.shortDescription ?? meta.short.description
  // YouTube crops a Short's thumbnail to 9:16, so only a vertical image will do: cover.jpg, or thumbnail.jpg when the
  // episode is a Short alone (then it is the vertical cover). A 16:9 thumbnail is never used for a Short.
  const shortCover = existsSync(join(folder, "cover.jpg")) ? "cover.jpg" : !existsSync(join(folder, "video.mp4")) && existsSync(join(folder, "thumbnail.jpg")) ? "thumbnail.jpg" : null

  onProgress({ phase: "starting", percent: 1, message: "Signing in to YouTube" })
  const token = await googleAccessToken(fetchImpl, opts.signal)

  if (doVideo && !record.video) {
    const id = await resumableUpload({
      token,
      resource: videoResource(title, description, tags, meta.categoryId),
      filePath: join(folder, "video.mp4"),
      onBytes: (s, t) => onProgress({ phase: "video", percent: Math.round(2 + (s / t) * 70), message: `Uploading video ${Math.round((s / t) * 100)}%` }),
      fetchImpl,
      signal: opts.signal,
    })
    record.video = { id, url: `https://studio.youtube.com/video/${id}/edit`, uploadedAt: new Date().toISOString() }
    await save()
  }
  const videoId = record.video?.id ?? ""

  if (doVideo && videoId && (!record.thumbnail || "error" in record.thumbnail)) {
    onProgress({ phase: "thumbnail", percent: 74, message: "Setting the thumbnail" })
    try {
      await setThumbnail(token, videoId, join(folder, thumbnail), fetchImpl)
      record.thumbnail = { setAt: new Date().toISOString() }
    } catch (err) {
      record.thumbnail = { error: err instanceof Error ? err.message : String(err) }
    }
    await save()
  }

  if (doVideo && videoId && (!record.captions || "error" in record.captions) && existsSync(join(folder, "narration.srt"))) {
    onProgress({ phase: "captions", percent: 77, message: "Adding English captions" })
    try {
      record.captions = { id: await insertCaptions(token, videoId, join(folder, "narration.srt"), fetchImpl) }
    } catch (err) {
      record.captions = { error: err instanceof Error ? err.message : String(err) }
    }
    await save()
  }

  if (doShort && !record.short && existsSync(join(folder, "short.mp4"))) {
    const id = await resumableUpload({
      token,
      resource: videoResource(shortTitle, shortDescription, [...tags.slice(0, 15), "shorts"], meta.categoryId),
      filePath: join(folder, "short.mp4"),
      onBytes: (s, t) => onProgress({ phase: "short", percent: Math.round(80 + (s / t) * 19), message: `Uploading Short ${Math.round((s / t) * 100)}%` }),
      fetchImpl,
      signal: opts.signal,
    })
    record.short = { id, url: `https://studio.youtube.com/video/${id}/edit`, uploadedAt: new Date().toISOString() }
    await save()
  }

  if (doShort && record.short && shortCover && (!record.shortThumbnail || "error" in record.shortThumbnail)) {
    onProgress({ phase: "thumbnail", percent: 99, message: "Waiting for YouTube to process the Short, then setting its cover" })
    try {
      await waitProcessed(token, record.short.id, fetchImpl, { pollMs: opts.pollMs, timeoutMs: opts.processingTimeoutMs, signal: opts.signal })
      await setThumbnail(token, record.short.id, join(folder, shortCover), fetchImpl)
      record.shortThumbnail = { setAt: new Date().toISOString(), file: shortCover }
    } catch (err) {
      record.shortThumbnail = { error: err instanceof Error ? err.message : String(err) }
    }
    await save()
  }

  onProgress({ phase: "done", percent: 100, message: "Uploaded as private. Review and publish in YouTube Studio." })
  return record
}

// ---------------------------------------------------------------------------------------------
// One-time sign-in (OAuth) from the dashboard
// ---------------------------------------------------------------------------------------------

export const YOUTUBE_SCOPES = [
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.force-ssl",
  "https://www.googleapis.com/auth/yt-analytics.readonly", // npm run report (read-only)
]

export function consentUrl(state: string): string {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth")
  url.searchParams.set("client_id", (process.env.GOOGLE_CLIENT_ID ?? "").trim())
  url.searchParams.set("redirect_uri", (process.env.YOUTUBE_REDIRECT_URI ?? "").trim())
  url.searchParams.set("response_type", "code")
  url.searchParams.set("scope", YOUTUBE_SCOPES.join(" "))
  url.searchParams.set("access_type", "offline")
  url.searchParams.set("prompt", "consent")
  url.searchParams.set("state", state)
  return url.toString()
}

export async function exchangeCode(code: string, fetchImpl: typeof fetch = fetch): Promise<string> {
  const res = await fetchImpl("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: (process.env.GOOGLE_CLIENT_ID ?? "").trim(),
      client_secret: (process.env.GOOGLE_CLIENT_SECRET ?? "").trim(),
      redirect_uri: (process.env.YOUTUBE_REDIRECT_URI ?? "").trim(),
      grant_type: "authorization_code",
    }),
  })
  if (!res.ok) throw new Error(`Google refused the sign-in (HTTP ${res.status}): ${(await res.text()).slice(0, 200)}`)
  const body = (await res.json()) as { refresh_token?: string }
  if (!body.refresh_token) throw new Error("Google returned no refresh token; remove the app's access in your Google account and connect again")
  return body.refresh_token
}

/** Writes or replaces YOUTUBE_REFRESH_TOKEN in the .env file and the running process. */
export function saveRefreshToken(token: string, envPath = ".env"): Promise<void> {
  return saveEnvValues({ YOUTUBE_REFRESH_TOKEN: token }, envPath)
}
