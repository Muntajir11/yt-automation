import { writeFile } from "node:fs/promises"
import { join } from "node:path"
import { extractBundleToDir } from "../../kernel/bundle.js"
import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import type { PicturesManifest } from "../pictures/index.js"
import type { ScriptDoc } from "../script/index.js"
import { pickMusicTrack, type MediaProvider } from "../video/index.js"
import { buildSrtFromText, type VoiceManifest } from "../voice/index.js"

export interface ShortManifest {
  title: string
  width: number
  height: number
  durationSec: number
}

export const shortsModule: FactoryModule = {
  name: "shorts",
  stages: [
    {
      name: "shorts",
      description: "Assembles the standalone 1080x1920 vertical Short (20-60s) from short-narration.wav and its visual.",
      needs: ["script.json", "voice.json", "short-narration.wav", "pictures.json", "pictures.bin"],
      produces: ["short.mp4", "short.json"],
      defaults: { maxAttempts: 2, timeoutMs: 300_000 },
      async run(ctx) {
        const script = await ctx.readJson<ScriptDoc>("script.json")
        const voice = await ctx.readJson<VoiceManifest>("voice.json")
        const pics = await ctx.readJson<PicturesManifest>("pictures.json")

        const paths = await extractBundleToDir(await ctx.read("pictures.bin"), join(ctx.workDir, "images"))
        const imgPath = paths.get(pics.shortFile)
        if (!imgPath) throw new StageError(`missing short image "${pics.shortFile}" in pictures.bin`, false)

        const audioPath = await ctx.download("short-narration.wav")
        const shortSrtPath = join(ctx.workDir, "short.srt")
        await writeFile(shortSrtPath, buildSrtFromText(script.shortScript.narration, voice.shortDurationSec, 5), "utf8")
        const outputPath = join(ctx.workDir, "short.mp4")

        const musicPath = await pickMusicTrack(ctx.episode.id, join(ctx.workDir, "music"))
        const { durationSec } = await ctx.call<MediaProvider, { durationSec: number }>("media", (m) =>
          m.renderSlideshow({
            title: script.shortScript.title,
            slides: [{ imagePath: imgPath, durationSec: Math.max(5, voice.shortDurationSec), motion: "zoom-in" }],
            audioPath,
            musicPath,
            srtPath: shortSrtPath,
            words: voice.shortWords ?? [],
            durationSec: voice.shortDurationSec,
            outputPath,
            workDir: ctx.workDir,
            width: 1080,
            height: 1920,
            signal: ctx.signal,
          }),
        )

        const manifest: ShortManifest = {
          title: script.shortScript.title,
          width: 1080,
          height: 1920,
          durationSec: durationSec || voice.shortDurationSec,
        }
        ctx.log(`rendered 1080x1920 Short (${manifest.durationSec}s)`)
        await ctx.upload("short.mp4", outputPath, "video/mp4")
        await ctx.writeJson("short.json", manifest)
      },
    },
  ],
}
