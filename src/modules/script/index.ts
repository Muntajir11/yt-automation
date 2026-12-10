import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import { completeJson, type LlmProvider } from "../llm/index.js"
import type { ResearchBrief } from "../research/index.js"
import type { TopicSpec } from "../topics/index.js"

export type BeatSceneKind = "3d-model" | "3d-map" | "d3-telemetry" | "chapter-card" | "3d-schematic"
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

const VALID_SCENE_KINDS = new Set<BeatSceneKind>(["3d-model", "3d-map", "d3-telemetry", "chapter-card", "3d-schematic"])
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
      const sceneKind =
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

      const words = countWords(narration)
      return {
        id: i + 1,
        act,
        sceneKind,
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
      description: "Writes an investigative Cold-Open + 3-Act documentary script with 3D model queries, MapLibre GPS coords, Iconify vectors, and foley cues.",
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
          "You are a LEMMiNO / Fern-caliber investigative documentary writer and 3D visual director.",
          "Return ONLY a valid JSON object matching the requested schema.",
          "Hard rules:",
          "- Write gripping, understated, authoritative spoken English. Alternate short 4-7 word punchy sentences with razor-sharp technical clarity.",
          "- NEVER use AI-slop phrases ('In this video we will explore', 'buckle up', 'let us dive in', 'smash subscribe', 'imagine a world').",
          "- Start Beat 1 with a COLD OPEN inside the exact moment of crisis, anomaly, or discovery (exact time, place, and physical detail).",
          "- Structure the episode into COLD OPEN -> ACT I -> ACT II -> ACT III. Include 2 or 3 `sceneKind: \"chapter-card\"` beats where a brief 1-sentence transition introduces the next Act.",
          "- Use ONLY verified facts from the research brief. Never invent statistics, dates, or names.",
          `- Break the script into ${minBeats} to ${maxBeats} tight visual beats (~15-26 words / 7-10 seconds per beat).`,
          "- Mix `sceneKind` deliberately across beats so visuals feel rich and cinematic:",
          "  * `\"3d-model\"`: 3D studio clay/wireframe/metallic render of a real physical object (`model3dQuery` = 1-2 noun words like `\"cargo ship\"`, `\"suspension bridge\"`, `\"jet turbine\"`, `\"satellite\"`, `\"submarine\"`, `\"server rack\"`, `\"airplane\"`).",
          "  * `\"3d-map\"`: OpenFreeMap 3D extruded-building camera flyover (`mapCoords` MUST provide accurate `[longitude, latitude]` numbers — NOTE: longitude first, latitude second!).",
          "  * `\"d3-telemetry\"`: D3 smooth animated curve / metric anomaly breakdown of real numbers from the facts.",
          "  * `\"3d-schematic\"`: Multi-part Three.js 3D force/cutaway simulation showing how the mechanism worked or failed.",
          "  * `\"chapter-card\"`: Minimalist LEMMiNO-style Act title card (`act`: e.g. `\"ACT I\"`, `heading`: e.g. `\"THE HIDDEN FLAW\"`).",
        ].join("\n")

        const user = [
          `Title idea: ${topic.title}`,
          `Subject: ${topic.subject}`,
          `Angle: ${topic.angle}`,
          `Narrative structure: ${topic.structure}`,
          `Visual style: ${topic.visualStyle}`,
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
          '  "title": "final concise documentary title (under 68 chars)",',
          '  "beats": [',
          "    {",
          '      "act": "COLD OPEN" | "ACT I" | "ACT II" | "ACT III",',
          '      "sceneKind": "3d-model" | "3d-map" | "d3-telemetry" | "3d-schematic" | "chapter-card",',
          '      "heading": "concise 2-4 word scene title",',
          '      "narration": "14-26 crisp spoken words for this exact beat",',
          '      "visualCue": "specific 3D camera, shader, map flyover, or D3 chart direction",',
          '      "model3dQuery": "optional 1-2 word 3D object search query (e.g. \'cargo ship\', \'bridge\', \'airplane\') when sceneKind is 3d-model",',
          '      "mapCoords": { "from": [lng, lat], "to": [lng, lat], "fromLabel": "City/Site", "toLabel": "Target" } (ONLY when sceneKind is 3d-map; longitude first!),',
          '      "iconifyIcons": ["mdi:bridge", "lucide:cpu"] (1-2 valid prefix:name icons from mdi, lucide, carbon, or tabler),',
          '      "foley": "whoosh" | "impact" | "chime" | "riser" | "mapPing" | "click"',
          "    }",
          "  ],",
          '  "shortScript": {',
          '    "title": "standalone Short title",',
          '    "narration": "65-120 spoken words making one complete point",',
          '    "visualCue": "visual direction for the Short"',
          "  },",
          '  "description": "2-3 sentence investigative YouTube description (sources appended automatically)"',
          "}",
        ].join("\n")

        const { data, response } = await ctx.call<LlmProvider, { data: unknown; response: { model: string } }>(
          "llm",
          (llm) =>
            completeJson(llm, {
              messages: [
                { role: "system", content: system },
                { role: "user", content: user },
              ],
              temperature: 0.68,
              maxTokens: 8192,
              signal: ctx.signal,
            }),
        )

        const doc = parseScriptDoc(data, topic, research)
        ctx.log(`model=${response.model} beats=${doc.beats.length} words=${doc.wordCount} est=${doc.estimatedDurationSec}s`)
        await ctx.writeJson("script.json", doc)
        await ctx.write("narration.txt", doc.fullNarration, "text/plain; charset=utf-8")
      },
    },
  ],
  pipelines: [
    {
      name: "draft",
      description: "Topic -> human approval -> Wikipedia research -> grounded script -> human approval.",
      steps: [
        { stage: "topics" },
        { gate: "topic.review" },
        { stage: "research" },
        { stage: "script" },
        { gate: "script.review" },
      ],
    },
  ],
}
