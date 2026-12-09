import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import { completeJson, type LlmProvider } from "../llm/index.js"
import type { ScriptDoc } from "../script/index.js"

export const MOTIONS = ["zoom-in", "zoom-out", "pan-left", "pan-right", "static"] as const
export type MotionKind = (typeof MOTIONS)[number]

export const SCENE_LAYOUTS = ["kinetic-hook", "full-video", "hero-stat", "timeline-step", "quote-callout", "image-framed"] as const
export type SceneLayout = (typeof SCENE_LAYOUTS)[number]

export interface StoryboardScene {
  id: number
  beatId: number
  durationSec: number
  layout: SceneLayout
  kicker: string
  headline: string
  statValue?: string
  statLabel?: string
  prompt: string
  stockQuery: string
  motion: MotionKind
  caption: string
}

export interface StoryboardDoc {
  title: string
  visualStyle: string
  scenes: StoryboardScene[]
  shortScene: {
    prompt: string
    stockQuery: string
    caption: string
  }
  thumbnailPrompt: string
}

function nonEmpty(obj: Record<string, unknown>, key: string): string {
  const v = obj[key]
  if (typeof v !== "string" || v.trim() === "") throw new StageError(`storyboard output missing "${key}"`, true)
  return v.trim()
}

export function parseStoryboardDoc(raw: unknown, script: ScriptDoc): StoryboardDoc {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new StageError("storyboard output must be a JSON object", true)
  }
  const obj = raw as Record<string, unknown>
  const rawScenes = Array.isArray(obj.scenes) ? obj.scenes : []

  const scenes: StoryboardScene[] = rawScenes
    .filter((s): s is Record<string, unknown> => typeof s === "object" && s !== null)
    .map((s, i) => {
      const beatId = Number(s.beatId) || Math.min(i + 1, script.beats.length)
      const beat = script.beats.find((b) => b.id === beatId) ?? script.beats[Math.min(i, script.beats.length - 1)]!
      const rawMotion = typeof s.motion === "string" ? s.motion.trim() : "zoom-in"
      const motion = MOTIONS.includes(rawMotion as MotionKind) ? (rawMotion as MotionKind) : MOTIONS[i % MOTIONS.length]!
      const rawLayout = typeof s.layout === "string" ? s.layout.trim() : ""
      const layout = SCENE_LAYOUTS.includes(rawLayout as SceneLayout)
        ? (rawLayout as SceneLayout)
        : SCENE_LAYOUTS[i % SCENE_LAYOUTS.length]!
      const dur = Number(s.durationSec)
      const caption = typeof s.caption === "string" && s.caption.trim() ? s.caption.trim() : beat.heading
      return {
        id: i + 1,
        beatId: beat.id,
        durationSec: Number.isFinite(dur) && dur >= 3 ? Math.round(dur) : beat.estimatedSec,
        layout,
        kicker: typeof s.kicker === "string" && s.kicker.trim() ? s.kicker.trim().toUpperCase() : beat.heading.toUpperCase(),
        headline: typeof s.headline === "string" && s.headline.trim() ? s.headline.trim() : caption,
        statValue: typeof s.statValue === "string" && s.statValue.trim() ? s.statValue.trim() : undefined,
        statLabel: typeof s.statLabel === "string" && s.statLabel.trim() ? s.statLabel.trim() : undefined,
        prompt: typeof s.prompt === "string" ? s.prompt.trim() : "",
        stockQuery: typeof s.stockQuery === "string" ? s.stockQuery.trim() : "",
        motion,
        caption,
      }
    })
    .filter((s) => s.prompt !== "" && s.stockQuery !== "")

  if (scenes.length < 3) throw new StageError("storyboard must contain at least 3 scenes", true)

  const rawShort = typeof obj.shortScene === "object" && obj.shortScene !== null ? (obj.shortScene as Record<string, unknown>) : null
  if (!rawShort) throw new StageError('storyboard missing "shortScene"', true)

  return {
    title: script.title,
    visualStyle: script.visualStyle,
    scenes,
    shortScene: {
      prompt: nonEmpty(rawShort, "prompt"),
      stockQuery: nonEmpty(rawShort, "stockQuery"),
      caption: nonEmpty(rawShort, "caption"),
    },
    thumbnailPrompt: nonEmpty(obj, "thumbnailPrompt"),
  }
}

export const storyboardModule: FactoryModule = {
  name: "storyboard",
  stages: [
    {
      name: "storyboard",
      description: "Turns script.json into scene-by-scene image prompts, stock queries, motion cues, and a thumbnail prompt.",
      needs: ["script.json"],
      produces: ["storyboard.json"],
      defaults: { maxAttempts: 3, timeoutMs: 60_000 },
      async run(ctx) {
        const script = await ctx.readJson<ScriptDoc>("script.json")

        const beatsBlock = script.beats
          .map((b) => `Beat ${b.id} (${b.estimatedSec}s) [${b.heading}]\nNarration: ${b.narration}\nVisual cue: ${b.visualCue}`)
          .join("\n\n")

        const system = [
          "You are a visual director creating a fast-paced, dark minimalist tech documentary storyboard.",
          "Return ONLY a valid JSON object matching the requested schema.",
          "Hard rules:",
          "- Keep EVERY scene short and punchy: 5 to 8 seconds each (aim for 12 to 20 scenes for a 2-minute video, NEVER 15-20s per scene).",
          "- Scene 1 should use layout \"kinetic-hook\" for a punchy opening.",
          "- Alternate layouts across consecutive scenes (hero-stat, timeline-step, quote-callout, image-framed) so the video feels dynamically edited, not repetitive.",
          "- Fill statValue and statLabel whenever a beat mentions a year, number, speed, weight, or count.",
          "- Every image prompt must reflect the episode's visualStyle. No text or watermarks in image prompts.",
        ].join("\n")

        const user = [
          `Title: ${script.title}`,
          `Visual style: ${script.visualStyle}`,
          `Estimated total duration: ${script.estimatedDurationSec}s (break into ~${Math.max(10, Math.min(20, Math.round(script.estimatedDurationSec / 7)))} scenes of 5-8s each).`,
          "",
          "Script beats:",
          beatsBlock,
          "",
          `Standalone Short: ${script.shortScript.title}`,
          `Short visual cue: ${script.shortScript.visualCue}`,
          "",
          "Return a JSON object with these exact keys:",
          "{",
          '  "scenes": [',
          `    { "beatId": 1, "durationSec": 7, "layout": one of ${JSON.stringify(SCENE_LAYOUTS)}, "kicker": "2-3 WORD TAG", "headline": "crisp 3-7 word on-screen headline", "statValue": "optional big metric like 1912 or 3,000", "statLabel": "optional short label for the stat", "prompt": "detailed 16:9 image prompt", "stockQuery": "2-4 word search query", "motion": one of ${JSON.stringify(MOTIONS)}, "caption": "short 3-6 word label" }`,
          "  ],",
          '  "shortScene": { "prompt": "detailed 9:16 vertical image prompt", "stockQuery": "2-4 word search query", "caption": "short hook label" },',
          '  "thumbnailPrompt": "high-contrast 16:9 thumbnail image prompt with clear focal subject and clean composition (no text)"',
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
              temperature: 0.6,
              maxTokens: 4096,
              signal: ctx.signal,
            }),
        )

        const doc = parseStoryboardDoc(data, script)
        ctx.log(`model=${response.model} scenes=${doc.scenes.length}`)
        await ctx.writeJson("storyboard.json", doc)
      },
    },
  ],
}
