import { join } from "node:path"
import type { FactoryModule } from "../../kernel/types.js"
import type { AnimatedScenesDoc } from "../animate/index.js"
import { ensureProceduralSfx, resolveDocumentaryMusicTrack, type VoiceManifest } from "../voice/index.js"
import { createFfmpegProvider, type MediaProvider } from "./ffmpeg.js"
import { createRemotionProvider } from "./remotion.js"

export type { MediaProvider, RenderThumbnailRequest, RenderVideoRequest, SlideInput } from "./ffmpeg.js"
export { createFfmpegProvider } from "./ffmpeg.js"
export { createRemotionProvider, renderScenePreviewStills } from "./remotion.js"

export interface VideoManifest {
  width: number
  height: number
  durationSec: number
  sceneCount: number
}

/**
 * Pick a background documentary score:
 * 1. User tracks in `./music/`
 * 2. Online CC0 / Public Domain dark ambient tracks cached in `./music/cc0-cache/`
 * 3. Evolving multi-stem dark documentary synth fallback
 */
export async function pickMusicTrack(
  episodeId: number,
  destDir: string,
  signal?: AbortSignal,
  allowNetwork = true,
): Promise<string | undefined> {
  return resolveDocumentaryMusicTrack(episodeId, destDir, { allowNetwork, signal })
}

export const videoModule: FactoryModule = {
  name: "video",
  providers: [
    { capability: "media", name: "remotion", impl: createRemotionProvider() },
    { capability: "media", name: "ffmpeg", impl: createFfmpegProvider() },
  ],
  providerOrder: { media: ["remotion"] },
  stages: [
    {
      name: "video",
      description: "Renders the 1920x1080 3D + MapLibre Remotion documentary (zero 16:9 karaoke captions) with mastered voice, spatial foley, and ducked CC0 score.",
      needs: ["scenes.json", "voice.json", "narration.wav", "narration.srt"],
      produces: ["video.mp4", "video.json"],
      defaults: { maxAttempts: 2, timeoutMs: 3_600_000 },
      async run(ctx) {
        const scenesDoc = await ctx.readJson<AnimatedScenesDoc>("scenes.json")
        const voice = await ctx.readJson<VoiceManifest>("voice.json")

        const audioPath = await ctx.download("narration.wav")
        const srtPath = await ctx.download("narration.srt")
        const outputPath = join(ctx.workDir, "video.mp4")

        // Skip external music HTTP downloads when running under fast mock unit tests (where narration is tiny)
        const allowNetwork = audioPath ? (await ctx.read("narration.wav")).length > 50_000 : true

        const [sfxPaths, musicPath] = await Promise.all([
          ensureProceduralSfx(join(ctx.workDir, "sfx"), ctx.signal),
          pickMusicTrack(ctx.episode.id, join(ctx.workDir, "music"), ctx.signal, allowNetwork),
        ])
        if (musicPath) ctx.log(`mixing documentary score: ${musicPath}`)

        const { durationSec } = await ctx.call<MediaProvider, { durationSec: number }>("media", (m) =>
          m.renderSlideshow({
            episodeId: ctx.episode.id,
            title: scenesDoc.title,
            slides: [],
            generatedScenes: scenesDoc.scenes,
            extraSceneFiles: scenesDoc.extraFiles,
            modelPaths: scenesDoc.modelPaths,
            photoPaths: scenesDoc.photoPaths,
            look: scenesDoc.look,
            beatTimings: voice.beatTimings,
            sfxPaths,
            audioPath,
            musicPath,
            srtPath,
            words: voice.mainWords ?? [],
            durationSec: voice.mainDurationSec,
            outputPath,
            workDir: ctx.workDir,
            width: 1920,
            height: 1080,
            signal: ctx.signal,
            onProgress: (() => {
              let lastLogged = -1
              return ({ renderedFrames, totalFrames, encodedFrames }) => {
                const pct = Math.floor((renderedFrames / Math.max(1, totalFrames)) * 100)
                if (pct >= lastLogged + 5 || (pct === 100 && lastLogged < 100)) {
                  lastLogged = pct
                  ctx.log(`render ${pct}% (${renderedFrames}/${totalFrames} frames, ${encodedFrames} encoded)`)
                }
              }
            })(),
          }),
        )

        const manifest: VideoManifest = {
          width: 1920,
          height: 1080,
          durationSec: durationSec || voice.mainDurationSec,
          sceneCount: scenesDoc.scenes.length,
        }
        ctx.log(`rendered 1920x1080 3D Remotion documentary (${manifest.durationSec}s, ${scenesDoc.scenes.length} scenes)`)
        await ctx.upload("video.mp4", outputPath, "video/mp4")
        await ctx.writeJson("video.json", manifest)
      },
    },
  ],
}
