import { writeFile } from "node:fs/promises"
import { join } from "node:path"
import type { FactoryModule } from "../../kernel/types.js"
import type { AnimatedScenesDoc } from "../animate/index.js"
import type { ScriptDoc } from "../script/index.js"
import { pickMusicTrack, type MediaProvider } from "../video/index.js"
import { buildSrtFromText, ensureProceduralSfx, type VoiceManifest } from "../voice/index.js"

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
      description: "Renders the standalone 1080x1920 vertical Remotion Short with synced captions, SFX, and score.",
      needs: ["script.json", "scenes.json", "voice.json", "short-narration.wav"],
      produces: ["short.mp4", "short.json"],
      defaults: { maxAttempts: 2, timeoutMs: 300_000 },
      async run(ctx) {
        const script = await ctx.readJson<ScriptDoc>("script.json")
        const scenesDoc = await ctx.readJson<AnimatedScenesDoc>("scenes.json")
        const voice = await ctx.readJson<VoiceManifest>("voice.json")

        const audioPath = await ctx.download("short-narration.wav")
        const shortSrtPath = join(ctx.workDir, "short.srt")
        await writeFile(shortSrtPath, buildSrtFromText(script.shortScript.narration, voice.shortDurationSec, 5), "utf8")
        const outputPath = join(ctx.workDir, "short.mp4")

        const allowNetwork = (await ctx.read("short-narration.wav")).length > 50_000
        const [sfxPaths, musicPath] = await Promise.all([
          ensureProceduralSfx(join(ctx.workDir, "sfx"), ctx.signal),
          pickMusicTrack(ctx.episode.id, join(ctx.workDir, "music"), ctx.signal, allowNetwork),
        ])

        const { durationSec } = await ctx.call<MediaProvider, { durationSec: number }>("media", (m) =>
          m.renderSlideshow({
            title: script.shortScript.title,
            kicker: scenesDoc.scenes[0]?.heading.toUpperCase() ?? "ENGINEERING SHORT",
            statValue: scenesDoc.thumbnailStat,
            slides: [],
            sfxPaths,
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
        ctx.log(`rendered 1080x1920 Remotion Short (${manifest.durationSec}s)`)
        await ctx.upload("short.mp4", outputPath, "video/mp4")
        await ctx.writeJson("short.json", manifest)
      },
    },
  ],
}
