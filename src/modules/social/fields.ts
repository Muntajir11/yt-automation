import { createHash } from "node:crypto"
import { existsSync } from "node:fs"
import { readFile, rename, writeFile } from "node:fs/promises"
import { join } from "node:path"
import type { YouTubeMeta } from "../publish/index.js"

/**
 * Per-platform text for one episode: suggestions derived from youtube.json / script.json, plus the user's edits kept
 * in platforms.json (only the fields they changed, so "reset to suggested" is deleting the key).
 */

export const ITEMS = ["youtube_video", "youtube_short", "instagram_reel", "facebook_reel", "facebook_video"] as const
export type ItemId = (typeof ITEMS)[number]
export const isItem = (s: string): s is ItemId => (ITEMS as readonly string[]).includes(s)

export const ITEM_LABEL: Record<ItemId, string> = {
  youtube_video: "YouTube video",
  youtube_short: "YouTube Short",
  instagram_reel: "Instagram Reel",
  facebook_reel: "Facebook Reel",
  facebook_video: "Facebook video",
}

export interface PlatformFields {
  youtube: { title: string; description: string; tags: string[]; thumbnail: string; shortTitle: string; shortDescription: string }
  instagram_reel: { caption: string; shareToFeed: boolean; coverAtSec: number }
  facebook_reel: { description: string }
  facebook_video: { title: string; description: string; thumbnail: string }
}
export type Group = keyof PlatformFields
export const GROUPS: Group[] = ["youtube", "instagram_reel", "facebook_reel", "facebook_video"]
export const groupOf = (item: ItemId): Group => (item === "youtube_video" || item === "youtube_short" ? "youtube" : item)

export type PlatformsFile = { version: 1; updatedAt?: string } & { [G in Group]?: Partial<PlatformFields[G]> }

export const LIMITS = {
  youtube: { title: 100, description: 5000, tagsTotal: 500 },
  instagram_reel: { caption: 2200, hashtags: 30, mentions: 20, recommendedHashtags: 5 },
  facebook_reel: { description: 2200 },
  facebook_video: { title: 255, description: 5000 },
} as const

export const THUMBNAILS = ["thumbnail.jpg", "thumbnail-b.jpg", "thumbnail-c.jpg"] as const

export interface FieldSource {
  meta?: YouTubeMeta
  scriptTitle?: string
  shortNarration?: string
  descriptionTxt?: string
}

const URL_RE = /https?:\/\/\S+/g
const HASHTAG_RE = /(^|\s)#[\p{L}\p{N}_]+/gu

/** The opening paragraphs of a YouTube description, before chapters / sources / the disclosure line. */
export function summaryOf(description: string): string {
  const cut = description.search(/\n\s*\n\s*(Chapters\b|Sources\b|How this video was made|#[\p{L}\p{N}_])/u)
  return (cut >= 0 ? description.slice(0, cut) : description).replace(URL_RE, "").replace(/[ \t]+\n/g, "\n").trim()
}

export function firstSentences(text: string, n: number): string {
  const parts = text.replace(/\s+/g, " ").trim().match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g) ?? []
  return parts.slice(0, n).join(" ").trim()
}

export function cutAtWord(text: string, max: number): string {
  const t = text.trim()
  if (t.length <= max) return t
  const slice = t.slice(0, max - 1)
  const sp = slice.lastIndexOf(" ")
  return `${(sp > max * 0.6 ? slice.slice(0, sp) : slice).replace(/[\s,;:.-]+$/, "")}…`
}

const stripTags = (s: string) => s.replace(HASHTAG_RE, " ").replace(URL_RE, "").replace(/\s+/g, " ").trim()

function uniqueHashtags(lists: string[][], max: number): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const tag of lists.flat()) {
    const t = `#${tag.replace(/^#+/, "").replace(/[^\p{L}\p{N}_]/gu, "")}`
    const key = t.toLowerCase()
    if (t.length < 2 || key === "#shorts" || seen.has(key)) continue
    seen.add(key)
    out.push(t)
    if (out.length >= max) break
  }
  return out
}

export function suggestFields(src: FieldSource): PlatformFields {
  const meta = src.meta
  const title = (meta?.titles[0] ?? src.scriptTitle ?? "Untitled").trim()
  const description = meta?.description ?? src.descriptionTxt ?? ""
  const summary = summaryOf(description)
  const hook = cutAtWord(stripTags(meta?.short.description ?? "") || firstSentences(src.shortNarration ?? "", 1) || title, 125)
  // The next two sentences of the summary that the hook does not already say.
  const norm = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()
  const hookN = norm(hook)
  const bodyText = (summary.replace(/\s+/g, " ").match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g) ?? [])
    .map((x) => x.trim())
    .filter((x) => x && !hookN.includes(norm(x)))
    .slice(0, 2)
    .join(" ")
  const tags = uniqueHashtags([meta?.hashtags ?? [], meta?.short.hashtags ?? []], LIMITS.instagram_reel.recommendedHashtags)
  const join2 = (...parts: string[]) => parts.map((p) => p.trim()).filter(Boolean).join("\n\n")

  return {
    youtube: {
      title,
      description,
      tags: meta?.tags ?? [],
      thumbnail: "thumbnail.jpg",
      shortTitle: meta?.short.title ?? title,
      shortDescription: meta?.short.description ?? "",
    },
    instagram_reel: {
      caption: join2(hook, bodyText, "Full video on YouTube: link in bio.", tags.join(" ")),
      shareToFeed: true,
      coverAtSec: 1,
    },
    facebook_reel: { description: join2(hook, bodyText, tags.join(" ")) },
    facebook_video: { title: cutAtWord(title, LIMITS.facebook_video.title), description: description || summary, thumbnail: "thumbnail.jpg" },
  }
}

export interface Issue {
  level: "warn" | "fail"
  field: string
  message: string
}

const count = (re: RegExp, s: string) => (s.match(re) ?? []).length

export function validateFields(item: ItemId, all: PlatformFields): Issue[] {
  const out: Issue[] = []
  const need = (field: string, v: string) => !v.trim() && out.push({ level: "fail", field, message: "This field is empty." })
  const max = (field: string, v: string, n: number) => v.length > n && out.push({ level: "fail", field, message: `${v.length} characters; the limit is ${n}.` })
  if (item === "youtube_video") {
    const f = all.youtube
    need("title", f.title)
    max("title", f.title, LIMITS.youtube.title)
    max("description", f.description, LIMITS.youtube.description)
    if (/[<>]/.test(f.title + f.description)) out.push({ level: "fail", field: "description", message: "YouTube does not allow < or > in titles or descriptions." })
    const total = f.tags.join(",").length
    if (total > LIMITS.youtube.tagsTotal) out.push({ level: "fail", field: "tags", message: `Tags use ${total} characters; YouTube allows ${LIMITS.youtube.tagsTotal}.` })
  } else if (item === "youtube_short") {
    const f = all.youtube
    need("shortTitle", f.shortTitle)
    max("shortTitle", f.shortTitle, LIMITS.youtube.title)
    max("shortDescription", f.shortDescription, LIMITS.youtube.description)
    if (/[<>]/.test(f.shortTitle + f.shortDescription)) out.push({ level: "fail", field: "shortDescription", message: "YouTube does not allow < or > in titles or descriptions." })
  } else if (item === "instagram_reel") {
    const c = all.instagram_reel.caption
    const L = LIMITS.instagram_reel
    max("caption", c, L.caption)
    const tags = count(/#[\p{L}\p{N}_]+/gu, c)
    if (tags > L.hashtags) out.push({ level: "fail", field: "caption", message: `${tags} hashtags; Instagram allows ${L.hashtags}.` })
    else if (tags > L.recommendedHashtags) out.push({ level: "warn", field: "caption", message: `${tags} hashtags; 3 to 5 usually work better.` })
    const mentions = count(/(^|\s)@[\w.]+/g, c)
    if (mentions > L.mentions) out.push({ level: "fail", field: "caption", message: `${mentions} mentions; Instagram allows ${L.mentions}.` })
    if (URL_RE.test(c)) out.push({ level: "warn", field: "caption", message: "Links are not clickable in Instagram captions; say \"link in bio\" instead." })
    URL_RE.lastIndex = 0
  } else if (item === "facebook_reel") {
    max("description", all.facebook_reel.description, LIMITS.facebook_reel.description)
  } else {
    const f = all.facebook_video
    need("title", f.title)
    max("title", f.title, LIMITS.facebook_video.title)
    max("description", f.description, LIMITS.facebook_video.description)
  }
  return out
}

export function fieldsFor(item: ItemId, all: PlatformFields): Record<string, unknown> {
  const f = all.youtube
  if (item === "youtube_video") return { title: f.title, description: f.description, tags: f.tags, thumbnail: f.thumbnail }
  if (item === "youtube_short") return { title: f.shortTitle, description: f.shortDescription }
  return { ...all[item] }
}

/** Fingerprint of exactly what would be posted, so the server posts what the confirmation dialog showed. */
export function fieldsHash(item: ItemId, all: PlatformFields): string {
  return createHash("sha256").update(JSON.stringify([item, fieldsFor(item, all)])).digest("hex").slice(0, 16)
}

// ------------------------------------------------------------------ platforms.json

/** The keys each group accepts and their types; anything else is dropped on write. */
const SHAPE: { [G in Group]: Record<keyof PlatformFields[G], "string" | "boolean" | "number" | "string[]"> } = {
  youtube: { title: "string", description: "string", tags: "string[]", thumbnail: "string", shortTitle: "string", shortDescription: "string" },
  instagram_reel: { caption: "string", shareToFeed: "boolean", coverAtSec: "number" },
  facebook_reel: { description: "string" },
  facebook_video: { title: "string", description: "string", thumbnail: "string" },
}

function clean(group: Group, patch: Record<string, unknown>): Record<string, unknown> {
  const shape = SHAPE[group] as Record<string, string>
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(patch)) {
    const type = shape[k]
    if (!type) continue
    if (v === null) {
      out[k] = null // reset
    } else if (type === "string" && typeof v === "string") {
      out[k] = v.replace(/\r\n?/g, "\n").trim()
    } else if (type === "boolean" && typeof v === "boolean") {
      out[k] = v
    } else if (type === "number" && typeof v === "number" && Number.isFinite(v)) {
      out[k] = Math.max(0, Math.min(600, v))
    } else if (type === "string[]" && Array.isArray(v) && v.every((x) => typeof x === "string")) {
      out[k] = (v as string[]).map((x) => x.trim()).filter(Boolean)
    } else {
      throw new Error(`"${k}" has the wrong type`)
    }
    if (k === "thumbnail" && typeof out[k] === "string" && !(THUMBNAILS as readonly string[]).includes(out[k] as string)) {
      throw new Error(`thumbnail must be one of ${THUMBNAILS.join(", ")}`)
    }
  }
  return out
}

export async function readPlatforms(folder: string): Promise<PlatformsFile> {
  const p = join(folder, "platforms.json")
  if (!existsSync(p)) return { version: 1 }
  try {
    const raw = JSON.parse(await readFile(p, "utf8")) as Record<string, unknown>
    const out: PlatformsFile = { version: 1, updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : undefined }
    for (const g of GROUPS) {
      const v = raw[g]
      if (v && typeof v === "object" && !Array.isArray(v)) {
        try {
          const c = clean(g, v as Record<string, unknown>)
          for (const k of Object.keys(c)) if (c[k] === null) delete c[k]
          ;(out as Record<string, unknown>)[g] = c
        } catch {
          /* ignore a damaged group */
        }
      }
    }
    return out
  } catch {
    return { version: 1 }
  }
}

/** Applies a patch to one group; a null value (or an empty string) resets that field to the suggestion. */
export async function writePlatforms(folder: string, group: Group, patch: Record<string, unknown>): Promise<PlatformsFile> {
  const current = await readPlatforms(folder)
  const next = { ...(current[group] ?? {}) } as Record<string, unknown>
  for (const [k, v] of Object.entries(clean(group, patch))) {
    if (v === null || v === "") delete next[k]
    else next[k] = v
  }
  const doc = { ...current, updatedAt: new Date().toISOString() } as Record<string, unknown>
  if (Object.keys(next).length) doc[group] = next
  else delete doc[group]
  const p = join(folder, "platforms.json")
  await writeFile(`${p}.tmp`, JSON.stringify(doc, null, 2), "utf8")
  await rename(`${p}.tmp`, p)
  return doc as PlatformsFile
}

export function mergeFields(suggested: PlatformFields, overrides: PlatformsFile): { fields: PlatformFields; edited: Record<string, string[]> } {
  const fields = structuredClone(suggested)
  const edited: Record<string, string[]> = {}
  for (const g of GROUPS) {
    const o = overrides[g] as Record<string, unknown> | undefined
    if (!o) continue
    for (const [k, v] of Object.entries(o)) {
      if (v === undefined || v === null || v === "") continue
      ;(fields[g] as Record<string, unknown>)[k] = v
      ;(edited[g] ??= []).push(k)
    }
  }
  return { fields, edited }
}

/** Reads the sources in an episode folder and returns suggested + merged fields. */
export async function episodeFields(folder: string): Promise<{ suggested: PlatformFields; fields: PlatformFields; edited: Record<string, string[]> }> {
  const src: FieldSource = {}
  const read = async (name: string) => (existsSync(join(folder, name)) ? readFile(join(folder, name), "utf8") : undefined)
  try {
    const y = await read("youtube.json")
    if (y) src.meta = JSON.parse(y) as YouTubeMeta
  } catch {
    /* fall back to the script */
  }
  try {
    const s = await read("script.json")
    if (s) {
      const doc = JSON.parse(s) as { title?: string; shortScript?: { narration?: string }; short?: { narration?: string } }
      src.scriptTitle = doc.title
      src.shortNarration = doc.shortScript?.narration ?? doc.short?.narration
    }
  } catch {
    /* ignore */
  }
  src.descriptionTxt = await read("description.txt")
  const suggested = suggestFields(src)
  const { fields, edited } = mergeFields(suggested, await readPlatforms(folder))
  return { suggested, fields, edited }
}
