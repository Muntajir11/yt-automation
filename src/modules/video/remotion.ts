import { createReadStream, existsSync } from "node:fs"
import { createServer, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { dirname, extname, relative, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import { bundle } from "@remotion/bundler"
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer"
import { StageError } from "../../kernel/errors.js"
import type { EpisodeVideoProps, ShortVideoProps, ThumbnailProps } from "../../remotion/types.js"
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

/** Tiny ephemeral HTTP server exposing `rootDir` on 127.0.0.1 for headless Chromium during render. */
async function startAssetServer(rootDir: string): Promise<{ baseUrl: string; urlFor: (filePath: string) => string; close: () => Promise<void> }> {
  const root = resolve(rootDir)
  const server: Server = createServer((req, res) => {
    const rawPath = decodeURIComponent((req.url ?? "/").split("?")[0] ?? "/")
    const full = resolve(root, rawPath.replace(/^\/+/, ""))
    if (full !== root && !full.startsWith(root + sep)) {
      res.writeHead(403)
      return res.end()
    }
    const ct = MIME[extname(full).toLowerCase()] ?? "application/octet-stream"
    res.writeHead(200, { "content-type": ct })
    createReadStream(full)
      .on("error", () => {
        if (!res.headersSent) res.writeHead(404)
        res.end()
      })
      .pipe(res)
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

/**
 * Remotion-based production video & thumbnail renderer (Dark Minimalist Tech identity).
 * Renders React compositions with exact word-synced captions, spring animations, and stat cards.
 */
export function createRemotionProvider(): MediaProvider {
  return {
    async renderSlideshow(req: RenderVideoRequest): Promise<{ durationSec: number }> {
      if (req.slides.length === 0) throw new StageError("renderSlideshow requires at least one slide", false)
      const isVertical = req.height > req.width
      const durationSec = Math.max(
        3,
        req.durationSec ?? req.slides.reduce((a, s) => a + Math.max(1, s.durationSec), 0),
      )

      const serveUrl = await getBundleLocation()
      const assets = await startAssetServer(req.workDir)
      try {
        if (isVertical) {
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
