import { join } from "node:path"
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

export const videoModule: FactoryModule = {
  name: "video",
  providers: [
    { capability: "media", name: "remotion", impl: createRemotionProvider() },
    { capability: "media", name: "ffmpeg", impl: createFfmpegProvider() },
  ],
  providerOrder: { media: ["remotion", "ffmpeg"] },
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

        const slides: SlideInput[] = pics.scenes.map((ps) => {
          const imgPath = paths.get(ps.file)
          if (!imgPath) throw new StageError(`missing scene image "${ps.file}" in pictures.bin`, false)
          const scene = sb.scenes.find((s) => s.id === ps.sceneId)
          const dur = Math.max(2, (scene?.durationSec ?? 10) * scale)
          return {
            imagePath: imgPath,
            durationSec: dur,
            motion: scene?.motion ?? "zoom-in",
            layout: scene?.layout,
            kicker: scene?.kicker,
            headline: scene?.headline,
            statValue: scene?.statValue,
            statLabel: scene?.statLabel,
          }
        })

        const { durationSec } = await ctx.call<MediaProvider, { durationSec: number }>("media", (m) =>
          m.renderSlideshow({
            title: sb.title,
            slides,
            audioPath,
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
