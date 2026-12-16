import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import { completeJson, type LlmProvider } from "../llm/index.js"
import { loadEpisodeHistory, mostSimilar, outputRoot } from "../history/index.js"
import type { ResearchBrief } from "../research/index.js"
import type { TopicSpec } from "../topics/index.js"

export type BeatSceneKind =
  | "3d-model"
  | "3d-map"
  | "d3-telemetry"
  | "chapter-card"
  | "3d-schematic"
  | "stat"
  | "compare"
  | "timeline"
  | "photo"
  | "quote"
  | "headline"
  | "statement"
  | "flow"
  | "pie"
  | "split"
  | "list"
  | "map"
  | "illustration"
  | "cta"
  | "hook"

export interface BeatStat {
  /** Display value, e.g. "$375M", "36.5 s", "1912", "78%". */
  value: string
  label: string
}
export interface BeatBar {
  label: string
  value: number
  displayValue?: string
  highlight?: boolean
}
export interface BeatTimelineItem {
  time: string
  label: string
}
export interface BeatChart {
  title?: string
  unit?: string
  threshold?: number
  thresholdLabel?: string
  data: { label: string; value: number }[]
}
export interface BeatQuote {
  text: string
  attribution: string
}
export interface BeatStatement {
  text: string
  /** Words to colour and underline. */
  emphasis?: string[]
  icon?: string
}
export interface BeatFlow {
  title?: string
  steps: { label: string; icon?: string }[]
}
export interface BeatPie {
  title?: string
  slices: { label: string; value: number }[]
}
export interface BeatSplitSide {
  title: string
  note?: string
  verdict?: "yes" | "no"
}
export interface BeatSplit {
  left: BeatSplitSide
  right: BeatSplitSide
}
export interface BeatList {
  title?: string
  items: string[]
}
export interface BeatFlatMap {
  title?: string
  /** Country names to fill (matched against Natural Earth names, e.g. "Egypt", "United States of America"). */
  highlight?: string[]
  pins?: { label: string; lon: number; lat: number }[]
  route?: { from: [number, number]; to: [number, number]; label?: string }
}
export interface BeatIllustration {
  /** What the generated or supplied illustration should show (scene description, no style words). */
  prompt: string
  motion?: "push" | "pull" | "pan-left" | "pan-right" | "rise"
  caption?: string
}
export type BeatFoleyCue = "whoosh" | "impact" | "chime" | "riser" | "mapPing" | "click"

export interface BeatMapCoords {
  from: [number, number]
  to?: [number, number]
  fromLabel?: string
  toLabel?: string
  zoomFrom?: number
  zoomTo?: number
}

export interface ScriptBeat {
  id: number
  act?: string
  sceneKind?: BeatSceneKind
  heading: string
  narration: string
  visualCue: string
  /** Who speaks this section: a name from the script's `voices` map (a character). Absent = the narrator. */
  speaker?: string
  /** How the line is acted ("breathless, pleading"): sent to ElevenLabs v3 as an audio tag, never spoken or captioned. */
  delivery?: string
  /** Optional 1-3 word 3D model query for Sketchfab / Poly Pizza (e.g. "cargo ship", "suspension bridge", "satellite"). */
  model3dQuery?: string
  /** Optional real-world `[longitude, latitude]` coordinates for `<MapFlyover3D>`. */
  mapCoords?: BeatMapCoords
  /** Optional Iconify icon names (`prefix:name`, e.g. `mdi:submarine`, `lucide:cpu`, `carbon:network-4`). */
  iconifyIcons?: string[]
  /** Optional spatial foley SFX cue triggered when this beat enters. */
  foley?: BeatFoleyCue
  /** `stat` scenes: one big animated number. */
  stat?: BeatStat
  /** `compare` scenes: 2-4 bars drawn to scale. */
  bars?: BeatBar[]
  /** `timeline` scenes: 3-5 dated steps. */
  timeline?: BeatTimelineItem[]
  /** `d3-telemetry` scenes: 3-8 real data points. */
  chart?: BeatChart
  /** `photo` scenes: 2-5 word Wikimedia Commons search for a REAL photo/document/diagram. */
  photoQuery?: string
  /** `quote` scenes: a short, real, attributable quote from the research. */
  quote?: BeatQuote
  /** Paper-look cards. */
  statement?: BeatStatement
  flow?: BeatFlow
  pie?: BeatPie
  split?: BeatSplit
  list?: BeatList
  map?: BeatFlatMap
  illustration?: BeatIllustration
  estimatedSec: number
}

export interface ShortScript {
  title: string
  narration: string
  visualCue: string
  estimatedDurationSec: number
  /** Why this Short needs a length outside 20-40 s (shorts.md Rule 5); lets the kit accept 25-300 words. */
  lengthReason?: string
  /** Who speaks the Short (a name in `voices`); needed when there is no narrator voice. */
  speaker?: string
}

export interface ScriptDoc {
  title: string
  structure: TopicSpec["structure"]
  visualStyle: string
  musicMood: string
  beats: ScriptBeat[]
  fullNarration: string
  wordCount: number
  estimatedDurationSec: number
  shortScript: ShortScript
  description: string
  /** Character name -> ElevenLabs voice id, for sections with a `speaker` (the narrator's voice is ELEVENLABS_VOICE_ID). */
  voices?: Record<string, string>
}

/** Average documentary narration pace (~145 words per minute including beat pauses). */
/** Spoken pace of the default voice at speed 1.0 (about 150 words per minute including short breaths). */
const WORDS_PER_SEC = 2.5

export function countWords(text: string): number {
  const m = text.trim().match(/\S+/g)
  return m ? m.length : 0
}

function nonEmpty(obj: Record<string, unknown>, key: string): string {
  const v = obj[key]
  if (typeof v !== "string" || v.trim() === "") throw new StageError(`script output missing "${key}"`, true)
  return v.trim()
}

function parseLngLat(v: unknown): [number, number] | null {
  if (!Array.isArray(v) || v.length < 2) return null
  const lng = Number(v[0])
  const lat = Number(v[1])
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null
  if (Math.abs(lng) > 180 || Math.abs(lat) > 90) return null
  return [Number(lng.toFixed(4)), Number(lat.toFixed(4))]
}

const VALID_SCENE_KINDS = new Set<BeatSceneKind>([
  "3d-model",
  "3d-map",
  "d3-telemetry",
  "chapter-card",
  "3d-schematic",
  "stat",
  "compare",
  "timeline",
  "photo",
  "quote",
  "headline",
  "statement",
  "flow",
  "pie",
  "split",
  "list",
  "map",
  "illustration",
  "cta",
  "hook",
])

function str(v: unknown, max = 120): string | undefined {
  return typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined
}

function parseBeatStat(v: unknown): BeatStat | undefined {
  if (typeof v !== "object" || v === null) return undefined
  const o = v as Record<string, unknown>
  const value = str(o.value, 24)
  const label = str(o.label, 60)
  return value && label ? { value, label } : undefined
}

function parseBeatBars(v: unknown): BeatBar[] | undefined {
  if (!Array.isArray(v)) return undefined
  const bars = v
    .filter((b): b is Record<string, unknown> => typeof b === "object" && b !== null)
    .map((b) => ({
      label: str(b.label, 28) ?? "",
      value: Number(b.value),
      displayValue: str(b.displayValue, 16),
      highlight: b.highlight === true,
    }))
    .filter((b) => b.label !== "" && Number.isFinite(b.value) && b.value > 0)
    .slice(0, 4)
  return bars.length >= 2 ? bars : undefined
}

function parseBeatTimeline(v: unknown): BeatTimelineItem[] | undefined {
  if (!Array.isArray(v)) return undefined
  const items = v
    .filter((m): m is Record<string, unknown> => typeof m === "object" && m !== null)
    .map((m) => ({ time: str(m.time, 16) ?? "", label: str(m.label, 48) ?? "" }))
    .filter((m) => m.time !== "" && m.label !== "")
    .slice(0, 5)
  return items.length >= 3 ? items : undefined
}

function parseBeatChart(v: unknown): BeatChart | undefined {
  if (typeof v !== "object" || v === null) return undefined
  const o = v as Record<string, unknown>
  if (!Array.isArray(o.data)) return undefined
  const data = o.data
    .filter((d): d is Record<string, unknown> => typeof d === "object" && d !== null)
    .map((d) => ({ label: str(d.label, 12) ?? "", value: Number(d.value) }))
    .filter((d) => d.label !== "" && Number.isFinite(d.value))
    .slice(0, 8)
  if (data.length < 3) return undefined
  const threshold = Number(o.threshold)
  return {
    title: str(o.title, 48),
    unit: str(o.unit, 8),
    threshold: Number.isFinite(threshold) && o.threshold !== null && o.threshold !== undefined ? threshold : undefined,
    thresholdLabel: str(o.thresholdLabel, 24),
    data,
  }
}

function parseBeatQuote(v: unknown): BeatQuote | undefined {
  if (typeof v !== "object" || v === null) return undefined
  const o = v as Record<string, unknown>
  const text = str(o.text, 160)
  const attribution = str(o.attribution, 60)
  return text && attribution ? { text, attribution } : undefined
}


function parseLonLat(v: unknown): [number, number] | undefined {
  if (!Array.isArray(v) || v.length < 2) return undefined
  const lon = Number(v[0])
  const lat = Number(v[1])
  return Number.isFinite(lon) && Number.isFinite(lat) && Math.abs(lon) <= 180 && Math.abs(lat) <= 90 ? [lon, lat] : undefined
}

function parseBeatStatement(v: unknown): BeatStatement | undefined {
  if (typeof v !== "object" || v === null) return undefined
  const o = v as Record<string, unknown>
  const text = str(o.text, 140)
  if (!text) return undefined
  const emphasis = Array.isArray(o.emphasis) ? o.emphasis.filter((e): e is string => typeof e === "string" && e.trim() !== "").map((e) => e.trim().slice(0, 24)).slice(0, 4) : undefined
  const icon = typeof o.icon === "string" && /^[a-z0-9-]+:[a-z0-9-]+$/i.test(o.icon.trim()) ? o.icon.trim().toLowerCase() : undefined
  return { text, emphasis: emphasis && emphasis.length ? emphasis : undefined, icon }
}

function parseBeatFlow(v: unknown): BeatFlow | undefined {
  if (typeof v !== "object" || v === null) return undefined
  const o = v as Record<string, unknown>
  if (!Array.isArray(o.steps)) return undefined
  const steps = o.steps
    .filter((x): x is Record<string, unknown> => typeof x === "object" && x !== null)
    .map((x) => ({
      label: str(x.label, 22) ?? "",
      icon: typeof x.icon === "string" && /^[a-z0-9-]+:[a-z0-9-]+$/i.test(x.icon.trim()) ? x.icon.trim().toLowerCase() : undefined,
    }))
    .filter((x) => x.label !== "")
    .slice(0, 5)
  return steps.length >= 2 ? { title: str(o.title, 48), steps } : undefined
}

function parseBeatPie(v: unknown): BeatPie | undefined {
  if (typeof v !== "object" || v === null) return undefined
  const o = v as Record<string, unknown>
  if (!Array.isArray(o.slices)) return undefined
  const slices = o.slices
    .filter((x): x is Record<string, unknown> => typeof x === "object" && x !== null)
    .map((x) => ({ label: str(x.label, 24) ?? "", value: Number(x.value) }))
    .filter((x) => x.label !== "" && Number.isFinite(x.value) && x.value > 0)
    .slice(0, 5)
  return slices.length >= 2 ? { title: str(o.title, 48), slices } : undefined
}

function parseSplitSide(v: unknown): BeatSplitSide | undefined {
  if (typeof v !== "object" || v === null) return undefined
  const o = v as Record<string, unknown>
  const title = str(o.title, 30)
  if (!title) return undefined
  return { title, note: str(o.note, 70), verdict: o.verdict === "yes" || o.verdict === "no" ? o.verdict : undefined }
}

function parseBeatSplit(v: unknown): BeatSplit | undefined {
  if (typeof v !== "object" || v === null) return undefined
  const o = v as Record<string, unknown>
  const left = parseSplitSide(o.left)
  const right = parseSplitSide(o.right)
  return left && right ? { left, right } : undefined
}

function parseBeatList(v: unknown): BeatList | undefined {
  if (typeof v !== "object" || v === null) return undefined
  const o = v as Record<string, unknown>
  if (!Array.isArray(o.items)) return undefined
  const items = o.items.filter((x): x is string => typeof x === "string" && x.trim() !== "").map((x) => x.trim().slice(0, 40)).slice(0, 5)
  return items.length >= 2 ? { title: str(o.title, 48), items } : undefined
}

function parseBeatFlatMap(v: unknown): BeatFlatMap | undefined {
  if (typeof v !== "object" || v === null) return undefined
  const o = v as Record<string, unknown>
  const highlight = Array.isArray(o.highlight) ? o.highlight.filter((x): x is string => typeof x === "string" && x.trim() !== "").map((x) => x.trim()).slice(0, 6) : undefined
  const pins = Array.isArray(o.pins)
    ? o.pins
        .filter((x): x is Record<string, unknown> => typeof x === "object" && x !== null)
        .map((x) => ({ label: str(x.label, 22) ?? "", lon: Number(x.lon), lat: Number(x.lat) }))
        .filter((x) => x.label !== "" && Number.isFinite(x.lon) && Number.isFinite(x.lat) && Math.abs(x.lon) <= 180 && Math.abs(x.lat) <= 90)
        .slice(0, 4)
    : undefined
  let route: BeatFlatMap["route"]
  if (typeof o.route === "object" && o.route !== null) {
    const r = o.route as Record<string, unknown>
    const from = parseLonLat(r.from)
    const to = parseLonLat(r.to)
    if (from && to) route = { from, to, label: str(r.label, 30) }
  }
  if (!(highlight && highlight.length) && !(pins && pins.length) && !route) return undefined
  return { title: str(o.title, 48), highlight: highlight?.length ? highlight : undefined, pins: pins?.length ? pins : undefined, route }
}

function parseBeatIllustration(v: unknown): BeatIllustration | undefined {
  if (typeof v !== "object" || v === null) return undefined
  const o = v as Record<string, unknown>
  const prompt = str(o.prompt, 400)
  if (!prompt) return undefined
  const motion = ["push", "pull", "pan-left", "pan-right", "rise"].includes(String(o.motion)) ? (o.motion as BeatIllustration["motion"]) : undefined
  return { prompt, motion, caption: str(o.caption, 60) }
}

/**
 * A scene kind is only kept when the data it needs is actually present; otherwise the beat degrades to a
 * plain `headline` scene so the renderer never has to invent content.
 */
function resolveSceneKind(
  kind: BeatSceneKind | undefined,
  b: Pick<
    ScriptBeat,
    "stat" | "bars" | "timeline" | "chart" | "photoQuery" | "quote" | "mapCoords" | "model3dQuery" | "statement" | "flow" | "pie" | "split" | "list" | "map" | "illustration"
  >,
): BeatSceneKind | undefined {
  switch (kind) {
    case "stat":
      return b.stat ? kind : "headline"
    case "compare":
      return b.bars ? kind : "headline"
    case "timeline":
      return b.timeline ? kind : "headline"
    case "d3-telemetry":
      return b.chart ? kind : "headline"
    case "photo":
      return b.photoQuery ? kind : "headline"
    case "quote":
      return b.quote ? kind : "headline"
    case "3d-map":
      return b.mapCoords ? kind : "headline"
    case "statement":
    case "hook":
      return b.statement ? kind : "headline"
    case "flow":
      return b.flow ? kind : "headline"
    case "pie":
      return b.pie ? kind : "headline"
    case "split":
      return b.split ? kind : "headline"
    case "list":
      return b.list ? kind : "headline"
    case "map":
      return b.map ? kind : "headline"
    case "illustration":
      return b.illustration ? kind : "headline"
    default:
      return kind
  }
}

/** Phrases that make narration read as machine-written. Also enforced again in QC. */
export const SLOP_PHRASES = [
  "in this video we will explore",
  "welcome back to our channel",
  "smash that subscribe",
  "hit the bell icon",
  "like and subscribe",
  "buckle up",
  "let's dive",
  "let us dive",
  "dive right in",
  "without further ado",
  "imagine a world",
  "in today's world",
  "in today's fast-paced",
  "game-changer",
  "game changer",
  "delve",
  "tapestry",
  "ever-evolving",
  "ever evolving",
  "in the realm of",
  "a testament to",
  "it's important to note",
  "it is important to note",
  "here's the thing",
  "here's the catch",
  "you won't believe",
  "revolutionize",
  "unleash",
  "in conclusion",
  "at the end of the day",
  "stay tuned",
  "here's the kicker",
  "here's where it gets",
  "might surprise you",
  "will surprise you",
  "what if i told you",
  "little did",
  "let that sink in",
  "the rest is history",
  "believe it or not",
  "mind-blowing",
  "mind blowing",
]

/** Returns the slop phrases present in `text` (case-insensitive, curly apostrophes normalised). */
export function findSlopPhrases(text: string): string[] {
  const lower = text.toLowerCase().replace(/[\u2018\u2019]/g, "'")
  return SLOP_PHRASES.filter((p) => lower.includes(p))
}

const STOP = new Set(
  "the a an and or but so of to in on at for with from by is are was were be been it its that this these those as not no you your we our they their he she his her i me my there then than when what which who how why if into out up down over under again more most just also very can will would could should have has had do does did about because while after before between through".split(" "),
)

/**
 * Repetition that makes narration feel machine-written: repeated 4-word phrases, identifiers (IP addresses,
 * versions) said more than once, and a content word used over and over. Returns human-readable findings.
 */
export function findRepetitions(text: string): string[] {
  const words = text.toLowerCase().replace(/[\u2018\u2019]/g, "'").match(/[a-z0-9][a-z0-9'.-]*[a-z0-9]|[a-z0-9]/g) ?? []
  const findings: string[] = []
  const grams = new Map<string, number>()
  for (let i = 0; i + 4 <= words.length; i++) {
    const g = words.slice(i, i + 4)
    if (g.every((w) => STOP.has(w))) continue
    const key = g.join(" ")
    grams.set(key, (grams.get(key) ?? 0) + 1)
  }
  // Long stories (8-10 minutes) may echo a phrase once on purpose; limits grow with length.
  const long = words.length > 600
  for (const [g, n] of grams) if (n >= (long ? 3 : 2)) findings.push(`the phrase "${g}" appears ${n} times`)

  const ids = new Map<string, number>()
  for (const w of words) if (/\d/.test(w) && /[.-]/.test(w) && w.length >= 5) ids.set(w, (ids.get(w) ?? 0) + 1)
  for (const [w, n] of ids) if (n > 1) findings.push(`"${w}" is said ${n} times: say it once, then use a short nickname`)

  const freq = new Map<string, number>()
  for (const w of words) if (w.length >= 6 && !STOP.has(w)) freq.set(w, (freq.get(w) ?? 0) + 1)
  // A name (always capitalised, e.g. the story's character) is not overuse.
  const caps = new Map<string, number>()
  for (const m of text.matchAll(/\b[A-Z][a-z]{5,}\b/g)) caps.set(m[0].toLowerCase(), (caps.get(m[0].toLowerCase()) ?? 0) + 1)
  const maxUses = Math.max(5, Math.round(words.length / 150))
  for (const [w, n] of freq) if (n >= maxUses && caps.get(w) !== n) findings.push(`the word "${w}" is used ${n} times: vary it or cut some`)
  return findings.slice(0, 8)
}
const VALID_FOLEY = new Set<BeatFoleyCue>(["whoosh", "impact", "chime", "riser", "mapPing", "click"])

/** Visual data of one beat (everything except id/narration/timing). Shared by the script stage and the director. */
export type BeatVisualFields = Omit<ScriptBeat, "id" | "heading" | "narration" | "visualCue" | "estimatedSec" | "act">

/** Reads a model-written beat object into validated visual fields; the scene kind degrades to `headline` when its data is missing. */
export function parseBeatVisualFields(b: Record<string, unknown>): BeatVisualFields {
  const sceneKind: BeatSceneKind | undefined =
    typeof b.sceneKind === "string" && VALID_SCENE_KINDS.has(b.sceneKind as BeatSceneKind)
      ? (b.sceneKind as BeatSceneKind)
      : undefined
  const model3dQuery =
    typeof b.model3dQuery === "string" && b.model3dQuery.trim() ? b.model3dQuery.trim().slice(0, 40) : undefined

  let mapCoords: BeatMapCoords | undefined
  if (typeof b.mapCoords === "object" && b.mapCoords !== null) {
    const mc = b.mapCoords as Record<string, unknown>
    const from = parseLngLat(mc.from)
    if (from) {
      const to = parseLngLat(mc.to) ?? undefined
      mapCoords = {
        from,
        to,
        fromLabel: typeof mc.fromLabel === "string" && mc.fromLabel.trim() ? mc.fromLabel.trim() : undefined,
        toLabel: typeof mc.toLabel === "string" && mc.toLabel.trim() ? mc.toLabel.trim() : undefined,
        zoomFrom: Number.isFinite(Number(mc.zoomFrom)) ? Number(mc.zoomFrom) : undefined,
        zoomTo: Number.isFinite(Number(mc.zoomTo)) ? Number(mc.zoomTo) : undefined,
      }
    }
  }

  const iconifyIcons = Array.isArray(b.iconifyIcons)
    ? b.iconifyIcons
        .filter((x): x is string => typeof x === "string" && /^[a-z0-9-]+:[a-z0-9-]+$/i.test(x.trim()))
        .map((x) => x.trim().toLowerCase())
        .slice(0, 4)
    : undefined

  const foley =
    typeof b.foley === "string" && VALID_FOLEY.has(b.foley as BeatFoleyCue) ? (b.foley as BeatFoleyCue) : undefined

  const stat = parseBeatStat(b.stat)
  const bars = parseBeatBars(b.bars)
  const timeline = parseBeatTimeline(b.timeline)
  const chart = parseBeatChart(b.chart)
  const photoQuery = str(b.photoQuery, 60)
  const quote = parseBeatQuote(b.quote)
  const statement = parseBeatStatement(b.statement)
  const flow = parseBeatFlow(b.flow)
  const pie = parseBeatPie(b.pie)
  const split = parseBeatSplit(b.split)
  const list = parseBeatList(b.list)
  const flatMap = parseBeatFlatMap(b.map)
  const illustration = parseBeatIllustration(b.illustration)
  const resolvedKind = resolveSceneKind(sceneKind, {
    stat, bars, timeline, chart, photoQuery, quote, mapCoords, model3dQuery,
    statement, flow, pie, split, list, map: flatMap, illustration,
  })

  return {
    sceneKind: resolvedKind,
    stat: resolvedKind === "stat" ? stat : undefined,
    bars: resolvedKind === "compare" ? bars : undefined,
    timeline: resolvedKind === "timeline" ? timeline : undefined,
    chart: resolvedKind === "d3-telemetry" ? chart : undefined,
    photoQuery: resolvedKind === "photo" ? photoQuery : undefined,
    quote: resolvedKind === "quote" ? quote : undefined,
    statement: resolvedKind === "statement" || resolvedKind === "cta" || resolvedKind === "hook" ? statement : undefined,
    flow: resolvedKind === "flow" ? flow : undefined,
    pie: resolvedKind === "pie" ? pie : undefined,
    split: resolvedKind === "split" ? split : undefined,
    list: resolvedKind === "list" ? list : undefined,
    map: resolvedKind === "map" ? flatMap : undefined,
    illustration: resolvedKind === "illustration" ? illustration : undefined,
    model3dQuery,
    mapCoords,
    iconifyIcons: iconifyIcons && iconifyIcons.length > 0 ? iconifyIcons : undefined,
    foley,
  }
}

export function parseScriptDoc(raw: unknown, topic: TopicSpec, research: ResearchBrief): ScriptDoc {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new StageError("script output must be a JSON object", true)
  }
  const obj = raw as Record<string, unknown>

  const rawBeats = Array.isArray(obj.beats) ? obj.beats : []
  const beats: ScriptBeat[] = rawBeats
    .filter((b): b is Record<string, unknown> => typeof b === "object" && b !== null)
    .map((b, i) => {
      const narration = typeof b.narration === "string" ? b.narration.trim() : ""
      const visualCue = typeof b.visualCue === "string" && b.visualCue.trim() ? b.visualCue.trim() : typeof b.heading === "string" ? b.heading.trim() : ""
      const heading = typeof b.heading === "string" && b.heading.trim() ? b.heading.trim() : `Beat ${i + 1}`
      const act = typeof b.act === "string" && b.act.trim() ? b.act.trim() : undefined
      const speaker = typeof b.speaker === "string" && b.speaker.trim() ? b.speaker.trim() : undefined
      const delivery = typeof b.delivery === "string" && b.delivery.trim() ? b.delivery.trim().replace(/[[\]]/g, "") : undefined
      const visual = parseBeatVisualFields(b)

      const words = countWords(narration)
      return {
        id: i + 1,
        act,
        heading,
        narration,
        visualCue,
        ...(speaker ? { speaker } : {}),
        ...(delivery ? { delivery } : {}),
        ...visual,
        estimatedSec: Math.max(4, Math.round(words / WORDS_PER_SEC)),
      }
    })
    .filter((b) => b.narration !== "")

  if (beats.length < 3) {
    throw new StageError("script output must contain at least 3 sections with narration", true)
  }

  const rawShort = typeof obj.shortScript === "object" && obj.shortScript !== null ? (obj.shortScript as Record<string, unknown>) : null
  if (!rawShort) throw new StageError('script output missing "shortScript"', true)
  const shortNarration = nonEmpty(rawShort, "narration")
  const shortScript: ShortScript = {
    title: nonEmpty(rawShort, "title"),
    narration: shortNarration,
    visualCue: nonEmpty(rawShort, "visualCue"),
    estimatedDurationSec: Math.max(15, Math.round(countWords(shortNarration) / WORDS_PER_SEC)),
    ...(typeof rawShort.lengthReason === "string" && rawShort.lengthReason.trim() ? { lengthReason: rawShort.lengthReason.trim() } : {}),
    ...(typeof rawShort.speaker === "string" && rawShort.speaker.trim() ? { speaker: rawShort.speaker.trim() } : {}),
  }

  const fullNarration = beats.map((b) => b.narration).join("\n\n")
  const wordCount = countWords(fullNarration)
  const estimatedDurationSec = Math.round(wordCount / WORDS_PER_SEC)

  const voices = obj.voices && typeof obj.voices === "object" && !Array.isArray(obj.voices)
    ? Object.fromEntries(Object.entries(obj.voices as Record<string, unknown>).filter((e): e is [string, string] => typeof e[1] === "string" && e[1].trim() !== "").map(([k, v]) => [k.trim(), v.trim()]))
    : undefined
  const baseDescription = nonEmpty(obj, "description")
  const sourceLines = research.sources.map((s) => `- ${s.title}: ${s.url}`).join("\n")
  const description = sourceLines ? `${baseDescription}\n\nSources:\n${sourceLines}` : baseDescription

  return {
    title: nonEmpty(obj, "title"),
    structure: topic.structure,
    visualStyle: topic.visualStyle,
    musicMood: topic.musicMood,
    beats,
    fullNarration,
    wordCount,
    estimatedDurationSec,
    shortScript,
    description,
    ...(voices ? { voices } : {}),
  }
}

export const scriptModule: FactoryModule = {
  name: "script",
  stages: [
    {
      name: "script",
      description:
        "Writes a conversational, first-person explainer as 6-10 narration sections (the director stage later cuts them into 2-3 s visual beats), then lints it for machine-sounding phrases.",
      needs: ["topic.json", "research.json"],
      produces: ["script.json", "narration.txt"],
      defaults: { maxAttempts: 3, timeoutMs: 180_000 },
      async run(ctx) {
        const topic = await ctx.readJson<TopicSpec>("topic.json")
        const research = await ctx.readJson<ResearchBrief>("research.json")

        const targetWords = Math.round(topic.targetDurationSec * WORDS_PER_SEC)
        const minWords = Math.max(200, Math.round(targetWords * 0.9))
        const maxWords = Math.min(520, Math.round(targetWords * 1.08))
        const minSections = Math.max(6, Math.round(topic.targetDurationSec / 24))
        const maxSections = Math.min(11, minSections + 3)

        const factsBlock = research.keyFacts.map((f, i) => `${i + 1}. ${f.fact} (${f.sourceTitle})`).join("\n")

        const system = [
          "You write the narration for a small, trusted explainer channel. The narrator is ONE curious, honest person talking to a friend. Not a press release, not a lecture, not an AI.",
          "Return ONLY a valid JSON object matching the requested schema.",
          "",
          "VOICE (this matters most):",
          "- Write for the EAR, in the first person where natural (\"I\", \"you\", \"we\"). Contractions everywhere. Short sentences, with the occasional longer one. Read every line aloud in your head.",
          "- Open on a specific, surprising fact or moment (a number, a place, a date), never a greeting and never \"today we'll\".",
          "- Every section carries at least one concrete detail: a number, a name, a place, a date, a thing you could photograph.",
          "- Be honest. Say what is legend, what is disputed, what nobody knows. A line like \"but I have to be honest about this\" is what makes a narrator sound human.",
          "- Build a story: a question, a twist, then the real answer. Use turn markers sparingly and vary them (\"here's where it gets strange\", \"but that isn't the whole story\"). End on one concrete, forward-looking fact or a question for the viewer, not a moral and not a slogan.",
          "- Plain verbs. Cut adjectives like 'incredible', 'massive', 'revolutionary'. No rhetorical question stacks. At most one 'not just X, but Y'.",
          `- NEVER use stock phrases such as: ${SLOP_PHRASES.slice(0, 14).map((p) => `'${p}'`).join(", ")}, or similar. Never ask the viewer to subscribe in the narration.`,
          "",
          "HOOK AND RETENTION (this decides whether anyone watches past 10 seconds):",
          "- Sentence 1-2 is the HOOK, at most 28 words: a vivid, specific, slightly unbelievable true fact, or a high-stakes situation, that makes a stranger think 'wait, what?'. Then, in the next sentence, state the question this video will answer. No greeting, no 'in this video', no background yet.",
          "- Early (section 1 or 2) say why this matters to the viewer's own life in one line.",
          "- OPEN LOOPS: each section should end by raising the next question or a small cliffhanger (\"but that raises a stranger question\", \"and then the second problem showed up\"), then the next section answers it and opens another. Vary the wording of these bridges; never reuse one.",
          "- Plant a promise early (\"by the end you'll know exactly why\") and keep it. Include one twist: a moment where the obvious explanation turns out to be wrong.",
          "- Tell it through people and moments where possible: who did what, what went wrong, what it cost. A concrete \"you\" scenario counts as a person.",
          "- Make every idea concrete: compare numbers to everyday things (\"about the weight of a school bus\"), name the place and the person, give the date.",
          "- JARGON: explain any technical term the first time with an everyday analogy in a few words, and use at most three technical terms in the whole video. Prefer plain words.",
          "- NEVER REPEAT YOURSELF: say a name, number or identifier (an IP address, a version, a long title) in full only ONCE, then use a short nickname (\"that address\", \"the rule\"). Never state the same fact, date range or comparison twice. Do not reuse a sentence opening three times. If two sections cover the same ground, merge them.",
          "- Vary rhythm: mix very short punchy lines with longer ones. At most one list of three things. No filler transitions.",
          "- The ending answers the opening question in one clear sentence, then leaves one concrete thought or a real open question. No moral, no slogan.",
          "",
          "FACTS:",
          "- Use ONLY the verified facts in the research brief. Never invent statistics, dates, quotes or names. If you do not have a number, say it without one. Prefer the freshest, most human facts (the news that made this topic trend) over dry background.",
          "",
          "STRUCTURE:",
          `- Write ${minSections} to ${maxSections} narration sections. Each section is one flowing paragraph of 3-5 sentences (about 28-55 spoken words). A later step cuts every section into 2-3 second visual beats, so make each sentence carry one clear, showable idea.`,
          `- Total spoken length: ${minWords}-${maxWords} words (about ${topic.targetDurationSec} seconds). Never longer than ${topic.targetDurationSec + 20} seconds.`,
        ].join("\n")

        const userLines = [
          `Title idea: ${topic.title}`,
          `Subject: ${topic.subject}`,
          `Angle: ${topic.angle}`,
          topic.trend ? `Why it is trending now: "${topic.trend.title}" (${topic.trend.source})` : "",
          topic.hook ? `The hook claim to open with (rewrite it in your own words, keep it true): ${topic.hook}` : "",
          topic.stakes ? `Why the viewer should care: ${topic.stakes}` : "",
          `Narrative structure: ${topic.structure}`,
          `Music mood: ${topic.musicMood}`,
          "",
          `Research summary: ${research.summary}`,
          `Surprising detail: ${research.surprisingDetail}`,
          `Short angle: ${topic.shortAngle} (fact: ${research.shortFact})`,
          "",
          "Verified facts:",
          factsBlock,
          "",
          "Return a JSON object with these exact keys:",
          "{",
          '  "title": "final concise title that states the question or claim in plain words (under 68 chars)",',
          '  "beats": [',
          '    { "heading": "2-4 word section label", "narration": "28-55 spoken words, 3-5 sentences, flowing" }',
          "  ],",
          '  "shortScript": {',
          '    "title": "standalone Short title",',
          '    "narration": "65-110 spoken words making one complete point, same voice rules",',
          '    "visualCue": "one line of visual direction"',
          "  },",
          '  "description": "2-3 plain sentences for the YouTube description (sources appended automatically)"',
          "}",
        ].filter((l) => l !== "")

        // Pass 1 writes the script. Pass 2 is an editor that fixes the hook, jargon and repetition. Pass 3 only runs if
        // lint still finds machine-sounding phrases or repeated phrases.
        const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
          { role: "system", content: system },
          { role: "user", content: userLines.join("\n") },
        ]
        let doc: ScriptDoc | undefined
        let modelUsed = ""
        const history = await loadEpisodeHistory(outputRoot(ctx.episode.params), `episode-${ctx.episode.id}-`)
        const lintOf = (d: ScriptDoc) => {
          const sim = mostSimilar(d.fullNarration, history)
          const repeats = findRepetitions(d.fullNarration)
          // Episodes that read alike side by side are exactly what YouTube calls repetitive content.
          if (sim.score > 0.12) repeats.push(`this script is ${Math.round(sim.score * 100)}% similar to the earlier episode "${sim.title}": change the angle, structure, opening and wording`)
          return { slop: findSlopPhrases(`${d.fullNarration}\n${d.shortScript.narration}`), repeats }
        }
        for (let pass = 1; pass <= 3; pass++) {
          const { data, response } = await ctx.call<LlmProvider, { data: unknown; response: { model: string } }>(
            "llm",
            (llm) => completeJson(llm, { messages, temperature: pass === 1 ? 0.8 : 0.55, maxTokens: 8192, signal: ctx.signal }),
          )
          modelUsed = response.model
          const candidate = parseScriptDoc(data, topic, research)
          doc = candidate
          const lint = lintOf(candidate)
          const clean = lint.slop.length === 0 && lint.repeats.length === 0
          if (pass === 3 || (pass === 2 && clean)) break
          if (pass === 1) {
            ctx.log(`script draft: ${candidate.wordCount} words${lint.slop.length ? `, slop [${lint.slop.join(", ")}]` : ""}${lint.repeats.length ? `, repeats [${lint.repeats.slice(0, 3).join("; ")}]` : ""} -> editor pass`)
            messages.push(
              { role: "assistant", content: JSON.stringify(data) },
              {
                role: "user",
                content: [
                  "Now act as a tough script editor who reads for a viewer who is ready to click away. Rewrite the JSON, same schema and same facts, fixing every problem below. Return the full improved JSON.",
                  "1. HOOK: do the first two sentences make a stranger think 'wait, what?' and name the question? If not, rewrite them around the single most surprising true fact.",
                  "2. STORY: does each section end with a different open loop that the next section pays off? Is there a real twist? Cut anything that is just background.",
                  "3. JARGON: replace technical terms with plain words or a quick analogy; at most three technical terms overall.",
                  "4. REPETITION: remove any repeated phrase, repeated fact, repeated date range, and any identifier said more than once.",
                  "5. VOICE: read it aloud. Cut anything that sounds like a textbook or an AI. Use contractions, concrete nouns and varied sentence length.",
                  lint.slop.length ? `Banned phrases found, remove them: ${lint.slop.join(", ")}.` : "",
                  lint.repeats.length ? `Repetition found, fix it: ${lint.repeats.join("; ")}.` : "",
                ]
                  .filter(Boolean)
                  .join("\n"),
              },
            )
          } else {
            ctx.log(`editor pass still has issues [${[...lint.slop, ...lint.repeats].slice(0, 4).join("; ")}] -> final fix`)
            messages.push(
              { role: "assistant", content: JSON.stringify(data) },
              { role: "user", content: `Fix only these problems and return the full JSON: ${[...lint.slop.map((p) => `remove the phrase "${p}"`), ...lint.repeats].join("; ")}.` },
            )
          }
        }
        if (!doc) throw new StageError("script generation produced no document", true)
        ctx.log(`model=${modelUsed} sections=${doc.beats.length} words=${doc.wordCount} est=${doc.estimatedDurationSec}s`)
        await ctx.writeJson("script.json", doc)
        await ctx.write("narration.txt", doc.fullNarration, "text/plain; charset=utf-8")
      },
    },
  ],
  pipelines: [
    {
      name: "draft",
      description: "Trends -> topic -> human approval -> Wikipedia research -> grounded script -> human approval.",
      steps: [
        { stage: "trends" },
        { stage: "topics" },
        { gate: "topic.review" },
        { stage: "research" },
        { stage: "script" },
        { gate: "script.review" },
      ],
    },
  ],
}
