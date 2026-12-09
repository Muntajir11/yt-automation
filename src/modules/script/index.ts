import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import { completeJson, type LlmProvider } from "../llm/index.js"
import type { ResearchBrief } from "../research/index.js"
import type { TopicSpec } from "../topics/index.js"

export interface ScriptBeat {
  id: number
  heading: string
  narration: string
  visualCue: string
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

/** Average clear narration pace (~150 words per minute). */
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
      const words = countWords(narration)
      return {
        id: i + 1,
        heading,
        narration,
        visualCue,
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
      description: "Writes an original spoken script + standalone Short script grounded strictly in research.json.",
      needs: ["topic.json", "research.json"],
      produces: ["script.json", "narration.txt"],
      defaults: { maxAttempts: 3, timeoutMs: 90_000 },
      async run(ctx) {
        const topic = await ctx.readJson<TopicSpec>("topic.json")
        const research = await ctx.readJson<ResearchBrief>("research.json")

        const targetWords = Math.round(topic.targetDurationSec * WORDS_PER_SEC)
        const minWords = Math.max(180, Math.round(targetWords * 0.8))
        const maxWords = Math.min(620, Math.round(targetWords * 1.15))

        const factsBlock = research.keyFacts.map((f, i) => `${i + 1}. ${f.fact} (${f.sourceTitle})`).join("\n")

        const system = [
          "You are a documentary scriptwriter for YouTube.",
          "Return ONLY a valid JSON object matching the requested schema.",
          "Hard rules:",
          "- Write natural, crisp spoken English (no clichés like 'In this video we will explore', 'buckle up', 'let us dive in', 'smash subscribe').",
          "- Use ONLY verified facts from the research brief. Do NOT invent names, dates, or statistics.",
          "- End cleanly when the story ends. Never pad to stretch runtime.",
          "- Break the script into 8 to 14 tight visual beats (about 15-30 words / 6-12 seconds per beat), where each beat describes ONE concrete physical object, mechanism, force, or event that an animator can literally draw.",
          "- Write shortScript as a standalone 20-55 second piece that makes its own complete point.",
        ].join("\n")

        const user = [
          `Title idea: ${topic.title}`,
          `Subject: ${topic.subject}`,
          `Angle: ${topic.angle}`,
          `Narrative structure: ${topic.structure}`,
          `Visual style: ${topic.visualStyle}`,
          `Music mood: ${topic.musicMood}`,
          `Target main script length: ${minWords}-${maxWords} words (~${topic.targetDurationSec} seconds).`,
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
          '  "title": "final concise video title (under 70 chars)",',
          '  "beats": [',
          '    { "heading": "short beat label", "narration": "spoken lines for this beat", "visualCue": "specific image/footage direction matching visualStyle" }',
          "  ],",
          '  "shortScript": {',
          '    "title": "standalone Short title",',
          '    "narration": "50-130 spoken words making one complete point",',
          '    "visualCue": "visual direction for the Short"',
          "  },",
          '  "description": "2-3 sentence YouTube description (sources will be appended automatically)"',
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
              temperature: 0.7,
              maxTokens: 4096,
              signal: ctx.signal,
            }),
        )

        const doc = parseScriptDoc(data, topic, research)
        ctx.log(`model=${response.model} beats=${doc.beats.length} words=${doc.wordCount} est=${doc.estimatedDurationSec}s`)
        await ctx.writeJson("script.json", doc)
        await ctx.write("narration.txt", `${doc.fullNarration}\n`, "text/plain; charset=utf-8")
      },
    },
  ],
  pipelines: [
    {
      name: "draft",
      description: "Topic -> review -> research -> script -> review.",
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
