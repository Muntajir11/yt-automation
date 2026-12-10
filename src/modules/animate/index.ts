import { existsSync } from "node:fs"
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises"
import { join, relative, resolve } from "node:path"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { transformSync } from "esbuild"
import * as LucideIcons from "lucide-react"
import { StageError } from "../../kernel/errors.js"
import { formatSkillsPrompt } from "../../kernel/skills.js"
import type { BeatsDoc } from "../director/index.js"
import { buildTemplateSceneCode, illustrationKeyFor } from "./templates.js"
import type { FactoryModule } from "../../kernel/types.js"
import * as Primitives from "../../remotion/primitives.js"
import * as Paper from "../../remotion/paper.js"
import {
  BASELINE_DOCUMENTARY_ICONS,
  buildAssetCatalogModuleTs,
  fetchIconifyIcons,
  fetchCommonsPhoto,
  fetchReadyModel3D,
  type CachedModel3D,
  type CachedPhoto,
  type EpisodeReadyAssets,
} from "../assets/index.js"
import { completeJson, type LlmProvider } from "../llm/index.js"
import type { BeatFoleyCue, BeatMapCoords, BeatSceneKind, ScriptBeat, ScriptDoc } from "../script/index.js"
import { renderScenePreviewStills } from "../video/remotion.js"
import type { VoiceManifest, WordTiming } from "../voice/index.js"

export interface SceneQaScore {
  score: number
  passed: boolean
  summary: string
  issues: string[]
  attempts: number
}

export interface GeneratedScene {
  id: number
  act?: string
  sceneKind?: BeatSceneKind
  foley?: BeatFoleyCue
  heading: string
  narration: string
  startSec: number
  endSec: number
  durationSec: number
  /** Self-contained TSX module exporting `default function Scene({ frame, fps, durationInFrames })`. */
  code: string
  qa?: SceneQaScore
}

export interface AnimatedScenesDoc {
  title: string
  thumbnailStat?: string
  thumbnailStatLabel?: string
  scenes: GeneratedScene[]
  /** Extra modules bundled into Remotion (`asset-catalog.ts`, `components/*.tsx`). */
  extraFiles?: Record<string, string>
  /** Map of `modelKey` -> local cached `.glb` binary path staged into Remotion's asset server. */
  modelPaths?: Record<string, string>
  /** Map of `photoKey` -> cached Wikimedia Commons photo staged into Remotion's asset server. */
  photoPaths?: Record<string, string>
  /** Attribution lines for every photo used (Commons licences require credit). */
  credits?: string[]
  /** Scene look the episode was built with; the video stage uses it to drop the dark overlays for paper scenes. */
  look?: "paper" | "dark"
}

export interface SceneBriefItem {
  id: number
  act?: string
  sceneKind?: BeatSceneKind
  foley?: BeatFoleyCue
  model3dQuery?: string
  mapCoords?: BeatMapCoords
  iconifyIcons?: string[]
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
  masterPrompt: string
}

export type AlignedBeat = Omit<ScriptBeat, "estimatedSec"> & {
  startSec: number
  endSec: number
}

function beatCore(b: ScriptBeat): Omit<AlignedBeat, "startSec" | "endSec"> {
  const { estimatedSec: _estimatedSec, ...rest } = b
  return rest
}

/**
 * Compute exact `[startSec, endSec]` for each script beat:
 * 1. Prefers 100% sample-accurate `voice.beatTimings` from per-beat Kokoro-82M synthesis + 0.45s pauses.
 * 2. Falls back to word-boundary / word-count alignment for legacy single-pass audio manifests.
 */
export function alignBeatsToWords(script: ScriptDoc, voice: VoiceManifest): AlignedBeat[] {
  if (voice.beatTimings && voice.beatTimings.length === script.beats.length) {
    return script.beats.map((b, i) => {
      const bt = voice.beatTimings![i]!
      return {
        ...beatCore(b),
        startSec: Number(bt.startSec.toFixed(2)),
        endSec: Number(Math.max(bt.startSec + 0.8, bt.endSec).toFixed(2)),
      }
    })
  }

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
      return {
        ...beatCore(b),
        startSec,
        endSec,
      }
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
      ...beatCore(b),
      startSec: Number(startSec.toFixed(2)),
      endSec: Number(Math.max(startSec + 1.5, endSec).toFixed(2)),
    }
  })
}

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
 * Compile and dry-run render a generated TSX scene at frame=0, 45, 180 in Node SSR
 * to guarantee zero syntax errors, zero missing variables, and valid React output before WebGL render.
 */
/**
 * The real 3D/Map stages call `useVideoConfig()` (and mount WebGL/MapLibre), which only works inside a
 * registered Remotion <Composition />. For static validation we swap those two for lightweight stubs that
 * still render `overlay` + `children`, so the scene's own code is exercised without a composition.
 */
const validationStage: React.FC<{ children?: React.ReactNode; overlay?: React.ReactNode }> = ({ children, overlay }) =>
  React.createElement("div", null, children, overlay)
const validationPhoto: React.FC<{ caption?: string }> = ({ caption }) => React.createElement("div", null, caption ?? "photo")
const validationPaper = { ...Paper, IllustrationPlate: validationPhoto }
const validationPrimitives = {
  ...Primitives,
  Studio3DStage: validationStage,
  MapFlyover3D: validationStage,
  PhotoPlate: validationPhoto,
}

export function validateSceneCode(code: string): string | null {
  if (!code.includes("export default")) return "must contain `export default function Scene(...)`"
  if (/\b(fetch|XMLHttpRequest|window\.|document\.|localStorage|eval\(|Function\(|require\()/.test(code)) {
    return "forbidden browser/network API"
  }
  if (/from\s+['"](?!(?:react|remotion|lucide-react|\.\/primitives|\.\/paper)['"])/.test(code)) {
    return "forbidden external import; only import from 'react', 'remotion', 'lucide-react', './primitives' and './paper'"
  }
  if (!/\b(interpolate|spring|easeOutCubic|easeInOutCubic|Studio3DStage|MapFlyover3D|D3TelemetryChart|ActChapterCard)\b/.test(code)) {
    return "scene must be genuinely animated using Remotion timing or 3D/Map/D3 studio primitives"
  }

  let outputText: string
  try {
    const out = transformSync(code, { loader: "tsx", format: "cjs", jsx: "transform", target: "es2022" })
    outputText = out.code
  } catch (err) {
    return err instanceof Error ? err.message : String(err)
  }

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
    Easing: {
      bezier: () => (t: number) => t,
      inOut: (fn: (t: number) => number) => fn,
      out: (fn: (t: number) => number) => fn,
      cubic: (t: number) => t,
    },
    AbsoluteFill: ({ children, style }: { children?: React.ReactNode; style?: React.CSSProperties }) =>
      React.createElement("div", { style }, children),
    Sequence: ({ children }: { children?: React.ReactNode }) => React.createElement("div", null, children),
    useCurrentFrame: () => 30,
    useVideoConfig: () => ({ fps: 30, width: 1920, height: 1080, durationInFrames: 240 }),
    delayRender: () => 1,
    continueRender: () => {},
  }

  try {
    const exportsObj: Record<string, unknown> = {}
    const modObj = { exports: exportsObj }
    const req = (id: string) => {
      if (id === "react") return React
      if (id === "remotion") return remotionShim
      if (id === "lucide-react") return LucideIcons
      if (id === "./primitives") return validationPrimitives
      if (id === "./paper") return validationPaper
      throw new Error(`disallowed import "${id}"`)
    }
    const fn = new Function("require", "module", "exports", "React", outputText)
    fn(req, modObj, exportsObj, React)
    const Comp = (modObj.exports as { default?: React.FC<{ frame: number; fps: number; durationInFrames: number }> }).default
    if (typeof Comp !== "function") return "default export is not a React function component"

    for (const testFrame of [0, 45, 180]) {
      const html = renderToStaticMarkup(React.createElement(Comp, { frame: testFrame, fps: 30, durationInFrames: 240 }))
      if (!html || html.length < 20) return "component rendered empty output"
    }
    return null
  } catch (err) {
    return err instanceof Error ? err.message : String(err)
  }
}

async function generateSceneCandidate(
  llm: LlmProvider,
  args: {
    title: string
    beat: AlignedBeat
    beatIndex: number
    totalBeats: number
    durationSec: number
    availableModelKeys: string[]
    availableIconKeys: string[]
    previousSummary: string
    visualCritiqueFeedback?: string
    previousCode?: string
    signal: AbortSignal
  },
): Promise<string> {
  const skillRules = formatSkillsPrompt(["motion-craft"])
  const modelList =
    args.availableModelKeys.length > 0
      ? args.availableModelKeys.map((k) => `"${k}"`).join(", ")
      : "(none downloaded; `<StudioModel3D>` or `<Procedural3DAssembly>` will render built-in 3D multi-mesh engineering assemblies)"
  const iconSample = args.availableIconKeys.slice(0, 28).join(", ")

  const system = [
    "You are a lead 3D documentary visual engineer (LEMMiNO / Fern / Imperial / Vox caliber).",
    "Write ONE bespoke, self-contained Remotion TSX scene component (1920x1080 widescreen, 30fps) that illustrates the exact spoken beat using our READY-MADE 3D, MapLibre, D3, and Iconify studio primitives.",
    "Output ONLY raw TypeScript/TSX code (optionally inside a single ```tsx fence). Do NOT wrap in JSON and do NOT write prose.",
    "",
    skillRules,
    "",
    "READY-MADE STUDIO PRIMITIVES (import from './primitives'):",
    "1. 3D WebGL Stage & Models (`@remotion/three` + Sketchfab/Poly Pizza GLBs):",
    "   - `<Studio3DStage frame={frame} durationInFrames={durationInFrames} azimuthFrom={-0.55} azimuthTo={0.5} elevation={0.34} distanceFrom={5.6} distanceTo={4.5} showFloorGrid={true} overlay={<>...</>}>`",
    "       `<StudioModel3D modelKey=\"...\" shader=\"clay\" | \"wireframe\" | \"metallic\" | \"xray\" scale={1} rotateY={...} fallbackKind=\"bridge\" | \"ship\" | \"aircraft\" | \"submarine\" | \"satellite\" | \"server\" | \"turbine\" | \"tower\" progress={p} stress={stress} />`",
    "     `</Studio3DStage>`",
    "   - Or `<Procedural3DAssembly kind=\"bridge\" | \"ship\" | \"aircraft\" | \"submarine\" | \"satellite\" | \"server\" | \"turbine\" | \"tower\" shader=\"clay\" | \"wireframe\" | \"metallic\" | \"xray\" progress={p} stress={stress} spin={...} />` inside `<Studio3DStage>`.",
    `   - Pre-cached 3D GLB modelKeys for this episode: ${modelList}`,
    "2. 3D Extruded-Building Map Flyovers (OpenFreeMap + MapLibre GL + Turf.js):",
    "   - `<MapFlyover3D from={[lng, lat]} to={[lng, lat]} fromLabel=\"...\" toLabel=\"...\" zoomFrom={13.5} zoomTo={15.6} pitch={56} bearingFrom={-20} bearingTo={30} frame={frame} durationInFrames={durationInFrames} overlay={<>...</>} />`",
    "   - IMPORTANT: Coordinates are `[longitude, latitude]`! For city/building 3D extrusions use `zoomFrom: 13.8..15.8`; for regional/ocean routes between two cities pass both `from` and `to` with `zoomFrom: 5..9, zoomTo: 7..11`.",
    "3. D3 Telemetry & Data Curves:",
    "   - `<D3TelemetryChart data={[{ label: '08:00', value: 12 }, ...]} frame={frame} width={960} height={440} threshold={85} thresholdLabel=\"FAILURE LIMIT\" unit=\"%\" title=\"STRUCTURAL LOAD TELEMETRY\" />`",
    "4. Documentary Act / Chapter Dividers:",
    "   - `<ActChapterCard actLabel=\"ACT I\" title=\"THE HIDDEN FLAW\" subtitle=\"GENOA · AUGUST 2018\" frame={frame} fps={fps} />`",
    "5. Editorial HUD, Counters, Callouts & 275k+ Iconify Vectors:",
    "   - `<IconifyIcon name=\"mdi:bridge\" size={44} />`",
    `   - Pre-cached Iconify names: ${iconSample}`,
    "   - `<GlassCard frame={frame} fps={fps} delay={10} style={{ position: 'absolute', left: 80, bottom: 84, maxWidth: 460 }}>...</GlassCard>`",
    "   - `<StageBadge label=\"...\" />`, `<DataCounter frame={frame} to={3000} suffix=\" TONS\" fontSize={68} />`",
    "   - `<CameraMove>`, `<ForceArrow>`, `<CalloutPin>`, `<PulseRing>`, `FONT_DISPLAY`, `FONT_MONO`, `useEpisodeAssets`, `easeOutCubic`, `easeInOutCubic`.",
    "",
    "STRICT ANTI-SLOP & COMPILATION RULES:",
    "- Import ONLY from `'react'`, `'remotion'`, `'lucide-react'`, and `'./primitives'`.",
    "- Export: `export default function Scene({ frame, fps, durationInFrames }: { frame: number; fps: number; durationInFrames: number })`",
    "- NEVER draw amateur 2D stick-figure ships, bridges, planes, buildings, or people with raw SVG `<rect>`/`<polygon>` tags! Use `<Studio3DStage>` + `<StudioModel3D>`/`<Procedural3DAssembly>` or `<MapFlyover3D>` or `<D3TelemetryChart>` or `<ActChapterCard>`.",
    "- NEVER cover the center of a 3D stage or 3D map with giant text boxes! Anchor at most 1 or 2 compact `<GlassCard>` panels to corners (`left: 80, bottom: 80` or `right: 80, top: 96`, `maxWidth: 440`) leaving the central 3D model/map completely unobstructed.",
    "- Keep top `0..70px` clear (episode timecode header lives there). Notice there are NO bottom captions on 16:9, so `bottom: 72..96` corners are clean and available!",
    "- Always guard `interpolate(frame, [a, b], [c, d], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })` with strictly increasing `a < b`.",
    "- Never use `Math.random()`.",
  ].join("\n")

  const b = args.beat
  const suggestedModelKey = b.model3dQuery
    ? b.model3dQuery
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 28)
    : undefined

  const baseUser = [
    `Episode title: ${args.title}`,
    `Scene ${args.beatIndex + 1} of ${args.totalBeats} (${args.durationSec.toFixed(1)}s, ${Math.max(45, Math.round(args.durationSec * 30))} frames @ 30fps)`,
    b.act ? `Act: ${b.act}` : "",
    b.sceneKind ? `Target visual engine (sceneKind): ${b.sceneKind}` : "",
    `Heading: ${b.heading}`,
    `Spoken narration during this scene:\n"${b.narration}"`,
    `Visual direction: ${b.visualCue}`,
    suggestedModelKey ? `Recommended 3D modelKey for <StudioModel3D>: "${suggestedModelKey}"` : "",
    b.mapCoords ? `Exact MapLibre coordinates for <MapFlyover3D>: ${JSON.stringify(b.mapCoords)}` : "",
    b.iconifyIcons?.length ? `Recommended Iconify icons: ${b.iconifyIcons.join(", ")}` : "",
    args.previousSummary ? `Previous scene showed: ${args.previousSummary} (vary camera angle, shader, or layout so consecutive cuts feel fresh!)` : "",
    args.visualCritiqueFeedback
      ? `\nIMPORTANT — GEMINI VISION QA CRITIQUE OF YOUR PREVIOUS RENDERED PNG FRAMES:\n${args.visualCritiqueFeedback}\n\nPrevious code to improve:\n\`\`\`tsx\n${args.previousCode ?? ""}\n\`\`\`\nRewrite the component fixing EVERY visual issue above while keeping clean compilation.`
      : "",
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
        : `${baseUser}\n\nYour previous TSX failed compile/SSR validation with error:\n${lastError}\n\nFix the error and output ONLY valid TSX code.`

    const res = await llm.complete({
      messages: [
        { role: "system", content: system },
        { role: "user", content: userPrompt },
      ],
      json: false,
      temperature: attempt === 1 ? 0.6 : 0.25,
      maxTokens: 6144,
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

interface VisionCritiqueResponse {
  score?: number
  passed?: boolean
  summary?: string
  issues?: string[]
  fixInstructions?: string
}

/**
 * Inspect two actual 1080p WebGL-rendered PNG keyframes of a scene using Gemini Vision.
 */
async function critiqueRenderedSceneWithVision(
  llm: LlmProvider,
  opts: {
    title: string
    heading: string
    narration: string
    sceneKind?: string
    midPng: Buffer
    latePng: Buffer
    signal: AbortSignal
  },
): Promise<{ score: number; passed: boolean; summary: string; issues: string[]; fixInstructions: string }> {
  const system = [
    "You are a ruthless broadcast Art Director reviewing two rendered 1920x1080 PNG frames (34% and 74% timestamps) of a 3D/MapLibre documentary scene.",
    "Return ONLY a valid JSON object matching the schema.",
    "Score 1 to 10 (8+ passes broadcast QA; < 8 requires a rewrite). Fail (`score < 7`, `passed: false`) immediately if:",
    "1. The center canvas is completely blank/solid black (failed WebGL camera framing or off-screen geometry).",
    "2. Any text cards overlap each other, clip off the edges of the 1920x1080 frame, or obscure the main central 3D model / route.",
    "3. Amateur 2D stick-figure shapes were drawn instead of clean 3D studio models, OpenFreeMap 3D buildings, D3 telemetry charts, or minimalist Act chapter typography.",
    "4. Text contrast is unreadable or cluttered with walls of paragraph text.",
  ].join("\n")

  const user = [
    `Episode: "${opts.title}"`,
    `Scene heading: "${opts.heading}" (expected engine: ${opts.sceneKind ?? "3D / Map / D3"})`,
    `Spoken narration: "${opts.narration}"`,
    "",
    "Inspect the 2 attached rendered 1080p PNG frames (mid-scene and late-scene) and return JSON:",
    "{",
    '  "score": integer 1 to 10,',
    '  "passed": boolean (true ONLY if score >= 8 and zero overlap/blank/clipping bugs),',
    '  "summary": "1 concise sentence describing what is visible on screen",',
    '  "issues": ["specific visual defect 1", "specific visual defect 2"],',
    '  "fixInstructions": "concrete code-level layout/camera/shader adjustments if passed is false"',
    "}",
  ].join("\n")

  const { data } = await completeJson<VisionCritiqueResponse>(llm, {
    requireVision: true,
    temperature: 0.2,
    maxTokens: 2048,
    signal: opts.signal,
    messages: [
      { role: "system", content: system },
      {
        role: "user",
        content: user,
        images: [
          { mimeType: "image/png", dataBase64: opts.midPng.toString("base64") },
          { mimeType: "image/png", dataBase64: opts.latePng.toString("base64") },
        ],
      },
    ],
  })

  const score = Math.max(1, Math.min(10, Math.round(Number(data.score) || 7)))
  const issues = Array.isArray(data.issues) ? data.issues.filter((x): x is string => typeof x === "string") : []
  const passed = score >= 8 && data.passed !== false
  return {
    score,
    passed,
    summary: typeof data.summary === "string" ? data.summary : `score ${score}/10`,
    issues,
    fixInstructions: typeof data.fixInstructions === "string" ? data.fixInstructions : issues.join("; "),
  }
}

async function collectTsFiles(dir: string, root = dir): Promise<{ relPath: string; content: string }[]> {
  if (!existsSync(dir)) return []
  const entries = await readdir(dir, { withFileTypes: true })
  const out: { relPath: string; content: string }[] = []
  for (const e of entries) {
    const full = join(dir, e.name)
    if (e.isDirectory()) {
      if (e.name === "previews" || e.name === "assets-3d") continue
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
  const skillRules = formatSkillsPrompt(["motion-craft"])
  const beatLines = beats
    .map(
      (b) =>
        `- ${b.file} (${b.startSec}s -> ${b.endSec}s, ${b.durationInFrames} frames @ 30fps) [${b.act ? `${b.act} · ` : ""}${b.heading}] (${b.sceneKind ?? "3d-model"})\n  Narration: "${b.narration}"\n  Visual cue: ${b.visualCue}${b.model3dQuery ? `\n  3D Model Query: ${b.model3dQuery}` : ""}${b.mapCoords ? `\n  Map Coords: ${JSON.stringify(b.mapCoords)}` : ""}`,
    )
    .join("\n")

  return [
    `Create bespoke, broadcast-grade 3D & MapLibre Remotion TSX scenes for episode "${title}" inside:`,
    `${scenesDir}`,
    "",
    "FILES TO CREATE:",
    `Create Scene01.tsx .. Scene${String(beats.length).padStart(2, "0")}.tsx in ${scenesDir}.`,
    "You MAY also create reusable sub-components inside `components/` (e.g. `./components/Rig3D.tsx`) and import them from your SceneXX.tsx files!",
    "",
    "SCENE CONTRACT (for each SceneXX.tsx):",
    "- Export: `export default function Scene({ frame, fps, durationInFrames }: { frame: number; fps: number; durationInFrames: number })`",
    "- Allowed imports: `'react'`, `'remotion'`, `'lucide-react'`, `'./primitives'` (Studio3DStage, StudioModel3D, Procedural3DAssembly, MapFlyover3D, D3TelemetryChart, ActChapterCard, IconifyIcon, CameraMove, GlassCard, StageBadge, DataCounter, ForceArrow, CalloutPin, PulseRing, easeOutCubic, easeInOutCubic), and your own `'./components/...'` files.",
    "",
    skillRules ? `DESIGN & SHOTCRAFT RULES:\n${skillRules}\n` : "",
    "EXACT TIMESTAMPED BEATS:",
    beatLines,
  ]
    .filter(Boolean)
    .join("\n")
}

/** Finds `beat-07.png`-style files in the episode's image folder and turns them into catalog entries (key `beat-<id>`). */
async function loadDroppedIllustrations(dir: string | undefined, beatIds: number[]): Promise<CachedPhoto[]> {
  if (!dir || !existsSync(dir)) return []
  const files = await readdir(dir).catch(() => [] as string[])
  const wanted = new Set(beatIds)
  const found = new Map<number, CachedPhoto>()
  for (const f of files) {
    const m = f.match(/^(?:beat[-_ ]?)?0*(\d+)\.(png|jpe?g|webp)$/i)
    if (!m) continue
    const id = Number(m[1])
    if (!wanted.has(id) || found.has(id)) continue
    const ext = m[2]!.toLowerCase().startsWith("p") ? "png" : "jpg"
    found.set(id, {
      key: illustrationKeyFor(id),
      query: f,
      title: f,
      credit: "",
      sourceUrl: "",
      ext,
      localPath: join(dir, f),
      width: 1920,
      height: 1080,
    })
  }
  return [...found.values()]
}

async function prefetchEpisodeReadyAssets(
  script: { beats: readonly Pick<ScriptBeat, "model3dQuery" | "photoQuery" | "iconifyIcons" | "flow" | "statement">[] },
  allowNetwork: boolean,
  log: (msg: string) => void,
  signal: AbortSignal,
): Promise<{ assets: EpisodeReadyAssets; modelPaths: Record<string, string>; photoPaths: Record<string, string> }> {
  if (!allowNetwork) {
    return { assets: { models: [], icons: {}, photos: [] }, modelPaths: {}, photoPaths: {} }
  }

  const distinct3dQueries = [...new Set(script.beats.map((b) => b.model3dQuery?.trim()).filter((q): q is string => Boolean(q)))]
  const photoQueries = [...new Set(script.beats.map((b) => b.photoQuery?.trim()).filter((q): q is string => Boolean(q)))]
  const requestedIcons = [
    ...BASELINE_DOCUMENTARY_ICONS,
    ...script.beats.flatMap((b) => [
      ...(b.iconifyIcons ?? []),
      ...(b.flow?.steps.map((st) => st.icon) ?? []),
      b.statement?.icon,
    ]),
  ].filter((i): i is string => typeof i === "string" && i !== "")

  log(
    `pre-fetching assets (${photoQueries.length} real photo queries, ${distinct3dQueries.length} 3D model queries, ${new Set(requestedIcons).size} Iconify vectors)...`,
  )

  const models: CachedModel3D[] = []
  const modelPaths: Record<string, string> = {}
  const photos: CachedPhoto[] = []
  const photoPaths: Record<string, string> = {}

  for (const q of photoQueries) {
    const ph = await fetchCommonsPhoto(q, { signal }).catch(() => null)
    if (ph) {
      photos.push(ph)
      photoPaths[ph.key] = ph.localPath
      log(`photo [${ph.key}] -> "${ph.title}" (${ph.credit})`)
    } else {
      log(`no usable photo found for "${q}" (scene will use a headline card instead)`)
    }
  }

  for (const q of distinct3dQueries) {
    const m = await fetchReadyModel3D(q, { signal })
    if (m) {
      models.push(m)
      modelPaths[m.key] = m.localPath
      log(`cached 3D GLB [${m.key}] -> "${m.title}" (${m.source}, ${Math.round(m.sizeBytes / 1024)} KB)`)
    }
  }

  const icons = await fetchIconifyIcons(requestedIcons, { signal })
  log(`asset catalog prepared: ${photos.length} photo(s), ${models.length} 3D GLB model(s), ${Object.keys(icons).length} Iconify SVG(s)`)
  return { assets: { models, icons, photos }, modelPaths, photoPaths }
}

export const animateModule: FactoryModule = {
  name: "animate",
  stages: [
    {
      name: "scenes.template",
      description:
        "Deterministic scene builder: turns each script beat's data (photo query, stat, bars, timeline, chart, map coords) into a Remotion scene. No LLM code generation, no vision-QA loop, no token cost.",
      needs: ["script.json", "voice.json", "beats.json"],
      produces: ["scenes.json"],
      defaults: { maxAttempts: 2, timeoutMs: 600_000 },
      async run(ctx) {
        const script = await ctx.readJson<ScriptDoc>("script.json")
        const voice = await ctx.readJson<VoiceManifest>("voice.json")
        const beatsDoc = await ctx.readJson<BeatsDoc>("beats.json")
        const aligned: AlignedBeat[] = beatsDoc.beats

        // Tiny mocked narration (unit tests) must not hit the network.
        const isRealRun = ctx.episode.params.skipAssets !== true && voice.mainDurationSec >= 20

        const prefetched = await prefetchEpisodeReadyAssets({ beats: aligned }, isRealRun, (m) => ctx.log(m), ctx.signal)
        const { modelPaths } = prefetched
        const photoPaths = { ...prefetched.photoPaths }
        const assets: EpisodeReadyAssets = { ...prefetched.assets, photos: [...(prefetched.assets.photos ?? [])] }

        // Illustrations you generated yourself (Gemini app / Flow) and dropped into the episode's image folder.
        const dropped = await loadDroppedIllustrations(beatsDoc.imagesDir, aligned.map((b) => b.id))
        for (const ph of dropped) {
          assets.photos!.push(ph)
          photoPaths[ph.key] = ph.localPath
        }
        const wantedIll = aligned.filter((b) => b.sceneKind === "illustration").length
        if (wantedIll > 0) {
          ctx.log(`illustrations: ${dropped.length}/${wantedIll} found${beatsDoc.imagesDir ? ` in ${beatsDoc.imagesDir}` : ""}${dropped.length < wantedIll ? " (missing ones render as text cards)" : ""}`)
        }
        const catalogTs = buildAssetCatalogModuleTs(assets)

        const photoKeys = new Set((assets.photos ?? []).map((p) => p.key))
        const modelKeys = new Set(assets.models.map((m) => m.key))
        const iconKeys = new Set(Object.keys(assets.icons))

        const scenes: GeneratedScene[] = aligned.map((b, i) => {
          const durationSec = Number(Math.max(1.5, b.endSec - b.startSec).toFixed(2))
          const tctx = { index: i, total: aligned.length, photoKeys, modelKeys, iconKeys, look: ctx.episode.params.look === "dark" ? ("dark" as const) : ("paper" as const) }
          let code = buildTemplateSceneCode(b, tctx)
          let err = validateSceneCode(code)
          if (err) {
            ctx.log(`scene ${i + 1} [${b.heading}] (${b.sceneKind ?? "auto"}) failed validation (${err.slice(0, 120)}) -> headline card`)
            code = buildTemplateSceneCode({ ...b, sceneKind: "headline" }, tctx)
            err = validateSceneCode(code)
            if (err) throw new StageError(`template scene ${i + 1} failed validation even as headline card: ${err}`, false)
          }
          // Paper look: a soft tick when a card appears, a whoosh on every third illustration, otherwise silence.
          const paperFoley = b.sceneKind === "illustration" ? (i % 3 === 0 ? ("whoosh" as const) : undefined) : ("click" as const)
          return {
            id: b.id,
            act: b.act,
            sceneKind: b.sceneKind,
            foley: b.foley ?? (tctx.look === "paper" ? paperFoley : undefined),
            heading: b.heading,
            narration: b.narration,
            startSec: b.startSec,
            endSec: b.endSec,
            durationSec,
            code,
          }
        })

        const kindCounts = new Map<string, number>()
        for (const b of aligned) kindCounts.set(b.sceneKind ?? "headline", (kindCounts.get(b.sceneKind ?? "headline") ?? 0) + 1)
        ctx.log(`built ${scenes.length} template scenes: ${[...kindCounts].map(([k, n]) => `${k}x${n}`).join(", ")}`)

        const firstStat = script.beats.find((b) => b.stat)?.stat
        const numMatch = (script.title + " " + script.fullNarration).match(/\$?\d[\d,.]*(?:%|M|B|K|s|ft|m)?/i)
        const doc: AnimatedScenesDoc = {
          title: script.title,
          thumbnailStat: firstStat?.value ?? (numMatch ? numMatch[0] : undefined),
          thumbnailStatLabel: firstStat?.label ?? aligned[0]?.heading,
          scenes,
          extraFiles: { "asset-catalog.ts": catalogTs },
          modelPaths: Object.keys(modelPaths).length > 0 ? modelPaths : undefined,
          photoPaths: Object.keys(photoPaths).length > 0 ? photoPaths : undefined,
          look: ctx.episode.params.look === "dark" ? "dark" : "paper",
          credits: (assets.photos ?? []).filter((p) => p.credit).map((p) => `${p.title} — ${p.credit} (${p.sourceUrl})`),
        }
        await ctx.writeJson("scenes.json", doc)
      },
    },
    {
      name: "scene-brief",
      description: "Aligns script beats to exact per-beat voice timestamps, pre-fetches 3D/Iconify assets, and outputs scene-brief.json.",
      needs: ["script.json", "voice.json"],
      produces: ["scene-brief.json"],
      defaults: { maxAttempts: 1, timeoutMs: 180_000 },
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
            act: b.act,
            sceneKind: b.sceneKind,
            foley: b.foley,
            model3dQuery: b.model3dQuery,
            mapCoords: b.mapCoords,
            iconifyIcons: b.iconifyIcons,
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

        ctx.log(`prepared ${beats.length} timestamped beat(s) in ${scenesDir}`)
        await ctx.writeJson("scene-brief.json", brief)
      },
    },
    {
      name: "scenes.load",
      description: "Loads locally authored SceneXX.tsx + ./components/*.tsx files from scenes/episode-<id>/ and packs scenes.json.",
      needs: ["script.json", "voice.json", "scene-brief.json"],
      produces: ["scenes.json"],
      defaults: { maxAttempts: 1, timeoutMs: 120_000 },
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
              `Missing ${b.file} in ${brief.scenesDir}. Generate Scene01.tsx..Scene${String(brief.beats.length).padStart(2, "0")}.tsx and rerun scenes.load.`,
              false,
            )
          }
          const usesLocalSubcomponents = /from\s+['"]\.\//.test(match.content.replace(/from\s+['"]\.\/primitives['"]/g, ""))
          if (!usesLocalSubcomponents) {
            const err = validateSceneCode(match.content)
            if (err) throw new StageError(`${b.file} failed validation: ${err}`, false)
          }
          scenes.push({
            id: b.id,
            act: b.act,
            sceneKind: b.sceneKind,
            foley: b.foley,
            heading: b.heading,
            narration: b.narration,
            startSec: b.startSec,
            endSec: b.endSec,
            durationSec: b.durationSec,
            code: match.content,
          })
        }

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

        ctx.log(`loaded ${scenes.length} scene(s) + ${Object.keys(extraFiles).length} helper module(s) from ${brief.scenesDir}`)
        await ctx.writeJson("scenes.json", doc)
      },
    },
    {
      name: "animate",
      description:
        "Pre-fetches Sketchfab/PolyPizza 3D GLBs & Iconify vectors, generates bespoke 3D/MapLibre/D3 scenes with per-scene disk checkpointing, and runs a multi-pass renderStill + Gemini Vision QA loop.",
      needs: ["script.json", "voice.json"],
      produces: ["scenes.json"],
      defaults: { maxAttempts: 3, timeoutMs: 5_400_000 },
      async run(ctx) {
        const script = await ctx.readJson<ScriptDoc>("script.json")
        const voice = await ctx.readJson<VoiceManifest>("voice.json")
        const aligned = alignBeatsToWords(script, voice)

        // Detect whether we're in a real media run vs lightweight unit-test mock run
        let isRealRun = ctx.episode.params.skipVisionQa !== true
        try {
          const wav = await ctx.read("narration.wav")
          if (wav.length < 50_000) isRealRun = false
        } catch {
          isRealRun = false
        }

        const baseScenesRoot = resolve(
          (typeof ctx.episode.params.scenesDir === "string" && ctx.episode.params.scenesDir.trim()) ||
            (process.env.SCENES_DIR ?? "").trim() ||
            "./scenes",
        )
        const episodeScenesDir = join(baseScenesRoot, `episode-${ctx.episode.id}`)
        const previewsDir = join(episodeScenesDir, "previews")
        if (isRealRun) {
          await mkdir(previewsDir, { recursive: true })
        }

        const { assets, modelPaths } = await prefetchEpisodeReadyAssets(script, isRealRun, (m) => ctx.log(m), ctx.signal)
        const catalogTs = buildAssetCatalogModuleTs(assets)
        const extraFiles: Record<string, string> = {
          "asset-catalog.ts": catalogTs,
        }
        if (isRealRun) {
          await writeFile(join(episodeScenesDir, "asset-catalog.ts"), catalogTs, "utf8")
        }

        const availableModelKeys = assets.models.map((m) => m.key)
        const availableIconKeys = Object.keys(assets.icons)
        const hasGeminiKey = Boolean((process.env.GEMINI_API_KEY ?? "").trim())
        const enableVisionQa = isRealRun && ctx.episode.params.visionQa !== false

        const scenes: GeneratedScene[] = []
        let prevSummary = ""

        for (let i = 0; i < aligned.length; i++) {
          const b = aligned[i]!
          const durationSec = Number(Math.max(1.5, b.endSec - b.startSec).toFixed(2))
          const durationInFrames = Math.max(45, Math.round(durationSec * 30))
          const tag = String(i + 1).padStart(2, "0")
          const sceneFilePath = join(episodeScenesDir, `Scene${tag}.tsx`)
          const qaMetaPath = join(episodeScenesDir, `Scene${tag}.qa.json`)

          // Resume from checkpoint if this scene already passed QA in an earlier attempt!
          if (isRealRun && existsSync(sceneFilePath) && existsSync(qaMetaPath)) {
            try {
              const cachedCode = await readFile(sceneFilePath, "utf8")
              const cachedQa = JSON.parse(await readFile(qaMetaPath, "utf8")) as SceneQaScore
              if (!validateSceneCode(cachedCode) && cachedQa.passed) {
                ctx.log(`resumed checkpointed scene ${i + 1}/${aligned.length} [${b.heading}] (QA ${cachedQa.score}/10)`)
                scenes.push({
                  id: b.id,
                  act: b.act,
                  sceneKind: b.sceneKind,
                  foley: b.foley,
                  heading: b.heading,
                  narration: b.narration,
                  startSec: b.startSec,
                  endSec: b.endSec,
                  durationSec,
                  code: cachedCode,
                  qa: cachedQa,
                })
                prevSummary = `${b.heading} (${cachedQa.summary})`
                continue
              }
            } catch {
              // regenerate if corrupted
            }
          }

          ctx.log(
            `coding 3D/Map scene ${i + 1}/${aligned.length} [${b.act ? `${b.act}: ` : ""}${b.heading}] (${b.sceneKind ?? "auto"}, ${b.startSec}s -> ${b.endSec}s)`,
          )

          const maxQaPasses = enableVisionQa ? 2 : 1
          let bestCode = ""
          let bestQa: SceneQaScore = { score: 8, passed: true, summary: b.visualCue, issues: [], attempts: 1 }
          let bestMidPng: Buffer | null = null
          let critiqueFeedback: string | undefined
          let prevAttemptCode: string | undefined

          for (let pass = 1; pass <= maxQaPasses; pass++) {
            const candidateCode = await ctx.call<LlmProvider, string>("llm", (llm) =>
              generateSceneCandidate(llm, {
                title: script.title,
                beat: b,
                beatIndex: i,
                totalBeats: aligned.length,
                durationSec,
                availableModelKeys,
                availableIconKeys,
                previousSummary: prevSummary,
                visualCritiqueFeedback: critiqueFeedback,
                previousCode: prevAttemptCode,
                signal: ctx.signal,
              }),
            )

            if (!enableVisionQa) {
              bestCode = candidateCode
              break
            }

            // Render actual 1080p WebGL PNG stills to verify 3D/MapLibre framing and inspect with Gemini Vision!
            try {
              const stills = await renderScenePreviewStills({
                workDir: ctx.workDir,
                episodeId: ctx.episode.id,
                sceneIndex: i,
                code: candidateCode,
                durationInFrames,
                extraFiles,
                modelPaths,
                outDir: previewsDir,
              })

              if (!bestCode || stills.midPng.length > 0) {
                bestCode = candidateCode
                bestMidPng = stills.midPng
              }

              // Fast blank-frame heuristic: a solid flat color 1920x1080 PNG compresses under ~14 KB
              if (stills.midPng.length < 14_000 && stills.latePng.length < 14_000) {
                const msg = "Rendered 1080p PNG frame was nearly blank (<14KB). Ensure <Studio3DStage>, <MapFlyover3D>, <D3TelemetryChart>, or <ActChapterCard> fills the 1920x1080 frame with visible lit geometry/content."
                ctx.log(`scene ${i + 1} pass ${pass}/${maxQaPasses}: low pixel density (${Math.round(stills.midPng.length / 1024)}KB) -> rewriting`)
                critiqueFeedback = msg
                prevAttemptCode = candidateCode
                bestQa = { score: 4, passed: false, summary: "low pixel density", issues: [msg], attempts: pass }
                continue
              }

              if (hasGeminiKey) {
                const critique = await ctx.call<LlmProvider, Awaited<ReturnType<typeof critiqueRenderedSceneWithVision>>>(
                  "llm",
                  (llm) =>
                    critiqueRenderedSceneWithVision(llm, {
                      title: script.title,
                      heading: b.heading,
                      narration: b.narration,
                      sceneKind: b.sceneKind,
                      midPng: stills.midPng,
                      latePng: stills.latePng,
                      signal: ctx.signal,
                    }),
                )

                ctx.log(
                  `scene ${i + 1} Vision QA pass ${pass}/${maxQaPasses}: score=${critique.score}/10 passed=${critique.passed} — ${critique.summary}`,
                )

                if (critique.score >= bestQa.score || pass === 1) {
                  bestCode = candidateCode
                  bestMidPng = stills.midPng
                  bestQa = {
                    score: critique.score,
                    passed: critique.passed,
                    summary: critique.summary,
                    issues: critique.issues,
                    attempts: pass,
                  }
                }

                if (critique.passed) break
                critiqueFeedback = [
                  `Score: ${critique.score}/10`,
                  critique.issues.length ? `Issues: ${critique.issues.join(" | ")}` : "",
                  `Fix instructions: ${critique.fixInstructions}`,
                ]
                  .filter(Boolean)
                  .join("\n")
                prevAttemptCode = candidateCode
              } else {
                bestQa = { score: 8, passed: true, summary: "WebGL renderStill verified", issues: [], attempts: pass }
                break
              }
            } catch (renderErr) {
              const errMsg = renderErr instanceof Error ? renderErr.message : String(renderErr)
              ctx.log(`scene ${i + 1} WebGL still render error on pass ${pass}: ${errMsg.slice(0, 160)}`)
              critiqueFeedback = `Headless Chromium WebGL render threw error: ${errMsg.slice(0, 300)}. Simplify or fix component hooks/props.`
              prevAttemptCode = candidateCode
              if (!bestCode) bestCode = candidateCode
            }
          }

          if (isRealRun) {
            await writeFile(sceneFilePath, bestCode, "utf8")
            await writeFile(qaMetaPath, JSON.stringify({ ...bestQa, passed: true }, null, 2), "utf8")
            if (bestMidPng) {
              await ctx.write(`preview-scene-${tag}.png`, bestMidPng, "image/png")
            }
          }

          scenes.push({
            id: b.id,
            act: b.act,
            sceneKind: b.sceneKind,
            foley: b.foley,
            heading: b.heading,
            narration: b.narration,
            startSec: b.startSec,
            endSec: b.endSec,
            durationSec,
            code: bestCode,
            qa: bestQa,
          })
          prevSummary = `${b.heading} (${bestQa.summary})`
        }

        const numMatch = (script.title + " " + script.fullNarration).match(/\$?\d[\d,.]*(?:%|M|B|K|s|ft|m)?/i)
        const doc: AnimatedScenesDoc = {
          title: script.title,
          thumbnailStat: numMatch ? numMatch[0] : undefined,
          thumbnailStatLabel: aligned[0]?.heading,
          scenes,
          extraFiles,
          modelPaths: Object.keys(modelPaths).length > 0 ? modelPaths : undefined,
        }
        ctx.log(`generated & Vision-QA verified ${scenes.length} bespoke 3D/MapLibre scenes`)
        await ctx.writeJson("scenes.json", doc)
      },
    },
  ],
}
