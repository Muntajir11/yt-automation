import { existsSync } from "node:fs"
import { readdir, readFile, stat, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { outputRoot } from "../history/index.js"
import type { UploadRecord } from "../youtube/uploader.js"
import { ITEMS, THUMBNAILS, type ItemId } from "./fields.js"
import type { JobRegistry, JobProgress } from "./jobs.js"
import { readPosts, type MetaItem, type PostsFile } from "./posts.js"

/**
 * The video library: every finished episode folder in output/ (no database), with what has been posted where.
 */

export const EPISODE_FOLDER = /^episode-(\d{1,5})-[a-z0-9][a-z0-9-]{0,99}$/

export type ItemState = "unavailable" | "idle" | "running" | "processing" | "interrupted" | "posted" | "failed"

export interface ItemStatus {
  item: ItemId
  state: ItemState
  reason?: string
  url?: string
  postedAt?: string
  error?: string
  progress?: JobProgress
}

export interface EpisodeFiles {
  video: boolean
  short: boolean
  thumbnails: string[]
  youtubeJson: boolean
  srt: boolean
}

export interface EpisodeSummary {
  folder: string
  number: number
  title: string
  files: EpisodeFiles
  qcPassed: boolean | null
  updatedAt: string
  items: ItemStatus[]
}

export const jobKey = (folder: string, item: ItemId) => `${folder}:${item}`

/** Returns the absolute path of a real episode folder; the name must match the pattern AND exist in the listing. */
export async function resolveEpisode(folder: string, root = outputRoot({})): Promise<string | null> {
  if (!EPISODE_FOLDER.test(folder)) return null
  const entries = await readdir(root, { withFileTypes: true }).catch(() => [])
  const hit = entries.find((e) => e.isDirectory() && e.name === folder)
  return hit ? join(root, hit.name) : null
}

async function readJsonFile<T>(path: string): Promise<T | undefined> {
  if (!existsSync(path)) return undefined
  try {
    return JSON.parse(await readFile(path, "utf8")) as T
  } catch {
    return undefined
  }
}

export function filesOf(dir: string): EpisodeFiles {
  return {
    video: existsSync(join(dir, "video.mp4")),
    short: existsSync(join(dir, "short.mp4")),
    thumbnails: THUMBNAILS.filter((t) => existsSync(join(dir, t))),
    youtubeJson: existsSync(join(dir, "youtube.json")),
    srt: existsSync(join(dir, "narration.srt")),
  }
}

export function itemStatuses(folder: string, files: EpisodeFiles, upload: UploadRecord, posts: PostsFile, jobs?: JobRegistry): ItemStatus[] {
  return ITEMS.map((item): ItemStatus => {
    const job = jobs?.get(jobKey(folder, item))
    const running = job?.status === "running"
    const base: ItemStatus = { item, state: "idle" }
    if (item === "youtube_video" || item === "youtube_short") {
      const rec = item === "youtube_video" ? upload.video : upload.short
      if (rec) return { item, state: "posted", url: rec.url, postedAt: rec.uploadedAt }
      if (!files.youtubeJson) return { item, state: "unavailable", reason: "No YouTube fields (youtube.json) in this folder" }
      if (item === "youtube_video" ? !files.video : !files.short) return { item, state: "unavailable", reason: `No ${item === "youtube_video" ? "video.mp4" : "short.mp4"}` }
    } else {
      const need = item === "facebook_video" ? files.video : files.short
      const rec = posts[item as MetaItem]
      if (rec?.state === "posted") return { item, state: "posted", url: rec.permalink, postedAt: rec.postedAt }
      if (!need) return { item, state: "unavailable", reason: `No ${item === "facebook_video" ? "video.mp4" : "short.mp4"}` }
      if (rec && !running) {
        if (rec.state === "processing") return { item, state: "processing", url: rec.permalink, reason: "Meta is still processing it; press Check again" }
        if (rec.state === "uploading") return { item, state: "interrupted", reason: "The post did not finish; press Resume to check with Meta and finish it", error: rec.error?.message }
        if (rec.state === "failed") return { item, state: "failed", error: rec.error?.message }
      }
    }
    if (running) return { ...base, state: "running", progress: job!.progress }
    if (job?.status === "error") return { ...base, state: "failed", error: job.error }
    return base
  })
}

async function summarise(root: string, folder: string, jobs?: JobRegistry): Promise<EpisodeSummary> {
  const dir = join(root, folder)
  const files = filesOf(dir)
  const yt = await readJsonFile<{ titles?: string[] }>(join(dir, "youtube.json"))
  const script = await readJsonFile<{ title?: string }>(join(dir, "script.json"))
  const qc = await readJsonFile<{ passed?: boolean; ok?: boolean }>(join(dir, "qc.json"))
  const upload = (await readJsonFile<UploadRecord>(join(dir, "upload.json"))) ?? {}
  const posts = await readPosts(dir)
  const st = await stat(dir)
  return {
    folder,
    number: Number(EPISODE_FOLDER.exec(folder)![1]),
    title: yt?.titles?.[0] ?? script?.title ?? folder.replace(/^episode-\d+-/, "").replace(/-/g, " "),
    files,
    qcPassed: typeof qc?.passed === "boolean" ? qc.passed : typeof qc?.ok === "boolean" ? qc.ok : null,
    updatedAt: st.mtime.toISOString(),
    items: itemStatuses(folder, files, upload, posts, jobs),
  }
}

export async function listEpisodes(jobs?: JobRegistry, root = outputRoot({})): Promise<EpisodeSummary[]> {
  const entries = await readdir(root, { withFileTypes: true }).catch(() => [])
  const folders = entries.filter((e) => e.isDirectory() && EPISODE_FOLDER.test(e.name)).map((e) => e.name)
  const out = await Promise.all(folders.map((f) => summarise(root, f, jobs)))
  return out.sort((a, b) => b.number - a.number || b.updatedAt.localeCompare(a.updatedAt))
}

export async function episodeSummary(folder: string, jobs?: JobRegistry, root = outputRoot({})): Promise<EpisodeSummary> {
  return summarise(root, folder, jobs)
}

export async function uploadRecord(dir: string): Promise<UploadRecord> {
  return (await readJsonFile<UploadRecord>(join(dir, "upload.json"))) ?? {}
}

/**
 * Forget one YouTube upload so the next press uploads a new copy (YouTube cannot replace a video's file).
 * The forgotten entry is appended to upload-history.json; the long video takes its thumbnail and captions entries with it, the Short its cover.
 * Deleting the old video on YouTube stays with the user.
 */
export async function forgetUpload(dir: string, item: "youtube_video" | "youtube_short"): Promise<void> {
  const record = await uploadRecord(dir)
  const keys: (keyof UploadRecord)[] = item === "youtube_video" ? ["video", "thumbnail", "captions"] : ["short", "shortThumbnail"]
  const main = item === "youtube_video" ? record.video : record.short
  if (!main) throw new Error("this one has not been uploaded, so there is nothing to re-upload")
  const historyPath = join(dir, "upload-history.json")
  const history = (await readJsonFile<unknown[]>(historyPath)) ?? []
  history.push({ item, forgottenAt: new Date().toISOString(), record: Object.fromEntries(keys.filter((k) => record[k]).map((k) => [k, record[k]])) })
  await writeFile(historyPath, JSON.stringify(history, null, 2), "utf8")
  for (const k of keys) delete record[k]
  await writeFile(join(dir, "upload.json"), JSON.stringify(record, null, 2), "utf8")
}
