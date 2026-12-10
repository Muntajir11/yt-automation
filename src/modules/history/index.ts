import { existsSync } from "node:fs"
import { readdir, readFile } from "node:fs/promises"
import { join, resolve } from "node:path"

/**
 * What the channel has already published (from ./output). Used to keep every new episode clearly different:
 * topics avoid past subjects, structures rotate, and scripts that read too much like an earlier one are rewritten.
 * YouTube's "generic or repetitive content" rule targets channels whose videos feel templated side by side.
 */

export interface PastEpisode {
  folder: string
  title: string
  structure?: string
  narration: string
}

export function outputRoot(params: Readonly<Record<string, unknown>>): string {
  return resolve((typeof params.outputDir === "string" && params.outputDir.trim()) || (process.env.OUTPUT_DIR ?? "").trim() || "./output")
}

export async function loadEpisodeHistory(root: string, excludeFolderPrefix?: string): Promise<PastEpisode[]> {
  if (!existsSync(root)) return []
  const dirs = (await readdir(root, { withFileTypes: true }).catch(() => [])).filter((d) => d.isDirectory()).map((d) => d.name)
  const out: PastEpisode[] = []
  for (const d of dirs.sort()) {
    if (excludeFolderPrefix && d.startsWith(excludeFolderPrefix)) continue
    const f = join(root, d, "script.json")
    if (!existsSync(f)) continue
    try {
      const s = JSON.parse(await readFile(f, "utf8")) as { title?: string; structure?: string; fullNarration?: string }
      if (s.title && s.fullNarration) out.push({ folder: d, title: s.title, structure: s.structure, narration: s.fullNarration })
    } catch {
      // ignore unreadable exports
    }
  }
  return out
}

function shingles(text: string, n = 3): Set<string> {
  const w = text.toLowerCase().match(/[a-z0-9']+/g) ?? []
  const set = new Set<string>()
  for (let i = 0; i + n <= w.length; i++) set.add(w.slice(i, i + n).join(" "))
  return set
}

/** Jaccard similarity of 3-word shingles, 0..1. Different stories in the same voice usually score below 0.05. */
export function textSimilarity(a: string, b: string): number {
  const A = shingles(a)
  const B = shingles(b)
  if (A.size === 0 || B.size === 0) return 0
  let inter = 0
  for (const x of A) if (B.has(x)) inter++
  return inter / (A.size + B.size - inter)
}

export function mostSimilar(text: string, history: PastEpisode[]): { score: number; title?: string } {
  let best = { score: 0, title: undefined as string | undefined }
  for (const h of history) {
    const s = textSimilarity(text, h.narration)
    if (s > best.score) best = { score: s, title: h.title }
  }
  return best
}
