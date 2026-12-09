import { copyFile, mkdir, readdir } from "node:fs/promises"
import { existsSync } from "node:fs"
import { join, resolve } from "node:path"
import { extractBundleToDir } from "../../kernel/bundle.js"
import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import type { PicturesManifest } from "../pictures/index.js"
import type { StoryboardDoc } from "../storyboard/index.js"
import type { VoiceManifest } from "../voice/index.js"
import { createFfmpegProvider, type MediaProvider, type SlideInput } from "./ffmpeg.js"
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

/** Look for optional manually dropped Veo/B-roll clips (scene-01.mp4, ...) in clips/ or output/. */
async function findClipOverride(episodeId: number, sceneId: number, destDir: string): Promise<string | undefined> {
  const filename = `scene-${String(sceneId).padStart(2, "0")}.mp4`
  const candidates: string[] = [resolve("./clips", `episode-${episodeId}`, filename)]

  const outRoot = resolve((process.env.OUTPUT_DIR ?? "").trim() || "./output")
  if (existsSync(outRoot)) {
    const dirs = await readdir(outRoot).catch(() => [])
    for (const d of dirs) {
      if (d === `episode-${episodeId}` || d.startsWith(`episode-${episodeId}-`)) {
        candidates.push(join(outRoot, d, filename))
      }
    }
  }

  for (const src of candidates) {
    if (existsSync(src)) {
      await mkdir(destDir, { recursive: true })
      const dest = join(destDir, filename)
      await copyFile(src, dest)
      return dest
    }
  }
  return undefined
}

/** Pick a background music track from ./music/ (rotates by episodeId so consecutive episodes differ). */
export async function pickMusicTrack(episodeId: number, destDir: string): Promise<string | undefined> {
  const musicRoot = resolve((process.env.MUSIC_DIR ?? "").trim() || "./music")
  if (!existsSync(musicRoot)) return undefined
  const files = (await readdir(musicRoot).catch(() => []))
    .filter((f) => /\.(mp3|wav|m4a)$/i.test(f))
    .sort()
  if (files.length === 0) return undefined
  const chosen = files[(episodeId - 1) % files.length]!
  await mkdir(destDir, { recursive: true })
  const dest = join(destDir, chosen)
  await copyFile(join(musicRoot, chosen), dest)
  return dest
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
      description: "Assembles the 1920x1080 main video from storyboard, scene images, and narration.",
      needs: ["storyboard.json", "voice.json", "narration.wav", "narration.srt", "pictures.json", "pictures.bin"],
      produces: ["video.mp4", "video.json"],
      defaults: { maxAttempts: 2, timeoutMs: 600_000 },
      async run(ctx) {
        const sb = await ctx.readJson<StoryboardDoc>("storyboard.json")
        const voice = await ctx.readJson<VoiceManifest>("voice.json")
        const pics = await ctx.readJson<PicturesManifest>("pictures.json")

        const imgDir = join(ctx.workDir, "images")
        const paths = await extractBundleToDir(await ctx.read("pictures.bin"), imgDir)
        const audioPath = await ctx.download("narration.wav")
        const srtPath = await ctx.download("narration.srt")
        const outputPath = join(ctx.workDir, "video.mp4")

        const rawTotal = sb.scenes.reduce((a, s) => a + Math.max(1, s.durationSec), 0)
        const scale = rawTotal > 0 ? voice.mainDurationSec / rawTotal : 1

        const clipsDir = join(ctx.workDir, "clips")
        const slides: SlideInput[] = []
        for (const ps of pics.scenes) {
          const imgPath = paths.get(ps.file)
          if (!imgPath) throw new StageError(`missing scene image "${ps.file}" in pictures.bin`, false)
          const scene = sb.scenes.find((s) => s.id === ps.sceneId)
          const dur = Math.max(2, (scene?.durationSec ?? 10) * scale)
          const videoPath = await findClipOverride(ctx.episode.id, ps.sceneId, clipsDir)
          if (videoPath) ctx.log(`scene ${ps.sceneId}: using local video clip ${videoPath}`)
          slides.push({
            imagePath: imgPath,
            videoPath,
            durationSec: dur,
            motion: scene?.motion ?? "zoom-in",
            layout: videoPath ? "full-video" : scene?.layout,
            kicker: scene?.kicker,
            headline: scene?.headline,
            statValue: scene?.statValue,
            statLabel: scene?.statLabel,
          })
        }

        const musicPath = await pickMusicTrack(ctx.episode.id, clipsDir)
        if (musicPath) ctx.log(`mixing background music: ${musicPath}`)

        const { durationSec } = await ctx.call<MediaProvider, { durationSec: number }>("media", (m) =>
          m.renderSlideshow({
            title: sb.title,
            slides,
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
          sceneCount: slides.length,
        }
        ctx.log(`rendered 1920x1080 video (${manifest.durationSec}s, ${slides.length} scenes)`)
        await ctx.upload("video.mp4", outputPath, "video/mp4")
        await ctx.writeJson("video.json", manifest)
      },
    },
  ],
}
