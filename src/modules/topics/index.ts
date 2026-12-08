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

const DEFAULT_NICHE = "engineering and tech stories: how things broke, worked, or changed the world"

function strList(v: unknown): string[] {
  if (!Array.isArray(v)) return []
  return v.filter((x): x is string => typeof x === "string" && x.trim() !== "").map((x) => x.trim())
}

function nonEmpty(obj: Record<string, unknown>, key: string): string {
  const v = obj[key]
  if (typeof v !== "string" || v.trim() === "") throw new StageError(`topics output missing "${key}"`, true)
  return v.trim()
}

export function parseTopicSpec(raw: unknown): TopicSpec {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new StageError("topics output must be a JSON object", true)
  }
  const obj = raw as Record<string, unknown>

  const structure = nonEmpty(obj, "structure")
  if (!NARRATIVE_STRUCTURES.includes(structure as NarrativeStructure)) {
    throw new StageError(`invalid structure "${structure}" (must be one of: ${NARRATIVE_STRUCTURES.join(", ")})`, true)
  }

  const dur = Number(obj.targetDurationSec)
  if (!Number.isFinite(dur)) throw new StageError("topics output missing numeric targetDurationSec", true)
  const targetDurationSec = Math.round(Math.min(240, Math.max(90, dur)))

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
      description: "Proposes one original, non-templated episode topic, narrative structure, visual/music direction, and research queries.",
      needs: [],
      produces: ["topic.json"],
      defaults: { maxAttempts: 3, timeoutMs: 60_000 },
      async run(ctx) {
        const niche =
          (typeof ctx.episode.params.niche === "string" && ctx.episode.params.niche.trim()) ||
          (process.env.CHANNEL_NICHE ?? "").trim() ||
          DEFAULT_NICHE
        const forcedTopic =
          typeof ctx.episode.params.topic === "string" && ctx.episode.params.topic.trim()
            ? ctx.episode.params.topic.trim()
            : null
        const avoidTopics = strList(ctx.episode.params.avoidTopics)
        const avoidStructures = strList(ctx.episode.params.avoidStructures)
        const allowedStructures = NARRATIVE_STRUCTURES.filter((s) => !avoidStructures.includes(s))
        const structuresToOffer = allowedStructures.length > 0 ? allowedStructures : [...NARRATIVE_STRUCTURES]

        const system = [
          "You are an editorial producer for a focused, original YouTube channel.",
          "Return ONLY a valid JSON object matching the requested schema.",
          "Hard rules:",
          "- Never produce generic listicles, clickbait fluff, or templated 'top 10' ideas.",
          "- Pick a concrete, verifiable subject with a clear, original angle.",
          "- Target 90 to 240 seconds (end when the story ends; never pad).",
          "- Vary structure, visualStyle, and musicMood so each episode feels distinct.",
          "- shortAngle must make its own standalone point, not just be a random clip of the main video.",
        ].join("\n")

        const userLines = [
          `Channel niche: ${niche}`,
          forcedTopic ? `Required topic seed: ${forcedTopic}` : "Pick one fresh, specific topic in this niche.",
          `Choose structure from: ${structuresToOffer.join(", ")}`,
          avoidTopics.length ? `Do NOT repeat or closely resemble these past topics: ${avoidTopics.join(" | ")}` : "",
          "",
          "Return a JSON object with these exact keys:",
          "{",
          '  "title": "concise working title (under 70 chars)",',
          '  "subject": "concrete subject",',
          '  "angle": "the specific question or insight driving this episode",',
          `  "structure": one of ${JSON.stringify(structuresToOffer)},`,
          '  "visualStyle": "distinct visual direction for this episode\'s images",',
          '  "musicMood": "distinct background music mood for this episode",',
          '  "targetDurationSec": integer between 90 and 240,',
          '  "shortAngle": "one standalone point for a 20-60s Short on this subject",',
          '  "whyUnique": "1-2 sentences on what makes this episode distinct",',
          '  "searchQueries": ["3 to 5 concise 2-4 word encyclopedia search queries (e.g. main entity, person, event)"]',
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

        const spec = parseTopicSpec(data)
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
