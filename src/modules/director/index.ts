import { mkdir, writeFile } from "node:fs/promises"
import { join, resolve } from "node:path"
import { StageError } from "../../kernel/errors.js"
import { readFile } from "node:fs/promises"
import type { FactoryModule, StageContext } from "../../kernel/types.js"
import type { AlignedBeat } from "../animate/index.js"
import { completeJson, type LlmProvider } from "../llm/index.js"
import { countWords, parseBeatVisualFields, type BeatSceneKind, type ScriptDoc } from "../script/index.js"
import { studioDir } from "../studio/index.js"
import type { VoiceManifest, WordTiming } from "../voice/index.js"

/**
 * The director turns flowing narration sections into short visual beats (about 2-3 seconds each), the way the
 * reference explainers cut: a new picture or card for every idea. It only decides WHAT is shown; timing always
 * comes from the voice's word timestamps, so pictures can never drift from the words.
 */

export type DirectedBeat = AlignedBeat & { sectionId: number }

export interface ImagePrompt {
  beatId: number
  /** File name to save the generated image as, inside the episode's image folder. */
  file: string
  /** The scene only (no style words). */
  scene: string
  /** Style bible + cast + scene: paste this into the image generator as is. */
  prompt: string
}

export interface BeatsDoc {
  title: string
  /** Recurring characters/objects, repeated in every image prompt so the pictures look like one world. */
  cast: string[]
  imageStyle: string
  beats: DirectedBeat[]
  imagePrompts: ImagePrompt[]
  imagesDir?: string
  /** Who chose the visuals: the director model, the deterministic splitter, or Claude's visual-plan.json. */
  director: "llm" | "fallback" | "claude"
}

/** Default illustration style (original: do not name an existing channel or artist here). */
export const DEFAULT_ILLUSTRATION_STYLE =
  "Flat 2D hand-inked editorial illustration on warm cream paper, thick uneven black ink outlines, flat watercolor-style fills in muted terracotta, teal and mustard, simple round-headed characters with small dot eyes, soft paper grain, wide 16:9 composition, no text, no captions, no logos, no watermark."

const HEAVY_KINDS = new Set<BeatSceneKind>(["flow", "list", "pie", "split", "timeline", "compare", "map", "quote", "d3-telemetry"])

// ---------------------------------------------------------------------------------------------
// Pure planning helpers (unit-tested)
// ---------------------------------------------------------------------------------------------

function tokens(text: string): string[] {
  return text.split(/\s+/).filter(Boolean)
}

/** Split a narration section into beat-sized pieces (about `target` words) on sentence and clause boundaries. */
export function splitSectionDeterministic(narration: string, target = 9): string[] {
  const sentences = narration.replace(/\s+/g, " ").trim().match(/[^.!?]+[.!?]*/g)?.map((s) => s.trim()).filter(Boolean) ?? []
  const pieces: string[] = []
  for (const sentence of sentences) {
    const words = tokens(sentence)
    if (words.length <= target + 4) {
      pieces.push(sentence)
      continue
    }
    // Long sentence: break at commas / dashes / conjunctions near the middle until pieces are short enough.
    let rest = words
    while (rest.length > target + 4) {
      let cut = -1
      for (let i = Math.max(4, target - 3); i < Math.min(rest.length - 3, target + 5); i++) {
        if (/[,;:—–-]$/.test(rest[i - 1]!) || /^(and|but|so|because|which|while|when|then|or)$/i.test(rest[i]!)) {
          cut = i
          break
        }
      }
      if (cut < 0) cut = Math.min(rest.length - 3, target)
      pieces.push(rest.slice(0, cut).join(" "))
      rest = rest.slice(cut)
    }
    if (rest.length) pieces.push(rest.join(" "))
  }
  // Merge fragments that are too short to show on their own.
  const merged: string[] = []
  for (const p of pieces) {
    if (merged.length && tokens(p).length < 4) merged[merged.length - 1] += ` ${p}`
    else merged.push(p)
  }
  return merged.length ? merged : [narration.trim()]
}

/**
 * Map beat texts onto a section's spoken words by cumulative word share. Returns each beat's start time.
 * Robust to the model re-wording a little: only the proportions matter.
 */
export function alignBeatStarts(texts: string[], words: WordTiming[], secStart: number, secEnd: number): number[] {
  const counts = texts.map((t) => Math.max(1, tokens(t).length))
  const total = counts.reduce((a, b) => a + b, 0)
  const starts: number[] = []
  let cum = 0
  for (let i = 0; i < texts.length; i++) {
    if (i === 0) {
      starts.push(secStart)
    } else if (words.length > 0) {
      const idx = Math.min(words.length - 1, Math.max(0, Math.round((cum / total) * words.length)))
      starts.push(words[idx]!.startSec)
    } else {
      starts.push(secStart + (cum / total) * (secEnd - secStart))
    }
    cum += counts[i]!
  }
  // Strictly increasing, with at least 0.8 s of room per beat.
  for (let i = 1; i < starts.length; i++) starts[i] = Math.max(starts[i]!, starts[i - 1]! + 0.8)
  return starts.map((x) => Number(Math.min(x, Math.max(secStart, secEnd - 0.2)).toFixed(3)))
}

function pickEmphasis(text: string): string[] {
  const stop = new Set(["there", "their", "about", "which", "would", "could", "these", "those", "because", "really"])
  return [...new Set(tokens(text).map((w) => w.replace(/[^A-Za-z0-9']/g, "")).filter((w) => w.length >= 5 && !stop.has(w.toLowerCase())))]
    .sort((a, b) => b.length - a.length)
    .slice(0, 2)
}

function shortStatement(text: string, maxWords = 9): string {
  const w = tokens(text)
  return w.length <= maxWords ? text.trim() : `${w.slice(0, maxWords).join(" ")}…`
}

/** Visuals chosen without a model: alternate illustrations and statement cards. Always valid, never pretty. */
export function fallbackVisual(text: string, index: number): Pick<DirectedBeat, "sceneKind" | "statement" | "illustration"> {
  if (index % 2 === 0) {
    return { sceneKind: "illustration", illustration: { prompt: `A scene that shows: ${text}`, motion: undefined } }
  }
  return { sceneKind: "statement", statement: { text: shortStatement(text), emphasis: pickEmphasis(text) } }
}

export interface RawDirectedBeat {
  section: number
  text: string
  heading?: string
  visual?: Record<string, unknown>
}

interface SectionTiming {
  id: number
  start: number
  speechEnd: number
  words: WordTiming[]
}

function sectionTimings(script: ScriptDoc, voice: VoiceManifest): SectionTiming[] {
  const all = voice.mainWords ?? []
  const total = Math.max(5, voice.mainDurationSec)
  const counts = script.beats.map((b) => Math.max(1, countWords(b.narration)))
  const sum = counts.reduce((a, b) => a + b, 0)
  let cursor = 0
  return script.beats.map((b, i) => {
    const bt = voice.beatTimings?.find((t) => t.id === b.id) ?? voice.beatTimings?.[i]
    let start: number
    let speechEnd: number
    if (bt) {
      start = bt.startSec
      speechEnd = bt.speechEndSec
    } else {
      start = cursor
      speechEnd = cursor + (counts[i]! / sum) * total
      cursor = speechEnd
    }
    const words = all.filter((w) => w.startSec >= start - 0.03 && w.startSec < speechEnd + 0.03)
    return { id: b.id, start, speechEnd, words }
  })
}

/**
 * Turn model output (or nothing) into a timed, validated beat list.
 * - Sections whose model text does not roughly match the narration fall back to the deterministic splitter.
 * - Short beats merge forward; heavy cards on short beats degrade to a statement; kinds never repeat three times.
 */
export function buildDirectedBeats(args: {
  script: ScriptDoc
  voice: VoiceManifest
  raw?: RawDirectedBeat[]
  maxIllustrations?: number
}): { beats: DirectedBeat[]; usedFallback: boolean } {
  const { script, voice } = args
  const timings = sectionTimings(script, voice)
  const maxIll = args.maxIllustrations ?? 14
  let usedFallback = false
  type Draft = { sectionId: number; text: string; heading: string; visual: Partial<DirectedBeat>; start: number }
  const drafts: Draft[] = []

  let fallbackIndex = 0
  script.beats.forEach((sec, si) => {
    const t = timings[si]!
    const modelBeats = (args.raw ?? []).filter((r) => r.section === sec.id && typeof r.text === "string" && r.text.trim() !== "")
    const modelWords = modelBeats.reduce((a, r) => a + tokens(r.text).length, 0)
    const secWords = tokens(sec.narration).length
    const usable = modelBeats.length > 0 && Math.abs(modelWords - secWords) / Math.max(1, secWords) <= 0.3
    const texts = usable ? modelBeats.map((r) => r.text.trim()) : splitSectionDeterministic(sec.narration)
    if (!usable) usedFallback = true
    const starts = alignBeatStarts(texts, t.words, t.start, t.speechEnd)
    texts.forEach((text, k) => {
      const m = usable ? modelBeats[k]! : undefined
      let visual: Partial<DirectedBeat>
      if (m?.visual) {
        const parsed = parseBeatVisualFields({ ...m.visual, sceneKind: (m.visual.kind ?? m.visual.sceneKind) as string | undefined })
        visual = parsed
      } else {
        visual = fallbackVisual(text, fallbackIndex)
      }
      fallbackIndex++
      drafts.push({ sectionId: sec.id, text, heading: m?.heading?.trim() || shortStatement(text, 4), visual, start: starts[k]! })
    })
  })

  // Timing: each beat runs until the next one starts (so the picture also covers the pause between sections).
  const total = Math.max(5, voice.mainDurationSec)
  let beats: DirectedBeat[] = drafts.map((d, i) => {
    const next = drafts[i + 1]
    const endSec = Number((next ? next.start : total).toFixed(3))
    return {
      id: i + 1,
      sectionId: d.sectionId,
      heading: d.heading,
      narration: d.text,
      visualCue: "",
      startSec: Number(d.start.toFixed(3)),
      endSec: Math.max(Number((d.start + 1).toFixed(3)), endSec),
      ...d.visual,
    } as DirectedBeat
  })

  // Merge beats shorter than 1.2 s into the following beat (keep the following visual).
  const merged: DirectedBeat[] = []
  for (let i = 0; i < beats.length; i++) {
    const b = beats[i]!
    const dur = b.endSec - b.startSec
    const next = beats[i + 1]
    if (dur < 1.2 && next) {
      beats[i + 1] = { ...next, startSec: b.startSec, narration: `${b.narration} ${next.narration}` }
      continue
    }
    merged.push(b)
  }
  beats = merged.map((b, i) => ({ ...b, id: i + 1 }))

  // Heavy cards need reading time; card kinds must not repeat three times in a row; cap illustrations.
  // (Illustrations and statements may run in sequences: that is how the reference explainers tell a scene.)
  let illCount = 0
  const planned: DirectedBeat[] = []
  for (const b of beats) {
    const dur = b.endSec - b.startSec
    const kind = b.sceneKind
    const prev1 = planned[planned.length - 1]?.sceneKind
    const prev2 = planned[planned.length - 2]?.sceneKind
    const degrade = (): DirectedBeat => ({
      ...b,
      sceneKind: "statement",
      statement: b.statement ?? { text: shortStatement(b.heading || b.narration), emphasis: pickEmphasis(b.narration) },
      flow: undefined, list: undefined, pie: undefined, split: undefined, timeline: undefined, bars: undefined,
      map: undefined, quote: undefined, chart: undefined, illustration: undefined, stat: undefined,
    })
    const isCard = kind !== undefined && kind !== "illustration" && kind !== "statement" && kind !== "headline"
    if (kind && HEAVY_KINDS.has(kind) && dur < 2.6) planned.push(degrade())
    else if (isCard && kind === prev1 && kind === prev2) planned.push(degrade())
    else if (kind === "illustration" && ++illCount > maxIll) planned.push(degrade())
    else planned.push({ ...b, sceneKind: kind ?? "headline" })
  }
  beats = planned

  // The first beat is always a hook card: a high-contrast pattern interrupt with the opening claim.
  if (beats.length > 0 && beats[0]!.sceneKind !== "hook") {
    const b0 = beats[0]!
    const text = b0.statement?.text ?? shortStatement(b0.narration, 8)
    beats[0] = { ...b0, sceneKind: "hook", statement: { text, emphasis: b0.statement?.emphasis ?? pickEmphasis(text) }, illustration: undefined }
  }

  return { beats, usedFallback }
}

/** Compose the image prompt for one illustration beat. */
export function composeImagePrompt(style: string, cast: string[], scene: string): string {
  const castLine = cast.length ? ` Recurring characters and look: ${cast.join("; ")}.` : ""
  return `${style}${castLine} Scene: ${scene}`.replace(/\s+/g, " ").trim()
}

export function buildImagePrompts(beats: DirectedBeat[], style: string, cast: string[]): ImagePrompt[] {
  return beats
    .filter((b) => b.sceneKind === "illustration" && b.illustration)
    .map((b) => ({
      beatId: b.id,
      file: `beat-${String(b.id).padStart(2, "0")}.png`,
      scene: b.illustration!.prompt,
      prompt: composeImagePrompt(style, cast, b.illustration!.prompt),
    }))
}

export function renderPromptSheet(title: string, dir: string, prompts: ImagePrompt[]): string {
  const sheets: string[] = []
  for (let i = 0; i < prompts.length; i += 4) {
    const group = prompts.slice(i, i + 4)
    const n = i / 4 + 1
    sheets.push(
      `### sheet-${String(n).padStart(2, "0")}.png  (beats ${group.map((p) => p.file.replace(/^beat-|\.png$/g, "")).join(", ")})`,
      "",
      `Create ONE widescreen 16:9 image that is a 2x2 grid of FOUR equal 16:9 panels with thin white gutters, reading order left-to-right then top-to-bottom. Same characters, same art style and palette in every panel. No text.`,
      `${style0(prompts)}`,
      ...group.map((p, k) => `Panel ${k + 1}: ${p.scene}`),
      "",
    )
  }
  return [
    `# Image prompts: ${title}`,
    "",
    `Save pictures into this folder (the pipeline picks them up automatically):`,
    `\`${dir}\``,
    "",
    "## Fastest: 2x2 sheets (about 4 requests instead of 16)",
    "Paste each sheet prompt below into ONE Gemini chat, then save the result with the sheet file name. The pipeline cuts each sheet into four pictures. If a panel looks bad, redo that sheet.",
    "",
    ...sheets,
    "## One picture at a time (best quality)",
    "Generate each in one chat so the characters stay consistent, and save with the exact file name. Any beat without a picture becomes a text card.",
    "",
    ...prompts.flatMap((p) => [`### ${p.file}`, "", p.prompt, ""]),
  ].join("\n")
}

/** The style line shared by every prompt (the part before " Scene: "). */
function style0(prompts: ImagePrompt[]): string {
  const first = prompts[0]?.prompt ?? ""
  const i = first.indexOf(" Scene: ")
  return i > 0 ? first.slice(0, i) : ""
}


/**
 * Ask the model for a beat plan (visual per 2-second beat + recurring cast). Shared by the main video and the Short.
 * Returns undefined raw beats when the model is unavailable, so callers fall back to the deterministic splitter.
 */
export async function askDirector(
  ctx: Pick<StageContext, "call" | "signal" | "log">,
  script: Pick<ScriptDoc, "title" | "beats">,
  maxIll: number,
): Promise<{ raw?: RawDirectedBeat[]; cast: string[] }> {
  const sectionsBlock = script.beats.map((b) => `[Section ${b.id}] ${b.narration}`).join("\n\n")
  const system = [
    "You are the director of a faceless explainer channel. You decide what the viewer SEES for every moment of the narration.",
    "Return ONLY a valid JSON object.",
    "",
    "PACING (critical): cut each section into short beats of about 4-8 spoken words (about 2 seconds). A new picture or card for every idea, like a fast explainer: the viewer should never look at the same frame for more than 3 seconds.",
    "OPENING: beat 1 MUST be kind \"hook\": the most striking 3-8 words of the opening line on a bold ink card, with 1-2 emphasis words. Use \"hook\" once more at the twist, nowhere else.",
    "Beat `text` fields must be consecutive pieces of the section's narration, copied exactly and in order, so that all beats of a section together equal the whole section.",
    "",
    "STATEMENTS: give most statement cards an `icon` (an Iconify name such as lucide:clock, lucide:globe, lucide:shield-alert, lucide:coins, lucide:users) that pictures the idea.",
    `ILLUSTRATION BUDGET: at most ${maxIll} illustrations in the whole video; spend them on the most visual moments (people, places, objects, events). Everything else is a card.`,
    "MIX: roughly half illustrations (drawn scenes that SHOW what is said) and half handwritten cards (statement, stat, flow, compare, pie, split, list, timeline, map, quote). Use cards for facts, numbers, comparisons, processes and places; use illustrations for scenes, people, objects and feelings.",
    "Never use the same kind three beats in a row. Open on an illustration or a statement. Use a card ONLY when the facts in the narration contain its data: never invent numbers, dates or places.",
    "Heavy cards (flow, list, pie, split, timeline, compare, map, quote) need at least 14 words of narration; otherwise use a statement.",
    "",
    "ILLUSTRATIONS: describe the scene concretely: who, where, doing what, what is in frame, camera distance. No style words (the art style is added later).",
    "CAST (critical for consistency): define 1-3 recurring characters in `cast`, each as \"Name: exact look\" naming the head shape, hair or no hair, glasses, build, and the exact clothing with colours, e.g. \"Mina: round bald head, tiny dot eyes, round black glasses, navy sweater, grey trousers\". Keep them simple and flat so an image model can repeat them. In every illustration prompt refer to characters by Name, draw at most two per picture, and never change their clothes. Scenes about objects, places or crowds may have no named character.",
    "ILLUSTRATION PROMPTS must be one or two plain sentences, positive wording only (say what IS there), with a clear single subject and a simple background. NEVER ask an illustration for a map, flag, chart, diagram, screen with text or any lettering: image models get these wrong. Use a map, compare, flow, stat or other card for those.",
    "",
    "KINDS:",
    VISUAL_KINDS_HELP,
  ].join("\n")
  const user = [
    `Title: ${script.title}`,
    "",
    sectionsBlock,
    "",
    'Return: { "cast": ["…"], "beats": [ { "section": 1, "text": "exact narration piece", "heading": "2-3 word label", "visual": { "kind": "…", … } } ] }',
  ].join("\n")

  let raw: RawDirectedBeat[] | undefined
  let cast: string[] = []
  try {
    const { data, response } = await ctx.call<LlmProvider, { data: unknown; response: { model: string } }>(
      "llm",
      (llm) =>
        completeJson(llm, {
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
          temperature: 0.6,
          maxTokens: 14_000,
          signal: ctx.signal,
        }),
    )
    const obj = (typeof data === "object" && data !== null ? data : {}) as Record<string, unknown>
    cast = Array.isArray(obj.cast) ? obj.cast.filter((c): c is string => typeof c === "string" && c.trim() !== "").map((c) => c.trim().slice(0, 220)).slice(0, 3) : []
    raw = (Array.isArray(obj.beats) ? obj.beats : [])
      .filter((b): b is Record<string, unknown> => typeof b === "object" && b !== null)
      .map((b) => ({
        section: Number(b.section),
        text: typeof b.text === "string" ? b.text : "",
        heading: typeof b.heading === "string" ? b.heading : undefined,
        visual: typeof b.visual === "object" && b.visual !== null ? (b.visual as Record<string, unknown>) : undefined,
      }))
    ctx.log(`model=${response.model} proposed ${raw.length} beat(s) across ${script.beats.length} section(s)`)
  } catch (err) {
    if (ctx.signal.aborted) throw err
    ctx.log(`director model unavailable (${err instanceof Error ? err.message.slice(0, 160) : String(err)}); using the deterministic splitter`)
  }

  return { raw, cast }
}

// ---------------------------------------------------------------------------------------------
// Stage
// ---------------------------------------------------------------------------------------------

const VISUAL_KINDS_HELP = [
  '- "illustration": a drawn picture of the scene. visual: { "kind": "illustration", "illustration": { "prompt": "what the picture shows, concrete and visual, no style words", "motion": "push|pull|pan-left|pan-right|rise" } }',
  '- "hook": bold opener / twist card. { "kind": "hook", "statement": { "text": "3-8 words", "emphasis": ["word"] } }',
  '- "statement": a short handwritten line (max 9 words) with 1-2 emphasis words and an icon. visual: { "kind": "statement", "statement": { "text": "…", "emphasis": ["word"], "icon": "lucide:clock" } }',
  '- "stat": one big number. { "kind": "stat", "stat": { "value": "2.6%", "label": "short label" } }',
  '- "flow": 2-5 step chain. { "kind": "flow", "flow": { "title": "…", "steps": [{ "label": "Grain" }, { "label": "Mice" }] } }',
  '- "compare": 2-4 bars. { "kind": "compare", "bars": [{ "label": "A", "value": 40, "displayValue": "40%", "highlight": true }] }',
  '- "pie": { "kind": "pie", "pie": { "title": "…", "slices": [{ "label": "A", "value": 70 }] } }',
  '- "split": two sides, X vs Y. { "kind": "split", "split": { "left": { "title": "Fraud?", "verdict": "no" }, "right": { "title": "Symbolic?", "note": "…", "verdict": "yes" } } }',
  '- "list": 2-5 items. { "kind": "list", "list": { "title": "…", "items": ["…"] } }',
  '- "timeline": 3-5 dated steps. { "kind": "timeline", "timeline": [{ "time": "1931", "label": "…" }] }',
  '- "map": flat labelled map. { "kind": "map", "map": { "title": "…", "highlight": ["Egypt"], "pins": [{ "label": "Cairo", "lon": 31.2, "lat": 30.0 }], "route": { "from": [lon, lat], "to": [lon, lat], "label": "…" } } }',
  '- "quote": a real short quote from the facts. { "kind": "quote", "quote": { "text": "…", "attribution": "…" } }',
  '- "photo": a REAL photo (Wikimedia Commons) for a real place/object/person. { "kind": "photo", "photoQuery": "2-5 word search" }',
].join("\n")

function maxIllustrations(): number {
  return Number(process.env.MAX_ILLUSTRATIONS) > 0 ? Number(process.env.MAX_ILLUSTRATIONS) : 14
}

/** Times the planned beats against the voice, writes the image prompt sheet and saves beats.json. */
async function writeBeatsDoc(
  ctx: StageContext,
  script: ScriptDoc,
  voice: VoiceManifest,
  raw: RawDirectedBeat[] | undefined,
  cast: string[],
  source: "llm" | "claude",
): Promise<void> {
  const style = (process.env.ILLUSTRATION_STYLE ?? "").trim() || DEFAULT_ILLUSTRATION_STYLE
  const maxIll = maxIllustrations()
  const { beats, usedFallback } = buildDirectedBeats({ script, voice, raw, maxIllustrations: maxIll })
  if (beats.length < 1) throw new StageError("director produced no beats", true)

  const imagePrompts = buildImagePrompts(beats, style, cast)
  const isRealRun = voice.mainDurationSec >= 20 && ctx.episode.params.skipAssets !== true
  let imagesDir: string | undefined
  if (isRealRun && imagePrompts.length > 0) {
    const root = resolve((typeof ctx.episode.params.imagesDir === "string" && ctx.episode.params.imagesDir.trim()) || (process.env.IMAGES_DIR ?? "").trim() || "./images")
    imagesDir = join(root, `episode-${ctx.episode.id}`)
    await mkdir(imagesDir, { recursive: true })
    await writeFile(join(imagesDir, "PROMPTS.md"), renderPromptSheet(script.title, imagesDir, imagePrompts), "utf8")
  }

  const kinds = new Map<string, number>()
  for (const b of beats) kinds.set(b.sceneKind ?? "headline", (kinds.get(b.sceneKind ?? "headline") ?? 0) + 1)
  const avg = (beats.at(-1)!.endSec - beats[0]!.startSec) / beats.length
  ctx.log(
    `${beats.length} beats (avg ${avg.toFixed(1)}s): ${[...kinds].map(([k, n]) => `${k}x${n}`).join(", ")}${usedFallback ? " [some sections used the deterministic splitter]" : ""}${imagesDir ? `; ${imagePrompts.length} image prompts -> ${imagesDir}\\PROMPTS.md` : ""}`,
  )

  const director: BeatsDoc["director"] = usedFallback || !raw ? "fallback" : source
  const doc: BeatsDoc = { title: script.title, cast, imageStyle: style, beats, imagePrompts, imagesDir, director }
  await ctx.writeJson("beats.json", doc)
}

/** Claude's visual plan: the same shape the director model returns ({ cast, beats: [{ section, text, heading, visual }] }). */
export function parseVisualPlan(data: unknown): { cast: string[]; beats: RawDirectedBeat[] } {
  const obj = (typeof data === "object" && data !== null && !Array.isArray(data) ? data : {}) as Record<string, unknown>
  const cast = Array.isArray(obj.cast) ? obj.cast.filter((c): c is string => typeof c === "string" && c.trim() !== "").map((c) => c.trim()) : []
  const beats = (Array.isArray(obj.beats) ? obj.beats : [])
    .filter((b): b is Record<string, unknown> => typeof b === "object" && b !== null)
    .map((b) => ({
      section: Number(b.section),
      text: typeof b.text === "string" ? b.text : "",
      heading: typeof b.heading === "string" ? b.heading : undefined,
      visual: typeof b.visual === "object" && b.visual !== null ? (b.visual as Record<string, unknown>) : undefined,
    }))
  return { cast, beats }
}

const plainWords = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]+/g, " ").split(/\s+/).filter(Boolean).join(" ")

/**
 * Checks a hand-written visual plan strictly (the director model gets a lenient fallback; a plan written on
 * purpose should be exact): every section covered, beat texts that join up to the section's narration word for
 * word, and every visual of a known kind with the data that kind needs. Returns problems, empty if fine.
 */
export function checkVisualPlan(script: Pick<ScriptDoc, "beats">, beats: RawDirectedBeat[]): string[] {
  const problems: string[] = []
  const ids = new Set(script.beats.map((b) => b.id))
  for (const b of beats) if (!ids.has(b.section)) problems.push(`beat "${b.text.slice(0, 40)}" names section ${b.section}, which does not exist`)
  for (const sec of script.beats) {
    const mine = beats.filter((b) => b.section === sec.id)
    if (mine.length === 0) {
      problems.push(`section ${sec.id} has no beats`)
      continue
    }
    if (plainWords(mine.map((b) => b.text).join(" ")) !== plainWords(sec.narration)) {
      problems.push(`section ${sec.id}: beat texts do not join up to the narration word for word`)
    }
    mine.forEach((b, k) => {
      const kind = b.visual?.kind ?? b.visual?.sceneKind
      if (typeof kind !== "string") {
        problems.push(`section ${sec.id} beat ${k + 1}: visual.kind is missing`)
        return
      }
      const parsed = parseBeatVisualFields({ ...b.visual, sceneKind: kind })
      if (parsed.sceneKind !== kind) problems.push(`section ${sec.id} beat ${k + 1}: "${kind}" is unknown or missing its data`)
    })
  }
  return problems
}

export const directorModule: FactoryModule = {
  name: "director",
  stages: [
    {
      name: "beats",
      description:
        "Cuts each narration section into 2-3 second visual beats (illustrations and handwritten cards), timed from the voice's word timestamps, and writes the image prompt sheet.",
      needs: ["script.json", "voice.json"],
      produces: ["beats.json"],
      defaults: { maxAttempts: 2, timeoutMs: 240_000 },
      async run(ctx) {
        const script = await ctx.readJson<ScriptDoc>("script.json")
        const voice = await ctx.readJson<VoiceManifest>("voice.json")
        const { raw, cast } = await askDirector(ctx, script, maxIllustrations())
        await writeBeatsDoc(ctx, script, voice, raw, cast, "llm")
      },
    },
    {
      name: "beats.plan",
      description:
        "Uses the visual plan Claude wrote in studio/episode-<id>/visual-plan.json (what is shown for every ~2 s beat) instead of asking the director model, timed from the voice's word timestamps.",
      needs: ["script.json", "voice.json"],
      produces: ["beats.json"],
      defaults: { maxAttempts: 1, timeoutMs: 60_000 },
      async run(ctx) {
        const script = await ctx.readJson<ScriptDoc>("script.json")
        const voice = await ctx.readJson<VoiceManifest>("voice.json")
        const path = join(studioDir(ctx.episode.id), "visual-plan.json")
        let data: unknown
        try {
          data = JSON.parse(await readFile(path, "utf8"))
        } catch (err) {
          throw new StageError(`no usable visual plan at ${path} (${err instanceof Error ? err.message : String(err)}): ask Claude to write it, then rerun this step`, false)
        }
        const plan = parseVisualPlan(data)
        const problems = checkVisualPlan(script, plan.beats)
        if (problems.length) throw new StageError(`visual plan needs fixing, then rerun this step: ${problems.join("; ")}`, false)
        await writeBeatsDoc(ctx, script, voice, plan.beats, plan.cast, "claude")
      },
    },
  ],
}
