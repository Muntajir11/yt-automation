import { createHash } from "node:crypto"
import { readFile, rename, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { outputRoot } from "../history/index.js"

/** Picture posts made from the dashboard, newest first, kept in output/page-posts.json. */
export interface PagePost {
  postId: string
  permalink: string
  postedAt: string
  /** Picture + text fingerprint, so the same post is not sent twice. */
  hash: string
  text: string
}

export const PHOTO_MAX_BYTES = 10 * 1024 * 1024
export const PHOTO_TEXT_MAX = 5000

/** The real file type from its first bytes (the name or the browser's claim is not trusted). */
export function imageType(b: Uint8Array): "image/png" | "image/jpeg" | null {
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png"
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg"
  return null
}

export function photoHash(image: Uint8Array, message: string): string {
  return createHash("sha256").update(image).update("\0").update(message.trim()).digest("hex").slice(0, 16)
}

const file = (root: string) => join(root, "page-posts.json")

export async function readPagePosts(root = outputRoot({})): Promise<PagePost[]> {
  try {
    const list: unknown = JSON.parse(await readFile(file(root), "utf8"))
    return Array.isArray(list) ? (list as PagePost[]) : []
  } catch {
    return []
  }
}

export async function addPagePost(post: PagePost, root = outputRoot({})): Promise<void> {
  const list = [post, ...(await readPagePosts(root))].slice(0, 200)
  await writeFile(`${file(root)}.tmp`, JSON.stringify(list, null, 2), "utf8")
  await rename(`${file(root)}.tmp`, file(root))
}
