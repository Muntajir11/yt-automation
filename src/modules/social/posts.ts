import { existsSync } from "node:fs"
import { readFile, rename, writeFile } from "node:fs/promises"
import { join } from "node:path"

/**
 * posts.json: the durable record of what was posted to Instagram and Facebook for one episode. The remote id is
 * written before the bytes go up, so a retry can ask Meta what happened instead of posting twice.
 * (YouTube keeps its own upload.json.)
 */

export type MetaItem = "instagram_reel" | "facebook_reel" | "facebook_video"
export type PostState = "uploading" | "processing" | "posted" | "failed"

export interface PostRecord {
  state: PostState
  remoteId?: string
  remoteCreatedAt?: string
  mediaId?: string
  permalink?: string
  postedAt?: string
  fieldsHash?: string
  sourceFile?: string
  error?: { message: string; at: string } | null
  attempts: number
}

export type PostsFile = { version: 1 } & Partial<Record<MetaItem, PostRecord>>

const locks = new Map<string, Promise<unknown>>()

/** Runs fn with the folder's posts.json locked, so concurrent updates never lose a write. */
function withLock<T>(folder: string, fn: () => Promise<T>): Promise<T> {
  const prev = locks.get(folder) ?? Promise.resolve()
  const next = prev.then(fn, fn)
  locks.set(folder, next.catch(() => undefined))
  return next
}

export async function readPosts(folder: string): Promise<PostsFile> {
  const p = join(folder, "posts.json")
  if (!existsSync(p)) return { version: 1 }
  try {
    const doc = JSON.parse(await readFile(p, "utf8")) as PostsFile
    return doc && typeof doc === "object" ? { ...doc, version: 1 } : { version: 1 }
  } catch {
    return { version: 1 }
  }
}

export function updatePost(folder: string, item: MetaItem, patch: Partial<PostRecord>): Promise<PostRecord> {
  return withLock(folder, async () => {
    const doc = await readPosts(folder)
    const rec: PostRecord = { attempts: 0, state: "uploading", ...(doc[item] ?? {}), ...patch }
    doc[item] = rec
    const p = join(folder, "posts.json")
    await writeFile(`${p}.tmp`, JSON.stringify(doc, null, 2), "utf8")
    await rename(`${p}.tmp`, p)
    return rec
  })
}
