import { createReadStream, existsSync, statSync } from "node:fs"
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises"
import { createServer, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { cpus } from "node:os"
import { dirname, extname, join, relative, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import { execFile } from "node:child_process"
import { promisify } from "node:util"
import { bundle } from "@remotion/bundler"
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer"
import { StageError } from "../../kernel/errors.js"
import type { EpisodeVideoProps, ShortVideoProps, ThumbnailProps } from "../../remotion/types.js"
import type { SfxUrls, VfxEpisodeProps, VfxShortProps, VfxThumbnailProps } from "../../remotion/vfx/types.js"
import type { MediaProvider, RenderThumbnailRequest, RenderVideoRequest } from "./ffmpeg.js"

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".mp4": "video/mp4",
}

const execFileP = promisify(execFile)
const CHROMIUM_WEBGL_OPTS = { gl: "angle" as const }

/** Parallel Chromium tabs for the main render. WebGL scenes are heavy, so stay well below the core count. */
function renderConcurrency(): number {
  const n = Number((process.env.RENDER_CONCURRENCY ?? "").trim())
  if (Number.isInteger(n) && n >= 1) return Math.min(n, 12)
  return Math.max(2, Math.min(4, Math.floor(cpus().length / 4)))
}

let cachedBundle: Promise<string> | null = null

function getProjectRoot(): string {
  const here = dirname(fileURLToPath(import.meta.url))
  return resolve(here, "../../..")
}

function getBundleLocation(): Promise<string> {
  if (!cachedBundle) {
    const here = dirname(fileURLToPath(import.meta.url))
    const tsEntry = resolve(here, "../../remotion/index.ts")
    const jsEntry = resolve(here, "../../remotion/index.js")
    const entryPoint = existsSync(tsEntry) ? tsEntry : jsEntry
    cachedBundle = bundle({
      entryPoint,
      webpackOverride: (config) => ({
        ...config,
        resolve: {
          ...config.resolve,
          extensionAlias: {
            ".js": [".ts", ".tsx", ".js"],
            ...(config.resolve?.extensionAlias ?? {}),
          },
        },
      }),
    }).catch((err) => {
      cachedBundle = null
      throw err
    })
  }
  return cachedBundle
}

/** Tiny ephemeral HTTP server exposing `rootDir` on 127.0.0.1 with Range/206 + CORS support for Chromium audio, video & 3D GLBs. */
export async function startAssetServer(rootDir: string): Promise<{
  baseUrl: string
  urlFor: (filePath: string) => string
  close: () => Promise<void>
}> {
  const root = resolve(rootDir)
  const server: Server = createServer((req, res) => {
    const rawPath = decodeURIComponent((req.url ?? "/").split("?")[0] ?? "/")
    const full = resolve(root, rawPath.replace(/^\/+/, ""))
    if (full !== root && !full.startsWith(root + sep)) {
      res.writeHead(403)
      return res.end()
    }
    let size: number
    try {
      size = statSync(full).size
    } catch {
      res.writeHead(404)
      return res.end()
    }
    const ct = MIME[extname(full).toLowerCase()] ?? "application/octet-stream"
    const range = req.headers.range
    if (range) {
      const m = range.match(/bytes=(\d+)-(\d*)/)
      const start = m ? Number(m[1]) : 0
      const end = m && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1
      res.writeHead(206, {
        "content-type": ct,
        "content-length": end - start + 1,
        "content-range": `bytes ${start}-${end}/${size}`,
        "accept-ranges": "bytes",
        "access-control-allow-origin": "*",
      })
      createReadStream(full, { start, end }).pipe(res)
      return
    }
    res.writeHead(200, {
      "content-type": ct,
      "content-length": size,
      "accept-ranges": "bytes",
      "access-control-allow-origin": "*",
    })
    if (req.method === "HEAD") return res.end()
    createReadStream(full).pipe(res)
  })
  await new Promise<void>((resolveListen) => server.listen(0, "127.0.0.1", resolveListen))
  const { port } = server.address() as AddressInfo
  const baseUrl = `http://127.0.0.1:${port}`
  return {
    baseUrl,
    urlFor(filePath: string) {
      const rel = relative(root, resolve(filePath)).split(sep).map(encodeURIComponent).join("/")
      return `${baseUrl}/${rel}`
    },
    close: () => new Promise<void>((r) => server.close(() => r())),
  }
}

/** Copy cached Wikimedia photos next to the 3D models so the Remotion asset server can serve them. */
async function stagePhotos(workDir: string, photoPaths?: Record<string, string>): Promise<void> {
  if (!photoPaths || Object.keys(photoPaths).length === 0) return
  const destDir = join(workDir, "assets-photos")
  await mkdir(destDir, { recursive: true })
  for (const [key, srcPath] of Object.entries(photoPaths)) {
    if (!existsSync(srcPath)) continue
    const safeKey = key.replace(/[^a-z0-9_-]/gi, "").toLowerCase()
    const ext = srcPath.toLowerCase().endsWith(".png") ? "png" : "jpg"
    if (!safeKey) continue
    const target = join(destDir, `${safeKey}.${ext}`)
    if (!existsSync(target)) await copyFile(srcPath, target).catch(() => {})
  }
}

async function stageModelGlbs(workDir: string, modelPaths?: Record<string, string>): Promise<void> {
  if (!modelPaths || Object.keys(modelPaths).length === 0) return
  const destDir = join(workDir, "assets-3d")
  await mkdir(destDir, { recursive: true })
  for (const [key, srcPath] of Object.entries(modelPaths)) {
    if (!existsSync(srcPath)) continue
    const safeKey = key.replace(/[^a-z0-9_-]/gi, "").toLowerCase()
    if (!safeKey) continue
    const target = join(destDir, `${safeKey}.glb`)
    if (!existsSync(target)) {
      await copyFile(srcPath, target).catch(() => {})
    }
  }
}

/**
 * Render 2 actual 1920x1080 WebGL PNG stills (32% and 74% through the scene) for automated Gemini Vision QA.
 */
export async function renderScenePreviewStills(opts: {
  workDir: string
  episodeId: number
  sceneIndex: number
  code: string
  durationInFrames: number
  extraFiles?: Record<string, string>
  modelPaths?: Record<string, string>
  photoPaths?: Record<string, string>
  outDir: string
  /** Render scale (e.g. 4/3 for a 2560x1440 channel banner from the 1920x1080 composition). */
  scale?: number
}): Promise<{ midPng: Buffer; latePng: Buffer; midPath: string; latePath: string }> {
  const previewWork = join(opts.workDir, `qa-scene-${opts.sceneIndex + 1}`)
  const appDir = join(previewWork, "app")
  await mkdir(appDir, { recursive: true })
  await mkdir(opts.outDir, { recursive: true })
  await stageModelGlbs(previewWork, opts.modelPaths)
  await stagePhotos(previewWork, opts.photoPaths)

  if (opts.extraFiles) {
    for (const [relPath, content] of Object.entries(opts.extraFiles)) {
      const dest = resolve(appDir, relPath)
      if (!dest.startsWith(appDir + sep)) continue
      await mkdir(dirname(dest), { recursive: true })
      await writeFile(dest, content, "utf8")
    }
  }

  const here = dirname(fileURLToPath(import.meta.url))
  const projectRoot = getProjectRoot()
  const primitivesSrc = resolve(here, "../../remotion/primitives.tsx")
  if (existsSync(primitivesSrc)) {
    await copyFile(primitivesSrc, join(appDir, "primitives.tsx"))
    // Card engine + inlined world map live next to primitives so scenes can import './paper'.
    for (const f of ["paper.tsx", "worldData.ts"]) {
      const src = resolve(here, "../../remotion", f)
      if (existsSync(src)) await copyFile(src, join(appDir, f))
    }
  }

  const hasCatalog = Boolean(opts.extraFiles?.["asset-catalog.ts"])
  if (!hasCatalog) {
    await writeFile(
      join(appDir, "asset-catalog.ts"),
      "export const READY_3D_MODELS = {};\nexport const READY_ICONIFY_SVGS = {};\nexport const READY_PHOTOS = {};\n",
      "utf8",
    )
  }

  await writeFile(join(appDir, "Scene.tsx"), opts.code, "utf8")

  const entryTsx = `import React from "react"
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame, useVideoConfig } from "remotion"
import { EpisodeAssetContext, getEpisodePalette } from "./primitives"
import { READY_3D_MODELS, READY_ICONIFY_SVGS, READY_PHOTOS } from "./asset-catalog"
import Scene from "./Scene"

const PreviewComp: React.FC<{ assetBaseUrl: string; episodeId: number }> = ({ assetBaseUrl, episodeId }) => {
  const frame = useCurrentFrame()
  const { fps, durationInFrames } = useVideoConfig()
  const palette = getEpisodePalette(episodeId)
  return (
    <EpisodeAssetContext.Provider value={{ assetBaseUrl, models: READY_3D_MODELS, icons: READY_ICONIFY_SVGS, photos: READY_PHOTOS, palette }}>
      <AbsoluteFill style={{ backgroundColor: palette.bg }}>
        <Scene frame={frame} fps={fps} durationInFrames={durationInFrames} />
      </AbsoluteFill>
    </EpisodeAssetContext.Provider>
  )
}

const Root: React.FC = () => (
  <Composition
    id="ScenePreview"
    component={PreviewComp as unknown as React.FC<Record<string, unknown>>}
    durationInFrames={${Math.max(45, opts.durationInFrames)}}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{ assetBaseUrl: "", episodeId: ${opts.episodeId} }}
  />
)

registerRoot(Root)
`
  const entryPath = join(appDir, "index.tsx")
  await writeFile(entryPath, entryTsx, "utf8")

  const cacheDir = join(projectRoot, "data", "webpack-cache")
  await mkdir(cacheDir, { recursive: true })

  const serveUrl = await bundle({
    entryPoint: entryPath,
    webpackOverride: (config) => ({
      ...config,
      cache: { type: "filesystem", cacheDirectory: cacheDir },
      resolve: {
        ...config.resolve,
        modules: [join(projectRoot, "node_modules"), ...(config.resolve?.modules ?? ["node_modules"])],
        extensionAlias: {
          ".js": [".ts", ".tsx", ".js"],
          ...(config.resolve?.extensionAlias ?? {}),
        },
      },
    }),
  })

  await ensureMapLibreWorker(serveUrl, projectRoot)
  const assets = await startAssetServer(previewWork)
  try {
    const inputProps = { assetBaseUrl: assets.baseUrl, episodeId: opts.episodeId }
    const composition = await selectComposition({
      serveUrl,
      id: "ScenePreview",
      inputProps,
      chromiumOptions: CHROMIUM_WEBGL_OPTS,
    })

    const dur = Math.max(45, opts.durationInFrames)
    const midFrame = Math.min(dur - 2, Math.max(10, Math.round(dur * 0.34)))
    const lateFrame = Math.min(dur - 2, Math.max(midFrame + 6, Math.round(dur * 0.74)))

    const tag = String(opts.sceneIndex + 1).padStart(2, "0")
    const midPath = join(opts.outDir, `scene-${tag}-mid.png`)
    const latePath = join(opts.outDir, `scene-${tag}-late.png`)

    await renderStill({
      composition,
      serveUrl,
      frame: midFrame,
      output: midPath,
      imageFormat: "png",
      inputProps,
      chromiumOptions: CHROMIUM_WEBGL_OPTS,
    })
    await renderStill({
      composition,
      serveUrl,
      frame: lateFrame,
      output: latePath,
      imageFormat: "png",
      inputProps,
      chromiumOptions: CHROMIUM_WEBGL_OPTS,
      ...(opts.scale ? { scale: opts.scale } : {}),
    })

    const [midPng, latePng] = await Promise.all([readFile(midPath), readFile(latePath)])
    return { midPng, latePng, midPath, latePath }
  } finally {
    await assets.close()
  }
}

/**
 * Write and bundle a per-episode Remotion 3D + MapLibre documentary composition.
 * Notice: NO burned-in karaoke captions on 16:9 widescreen!
 */
/**
 * maplibre-gl v6 starts its web worker from `maplibre-gl-worker.mjs`, resolved next to the page's script
 * (`<bundle>/maplibre-gl-worker.mjs`). Webpack does not emit that file, so every `<MapFlyover3D>` logged
 * "Worker failed to load" and rendered without tiles. Copy the worker files into the served bundle folder.
 */
async function ensureMapLibreWorker(bundleDir: string, projectRoot: string): Promise<void> {
  const distDir = join(projectRoot, "node_modules", "maplibre-gl", "dist")
  for (const f of ["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs"]) {
    const src = join(distDir, f)
    if (existsSync(src)) await copyFile(src, join(bundleDir, f)).catch(() => {})
  }
}

async function buildDynamicEpisodeBundle(
  workDir: string,
  scenes: NonNullable<RenderVideoRequest["generatedScenes"]>,
  extraFiles?: Record<string, string>,
  look: "paper" | "dark" = "dark",
): Promise<string> {
  const appDir = join(workDir, "dyn-remotion")
  await mkdir(appDir, { recursive: true })

  if (extraFiles) {
    for (const [relPath, content] of Object.entries(extraFiles)) {
      const dest = resolve(appDir, relPath)
      if (!dest.startsWith(appDir + sep)) continue
      await mkdir(dirname(dest), { recursive: true })
      await writeFile(dest, content, "utf8")
    }
  }

  if (!extraFiles?.["asset-catalog.ts"]) {
    await writeFile(
      join(appDir, "asset-catalog.ts"),
      "export const READY_3D_MODELS = {};\nexport const READY_ICONIFY_SVGS = {};\nexport const READY_PHOTOS = {};\n",
      "utf8",
    )
  }

  const here = dirname(fileURLToPath(import.meta.url))
  const projectRoot = getProjectRoot()
  const vfxCompsImport = resolve(here, "../../remotion/vfx/components.tsx").replace(/\\/g, "/")
  const primitivesSrc = resolve(here, "../../remotion/primitives.tsx")
  if (existsSync(primitivesSrc)) {
    await copyFile(primitivesSrc, join(appDir, "primitives.tsx"))
    // Card engine + inlined world map live next to primitives so scenes can import './paper'.
    for (const f of ["paper.tsx", "worldData.ts"]) {
      const src = resolve(here, "../../remotion", f)
      if (existsSync(src)) await copyFile(src, join(appDir, f))
    }
  }

  const imports: string[] = []
  const sceneTable: string[] = []

  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i]!
    const file = `Scene${String(i + 1).padStart(2, "0")}.tsx`
    await writeFile(join(appDir, file), s.code, "utf8")
    imports.push(`import Scene${i + 1} from "./${file}"`)
    // Dark look: every scene gets a whoosh. Paper look: only the sounds a beat asked for (a tick on cards, an occasional whoosh).
    const foleyKey = s.foley ?? (look === "paper" ? "" : "whoosh")
    const actText = JSON.stringify(s.act ?? "")
    sceneTable.push(
      `  { id: ${s.id}, startSec: ${s.startSec}, endSec: ${s.endSec}, foley: ${JSON.stringify(foleyKey)}, act: ${actText}, kind: ${JSON.stringify(s.sceneKind ?? "")}, Comp: Scene${i + 1} },`,
    )
  }

  const entryTsx = `import React from "react"
import { AbsoluteFill, Audio, Composition, Easing, Sequence, interpolate, registerRoot, useCurrentFrame, useVideoConfig } from "remotion"
import { CinemaVfxOverlay, ParticleField } from "${vfxCompsImport}"
import { EpisodeAssetContext, FONT_MONO, getEpisodePalette } from "./primitives"
import { FONT_MARKER, PaperCaptions } from "./paper"
import { READY_3D_MODELS, READY_ICONIFY_SVGS, READY_PHOTOS } from "./asset-catalog"
${imports.join("\n")}

const SCENES = [
${sceneTable.join("\n")}
]

const SceneRunner: React.FC<{
  Comp: React.FC<{ frame: number; fps: number; durationInFrames: number }>
  durationInFrames: number
  index: number
  foleyUrl?: string
  foleyVolume?: number
}> = ({ Comp, durationInFrames, index, foleyUrl, foleyVolume = 0.28 }) => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  let style: React.CSSProperties
  if (PAPER_LOOK) {
    // Snappy entrances (7 frames) that rotate between slide-up, pop and slide-left; hard cut out, like an editor would.
    const p = interpolate(frame, [0, 7], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) })
    const kind = index % 3
    const transform =
      kind === 0 ? \`translateY(\${(1 - p) * 46}px)\` : kind === 1 ? \`scale(\${1.06 - 0.06 * p})\` : \`translateX(\${(1 - p) * 70}px)\`
    style = { opacity: 0.35 + 0.65 * p, transform }
  } else {
    const fadeIn = interpolate(frame, [0, 9], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    const fadeOut = interpolate(frame, [Math.max(1, durationInFrames - 9), durationInFrames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    style = { opacity: fadeIn * fadeOut }
  }
  return (
    <AbsoluteFill style={style}>
      {foleyUrl ? <Sequence from={0} durationInFrames={Math.min(durationInFrames, 42)}><Audio src={foleyUrl} volume={foleyVolume} /></Sequence> : null}
      <Comp frame={frame} fps={fps} durationInFrames={durationInFrames} />
    </AbsoluteFill>
  )
}

const PAPER_LOOK = ${look === "paper"}

/**
 * Where a 1920x1080 scene sits in a vertical Short. Text cards fill the whole phone screen (they wrap nicely);
 * illustrations are zoomed and centre-cropped into a big window; wide cards (charts, flows, maps) fit the width.
 */
const NATIVE_KINDS = new Set(["statement", "hook", "stat", "headline", "quote", "list", "chapter-card", "cta", ""])
function verticalFrame(vertical: boolean, kind: string, width: number): React.CSSProperties {
  if (!vertical || NATIVE_KINDS.has(kind)) return { position: "absolute", inset: 0 }
  const scale = kind === "illustration" || kind === "photo" ? 0.82 : width / 1920
  const w = 1920 * scale
  return { position: "absolute", left: (width - w) / 2, top: 420, width: 1920, height: 1080, transform: \`scale(\${scale})\`, transformOrigin: "top left", overflow: "hidden" }
}
const SHOW_CAPTIONS = ${process.env.CAPTIONS !== "off"}

const DynamicEpisode: React.FC<{
  episodeId: number
  assetBaseUrl: string
  title: string
  audioUrl: string
  musicUrl?: string
  sfxMap?: Record<string, string | undefined>
  beatTimings?: { id: number; startSec: number; speechEndSec: number; endSec: number }[]
  words?: { text: string; startSec: number; endSec: number }[]
  durationSec: number
}> = ({ episodeId, assetBaseUrl, title, audioUrl, musicUrl, sfxMap, beatTimings, words, durationSec }) => {
  const frame = useCurrentFrame()
  const { fps, durationInFrames, width, height } = useVideoConfig()
  // Shorts (1080x1920): the 16:9 scenes sit in a window under a title band, with big captions below.
  const vertical = width < height
  const palette = getEpisodePalette(episodeId)
  const gridShift = (frame * 0.35) % 56
  const progress = Math.min(100, (frame / Math.max(1, durationInFrames)) * 100)
  const nowSec = frame / fps
  const activeScene = SCENES.find((s, idx) => {
    const nextStart = SCENES[idx + 1]?.startSec ?? durationSec + 1
    return nowSec >= s.startSec && nowSec < nextStart
  })

  return (
    <EpisodeAssetContext.Provider value={{ assetBaseUrl, models: READY_3D_MODELS, icons: READY_ICONIFY_SVGS, photos: READY_PHOTOS, palette }}>
      <AbsoluteFill
        style={{
          backgroundColor: PAPER_LOOK ? "#f6f0e0" : palette.bg,
          backgroundImage: PAPER_LOOK ? undefined : \`linear-gradient(\${palette.grid} 1px, transparent 1px), linear-gradient(90deg, \${palette.grid} 1px, transparent 1px)\`,
          backgroundSize: "56px 56px",
          backgroundPosition: \`\${gridShift}px \${gridShift}px\`,
        }}
      >
        {PAPER_LOOK ? null : <ParticleField count={24} color={palette.primary} />}

        {/* Hairline documentary progress indicator */}
        {PAPER_LOOK ? null : <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: "rgba(255,255,255,0.06)", zIndex: 40 }}>
          <div style={{ width: \`\${progress}%\`, height: "100%", background: \`linear-gradient(90deg, \${palette.primary}, \${palette.secondary})\` }} />
        </div>}

        {/* Subtle editorial chapter header (never intrusive, zero bottom karaoke captions) */}
        {PAPER_LOOK ? null : <div
          style={{
            position: "absolute",
            top: 22,
            left: 72,
            right: 72,
            display: "flex",
            justifyContent: "space-between",
            fontFamily: FONT_MONO,
            fontSize: 13,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "rgba(226,232,240,0.48)",
            zIndex: 35,
            pointerEvents: "none",
          }}
        >
          <span>{activeScene?.act ? \`\${activeScene.act} · \${title}\` : title}</span>
          <span>{String(Math.floor(nowSec / 60)).padStart(2, "0")}:{String(Math.floor(nowSec % 60)).padStart(2, "0")}</span>
        </div>}

        {SCENES.map((s, i) => {
          const from = Math.max(0, Math.round(s.startSec * fps))
          const nextFrom = i < SCENES.length - 1 ? Math.round(SCENES[i + 1]!.startSec * fps) : durationInFrames
          const len = Math.max(fps, nextFrom - from)
          const foleyUrl = s.foley ? (sfxMap?.[s.foley] ?? sfxMap?.whoosh) : undefined
          const foleyVol = s.foley === "impact" ? 0.36 : s.foley === "riser" ? 0.32 : 0.22
          return (
            <Sequence key={s.id} from={from} durationInFrames={len}>
              <div style={verticalFrame(vertical, s.kind, width)}>
                <SceneRunner Comp={s.Comp} durationInFrames={len} index={i} foleyUrl={foleyUrl} foleyVolume={foleyVol} />
              </div>
            </Sequence>
          )
        })}
        {vertical ? (
          <>
            <div style={{ position: "absolute", left: 50, right: 50, top: 90, height: 260, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontFamily: FONT_MARKER, fontWeight: 700, fontSize: title.length > 40 ? 76 : 92, lineHeight: 1.04, color: activeScene?.kind === "hook" ? "#f6f0e0" : "#1f2933", textShadow: activeScene?.kind === "hook" ? "none" : "0 0 18px #f6f0e0, 0 0 8px #f6f0e0" }}>
              {title}
            </div>
            <div style={{ position: "absolute", left: 80, right: 80, bottom: 110, height: 12, borderRadius: 6, background: "rgba(31,41,51,0.12)" }}>
              <div style={{ width: \`\${progress}%\`, height: "100%", borderRadius: 6, background: "#e4572e" }} />
            </div>
          </>
        ) : null}

        {PAPER_LOOK ? null : <CinemaVfxOverlay />}
        {PAPER_LOOK && SHOW_CAPTIONS && words && words.length ? <PaperCaptions words={words} frame={frame} fps={fps} vertical={vertical} /> : null}
        {audioUrl ? <Audio src={audioUrl} /> : null}
        {musicUrl ? (
          <Audio
            src={musicUrl}
            loop
            volume={(f) => {
              const sec = f / fps
              const inPause = (beatTimings ?? []).some((bt) => sec >= bt.speechEndSec && sec <= bt.endSec)
              const targetVol = inPause ? 0.21 : 0.11
              const fadeIn = interpolate(f, [0, fps * 1.2], [0, targetVol], { extrapolateRight: "clamp" })
              const fadeOut = interpolate(f, [Math.max(1, durationInFrames - fps * 2), durationInFrames], [targetVol, 0], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })
              return Math.min(fadeIn, fadeOut)
            }}
          />
        ) : null}
      </AbsoluteFill>
    </EpisodeAssetContext.Provider>
  )
}

const Root: React.FC = () => (
  <>
  <Composition
    id="DynamicShort"
    component={DynamicEpisode as unknown as React.FC<Record<string, unknown>>}
    durationInFrames={300}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={{ episodeId: 1, assetBaseUrl: "", title: "", audioUrl: "", durationSec: 10 }}
    calculateMetadata={({ props }) => {
      const p = props as { durationSec?: number }
      return { durationInFrames: Math.max(30, Math.ceil((p.durationSec || 10) * 30)) }
    }}
  />
  <Composition
    id="DynamicEpisode"
    component={DynamicEpisode as unknown as React.FC<Record<string, unknown>>}
    durationInFrames={300}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{ episodeId: 1, assetBaseUrl: "", title: "", audioUrl: "", durationSec: 10 }}
    calculateMetadata={({ props }) => {
      const p = props as { durationSec?: number }
      return { durationInFrames: Math.max(30, Math.ceil((p.durationSec || 10) * 30)) }
    }}
  />
  </>
)

registerRoot(Root)
`
  const entryPath = join(appDir, "index.tsx")
  await writeFile(entryPath, entryTsx, "utf8")

  const cacheDir = join(projectRoot, "data", "webpack-cache")
  await mkdir(cacheDir, { recursive: true })

  const serveDir = await bundle({
    entryPoint: entryPath,
    webpackOverride: (config) => ({
      ...config,
      cache: { type: "filesystem", cacheDirectory: cacheDir },
      resolve: {
        ...config.resolve,
        modules: [join(projectRoot, "node_modules"), ...(config.resolve?.modules ?? ["node_modules"])],
        extensionAlias: {
          ".js": [".ts", ".tsx", ".js"],
          ...(config.resolve?.extensionAlias ?? {}),
        },
      },
    }),
  })
  await ensureMapLibreWorker(serveDir, projectRoot)
  return serveDir
}

export function createRemotionProvider(): MediaProvider {
  return {
    async renderSlideshow(req: RenderVideoRequest): Promise<{ durationSec: number }> {
      const isVertical = req.height > req.width
      const hasCustom = Boolean(req.generatedScenes?.length)
      const useVfx = Boolean(req.vfxScenes?.length) || req.slides.length === 0
      const durationSec = Math.max(
        3,
        req.durationSec ??
          (req.generatedScenes?.at(-1)?.endSec ||
            req.vfxScenes?.reduce((a, s) => a + Math.max(1, s.durationSec), 0) ||
            req.slides.reduce((a, s) => a + Math.max(1, s.durationSec), 0) ||
            10),
      )

      if (hasCustom) {
        await stageModelGlbs(req.workDir, req.modelPaths)
        await stagePhotos(req.workDir, req.photoPaths)
      }

      const serveUrl = hasCustom
        ? await buildDynamicEpisodeBundle(req.workDir, req.generatedScenes!, req.extraSceneFiles, req.look)
        : await getBundleLocation()
      const assets = await startAssetServer(req.workDir)
      const sfx: SfxUrls | undefined = req.sfxPaths
        ? {
            whoosh: req.sfxPaths.whoosh ? assets.urlFor(req.sfxPaths.whoosh) : undefined,
            click: req.sfxPaths.click ? assets.urlFor(req.sfxPaths.click) : undefined,
            impact: req.sfxPaths.impact ? assets.urlFor(req.sfxPaths.impact) : undefined,
            chime: req.sfxPaths.chime ? assets.urlFor(req.sfxPaths.chime) : undefined,
          }
        : undefined
      const sfxMap: Record<string, string | undefined> | undefined = req.sfxPaths
        ? {
            whoosh: req.sfxPaths.whoosh ? assets.urlFor(req.sfxPaths.whoosh) : undefined,
            click: req.sfxPaths.click ? assets.urlFor(req.sfxPaths.click) : undefined,
            impact: req.sfxPaths.impact ? assets.urlFor(req.sfxPaths.impact) : undefined,
            chime: req.sfxPaths.chime ? assets.urlFor(req.sfxPaths.chime) : undefined,
            riser: req.sfxPaths.riser ? assets.urlFor(req.sfxPaths.riser) : undefined,
            mapPing: req.sfxPaths.mapPing ? assets.urlFor(req.sfxPaths.mapPing) : undefined,
          }
        : undefined

      try {
        if (hasCustom) {
          const inputProps = {
            episodeId: req.episodeId ?? 1,
            assetBaseUrl: assets.baseUrl,
            title: req.title ?? "Engineering Investigation",
            audioUrl: assets.urlFor(req.audioPath),
            musicUrl: req.musicPath ? assets.urlFor(req.musicPath) : undefined,
            sfxMap,
            beatTimings: req.beatTimings ?? [],
            words: req.words ?? [],
            durationSec,
          }
          const composition = await selectComposition({
            serveUrl,
            id: isVertical ? "DynamicShort" : "DynamicEpisode",
            inputProps,
            chromiumOptions: CHROMIUM_WEBGL_OPTS,
          })
          await renderMedia({
            composition,
            serveUrl,
            codec: "h264",
            outputLocation: req.outputPath,
            inputProps,
            // Parallel browser tabs: the default of 1 left 15 of 16 cores idle. Tune with RENDER_CONCURRENCY.
            concurrency: renderConcurrency(),
            chromiumOptions: CHROMIUM_WEBGL_OPTS,
            onProgress: (p) =>
              req.onProgress?.({ renderedFrames: p.renderedFrames, totalFrames: composition.durationInFrames, encodedFrames: p.encodedFrames }),
          })
        } else if (useVfx && isVertical) {
          const inputProps: VfxShortProps = {
            title: req.title ?? "Engineering Short",
            kicker: req.kicker ?? "INVESTIGATIVE BRIEF",
            statValue: req.statValue,
            audioUrl: assets.urlFor(req.audioPath),
            musicUrl: req.musicPath ? assets.urlFor(req.musicPath) : undefined,
            sfx,
            durationSec,
            words: req.words ?? [],
          }
          const composition = await selectComposition({
            serveUrl,
            id: "VfxShort",
            inputProps: inputProps as unknown as Record<string, unknown>,
            chromiumOptions: CHROMIUM_WEBGL_OPTS,
          })
          await renderMedia({
            composition,
            serveUrl,
            codec: "h264",
            outputLocation: req.outputPath,
            inputProps: inputProps as unknown as Record<string, unknown>,
            chromiumOptions: CHROMIUM_WEBGL_OPTS,
          })
        } else if (useVfx) {
          const inputProps: VfxEpisodeProps = {
            title: req.title ?? "Engineering Story",
            audioUrl: assets.urlFor(req.audioPath),
            musicUrl: req.musicPath ? assets.urlFor(req.musicPath) : undefined,
            sfx,
            durationSec,
            words: [],
            scenes: req.vfxScenes ?? [],
          }
          const composition = await selectComposition({
            serveUrl,
            id: "VfxEpisode",
            inputProps: inputProps as unknown as Record<string, unknown>,
            chromiumOptions: CHROMIUM_WEBGL_OPTS,
          })
          await renderMedia({
            composition,
            serveUrl,
            codec: "h264",
            outputLocation: req.outputPath,
            inputProps: inputProps as unknown as Record<string, unknown>,
            chromiumOptions: CHROMIUM_WEBGL_OPTS,
          })
        } else if (isVertical) {
          const inputProps: ShortVideoProps = {
            title: req.title ?? "Engineering Short",
            audioUrl: assets.urlFor(req.audioPath),
            musicUrl: req.musicPath ? assets.urlFor(req.musicPath) : undefined,
            imageUrl: assets.urlFor(req.slides[0]!.imagePath),
            durationSec,
            words: req.words ?? [],
          }
          const composition = await selectComposition({
            serveUrl,
            id: "ShortVideo",
            inputProps: inputProps as unknown as Record<string, unknown>,
            chromiumOptions: CHROMIUM_WEBGL_OPTS,
          })
          await renderMedia({
            composition,
            serveUrl,
            codec: "h264",
            outputLocation: req.outputPath,
            inputProps: inputProps as unknown as Record<string, unknown>,
            chromiumOptions: CHROMIUM_WEBGL_OPTS,
          })
        } else {
          const inputProps: EpisodeVideoProps = {
            title: req.title ?? "Engineering Story",
            audioUrl: assets.urlFor(req.audioPath),
            musicUrl: req.musicPath ? assets.urlFor(req.musicPath) : undefined,
            durationSec,
            words: [],
            scenes: req.slides.map((s, i) => ({
              id: i + 1,
              imageUrl: assets.urlFor(s.imagePath),
              videoUrl: s.videoPath ? assets.urlFor(s.videoPath) : undefined,
              durationSec: s.durationSec,
              layout: s.layout ?? (i % 2 === 0 ? "image-framed" : "hero-stat"),
              kicker: s.kicker ?? `SCENE ${i + 1}`,
              headline: s.headline ?? req.title ?? "",
              statValue: s.statValue,
              statLabel: s.statLabel,
              motion: s.motion ?? "zoom-in",
            })),
          }
          const composition = await selectComposition({
            serveUrl,
            id: "EpisodeVideo",
            inputProps: inputProps as unknown as Record<string, unknown>,
            chromiumOptions: CHROMIUM_WEBGL_OPTS,
          })
          await renderMedia({
            composition,
            serveUrl,
            codec: "h264",
            outputLocation: req.outputPath,
            inputProps: inputProps as unknown as Record<string, unknown>,
            chromiumOptions: CHROMIUM_WEBGL_OPTS,
          })
        }
        return { durationSec: Number(durationSec.toFixed(2)) }
      } catch (err) {
        if (err instanceof StageError) throw err
        throw new StageError(`Remotion render failed: ${err instanceof Error ? err.message : String(err)}`, true, { cause: err })
      } finally {
        await assets.close()
      }
    },

    async renderThumbnail(req: RenderThumbnailRequest): Promise<void> {
      if (req.sceneCode) {
        // Paper-look thumbnail: render the scene as a 1920x1080 still, then save a 1280x720 JPEG (YouTube's size, < 2 MB).
        const work = req.workDir ?? dirname(req.outputPath)
        const stills = await renderScenePreviewStills({
          workDir: work,
          episodeId: 1,
          sceneIndex: Math.floor(Math.random() * 1e6),
          code: req.sceneCode,
          durationInFrames: 40,
          extraFiles: req.extraSceneFiles,
          photoPaths: req.photoPaths,
          outDir: join(work, "thumb-stills"),
        })
        await execFileP(process.env.FFMPEG_PATH || "ffmpeg", ["-y", "-v", "error", "-i", stills.latePath, "-vf", "scale=1280:720:flags=lanczos", "-q:v", "2", req.outputPath])
        return
      }
      const serveUrl = await getBundleLocation()
      if (!req.imagePath) {
        try {
          const inputProps: VfxThumbnailProps = {
            title: req.title ?? "Engineering Investigation",
            kicker: req.kicker ?? "3D DOCUMENTARY",
            statValue: req.statValue,
            statLabel: req.statLabel,
          }
          const composition = await selectComposition({
            serveUrl,
            id: "VfxThumbnail",
            inputProps: inputProps as unknown as Record<string, unknown>,
            chromiumOptions: CHROMIUM_WEBGL_OPTS,
          })
          await renderStill({
            composition,
            serveUrl,
            output: req.outputPath,
            imageFormat: "jpeg",
            jpegQuality: 92,
            inputProps: inputProps as unknown as Record<string, unknown>,
            chromiumOptions: CHROMIUM_WEBGL_OPTS,
          })
          return
        } catch (err) {
          if (err instanceof StageError) throw err
          throw new StageError(`Remotion VFX thumbnail failed: ${err instanceof Error ? err.message : String(err)}`, true, { cause: err })
        }
      }

      const assets = await startAssetServer(dirname(req.imagePath))
      try {
        const inputProps: ThumbnailProps = {
          title: req.title ?? "Engineering Investigation",
          kicker: req.kicker ?? "3D DOCUMENTARY",
          imageUrl: assets.urlFor(req.imagePath),
        }
        const composition = await selectComposition({
          serveUrl,
          id: "ThumbnailCard",
          inputProps: inputProps as unknown as Record<string, unknown>,
          chromiumOptions: CHROMIUM_WEBGL_OPTS,
        })
        await renderStill({
          composition,
          serveUrl,
          output: req.outputPath,
          imageFormat: "jpeg",
          jpegQuality: 92,
          inputProps: inputProps as unknown as Record<string, unknown>,
          chromiumOptions: CHROMIUM_WEBGL_OPTS,
        })
      } catch (err) {
        if (err instanceof StageError) throw err
        throw new StageError(`Remotion thumbnail failed: ${err instanceof Error ? err.message : String(err)}`, true, { cause: err })
      } finally {
        await assets.close()
      }
    },
  }
}
