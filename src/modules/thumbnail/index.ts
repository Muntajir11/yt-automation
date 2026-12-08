import { join } from "node:path"
import { writeFile } from "node:fs/promises"
import { extractBundleToDir } from "../../kernel/bundle.js"
import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import type { ImageProvider, ImageResult, PicturesManifest } from "../pictures/index.js"
import type { StoryboardDoc } from "../storyboard/index.js"
import type { MediaProvider } from "../video/index.js"

export const thumbnailModule: FactoryModule = {
  name: "thumbnail",
  stages: [
    {
      name: "thumbnail",
      description: "Generates a 1280x720 thumbnail.jpg from thumbnailPrompt (falling back to the first scene image).",
      needs: ["storyboard.json", "pictures.json", "pictures.bin"],
      produces: ["thumbnail.jpg"],
      defaults: { maxAttempts: 2, timeoutMs: 180_000 },
      async run(ctx) {
        const sb = await ctx.readJson<StoryboardDoc>("storyboard.json")
        const pics = await ctx.readJson<PicturesManifest>("pictures.json")

        let sourcePath: string
        try {
          const img = await ctx.call<ImageProvider, ImageResult>("image", (p) =>
            p.generate({
              prompt: sb.thumbnailPrompt,
              stockQuery: sb.scenes[0]?.stockQuery,
              width: 1280,
              height: 720,
              signal: ctx.signal,
            }),
          )
          sourcePath = join(ctx.workDir, "thumb-raw.bin")
          await writeFile(sourcePath, img.data)
        } catch (err) {
          ctx.log(`thumbnail image generation failed, falling back to first scene: ${err instanceof Error ? err.message : String(err)}`)
          const paths = await extractBundleToDir(await ctx.read("pictures.bin"), join(ctx.workDir, "images"))
          const first = pics.scenes[0]?.file
          const fallback = first ? paths.get(first) : undefined
          if (!fallback) throw new StageError("no fallback scene image available for thumbnail", false)
          sourcePath = fallback
        }

        const outPath = join(ctx.workDir, "thumbnail.jpg")
        await ctx.call<MediaProvider, void>("media", (m) =>
          m.renderThumbnail({
            title: sb.title,
            kicker: sb.scenes[0]?.kicker ?? "ENGINEERING STORY",
            imagePath: sourcePath,
            outputPath: outPath,
            signal: ctx.signal,
          }),
        )
        await ctx.upload("thumbnail.jpg", outPath, "image/jpeg")
      },
    },
  ],
}
