import { createReadStream, existsSync, statSync } from "node:fs"
import { copyFile, mkdir, writeFile } from "node:fs/promises"
import { createServer, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { dirname, extname, join, relative, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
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
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".mp4": "video/mp4",
}

let cachedBundle: Promise<string> | null = null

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

/** Tiny ephemeral HTTP server exposing `rootDir` on 127.0.0.1 with Range/206 support for Chromium audio & video. */
async function startAssetServer(rootDir: string): Promise<{ urlFor: (filePath: string) => string; close: () => Promise<void> }> {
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
    urlFor(filePath: string) {
      const rel = relative(root, resolve(filePath)).split(sep).map(encodeURIComponent).join("/")
      return `${baseUrl}/${rel}`
    },
    close: () => new Promise<void>((r) => server.close(() => r())),
  }
}

/**
 * Remotion production video & thumbnail renderer.
 * Supports 100% code-driven procedural VFX compositions (VfxEpisode, VfxShort, VfxThumbnail)
 * as well as legacy slide/video compositions.
 */
/**
 * Write and bundle a per-episode Remotion app containing bespoke TSX scenes + optional helper components.
 */
async function buildDynamicEpisodeBundle(
  workDir: string,
  scenes: NonNullable<RenderVideoRequest["generatedScenes"]>,
  extraFiles?: Record<string, string>,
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

  const here = dirname(fileURLToPath(import.meta.url))
  const projectRoot = resolve(here, "../../..")
  const captionsImport = resolve(here, "../../remotion/Captions.tsx").replace(/\\/g, "/")
  const vfxCompsImport = resolve(here, "../../remotion/vfx/components.tsx").replace(/\\/g, "/")
  const primitivesSrc = resolve(here, "../../remotion/primitives.tsx")
  if (existsSync(primitivesSrc)) {
    await copyFile(primitivesSrc, join(appDir, "primitives.tsx"))
  }

  const imports: string[] = []
  const sceneTable: string[] = []

  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i]!
    const file = `Scene${String(i + 1).padStart(2, "0")}.tsx`
    await writeFile(join(appDir, file), s.code, "utf8")
    imports.push(`import Scene${i + 1} from "./${file}"`)
    sceneTable.push(`  { id: ${s.id}, startSec: ${s.startSec}, endSec: ${s.endSec}, Comp: Scene${i + 1} },`)
  }

  const entryTsx = `import React from "react"
import { AbsoluteFill, Audio, Composition, Sequence, interpolate, registerRoot, useCurrentFrame, useVideoConfig } from "remotion"
import { Captions } from "${captionsImport}"
import { CinemaVfxOverlay, ParticleField } from "${vfxCompsImport}"
${imports.join("\n")}

const SCENES = [
${sceneTable.join("\n")}
]

const SceneRunner: React.FC<{ Comp: React.FC<{ frame: number; fps: number; durationInFrames: number }>; durationInFrames: number; whooshUrl?: string }> = ({ Comp, durationInFrames, whooshUrl }) => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const fadeIn = interpolate(frame, [0, 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
  const fadeOut = interpolate(frame, [Math.max(1, durationInFrames - 8), durationInFrames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
  return (
    <AbsoluteFill style={{ opacity: fadeIn * fadeOut }}>
      {whooshUrl ? <Sequence from={0} durationInFrames={30}><Audio src={whooshUrl} volume={0.3} /></Sequence> : null}
      <Comp frame={frame} fps={fps} durationInFrames={durationInFrames} />
    </AbsoluteFill>
  )
}

const DynamicEpisode: React.FC<{
  title: string
  audioUrl: string
  musicUrl?: string
  whooshUrl?: string
  durationSec: number
  words: { text: string; startSec: number; endSec: number }[]
}> = ({ title, audioUrl, musicUrl, whooshUrl, durationSec, words }) => {
  const frame = useCurrentFrame()
  const { fps, durationInFrames } = useVideoConfig()
  const gridShift = (frame * 0.4) % 48
  const progress = Math.min(100, (frame / Math.max(1, durationInFrames)) * 100)

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#07090e",
        backgroundImage:
          "linear-gradient(rgba(56,189,248,0.038) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.038) 1px, transparent 1px)",
        backgroundSize: "48px 48px",
        backgroundPosition: \`\${gridShift}px \${gridShift}px\`,
      }}
    >
      <ParticleField count={32} color="#38bdf8" />
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 5, background: "rgba(255,255,255,0.08)", zIndex: 40 }}>
        <div style={{ width: \`\${progress}%\`, height: "100%", background: "linear-gradient(90deg, #38bdf8, #f59e0b)" }} />
      </div>
      <div
        style={{
          position: "absolute",
          top: 20,
          left: 80,
          right: 80,
          display: "flex",
          justifyContent: "space-between",
          fontFamily: "Consolas, ui-monospace, monospace",
          fontSize: 15,
          color: "rgba(244,244,245,0.65)",
          zIndex: 25,
        }}
      >
        <span>{title}</span>
        <span>{Math.round(durationSec)}s</span>
      </div>

      {SCENES.map((s, i) => {
        const from = Math.max(0, Math.round(s.startSec * fps))
        const nextFrom = i < SCENES.length - 1 ? Math.round(SCENES[i + 1]!.startSec * fps) : durationInFrames
        const len = Math.max(fps, nextFrom - from)
        return (
          <Sequence key={s.id} from={from} durationInFrames={len}>
            <SceneRunner Comp={s.Comp} durationInFrames={len} whooshUrl={whooshUrl} />
          </Sequence>
        )
      })}

      <Captions words={words} wordsPerLine={7} fontSize={36} bottomOffset={34} />
      <CinemaVfxOverlay />
      {audioUrl ? <Audio src={audioUrl} /> : null}
      {musicUrl ? (
        <Audio
          src={musicUrl}
          loop
          volume={(f) =>
            Math.min(
              interpolate(f, [0, fps], [0, 0.13], { extrapolateRight: "clamp" }),
              interpolate(f, [Math.max(1, durationInFrames - fps * 1.5), durationInFrames], [0.13, 0], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            )
          }
        />
      ) : null}
    </AbsoluteFill>
  )
}

const Root: React.FC = () => (
  <Composition
    id="DynamicEpisode"
    component={DynamicEpisode as unknown as React.FC<Record<string, unknown>>}
    durationInFrames={300}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{ title: "", audioUrl: "", durationSec: 10, words: [] }}
    calculateMetadata={({ props }) => {
      const p = props as { durationSec?: number }
      return { durationInFrames: Math.max(30, Math.ceil((p.durationSec || 10) * 30)) }
    }}
  />
)

registerRoot(Root)
`
  const entryPath = join(appDir, "index.tsx")
  await writeFile(entryPath, entryTsx, "utf8")

  return bundle({
    entryPoint: entryPath,
    webpackOverride: (config) => ({
      ...config,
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
}

export function createRemotionProvider(): MediaProvider {
  return {
    async renderSlideshow(req: RenderVideoRequest): Promise<{ durationSec: number }> {
      const isVertical = req.height > req.width
      const hasCustom = Boolean(req.generatedScenes?.length) && !isVertical
      const useVfx = Boolean(req.vfxScenes?.length) || req.slides.length === 0
      const durationSec = Math.max(
        3,
        req.durationSec ??
          (req.generatedScenes?.at(-1)?.endSec ||
            req.vfxScenes?.reduce((a, s) => a + Math.max(1, s.durationSec), 0) ||
            req.slides.reduce((a, s) => a + Math.max(1, s.durationSec), 0) ||
            10),
      )

      const serveUrl = hasCustom
        ? await buildDynamicEpisodeBundle(req.workDir, req.generatedScenes!, req.extraSceneFiles)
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

      try {
        if (hasCustom) {
          const inputProps = {
            title: req.title ?? "Engineering Story",
            audioUrl: assets.urlFor(req.audioPath),
            musicUrl: req.musicPath ? assets.urlFor(req.musicPath) : undefined,
            whooshUrl: sfx?.whoosh,
            durationSec,
            words: req.words ?? [],
          }
          const composition = await selectComposition({ serveUrl, id: "DynamicEpisode", inputProps })
          await renderMedia({ composition, serveUrl, codec: "h264", outputLocation: req.outputPath, inputProps })
        } else if (useVfx && isVertical) {
          const inputProps: VfxShortProps = {
            title: req.title ?? "Engineering Short",
            kicker: req.kicker ?? "ENGINEERING BRIEF",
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
          })
          await renderMedia({
            composition,
            serveUrl,
            codec: "h264",
            outputLocation: req.outputPath,
            inputProps: inputProps as unknown as Record<string, unknown>,
          })
        } else if (useVfx) {
          const inputProps: VfxEpisodeProps = {
            title: req.title ?? "Engineering Story",
            audioUrl: assets.urlFor(req.audioPath),
            musicUrl: req.musicPath ? assets.urlFor(req.musicPath) : undefined,
            sfx,
            durationSec,
            words: req.words ?? [],
            scenes: req.vfxScenes ?? [],
          }
          const composition = await selectComposition({
            serveUrl,
            id: "VfxEpisode",
            inputProps: inputProps as unknown as Record<string, unknown>,
          })
          await renderMedia({
            composition,
            serveUrl,
            codec: "h264",
            outputLocation: req.outputPath,
            inputProps: inputProps as unknown as Record<string, unknown>,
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
          })
          await renderMedia({
            composition,
            serveUrl,
            codec: "h264",
            outputLocation: req.outputPath,
            inputProps: inputProps as unknown as Record<string, unknown>,
          })
        } else {
          const inputProps: EpisodeVideoProps = {
            title: req.title ?? "Engineering Story",
            audioUrl: assets.urlFor(req.audioPath),
            musicUrl: req.musicPath ? assets.urlFor(req.musicPath) : undefined,
            durationSec,
            words: req.words ?? [],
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
          })
          await renderMedia({
            composition,
            serveUrl,
            codec: "h264",
            outputLocation: req.outputPath,
            inputProps: inputProps as unknown as Record<string, unknown>,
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
      const serveUrl = await getBundleLocation()
      if (!req.imagePath) {
        try {
          const inputProps: VfxThumbnailProps = {
            title: req.title ?? "Engineering Story",
            kicker: req.kicker ?? "ENGINEERING CASE STUDY",
            statValue: req.statValue,
            statLabel: req.statLabel,
          }
          const composition = await selectComposition({
            serveUrl,
            id: "VfxThumbnail",
            inputProps: inputProps as unknown as Record<string, unknown>,
          })
          await renderStill({
            composition,
            serveUrl,
            output: req.outputPath,
            imageFormat: "jpeg",
            jpegQuality: 92,
            inputProps: inputProps as unknown as Record<string, unknown>,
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
          title: req.title ?? "Engineering Story",
          kicker: req.kicker ?? "ENGINEERING CASE STUDY",
          imageUrl: assets.urlFor(req.imagePath),
        }
        const composition = await selectComposition({
          serveUrl,
          id: "ThumbnailCard",
          inputProps: inputProps as unknown as Record<string, unknown>,
        })
        await renderStill({
          composition,
          serveUrl,
          output: req.outputPath,
          imageFormat: "jpeg",
          jpegQuality: 92,
          inputProps: inputProps as unknown as Record<string, unknown>,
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
