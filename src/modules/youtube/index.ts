import { readFile } from "node:fs/promises"
import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import type { QcReport } from "../qc/index.js"
import type { ScriptDoc } from "../script/index.js"

/**
 * Hard safety rule: uploads are ALWAYS private. No public or scheduled upload option exists.
 */
export interface YouTubeUploadRequest {
  title: string
  description: string
  videoPath: string
  thumbnailPath?: string
  /** Must always be "private". Any other value is rejected before any network call. */
  privacyStatus: "private"
  /** Must remain undefined (public scheduling stays off). */
  publishAt?: undefined
  signal?: AbortSignal
}

export interface YouTubeUploadResult {
  videoId: string
  url: string
  privacyStatus: "private"
  uploadedAt: string
}

export interface YouTubeVideoStats {
  videoId: string
  views: number
  likes: number
  comments: number
  fetchedAt: string
}

export interface YouTubeProvider {
  uploadPrivate(req: YouTubeUploadRequest): Promise<YouTubeUploadResult>
  fetchStats(videoId: string, signal?: AbortSignal): Promise<YouTubeVideoStats>
}

/**
 * Guard enforced by both the stage and the provider so a missing or altered privacy
 * setting can never accidentally publish a video.
 */
export function assertPrivateUpload(req: { privacyStatus?: unknown; publishAt?: unknown }): void {
  if (req.privacyStatus !== "private") {
    throw new StageError(
      `refusing YouTube upload: privacyStatus must be "private" (got ${JSON.stringify(req.privacyStatus)})`,
      false,
    )
  }
  if (req.publishAt !== undefined && req.publishAt !== null) {
    throw new StageError("refusing YouTube upload: public scheduling (publishAt) is disabled", false)
  }
}

export interface YouTubeApiOptions {
  clientId?: () => string
  clientSecret?: () => string
  refreshToken?: () => string
  fetchImpl?: typeof fetch
}

export function createYouTubeProvider(opts: YouTubeApiOptions = {}): YouTubeProvider {
  const getClientId = opts.clientId ?? (() => (process.env.GOOGLE_CLIENT_ID ?? "").trim())
  const getClientSecret = opts.clientSecret ?? (() => (process.env.GOOGLE_CLIENT_SECRET ?? "").trim())
  const getRefreshToken = opts.refreshToken ?? (() => (process.env.YOUTUBE_REFRESH_TOKEN ?? "").trim())
  const fetchImpl = opts.fetchImpl ?? fetch

  async function accessToken(signal?: AbortSignal): Promise<string> {
    const client_id = getClientId()
    const client_secret = getClientSecret()
    const refresh_token = getRefreshToken()
    if (!client_id || !client_secret || !refresh_token) {
      throw new StageError("GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and YOUTUBE_REFRESH_TOKEN are required", false)
    }

    const res = await fetchImpl("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id, client_secret, refresh_token, grant_type: "refresh_token" }),
      signal,
    })
    if (!res.ok) {
      const msg = (await res.text()).slice(0, 200)
      throw new StageError(`Google OAuth token HTTP ${res.status}: ${msg}`, res.status >= 500)
    }
    const body = (await res.json()) as { access_token?: string }
    if (!body.access_token) throw new StageError("Google OAuth returned no access_token", false)
    return body.access_token
  }

  return {
    async uploadPrivate(req: YouTubeUploadRequest): Promise<YouTubeUploadResult> {
      assertPrivateUpload(req)
      const token = await accessToken(req.signal)
      const videoBytes = await readFile(req.videoPath)

      const metadata = {
        snippet: {
          title: req.title.slice(0, 100),
          description: req.description.slice(0, 5000),
          categoryId: "27", // Education
        },
        status: {
          privacyStatus: "private" as const,
          selfDeclaredMadeForKids: false,
        },
      }

      // 1. Start resumable upload session.
      const initRes = await fetchImpl(
        "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
        {
          method: "POST",
          headers: {
            authorization: `Bearer ${token}`,
            "content-type": "application/json; charset=UTF-8",
            "x-upload-content-length": String(videoBytes.length),
            "x-upload-content-type": "video/mp4",
          },
          body: JSON.stringify(metadata),
          signal: req.signal,
        },
      )
      if (!initRes.ok) {
        const msg = (await initRes.text()).slice(0, 300)
        throw new StageError(`YouTube upload init HTTP ${initRes.status}: ${msg}`, initRes.status === 429 || initRes.status >= 500)
      }
      const uploadUrl = initRes.headers.get("location")
      if (!uploadUrl) throw new StageError("YouTube resumable upload missing Location header", true)

      // 2. Upload video bytes.
      const putRes = await fetchImpl(uploadUrl, {
        method: "PUT",
        headers: { "content-type": "video/mp4", "content-length": String(videoBytes.length) },
        body: new Uint8Array(videoBytes),
        signal: req.signal,
      })
      if (!putRes.ok) {
        const msg = (await putRes.text()).slice(0, 300)
        throw new StageError(`YouTube upload PUT HTTP ${putRes.status}: ${msg}`, putRes.status === 429 || putRes.status >= 500)
      }
      const uploaded = (await putRes.json()) as { id?: string }
      if (!uploaded.id) throw new StageError("YouTube upload response missing video id", true)

      // 3. Upload thumbnail if provided (best-effort; video is already safely private).
      if (req.thumbnailPath) {
        const thumbBytes = await readFile(req.thumbnailPath)
        const thumbRes = await fetchImpl(
          `https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${encodeURIComponent(uploaded.id)}&uploadType=media`,
          {
            method: "POST",
            headers: { authorization: `Bearer ${token}`, "content-type": "image/jpeg" },
            body: new Uint8Array(thumbBytes),
            signal: req.signal,
          },
        )
        if (!thumbRes.ok && thumbRes.status >= 500) {
          throw new StageError(`YouTube thumbnail upload HTTP ${thumbRes.status}`, true)
        }
      }

      return {
        videoId: uploaded.id,
        url: `https://studio.youtube.com/video/${uploaded.id}/edit`,
        privacyStatus: "private",
        uploadedAt: new Date().toISOString(),
      }
    },

    async fetchStats(videoId: string, signal?: AbortSignal): Promise<YouTubeVideoStats> {
      const token = await accessToken(signal)
      const url = new URL("https://www.googleapis.com/youtube/v3/videos")
      url.searchParams.set("part", "statistics")
      url.searchParams.set("id", videoId)

      const res = await fetchImpl(url, { headers: { authorization: `Bearer ${token}` }, signal })
      if (!res.ok) {
        throw new StageError(`YouTube stats HTTP ${res.status}`, res.status === 429 || res.status >= 500)
      }
      const body = (await res.json()) as {
        items?: { statistics?: { viewCount?: string; likeCount?: string; commentCount?: string } }[]
      }
      const s = body.items?.[0]?.statistics
      return {
        videoId,
        views: Number(s?.viewCount ?? 0),
        likes: Number(s?.likeCount ?? 0),
        comments: Number(s?.commentCount ?? 0),
        fetchedAt: new Date().toISOString(),
      }
    },
  }
}

export const youtubeModule: FactoryModule = {
  name: "youtube",
  providers: [{ capability: "youtube", name: "youtube-api", impl: createYouTubeProvider() }],
  providerOrder: { youtube: ["youtube-api"] },
  stages: [
    {
      name: "youtube",
      description: "Uploads video.mp4 + thumbnail.jpg to YouTube. Always strictly private; public scheduling is disabled.",
      needs: ["script.json", "qc.json", "video.mp4", "thumbnail.jpg"],
      produces: ["youtube.json"],
      defaults: { maxAttempts: 2, timeoutMs: 300_000 },
      async run(ctx) {
        const [script, qc] = await Promise.all([ctx.readJson<ScriptDoc>("script.json"), ctx.readJson<QcReport>("qc.json")])
        if (!qc.passed) throw new StageError("refusing YouTube upload: qc.json did not pass", false)

        const videoPath = await ctx.download("video.mp4")
        const thumbnailPath = await ctx.download("thumbnail.jpg")

        const req: YouTubeUploadRequest = {
          title: script.title,
          description: script.description,
          videoPath,
          thumbnailPath,
          privacyStatus: "private",
          publishAt: undefined,
          signal: ctx.signal,
        }
        assertPrivateUpload(req)

        const result = await ctx.call<YouTubeProvider, YouTubeUploadResult>("youtube", (yt) => yt.uploadPrivate(req))
        ctx.log(`uploaded private video ${result.videoId} (${result.url})`)
        await ctx.writeJson("youtube.json", result)
      },
    },
  ],
}
