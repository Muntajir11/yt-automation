import { copyFile, mkdir, readdir } from "node:fs/promises"
import { existsSync } from "node:fs"
import { join, resolve } from "node:path"
import type { FactoryModule } from "../../kernel/types.js"
import type { AnimatedScenesDoc } from "../animate/index.js"
import { ensureAmbientDrone, ensureProceduralSfx, type VoiceManifest } from "../voice/index.js"
import { createFfmpegProvider, type MediaProvider } from "./ffmpeg.js"
import { createRemotionProvider } from "./remotion.js"

export type { MediaProvider, RenderThumbnailRequest, RenderVideoRequest, SlideInput } from "./ffmpeg.js"
export { createFfmpegProvider } from "./ffmpeg.js"
export { createRemotionProvider } from "./remotion.js"

export interface VideoManifest {
  width: number
  height: number
  durationSec: number
  sceneCount: number
}

/** Pick a background music track from ./music/ (rotates by episodeId), or synthesize a subtle ambient drone. */
export async function pickMusicTrack(episodeId: number, destDir: string, signal?: AbortSignal): Promise<string | undefined> {
  const musicRoot = resolve((process.env.MUSIC_DIR ?? "").trim() || "./music")
  if (existsSync(musicRoot)) {
    const files = (await readdir(musicRoot).catch(() => []))
      .filter((f) => /\.(mp3|wav|m4a)$/i.test(f))
      .sort()
    if (files.length > 0) {
      const chosen = files[(episodeId - 1) % files.length]!
      await mkdir(destDir, { recursive: true })
      const dest = join(destDir, chosen)
      await copyFile(join(musicRoot, chosen), dest)
      return dest
    }
  }
  return ensureAmbientDrone(destDir, 24, signal)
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
      description: "Renders the 1920x1080 video from bespoke per-beat animated TSX scenes (scenes.json) with mastered voice, synced captions, SFX, and score.",
      needs: ["scenes.json", "voice.json", "narration.wav", "narration.srt"],
      produces: ["video.mp4", "video.json"],
      defaults: { maxAttempts: 2, timeoutMs: 600_000 },
      async run(ctx) {
        const scenesDoc = await ctx.readJson<AnimatedScenesDoc>("scenes.json")
        const voice = await ctx.readJson<VoiceManifest>("voice.json")

        const audioPath = await ctx.download("narration.wav")
        const srtPath = await ctx.download("narration.srt")
        const outputPath = join(ctx.workDir, "video.mp4")

        const [sfxPaths, musicPath] = await Promise.all([
          ensureProceduralSfx(join(ctx.workDir, "sfx"), ctx.signal),
          pickMusicTrack(ctx.episode.id, join(ctx.workDir, "music"), ctx.signal),
        ])
        if (musicPath) ctx.log(`mixing background score: ${musicPath}`)

        const { durationSec } = await ctx.call<MediaProvider, { durationSec: number }>("media", (m) =>
          m.renderSlideshow({
            title: scenesDoc.title,
            slides: [],
            generatedScenes: scenesDoc.scenes,
            extraSceneFiles: scenesDoc.extraFiles,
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
          }),
        )

        const manifest: VideoManifest = {
          width: 1920,
          height: 1080,
          durationSec: durationSec || voice.mainDurationSec,
          sceneCount: scenesDoc.scenes.length,
        }
        ctx.log(`rendered 1920x1080 bespoke Remotion video (${manifest.durationSec}s, ${scenesDoc.scenes.length} unique scenes)`)
        await ctx.upload("video.mp4", outputPath, "video/mp4")
        await ctx.writeJson("video.json", manifest)
      },
    },
  ],
}
