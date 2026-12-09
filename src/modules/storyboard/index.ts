import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import { VFX_COMPONENTS, type VfxBarItem, type VfxComponentKind, type VfxTimelineItem } from "../../remotion/vfx/types.js"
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
  component: VfxComponentKind
  layout: SceneLayout
  kicker: string
  headline: string
  subtext?: string
  statValue?: string
  statLabel?: string
  gaugePct?: number
  alertEvent?: { triggerPct?: number; alertTitle: string; alertDetail: string }
  circuit?: { leftLabel: string; switchLabel: string; stateBefore: string; stateAfter: string; rightLabel: string }
  bars?: VfxBarItem[]
  milestones?: VfxTimelineItem[]
  prompt: string
  stockQuery: string
  motion: MotionKind
  caption: string
}

export interface StoryboardDoc {
  title: string
  visualStyle: string
  thumbnailStat?: string
  thumbnailStatLabel?: string
  scenes: StoryboardScene[]
  shortScene: {
    prompt: string
    stockQuery: string
    caption: string
    statValue?: string
  }
  thumbnailPrompt: string
}

function nonEmpty(obj: Record<string, unknown>, key: string): string {
  const v = obj[key]
  if (typeof v !== "string" || v.trim() === "") throw new StageError(`storyboard output missing "${key}"`, true)
  return v.trim()
}

function optStr(obj: Record<string, unknown>, key: string): string | undefined {
  const v = obj[key]
  return typeof v === "string" && v.trim() ? v.trim() : undefined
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
      const rawComp = typeof s.component === "string" ? s.component.trim() : ""
      const component: VfxComponentKind = VFX_COMPONENTS.includes(rawComp as VfxComponentKind)
        ? (rawComp as VfxComponentKind)
        : i === 0
          ? "kinetic-hook"
          : VFX_COMPONENTS[(i % (VFX_COMPONENTS.length - 1)) + 1]!

      const dur = Number(s.durationSec)
      const caption = optStr(s, "caption") ?? beat.heading
      const headline = optStr(s, "headline") ?? caption

      const rawAlert = typeof s.alertEvent === "object" && s.alertEvent !== null ? (s.alertEvent as Record<string, unknown>) : null
      const alertEvent =
        rawAlert && optStr(rawAlert, "alertTitle")
          ? {
              triggerPct: Number.isFinite(Number(rawAlert.triggerPct)) ? Number(rawAlert.triggerPct) : 0.5,
              alertTitle: optStr(rawAlert, "alertTitle")!,
              alertDetail: optStr(rawAlert, "alertDetail") ?? "",
            }
          : undefined

      const rawCirc = typeof s.circuit === "object" && s.circuit !== null ? (s.circuit as Record<string, unknown>) : null
      const circuit =
        rawCirc && optStr(rawCirc, "leftLabel") && optStr(rawCirc, "rightLabel")
          ? {
              leftLabel: optStr(rawCirc, "leftLabel")!,
              switchLabel: optStr(rawCirc, "switchLabel") ?? "SWITCH",
              stateBefore: optStr(rawCirc, "stateBefore") ?? "FAULT",
              stateAfter: optStr(rawCirc, "stateAfter") ?? "ACTIVE",
              rightLabel: optStr(rawCirc, "rightLabel")!,
            }
          : undefined

      const bars: VfxBarItem[] | undefined = Array.isArray(s.bars)
        ? s.bars
            .filter((b): b is Record<string, unknown> => typeof b === "object" && b !== null)
            .map((b) => ({
              label: optStr(b, "label") ?? "",
              value: Number(b.value) || 0,
              displayValue: optStr(b, "displayValue") ?? String(b.value ?? ""),
              highlight: b.highlight === true,
            }))
            .filter((b) => b.label !== "" && b.value > 0)
        : undefined

      const milestones: VfxTimelineItem[] | undefined = Array.isArray(s.milestones)
        ? s.milestones
            .filter((m): m is Record<string, unknown> => typeof m === "object" && m !== null)
            .map((m) => ({
              time: optStr(m, "time") ?? "",
              label: optStr(m, "label") ?? "",
            }))
            .filter((m) => m.time !== "" && m.label !== "")
        : undefined

      return {
        id: i + 1,
        beatId: beat.id,
        durationSec: Number.isFinite(dur) && dur >= 3 ? Math.round(dur) : Math.min(8, Math.max(5, beat.estimatedSec)),
        component,
        layout,
        kicker: (optStr(s, "kicker") ?? beat.heading).toUpperCase(),
        headline,
        subtext: optStr(s, "subtext"),
        statValue: optStr(s, "statValue"),
        statLabel: optStr(s, "statLabel"),
        gaugePct: Number.isFinite(Number(s.gaugePct)) ? Math.max(10, Math.min(100, Math.round(Number(s.gaugePct)))) : undefined,
        alertEvent,
        circuit,
        bars: bars && bars.length >= 2 ? bars : undefined,
        milestones: milestones && milestones.length >= 2 ? milestones : undefined,
        prompt: optStr(s, "prompt") ?? headline,
        stockQuery: optStr(s, "stockQuery") ?? beat.heading,
        motion,
        caption,
      }
    })
    .filter((s) => s.headline !== "")

  if (scenes.length < 3) throw new StageError("storyboard must contain at least 3 scenes", true)

  const rawShort = typeof obj.shortScene === "object" && obj.shortScene !== null ? (obj.shortScene as Record<string, unknown>) : null
  const firstStat = scenes.find((s) => s.statValue)?.statValue

  return {
    title: script.title,
    visualStyle: script.visualStyle,
    thumbnailStat: optStr(obj, "thumbnailStat") ?? firstStat,
    thumbnailStatLabel: optStr(obj, "thumbnailStatLabel") ?? scenes.find((s) => s.statLabel)?.statLabel,
    scenes,
    shortScene: {
      prompt: rawShort ? (optStr(rawShort, "prompt") ?? script.shortScript.title) : script.shortScript.title,
      stockQuery: rawShort ? (optStr(rawShort, "stockQuery") ?? script.shortScript.title) : script.shortScript.title,
      caption: rawShort ? (optStr(rawShort, "caption") ?? script.shortScript.title) : script.shortScript.title,
      statValue: rawShort ? (optStr(rawShort, "statValue") ?? firstStat) : firstStat,
    },
    thumbnailPrompt: optStr(obj, "thumbnailPrompt") ?? `${script.title}, dark minimalist tech blueprint`,
  }
}

export const storyboardModule: FactoryModule = {
  name: "storyboard",
  stages: [
    {
      name: "storyboard",
      description: "Turns script.json into 5-8s procedural Remotion VFX component scenes with real data props.",
      needs: ["script.json"],
      produces: ["storyboard.json"],
      defaults: { maxAttempts: 3, timeoutMs: 75_000 },
      async run(ctx) {
        const script = await ctx.readJson<ScriptDoc>("script.json")

        const beatsBlock = script.beats
          .map((b) => `Beat ${b.id} (${b.estimatedSec}s) [${b.heading}]\nNarration: ${b.narration}`)
          .join("\n\n")

        const targetScenes = Math.max(10, Math.min(20, Math.round(script.estimatedDurationSec / 7)))

        const system = [
          "You are a motion-graphics director designing a 100% code-driven Remotion documentary (Dark Minimalist Tech aesthetic — Fireship / LEMMiNO / Branch Education feel).",
          "Return ONLY a valid JSON object matching the requested schema.",
          "Hard rules:",
          "- Break the video into fast, punchy 5-8 second scenes (~10 to 20 scenes for a 2-min video).",
          "- Every scene uses ONE animated Remotion component from: kinetic-hook, trajectory-hud, circuit-flow, radial-stat, bar-compare, timeline-track.",
          "- Scene 1 MUST be 'kinetic-hook'. Vary components across consecutive scenes so the video feels alive and dynamically edited.",
          "- Populate the matching structured data field for each component using REAL numbers/facts from the script:",
          "  * trajectory-hud: include alertEvent { alertTitle, alertDetail } on failure/impact moments.",
          "  * circuit-flow: include circuit { leftLabel, switchLabel, stateBefore, stateAfter, rightLabel } showing cause -> switch/fix -> outcome.",
          "  * radial-stat: include statValue (e.g. '36.5s', '$375M', '1912'), statLabel, and gaugePct (10-100).",
          "  * bar-compare: include 2-4 bars [{ label, value, displayValue, highlight }].",
          "  * timeline-track: include 2-4 milestones [{ time, label }].",
        ].join("\n")

        const user = [
          `Title: ${script.title}`,
          `Estimated duration: ${script.estimatedDurationSec}s -> generate about ${targetScenes} scenes of 5-8s each.`,
          "",
          "Script beats:",
          beatsBlock,
          "",
          `Standalone Short: ${script.shortScript.title}`,
          "",
          "Return a JSON object with these exact keys:",
          "{",
          '  "thumbnailStat": "bold 1-6 char focal number/year for the thumbnail (e.g. 36.5s or 1912)",',
          '  "thumbnailStatLabel": "2-3 word label under the stat",',
          '  "scenes": [',
          '    {',
          '      "beatId": 1,',
          '      "durationSec": 7,',
          `      "component": one of ${JSON.stringify(VFX_COMPONENTS)},`,
          '      "kicker": "2-3 WORD UPPERCASE TAG",',
          '      "headline": "crisp 3-7 word on-screen headline",',
          '      "subtext": "concise technical detail line",',
          '      "statValue": "optional metric for radial-stat",',
          '      "statLabel": "optional stat subtitle",',
          '      "gaugePct": 85,',
          '      "alertEvent": { "alertTitle": "optional mid-scene alert", "alertDetail": "optional detail" },',
          '      "circuit": { "leftLabel": "SOURCE", "switchLabel": "MECHANISM", "stateBefore": "FAULT", "stateAfter": "FIXED", "rightLabel": "OUTCOME" },',
          '      "bars": [{ "label": "Metric A", "value": 40, "displayValue": "40", "highlight": false }],',
          '      "milestones": [{ "time": "1969", "label": "Key event" }]',
          "    }",
          "  ],",
          '  "shortScene": { "caption": "short hook label", "statValue": "key Short stat" }',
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
              temperature: 0.65,
              maxTokens: 4096,
              signal: ctx.signal,
            }),
        )

        const doc = parseStoryboardDoc(data, script)
        ctx.log(`model=${response.model} scenes=${doc.scenes.length} (components: ${[...new Set(doc.scenes.map((s) => s.component))].join(", ")})`)
        await ctx.writeJson("storyboard.json", doc)
      },
    },
  ],
}
