import { existsSync } from "node:fs"
import { mkdir, readdir, readFile } from "node:fs/promises"
import { join, relative, resolve } from "node:path"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { transformSync } from "esbuild"
import * as LucideIcons from "lucide-react"
import { StageError } from "../../kernel/errors.js"
import { formatSkillsPrompt } from "../../kernel/skills.js"
import type { FactoryModule } from "../../kernel/types.js"
import * as Primitives from "../../remotion/primitives.js"
import type { LlmProvider } from "../llm/index.js"
import type { ScriptDoc } from "../script/index.js"
import type { VoiceManifest, WordTiming } from "../voice/index.js"

export interface GeneratedScene {
  id: number
  heading: string
  narration: string
  startSec: number
  endSec: number
  durationSec: number
  /** Self-contained TSX module exporting `default function Scene({ frame, fps, durationInFrames })`. */
  code: string
}

export interface AnimatedScenesDoc {
  title: string
  thumbnailStat?: string
  thumbnailStatLabel?: string
  scenes: GeneratedScene[]
  /** Optional helper component files (e.g. "components/Cable.tsx") used by the SceneXX.tsx files. */
  extraFiles?: Record<string, string>
}

export interface SceneBriefItem {
  id: number
  file: string
  heading: string
  narration: string
  visualCue: string
  startSec: number
  endSec: number
  durationSec: number
  durationInFrames: number
}

export interface SceneBriefDoc {
  episodeId: number
  title: string
  totalDurationSec: number
  scenesDir: string
  beats: SceneBriefItem[]
  /** Ready-to-paste prompt for Cursor / Antigravity / Grok / Gemini to author all SceneXX.tsx + helper components. */
  masterPrompt: string
}

/**
 * Compute exact [startSec, endSec] for each script beat by matching word counts against
 * Edge TTS exact WordTiming[] so every custom animation starts on the exact spoken word.
 */
export function alignBeatsToWords(script: ScriptDoc, voice: VoiceManifest): { id: number; heading: string; narration: string; visualCue: string; startSec: number; endSec: number }[] {
  const words: WordTiming[] = voice.mainWords ?? []
  const totalDur = Math.max(5, voice.mainDurationSec)
  const beatWordCounts = script.beats.map((b) => Math.max(1, b.narration.trim().split(/\s+/).length))
  const totalScriptWords = beatWordCounts.reduce((a, b) => a + b, 0)

  if (words.length < 5) {
    let cursor = 0
    return script.beats.map((b, i) => {
      const dur = (beatWordCounts[i]! / totalScriptWords) * totalDur
      const startSec = Number(cursor.toFixed(2))
      const endSec = Number((i === script.beats.length - 1 ? totalDur : cursor + dur).toFixed(2))
      cursor = endSec
      return { id: b.id, heading: b.heading, narration: b.narration, visualCue: b.visualCue, startSec, endSec }
    })
  }

  let wordIdx = 0
  return script.beats.map((b, i) => {
    const proportion = beatWordCounts[i]! / totalScriptWords
    const count = i === script.beats.length - 1 ? words.length - wordIdx : Math.max(1, Math.round(proportion * words.length))
    const first = words[Math.min(wordIdx, words.length - 1)]!
    const lastIdx = Math.min(words.length - 1, wordIdx + count - 1)
    const nextFirst = words[lastIdx + 1]
    const startSec = i === 0 ? 0 : first.startSec
    const endSec = i === script.beats.length - 1 ? totalDur : (nextFirst ? nextFirst.startSec : words[lastIdx]!.endSec)
    wordIdx = Math.min(words.length - 1, lastIdx + 1)
    return {
      id: b.id,
      heading: b.heading,
      narration: b.narration,
      visualCue: b.visualCue,
      startSec: Number(startSec.toFixed(2)),
      endSec: Number(Math.max(startSec + 1.5, endSec).toFixed(2)),
    }
  })
}

/**
 * Extract clean TSX code from an LLM response (handles ```tsx fences or raw TSX).
 */
function cleanCode(raw: string): string {
  const trimmed = raw.trim()
  const fenced = trimmed.match(/```(?:tsx|typescript|jsx|javascript)?\s*\n([\s\S]*?)```/i)
  if (fenced && fenced[1]) return fenced[1].trim()
  return trimmed
    .replace(/^```(?:tsx|typescript|jsx|javascript)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim()
}

/**
 * Compile and dry-run render a generated TSX scene at frame=0 and frame=mid to guarantee
 * zero syntax errors, zero missing variables, and valid SVG/React output before Remotion runs.
 */
export function validateSceneCode(code: string): string | null {
  if (!code.includes("export default")) return "must contain `export default function Scene(...)`"
  if (/\b(fetch|XMLHttpRequest|window\.|document\.|localStorage|eval\(|Function\(|require\()/.test(code)) {
    return "forbidden browser/network API"
  }
  if (/from\s+['"](?!(?:react|remotion|lucide-react|\.\/primitives)['"])/.test(code)) {
    return "forbidden external import; only import from 'react', 'remotion', 'lucide-react', and './primitives'"
  }
  if (!/\b(interpolate|spring|easeOutCubic|easeInOutCubic)\b/.test(code)) {
    return "scene must be genuinely animated using interpolate, spring, or easing helpers (no static slides)"
  }

  let outputText: string
  try {
    const out = transformSync(code, { loader: "tsx", format: "cjs", jsx: "transform", target: "es2022" })
    outputText = out.code
  } catch (err) {
    return err instanceof Error ? err.message : String(err)
  }

  // Minimal Remotion shim for dry-run SSR validation
  const remotionShim = {
    interpolate(input: number, inputRange: number[], outputRange: number[]) {
      const i0 = inputRange[0] ?? 0
      const i1 = inputRange[1] ?? 1
      const o0 = outputRange[0] ?? 0
      const o1 = outputRange[1] ?? 1
      if (i1 === i0) return o0
      const t = Math.max(0, Math.min(1, (input - i0) / (i1 - i0)))
      return o0 + (o1 - o0) * t
    },
    spring({ frame = 0 }: { frame: number }) {
      return Math.max(0, Math.min(1, frame / 20))
    },
    AbsoluteFill: ({ children, style }: { children?: React.ReactNode; style?: React.CSSProperties }) =>
      React.createElement("div", { style }, children),
    useCurrentFrame: () => 30,
    useVideoConfig: () => ({ fps: 30, width: 1920, height: 1080, durationInFrames: 240 }),
  }

  try {
    const exportsObj: Record<string, unknown> = {}
    const modObj = { exports: exportsObj }
    const req = (id: string) => {
      if (id === "react") return React
      if (id === "remotion") return remotionShim
      if (id === "lucide-react") return LucideIcons
      if (id === "./primitives") return Primitives
      throw new Error(`disallowed import "${id}"`)
    }
    const fn = new Function("require", "module", "exports", "React", outputText)
    fn(req, modObj, exportsObj, React)
    const Comp = (modObj.exports as { default?: React.FC<{ frame: number; fps: number; durationInFrames: number }> }).default
    if (typeof Comp !== "function") return "default export is not a React function component"

    for (const testFrame of [0, 45, 180]) {
      const html = renderToStaticMarkup(React.createElement(Comp, { frame: testFrame, fps: 30, durationInFrames: 240 }))
      if (!html || html.length < 30) return "component rendered empty output"
    }
    return null
  } catch (err) {
    return err instanceof Error ? err.message : String(err)
  }
}

async function generateOneScene(
  llm: LlmProvider,
  args: {
    title: string
    beatIndex: number
    totalBeats: number
    heading: string
    narration: string
    visualCue: string
    durationSec: number
    previousSummary: string
    signal: AbortSignal
  },
): Promise<string> {
  const skillRules = formatSkillsPrompt(["motion-craft", "remotion-timing", "remotion-transitions", "remotion-text-highlights"])
  const system = [
    "You are a master motion-graphics engineer (3Blue1Brown / Kurzgesagt / Branch Education / LEMMiNO caliber).",
    "Your job is to write a UNIQUE, BESPOKE React + inline SVG animation component that LITERALLY visually illustrates what the narrator is saying in this exact beat.",
    "Output ONLY raw TypeScript/TSX code (optionally inside a single ```tsx code fence). Do NOT wrap in JSON and do NOT add explanations.",
    "",
    skillRules,
    "",
    "AVAILABLE PRIMITIVES (import from './primitives'):",
    "- CameraMove({ frame, durationInFrames, zoomFrom, zoomTo, panXFrom, panXTo, shakeAt, children })",
    "- GlassCard({ frame, fps, delay, accent, style, children })",
    "- StageBadge({ label, color })",
    "- DataCounter({ frame, startFrame, durationFrames, from, to, decimals, prefix, suffix, color, fontSize })",
    "- ForceArrow({ x1, y1, x2, y2, progress, color, strokeWidth, label })  (use inside <svg>)",
    "- CalloutPin({ x, y, dx, dy, label, sublabel, progress, color })       (use inside <svg>)",
    "- PulseRing({ cx, cy, frame, maxRadius, color })                       (use inside <svg>)",
    "- easeOutCubic(t), easeInOutCubic(t)",
    "Also allowed: crisp icons from 'lucide-react' (e.g. AlertTriangle, Zap, Shield, Cpu, Compass, Radio, Waves, Wind, Anchor, Clock, Gauge, Layers).",
    "",
    "STRICT CODE RULES:",
    "- Import ONLY from 'react', 'remotion', 'lucide-react', and './primitives'. NO other imports!",
    "- Export: `export default function Scene({ frame, fps, durationInFrames }: { frame: number; fps: number; durationInFrames: number })`",
    "- Wrap your root output in `<CameraMove frame={frame} durationInFrames={durationInFrames} ...>`.",
    "- Always guard `interpolate(val, [a, b], [c, d], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })` with strictly increasing input ranges (`a < b`).",
    "- Never use `Math.random()` (use deterministic math like `Math.sin(i * 12.9898)`).",
    "- Keep code clean, self-contained, 65-140 lines.",
  ].join("\n")

  const baseUser = [
    `Episode title: ${args.title}`,
    `Scene ${args.beatIndex + 1} of ${args.totalBeats} (${args.durationSec.toFixed(1)}s, ~${Math.round(args.durationSec * 30)} frames)`,
    `Heading: ${args.heading}`,
    `Exact spoken narration during this scene:\n"${args.narration}"`,
    `Visual cue: ${args.visualCue}`,
    args.previousSummary ? `Previous scene drew: ${args.previousSummary} (make this scene visually DISTINCT and fresh!)` : "",
    "",
    "Output ONLY the complete TSX code starting with `import React from 'react'`.",
  ]
    .filter(Boolean)
    .join("\n")

  let lastError = ""
  let lastCode = ""

  for (let attempt = 1; attempt <= 3; attempt++) {
    const userPrompt =
      attempt === 1
        ? baseUser
        : `${baseUser}\n\nYour previous TSX code failed validation with error:\n${lastError}\n\nFix the code and output ONLY the corrected TSX code.`

    const res = await llm.complete({
      messages: [
        { role: "system", content: system },
        { role: "user", content: userPrompt },
      ],
      json: false,
      temperature: attempt === 1 ? 0.65 : 0.25,
      maxTokens: 4096,
      signal: args.signal,
    })

    const code = cleanCode(res.text)
    lastCode = code
    const err = validateSceneCode(code)
    if (!err) return code
    lastError = err
  }

  throw new StageError(
    `scene ${args.beatIndex + 1} failed code validation after 3 attempts: ${lastError} (snippet: ${lastCode.slice(0, 120)})`,
    true,
  )
}

/** Recursively collect .ts / .tsx files under `dir` relative to `root`. */
async function collectTsFiles(dir: string, root = dir): Promise<{ relPath: string; content: string }[]> {
  if (!existsSync(dir)) return []
  const entries = await readdir(dir, { withFileTypes: true })
  const out: { relPath: string; content: string }[] = []
  for (const e of entries) {
    const full = join(dir, e.name)
    if (e.isDirectory()) {
      out.push(...(await collectTsFiles(full, root)))
    } else if (/\.(tsx|ts)$/i.test(e.name)) {
      out.push({
        relPath: relative(root, full).replace(/\\/g, "/"),
        content: await readFile(full, "utf8"),
      })
    }
  }
  return out
}

export function buildMasterScenePrompt(title: string, scenesDir: string, beats: SceneBriefItem[]): string {
  const skillRules = formatSkillsPrompt(["motion-craft", "remotion-timing", "remotion-transitions", "remotion-text-highlights"])
  const beatLines = beats
    .map(
      (b) =>
        `- ${b.file} (${b.startSec}s -> ${b.endSec}s, ${b.durationInFrames} frames @ 30fps) [${b.heading}]\n  Narration: "${b.narration}"\n  Visual cue: ${b.visualCue}`,
    )
    .join("\n")

  return [
    `Create bespoke, production-grade Remotion TSX animations for episode "${title}" inside:`,
    `${scenesDir}`,
    "",
    "FILES TO CREATE:",
    `Create Scene01.tsx .. Scene${String(beats.length).padStart(2, "0")}.tsx in ${scenesDir}.`,
    "You MAY also create as many reusable sub-components as you want inside `components/` (e.g. `./components/BridgeDeck.tsx`, `./components/ForceSim.tsx`, `./components/ParticleBurst.tsx`) and import them from your SceneXX.tsx files!",
    "",
    "SCENE CONTRACT (for each SceneXX.tsx):",
    "- Export: `export default function Scene({ frame, fps, durationInFrames }: { frame: number; fps: number; durationInFrames: number })`",
    "- Allowed imports: `'react'`, `'remotion'`, `'lucide-react'`, `'./primitives'` (CameraMove, GlassCard, StageBadge, DataCounter, ForceArrow, CalloutPin, PulseRing, easeOutCubic, easeInOutCubic), and your own `'./components/...'` files.",
    "- Every scene MUST literally and visually animate what the narrator is saying in that beat (multi-layered SVG viewBox='0 0 1920 1080', spring physics, moving parts, callouts, zero generic slides).",
    "",
    skillRules ? `DESIGN & MOTION RULES:\n${skillRules}\n` : "",
    "EXACT TIMESTAMPED BEATS:",
    beatLines,
  ]
    .filter(Boolean)
    .join("\n")
}

export const animateModule: FactoryModule = {
  name: "animate",
  stages: [
    {
      name: "scene-brief",
      description: "Aligns script beats to exact voice timestamps and outputs scene-brief.json + a master prompt for local authoring (Cursor / Grok / Gemini).",
      needs: ["script.json", "voice.json"],
      produces: ["scene-brief.json"],
      defaults: { maxAttempts: 1, timeoutMs: 30_000 },
      async run(ctx) {
        const script = await ctx.readJson<ScriptDoc>("script.json")
        const voice = await ctx.readJson<VoiceManifest>("voice.json")
        const aligned = alignBeatsToWords(script, voice)

        const baseScenesRoot = resolve(
          (typeof ctx.episode.params.scenesDir === "string" && ctx.episode.params.scenesDir.trim()) ||
            (process.env.SCENES_DIR ?? "").trim() ||
            "./scenes",
        )
        const scenesDir = join(baseScenesRoot, `episode-${ctx.episode.id}`)
        await mkdir(scenesDir, { recursive: true })

        const beats: SceneBriefItem[] = aligned.map((b, i) => {
          const durationSec = Number((b.endSec - b.startSec).toFixed(2))
          return {
            id: b.id,
            file: `Scene${String(i + 1).padStart(2, "0")}.tsx`,
            heading: b.heading,
            narration: b.narration,
            visualCue: b.visualCue,
            startSec: b.startSec,
            endSec: b.endSec,
            durationSec,
            durationInFrames: Math.max(30, Math.round(durationSec * 30)),
          }
        })

        const brief: SceneBriefDoc = {
          episodeId: ctx.episode.id,
          title: script.title,
          totalDurationSec: voice.mainDurationSec,
          scenesDir,
          beats,
          masterPrompt: buildMasterScenePrompt(script.title, scenesDir, beats),
        }

        ctx.log(`prepared ${beats.length} timestamped beat(s); drop Scene01..Scene${String(beats.length).padStart(2, "0")}.tsx into ${scenesDir}`)
        await ctx.writeJson("scene-brief.json", brief)
      },
    },
    {
      name: "scenes.load",
      description: "Loads locally authored SceneXX.tsx + ./components/*.tsx files from scenes/episode-<id>/ and packs scenes.json.",
      needs: ["script.json", "voice.json", "scene-brief.json"],
      produces: ["scenes.json"],
      defaults: { maxAttempts: 1, timeoutMs: 60_000 },
      async run(ctx) {
        const script = await ctx.readJson<ScriptDoc>("script.json")
        const brief = await ctx.readJson<SceneBriefDoc>("scene-brief.json")

        const allFiles = await collectTsFiles(brief.scenesDir)
        const byName = new Map(allFiles.map((f) => [f.relPath.toLowerCase(), f]))

        const scenes: GeneratedScene[] = []
        const extraFiles: Record<string, string> = {}

        for (const b of brief.beats) {
          const match = byName.get(b.file.toLowerCase())
          if (!match) {
            throw new StageError(
              `Missing ${b.file} in ${brief.scenesDir}. Generate Scene01.tsx..Scene${String(brief.beats.length).padStart(2, "0")}.tsx (using Cursor / Grok / Gemini) and rerun scenes.load.`,
              false,
            )
          }
          // Skip single-file dry-run if the scene imports local ./components/* (Remotion webpack validates those);
          // otherwise run full esbuild+SSR validation now to catch typos early.
          const usesLocalSubcomponents = /from\s+['"]\.\//.test(match.content.replace(/from\s+['"]\.\/primitives['"]/g, ""))
          if (!usesLocalSubcomponents) {
            const err = validateSceneCode(match.content)
            if (err) throw new StageError(`${b.file} failed validation: ${err}`, false)
          }
          scenes.push({
            id: b.id,
            heading: b.heading,
            narration: b.narration,
            startSec: b.startSec,
            endSec: b.endSec,
            durationSec: b.durationSec,
            code: match.content,
          })
        }

        // Pack any supporting sub-components (e.g. components/*.tsx) so Remotion bundles them cleanly.
        const sceneNames = new Set(brief.beats.map((b) => b.file.toLowerCase()))
        for (const f of allFiles) {
          if (!sceneNames.has(f.relPath.toLowerCase())) {
            extraFiles[f.relPath] = f.content
          }
        }

        const numMatch = (script.title + " " + script.fullNarration).match(/\$?\d[\d,.]*(?:%|M|B|K|s|ft|m)?/i)
        const doc: AnimatedScenesDoc = {
          title: script.title,
          thumbnailStat: numMatch ? numMatch[0] : undefined,
          thumbnailStatLabel: brief.beats[0]?.heading,
          scenes,
          extraFiles: Object.keys(extraFiles).length > 0 ? extraFiles : undefined,
        }

        ctx.log(`loaded ${scenes.length} scene(s) + ${Object.keys(extraFiles).length} helper component(s) from ${brief.scenesDir}`)
        await ctx.writeJson("scenes.json", doc)
      },
    },
    {
      name: "animate",
      description: "Writes a unique, bespoke animated React+SVG Remotion scene for every spoken beat, aligned to exact voice timestamps and compile-verified.",
      needs: ["script.json", "voice.json"],
      produces: ["scenes.json"],
      defaults: { maxAttempts: 2, timeoutMs: 600_000 },
      async run(ctx) {
        const script = await ctx.readJson<ScriptDoc>("script.json")
        const voice = await ctx.readJson<VoiceManifest>("voice.json")
        const aligned = alignBeatsToWords(script, voice)

        const scenes: GeneratedScene[] = []
        let prevSummary = ""

        for (let i = 0; i < aligned.length; i++) {
          const b = aligned[i]!
          const durationSec = Number((b.endSec - b.startSec).toFixed(2))
          ctx.log(`coding bespoke scene ${i + 1}/${aligned.length} [${b.heading}] (${b.startSec}s -> ${b.endSec}s)`)

          const code = await ctx.call<LlmProvider, string>("llm", (llm) =>
            generateOneScene(llm, {
              title: script.title,
              beatIndex: i,
              totalBeats: aligned.length,
              heading: b.heading,
              narration: b.narration,
              visualCue: b.visualCue,
              durationSec,
              previousSummary: prevSummary,
              signal: ctx.signal,
            }),
          )

          scenes.push({
            id: b.id,
            heading: b.heading,
            narration: b.narration,
            startSec: b.startSec,
            endSec: b.endSec,
            durationSec,
            code,
          })
          prevSummary = `${b.heading} (${b.visualCue})`
        }

        // Extract a bold number/year from the title or first beat for the thumbnail focal stat
        const numMatch = (script.title + " " + script.fullNarration).match(/\$?\d[\d,.]*(?:%|M|B|K|s|ft|m)?/i)
        const doc: AnimatedScenesDoc = {
          title: script.title,
          thumbnailStat: numMatch ? numMatch[0] : undefined,
          thumbnailStatLabel: aligned[0]?.heading,
          scenes,
        }
        ctx.log(`generated & verified ${scenes.length} unique animated scenes`)
        await ctx.writeJson("scenes.json", doc)
      },
    },
  ],
}
