import { existsSync } from "node:fs"
import { join } from "node:path"
import { uploadEpisodeFolder, type UploadRecord } from "../youtube/uploader.js"
import { episodeFields, fieldsHash, validateFields, type ItemId } from "./fields.js"
import { ensureCompliant } from "./format.js"
import type { JobProgress } from "./jobs.js"
import { uploadRecord } from "./library.js"
import { MetaError, metaConfig, publishFacebookPhoto, publishFacebookReel, publishFacebookVideo, publishInstagramReel, type MetaConfig, type MetaTransport } from "./meta.js"
import { readPosts, updatePost, type MetaItem } from "./posts.js"

/**
 * Runs one platform item for one episode folder: checks it was not posted already, validates the fields, makes the
 * file fit the platform, posts, and records the result. Started only from the dashboard's buttons, never by Claude.
 */

export class PublishRefused extends Error {
  constructor(
    message: string,
    readonly status = 409,
  ) {
    super(message)
  }
}

export interface PublishDeps {
  youtube: typeof uploadEpisodeFolder
  instagram: typeof publishInstagramReel
  facebookReel: typeof publishFacebookReel
  facebookVideo: typeof publishFacebookVideo
  facebookPhoto: typeof publishFacebookPhoto
  config: () => MetaConfig
  transport?: MetaTransport
}

export const defaultDeps = (): PublishDeps => ({
  youtube: uploadEpisodeFolder,
  instagram: publishInstagramReel,
  facebookReel: publishFacebookReel,
  facebookVideo: publishFacebookVideo,
  facebookPhoto: publishFacebookPhoto,
  config: () => metaConfig(),
})

const isMeta = (item: ItemId): item is MetaItem => item === "instagram_reel" || item === "facebook_reel" || item === "facebook_video"

/** Checks done before a job starts, so the button gets an immediate, clear answer. */
export async function preflight(dir: string, item: ItemId, opts: { fieldsHash?: string; confirm?: boolean }, deps: PublishDeps): Promise<void> {
  if (item === "youtube_video" || item === "youtube_short") {
    const rec = await uploadRecord(dir)
    if (item === "youtube_video" ? rec.video : rec.short) throw new PublishRefused("Already uploaded to YouTube.")
    if (!existsSync(join(dir, "youtube.json"))) throw new PublishRefused("This episode has no YouTube fields (youtube.json).")
    if (!(process.env.YOUTUBE_REFRESH_TOKEN ?? "").trim()) throw new PublishRefused("YouTube is not connected. Open Connections and press Connect YouTube.")
  } else {
    const posts = await readPosts(dir)
    if (posts[item]?.state === "posted") throw new PublishRefused("Already posted.")
    if (!opts.confirm) throw new PublishRefused("Posting to Instagram or Facebook is public; confirm it in the dialog first.", 400)
    const cfg = deps.config()
    if (item === "instagram_reel" && !(cfg.igToken && cfg.igUserId)) throw new PublishRefused("Instagram is not connected. Open Connections and connect Instagram.")
    if (item !== "instagram_reel" && !(cfg.pageToken && cfg.pageId)) throw new PublishRefused("Facebook is not connected. Open Connections and press Connect Facebook.")
  }
  const { fields } = await episodeFields(dir)
  const fails = validateFields(item, fields).filter((i) => i.level === "fail")
  if (fails.length) throw new PublishRefused(`Fix the fields first: ${fails.map((f) => `${f.field}: ${f.message}`).join(" ")}`, 400)
  if (isMeta(item) && opts.fieldsHash !== fieldsHash(item, fields)) {
    throw new PublishRefused("The text changed after you opened the confirmation. Review it and confirm again.")
  }
}

export async function runItem(dir: string, item: ItemId, report: (p: JobProgress) => void, deps: PublishDeps): Promise<void> {
  if (item === "youtube_video" || item === "youtube_short") {
    const record: UploadRecord = await deps.youtube(dir, (p) => report(p), { only: item === "youtube_video" ? "video" : "short" })
    const done = item === "youtube_video" ? record.video : record.short
    if (!done) throw new Error("YouTube upload did not finish")
    report({ phase: "done", percent: 100, message: "Uploaded as private. Review and publish it in YouTube Studio." })
    return
  }

  const { fields } = await episodeFields(dir)
  const hash = fieldsHash(item, fields)
  const existing = (await readPosts(dir))[item]
  const cfg = deps.config()
  const progress = (percent: number, message: string) => report({ phase: item, percent, message })
  const attempts = (existing?.attempts ?? 0) + 1

  try {
    progress(2, "Checking the video format")
    let media = await ensureCompliant(dir, item, (m) => progress(3, m))
    await updatePost(dir, item, { state: "uploading", attempts, fieldsHash: hash, sourceFile: media.file, error: null })
    const fresh = existing?.remoteCreatedAt ? Date.now() - Date.parse(existing.remoteCreatedAt) < 23 * 3600_000 : false
    const resume = existing && existing.state !== "posted" && existing.remoteId && (existing.state === "processing" || fresh) ? existing.remoteId : undefined
    const onRemote = (id: string) => updatePost(dir, item, { remoteId: id, remoteCreatedAt: new Date().toISOString() }).then(() => undefined)

    if (item === "instagram_reel") {
      const f = fields.instagram_reel
      const post = (filePath: string, resumeId?: string) =>
        deps.instagram({ filePath, caption: f.caption, shareToFeed: f.shareToFeed, coverAtSec: f.coverAtSec, resumeContainerId: resumeId, onContainer: onRemote, onProgress: progress }, cfg, deps.transport)
      let r
      try {
        r = await post(media.path, resume)
      } catch (err) {
        // A format rejection on an untouched file: convert it and try once more.
        if (!(err instanceof MetaError && err.subcode === 2207026) || media.converted) throw err
        media = await ensureCompliant(dir, item, (m) => progress(3, m), true)
        await updatePost(dir, item, { sourceFile: media.file })
        r = await post(media.path)
      }
      await updatePost(dir, item, { state: "posted", mediaId: r.mediaId, permalink: r.permalink, postedAt: new Date().toISOString() })
      progress(100, "Posted to Instagram")
      return
    }

    const r =
      item === "facebook_reel"
        ? await deps.facebookReel({ filePath: media.path, description: fields.facebook_reel.description, resumeVideoId: resume, onVideo: onRemote, onProgress: progress }, cfg, deps.transport)
        : await deps.facebookVideo(
            {
              filePath: media.path,
              title: fields.facebook_video.title,
              description: fields.facebook_video.description,
              thumbPath: existsSync(join(dir, fields.facebook_video.thumbnail)) ? join(dir, fields.facebook_video.thumbnail) : undefined,
              resumeVideoId: resume,
              onVideo: onRemote,
              onProgress: progress,
            },
            cfg,
            deps.transport,
          )
    await updatePost(dir, item, { state: r.processing ? "processing" : "posted", remoteId: r.videoId, permalink: r.permalink, postedAt: new Date().toISOString() })
    progress(100, r.processing ? "Uploaded; Facebook is still processing it" : "Posted to Facebook")
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    const rec = (await readPosts(dir))[item]
    // Keep "uploading" when a remote id exists, so the next press checks Meta instead of posting a second copy.
    const keep = rec?.remoteId && rec.state === "uploading" && !(err instanceof MetaError && !err.retryable && /could not process|rejected/i.test(message))
    await updatePost(dir, item, { state: keep ? "uploading" : "failed", error: { message, at: new Date().toISOString() } })
    throw err
  }
}
