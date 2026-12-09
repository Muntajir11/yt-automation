import { copyFile, mkdir, readdir } from "node:fs/promises"
import { existsSync } from "node:fs"
import { join, resolve } from "node:path"
import type { FactoryModule } from "../../kernel/types.js"
import type { VfxScene } from "../../remotion/vfx/types.js"
import type { StoryboardDoc } from "../storyboard/index.js"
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
      description: "Renders the 1920x1080 100% code-driven Remotion VFX video with mastered voice, synced captions, SFX, and ambient score.",
      needs: ["storyboard.json", "voice.json", "narration.wav", "narration.srt"],
      produces: ["video.mp4", "video.json"],
      defaults: { maxAttempts: 2, timeoutMs: 600_000 },
      async run(ctx) {
        const sb = await ctx.readJson<StoryboardDoc>("storyboard.json")
        const voice = await ctx.readJson<VoiceManifest>("voice.json")

        const audioPath = await ctx.download("narration.wav")
        const srtPath = await ctx.download("narration.srt")
        const outputPath = join(ctx.workDir, "video.mp4")

        const rawTotal = sb.scenes.reduce((a, s) => a + Math.max(1, s.durationSec), 0)
        const scale = rawTotal > 0 ? voice.mainDurationSec / rawTotal : 1

        const vfxScenes: VfxScene[] = sb.scenes.map((s) => ({
          id: s.id,
          durationSec: Math.max(3, s.durationSec * scale),
          component: s.component,
          kicker: s.kicker,
          headline: s.headline,
          subtext: s.subtext,
          statValue: s.statValue,
          statLabel: s.statLabel,
          gaugePct: s.gaugePct,
          alertEvent: s.alertEvent,
          circuit: s.circuit,
          bars: s.bars,
          milestones: s.milestones,
        }))

        const [sfxPaths, musicPath] = await Promise.all([
          ensureProceduralSfx(join(ctx.workDir, "sfx"), ctx.signal),
          pickMusicTrack(ctx.episode.id, join(ctx.workDir, "music"), ctx.signal),
        ])
        if (musicPath) ctx.log(`mixing background score: ${musicPath}`)

        const { durationSec } = await ctx.call<MediaProvider, { durationSec: number }>("media", (m) =>
          m.renderSlideshow({
            title: sb.title,
            slides: [],
            vfxScenes,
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
          sceneCount: vfxScenes.length,
        }
        ctx.log(`rendered 1920x1080 Remotion VFX video (${manifest.durationSec}s, ${vfxScenes.length} animated scenes)`)
        await ctx.upload("video.mp4", outputPath, "video/mp4")
        await ctx.writeJson("video.json", manifest)
      },
    },
  ],
}
