import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import { completeJson, type LlmProvider } from "../llm/index.js"

export const NARRATIVE_STRUCTURES = [
  "mystery-reveal",
  "timeline-breakdown",
  "comparison",
  "case-study",
  "myth-vs-fact",
  "mechanism-deep-dive",
] as const

export type NarrativeStructure = (typeof NARRATIVE_STRUCTURES)[number]

export interface TopicSpec {
  title: string
  subject: string
  angle: string
  structure: NarrativeStructure
  visualStyle: string
  musicMood: string
  targetDurationSec: number
  shortAngle: string
  whyUnique: string
  searchQueries: string[]
}

const DEFAULT_NICHE = "high-stakes engineering disasters, hidden mega-systems, and technical investigations"

function strList(v: unknown): string[] {
  if (!Array.isArray(v)) return []
  return v.filter((x): x is string => typeof x === "string" && x.trim() !== "").map((x) => x.trim())
}

function nonEmpty(obj: Record<string, unknown>, key: string): string {
  const v = obj[key]
  if (typeof v !== "string" || v.trim() === "") throw new StageError(`topics output missing "${key}"`, true)
  return v.trim()
}

export function parseTopicSpec(raw: unknown, overrideDurationSec?: number): TopicSpec {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new StageError("topics output must be a JSON object", true)
  }
  const obj = raw as Record<string, unknown>

  const structure = nonEmpty(obj, "structure")
  if (!NARRATIVE_STRUCTURES.includes(structure as NarrativeStructure)) {
    throw new StageError(`invalid structure "${structure}" (must be one of: ${NARRATIVE_STRUCTURES.join(", ")})`, true)
  }

  const dur = overrideDurationSec && Number.isFinite(overrideDurationSec) ? overrideDurationSec : Number(obj.targetDurationSec)
  if (!Number.isFinite(dur)) throw new StageError("topics output missing numeric targetDurationSec", true)
  // Supports both 2-3 min starter videos (150-180s) and 8-10 min deep-dive documentaries (480-600s)
  const targetDurationSec = Math.round(Math.min(660, Math.max(90, dur)))

  const searchQueries = strList(obj.searchQueries)
  if (searchQueries.length < 2) throw new StageError("topics output must include at least 2 searchQueries", true)

  return {
    title: nonEmpty(obj, "title"),
    subject: nonEmpty(obj, "subject"),
    angle: nonEmpty(obj, "angle"),
    structure: structure as NarrativeStructure,
    visualStyle: nonEmpty(obj, "visualStyle"),
    musicMood: nonEmpty(obj, "musicMood"),
    targetDurationSec,
    shortAngle: nonEmpty(obj, "shortAngle"),
    whyUnique: nonEmpty(obj, "whyUnique"),
    searchQueries: searchQueries.slice(0, 6),
  }
}

export const topicsModule: FactoryModule = {
  name: "topics",
  stages: [
    {
      name: "topics",
      description: "Proposes one original investigative 3D documentary topic, narrative structure, visual/music direction, and research queries.",
      needs: [],
      produces: ["topic.json"],
      defaults: { maxAttempts: 3, timeoutMs: 90_000 },
      async run(ctx) {
        const niche =
          (typeof ctx.episode.params.niche === "string" && ctx.episode.params.niche.trim()) ||
          (process.env.CHANNEL_NICHE ?? "").trim() ||
          DEFAULT_NICHE
        const forcedTopic =
          typeof ctx.episode.params.topic === "string" && ctx.episode.params.topic.trim()
            ? ctx.episode.params.topic.trim()
            : null

        const paramDur = Number(ctx.episode.params.targetDurationSec ?? process.env.EPISODE_DURATION_SEC ?? 165)
        const desiredDurationSec = Number.isFinite(paramDur) && paramDur >= 90 ? Math.min(660, Math.round(paramDur)) : 165
        const explicitOverride =
          ctx.episode.params.targetDurationSec !== undefined && Number.isFinite(Number(ctx.episode.params.targetDurationSec))
            ? desiredDurationSec
            : undefined

        const avoidTopics = strList(ctx.episode.params.avoidTopics)
        const avoidStructures = strList(ctx.episode.params.avoidStructures)
        const allowedStructures = NARRATIVE_STRUCTURES.filter((s) => !avoidStructures.includes(s))
        const structuresToOffer = allowedStructures.length > 0 ? allowedStructures : [...NARRATIVE_STRUCTURES]

        const minDur = Math.max(90, Math.round(desiredDurationSec * 0.85))
        const maxDur = Math.min(660, Math.round(desiredDurationSec * 1.15))

        const system = [
          "You are an investigative documentary producer for a LEMMiNO / Fern-caliber 3D engineering & technology YouTube channel.",
          "Return ONLY a valid JSON object matching the requested schema.",
          "Hard rules:",
          "- Never produce generic listicles, clickbait fluff, or templated 'top 10' ideas.",
          "- Pick a concrete, verifiable real-world incident, engineering failure, covert operation, or technical breakthrough with clear physical locations (cities/coordinates) and physical hardware/structures that look stunning in 3D.",
          `- Target ${minDur} to ${maxDur} seconds (around ${desiredDurationSec}s).`,
          "- Vary structure, visualStyle, and musicMood so each episode feels distinct.",
          "- shortAngle must make its own standalone point for a 30-50s vertical Short.",
        ].join("\n")

        const userLines = [
          `Channel niche: ${niche}`,
          forcedTopic ? `Required topic seed: ${forcedTopic}` : "Pick one gripping, specific real-world investigative topic in this niche.",
          `Choose structure from: ${structuresToOffer.join(", ")}`,
          avoidTopics.length ? `Do NOT repeat or closely resemble these past topics: ${avoidTopics.join(" | ")}` : "",
          "",
          "Return a JSON object with these exact keys:",
          "{",
          '  "title": "concise investigative documentary title (under 68 chars)",',
          '  "subject": "concrete real-world event, system, vessel, bridge, aircraft, or facility",',
          '  "angle": "the specific investigative mystery or engineering mechanism driving this episode",',
          `  "structure": one of ${JSON.stringify(structuresToOffer)},`,
          '  "visualStyle": "3D studio clay/blueprint models, OpenFreeMap 3D building flyovers, and D3 telemetry",',
          '  "musicMood": "dark investigative ambient pulse / sonar tension / cold industrial synth",',
          `  "targetDurationSec": integer between ${minDur} and ${maxDur},`,
          '  "shortAngle": "one standalone high-curiosity point for a 30-50s Short on this subject",',
          '  "whyUnique": "1-2 sentences on what makes this episode distinct",',
          '  "searchQueries": ["3 to 5 concise 2-4 word Wikipedia encyclopedia search queries (exact incident, vessel/structure name, location)"]',
          "}",
        ].filter(Boolean)

        const { data, response } = await ctx.call<LlmProvider, { data: unknown; response: { model: string } }>(
          "llm",
          (llm) =>
            completeJson(llm, {
              messages: [
                { role: "system", content: system },
                { role: "user", content: userLines.join("\n") },
              ],
              temperature: 0.8,
              maxTokens: 2500,
              signal: ctx.signal,
            }),
        )

        const spec = parseTopicSpec(data, explicitOverride)
        ctx.log(`model=${response.model} structure=${spec.structure} target=${spec.targetDurationSec}s title="${spec.title}"`)
        await ctx.writeJson("topic.json", spec)
      },
    },
  ],
  pipelines: [
    {
      name: "topics",
      description: "Generate a topic proposal and pause for human review.",
      steps: [{ stage: "topics" }, { gate: "topic.review" }],
    },
  ],
}
