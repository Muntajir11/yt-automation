import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import { completeJson, type LlmProvider } from "../llm/index.js"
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
  estimatedSec: number
}

export interface ShortScript {
  title: string
  narration: string
  visualCue: string
  estimatedDurationSec: number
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
}

/** Average documentary narration pace (~145 words per minute including beat pauses). */
const WORDS_PER_SEC = 2.35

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

/**
 * A scene kind is only kept when the data it needs is actually present; otherwise the beat degrades to a
 * plain `headline` scene so the renderer never has to invent content.
 */
function resolveSceneKind(
  kind: BeatSceneKind | undefined,
  b: Pick<ScriptBeat, "stat" | "bars" | "timeline" | "chart" | "photoQuery" | "quote" | "mapCoords" | "model3dQuery">,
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
]

/** Returns the slop phrases present in `text` (case-insensitive, curly apostrophes normalised). */
export function findSlopPhrases(text: string): string[] {
  const lower = text.toLowerCase().replace(/[\u2018\u2019]/g, "'")
  return SLOP_PHRASES.filter((p) => lower.includes(p))
}
const VALID_FOLEY = new Set<BeatFoleyCue>(["whoosh", "impact", "chime", "riser", "mapPing", "click"])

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
      const visualCue = typeof b.visualCue === "string" ? b.visualCue.trim() : ""
      const heading = typeof b.heading === "string" && b.heading.trim() ? b.heading.trim() : `Beat ${i + 1}`
      const act = typeof b.act === "string" && b.act.trim() ? b.act.trim() : undefined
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
      const resolvedKind = resolveSceneKind(sceneKind, { stat, bars, timeline, chart, photoQuery, quote, mapCoords, model3dQuery })

      const words = countWords(narration)
      return {
        id: i + 1,
        act,
        sceneKind: resolvedKind,
        stat: resolvedKind === "stat" ? stat : undefined,
        bars: resolvedKind === "compare" ? bars : undefined,
        timeline: resolvedKind === "timeline" ? timeline : undefined,
        chart: resolvedKind === "d3-telemetry" ? chart : undefined,
        photoQuery: resolvedKind === "photo" ? photoQuery : undefined,
        quote: resolvedKind === "quote" ? quote : undefined,
        heading,
        narration,
        visualCue,
        model3dQuery,
        mapCoords,
        iconifyIcons: iconifyIcons && iconifyIcons.length > 0 ? iconifyIcons : undefined,
        foley,
        estimatedSec: Math.max(4, Math.round(words / WORDS_PER_SEC)),
      }
    })
    .filter((b) => b.narration !== "" && b.visualCue !== "")

  if (beats.length < 3) {
    throw new StageError("script output must contain at least 3 beats with narration and visualCue", true)
  }

  const rawShort = typeof obj.shortScript === "object" && obj.shortScript !== null ? (obj.shortScript as Record<string, unknown>) : null
  if (!rawShort) throw new StageError('script output missing "shortScript"', true)
  const shortNarration = nonEmpty(rawShort, "narration")
  const shortScript: ShortScript = {
    title: nonEmpty(rawShort, "title"),
    narration: shortNarration,
    visualCue: nonEmpty(rawShort, "visualCue"),
    estimatedDurationSec: Math.max(15, Math.round(countWords(shortNarration) / WORDS_PER_SEC)),
  }

  const fullNarration = beats.map((b) => b.narration).join("\n\n")
  const wordCount = countWords(fullNarration)
  const estimatedDurationSec = Math.round(wordCount / WORDS_PER_SEC)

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
  }
}

export const scriptModule: FactoryModule = {
  name: "script",
  stages: [
    {
      name: "script",
      description: "Writes a conversational explainer script with per-beat visual data (real-photo queries, stats, bars, timelines, charts, map coords), then lints it for machine-sounding phrases.",
      needs: ["topic.json", "research.json"],
      produces: ["script.json", "narration.txt"],
      defaults: { maxAttempts: 3, timeoutMs: 180_000 },
      async run(ctx) {
        const topic = await ctx.readJson<TopicSpec>("topic.json")
        const research = await ctx.readJson<ResearchBrief>("research.json")

        const targetWords = Math.round(topic.targetDurationSec * WORDS_PER_SEC)
        const minWords = Math.max(220, Math.round(targetWords * 0.85))
        const maxWords = Math.min(1800, Math.round(targetWords * 1.15))

        // Target ~8-9 seconds per visual beat (e.g. 16-22 beats for 2.5-3 min; 50-60 beats for 9 min)
        const minBeats = Math.max(14, Math.round(topic.targetDurationSec / 10.5))
        const maxBeats = Math.min(64, Math.max(minBeats + 4, Math.round(topic.targetDurationSec / 7.5)))

        const factsBlock = research.keyFacts.map((f, i) => `${i + 1}. ${f.fact} (${f.sourceTitle})`).join("\n")

        const system = [
          "You write narration for a small explainer channel that sounds like one curious, well-read person talking to a friend, not like a press release and not like an AI.",
          "Return ONLY a valid JSON object matching the requested schema.",
          "",
          "VOICE (this matters most):",
          "- Write for the EAR. Contractions (it's, didn't, that's). Short sentences mixed with the occasional longer one. Read every line aloud in your head.",
          "- Open Beat 1 inside a specific moment or a surprising concrete fact (a date, a place, a number), never a generic hook or a greeting.",
          "- Every beat carries at least one concrete detail: a number, a name, a place, a date, a thing you could photograph.",
          "- Take a position where the facts support it. Say what is still unknown or disputed, plainly. Admitting uncertainty is what makes a narrator sound human.",
          "- Prefer plain verbs over abstractions. Cut adjectives like 'incredible', 'massive', 'revolutionary'. No rhetorical question stacks. No 'not just X, but Y' pattern more than once.",
          `- NEVER use stock phrases such as: ${SLOP_PHRASES.slice(0, 14).map((p) => `'${p}'`).join(", ")}, or similar. No calls to subscribe. Do not end with a moral or a slogan; end on the most concrete, forward-looking fact.`,
          "",
          "FACTS:",
          "- Use ONLY the verified facts in the research brief. Never invent statistics, dates, quotes or names. If a beat needs data you do not have, use a simpler scene kind.",
          "",
          "STRUCTURE:",
          "- Cold open on the news hook, then 2-3 short chapters that explain the mechanism/history, then what happens next. Use 1-2 `chapter-card` beats at most.",
          `- Break the script into ${minBeats} to ${maxBeats} tight beats (~14-24 words / 6-9 seconds each). Never exceed ${topic.targetDurationSec + 25} seconds of total narration.`,
          "",
          "VISUALS (pick the kind that SHOWS the sentence; vary them, never use the same kind three beats in a row; use real photos wherever one plausibly exists):",
          "  * `photo`: a REAL photo/document/diagram from Wikimedia Commons. Needs `photoQuery` (2-5 words naming the actual subject: a place, building, object, person, event). Best for the opening and for anything physical.",
          "  * `stat`: one big number. Needs `stat` {value, label}, both taken from the facts.",
          "  * `compare`: 2-4 bars drawn to scale. Needs `bars` [{label, value, displayValue}] using real figures with the same unit.",
          "  * `timeline`: 3-5 dated steps. Needs `timeline` [{time, label}].",
          "  * `d3-telemetry`: a line/area chart. Needs `chart` {title, unit, data:[{label,value}] (3-8 real points), optional threshold}.",
          "  * `3d-map`: a 3D map flyover of a real place. Needs `mapCoords` {from:[lng,lat], to?:[lng,lat], fromLabel, toLabel} (LONGITUDE FIRST).",
          "  * `3d-model`: a 3D object (needs `model3dQuery`, 1-2 noun words like 'cargo ship', 'satellite', 'server rack').",
          "  * `quote`: a short real quote from the research. Needs `quote` {text, attribution}. Only if the facts contain one.",
          "  * `chapter-card`: a minimal section title (`act` + `heading`).",
          "  * `headline`: big text card, the fallback when no data or image fits.",
        ].join("\n")

        const userLines = [
          `Title idea: ${topic.title}`,
          `Subject: ${topic.subject}`,
          `Angle: ${topic.angle}`,
          topic.trend ? `Why it is trending now: "${topic.trend.title}" (${topic.trend.source})` : "",
          `Narrative structure: ${topic.structure}`,
          `Visual mix: ${topic.visualStyle}`,
          `Music mood: ${topic.musicMood}`,
          `Target main script length: ${minWords}-${maxWords} spoken words across ${minBeats}-${maxBeats} beats (~${topic.targetDurationSec} seconds).`,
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
          "    {",
          '      "act": "COLD OPEN" | "PART 1" | "PART 2" | "PART 3",',
          '      "sceneKind": "photo" | "stat" | "compare" | "timeline" | "d3-telemetry" | "3d-map" | "3d-model" | "quote" | "chapter-card" | "headline",',
          '      "heading": "concise 2-4 word scene title",',
          '      "narration": "14-24 spoken words for this exact beat",',
          '      "visualCue": "one line on what the viewer sees and why it matches the words",',
          '      "photoQuery": "(photo only) 2-5 word Wikimedia Commons search",',
          '      "stat": { "value": "36.5 s", "label": "short label" } (stat only),',
          '      "bars": [{ "label": "A", "value": 40, "displayValue": "40 GW", "highlight": true }] (compare only),',
          '      "timeline": [{ "time": "1969", "label": "what happened" }] (timeline only),',
          '      "chart": { "title": "…", "unit": "%", "data": [{ "label": "2019", "value": 12 }] } (d3-telemetry only),',
          '      "mapCoords": { "from": [lng, lat], "to": [lng, lat], "fromLabel": "…", "toLabel": "…" } (3d-map only),',
          '      "model3dQuery": "(3d-model only) 1-2 word object",',
          '      "quote": { "text": "…", "attribution": "Name, role" } (quote only),',
          '      "iconifyIcons": ["lucide:cpu"] (optional, 1-2 valid prefix:name icons),',
          '      "foley": "whoosh" | "impact" | "chime" | "riser" | "mapPing" | "click" (optional, sparing)',
          "    }",
          "  ],",
          '  "shortScript": {',
          '    "title": "standalone Short title",',
          '    "narration": "65-110 spoken words making one complete point, same human voice rules",',
          '    "visualCue": "visual direction for the Short"',
          "  },",
          '  "description": "2-3 plain sentences for the YouTube description (sources appended automatically)"',
          "}",
        ].filter((l) => l !== "")

        // Generate, then lint the narration. One targeted repair pass if machine-sounding phrases slip through.
        const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
          { role: "system", content: system },
          { role: "user", content: userLines.join("\n") },
        ]
        let doc: ScriptDoc | undefined
        let modelUsed = ""
        for (let pass = 1; pass <= 2; pass++) {
          const { data, response } = await ctx.call<LlmProvider, { data: unknown; response: { model: string } }>(
            "llm",
            (llm) => completeJson(llm, { messages, temperature: 0.68, maxTokens: 8192, signal: ctx.signal }),
          )
          modelUsed = response.model
          const candidate = parseScriptDoc(data, topic, research)
          const slop = findSlopPhrases(`${candidate.fullNarration}\n${candidate.shortScript.narration}`)
          doc = candidate
          if (slop.length === 0) break
          ctx.log(`script pass ${pass}: found machine-sounding phrases [${slop.join(", ")}]${pass === 1 ? " -> rewriting" : " (keeping; QC will flag)"}`)
          if (pass === 1) {
            messages.push(
              { role: "assistant", content: JSON.stringify(data) },
              {
                role: "user",
                content: `Rewrite the JSON. Same facts and structure, but remove these phrases and anything that sounds like them: ${slop.join(", ")}. Keep it conversational and specific.`,
              },
            )
          }
        }
        if (!doc) throw new StageError("script generation produced no document", true)
        ctx.log(`model=${modelUsed} beats=${doc.beats.length} words=${doc.wordCount} est=${doc.estimatedDurationSec}s kinds=${[...new Set(doc.beats.map((b) => b.sceneKind ?? "auto"))].join(",")}`)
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
