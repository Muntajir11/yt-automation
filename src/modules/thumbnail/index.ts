import { join } from "node:path"
import type { FactoryModule } from "../../kernel/types.js"
import type { StoryboardDoc } from "../storyboard/index.js"
import type { MediaProvider } from "../video/index.js"

export const thumbnailModule: FactoryModule = {
  name: "thumbnail",
  stages: [
    {
      name: "thumbnail",
      description: "Renders a crisp 1280x720 Dark Minimalist Tech thumbnail directly via Remotion (no AI images needed).",
      needs: ["storyboard.json"],
      produces: ["thumbnail.jpg"],
      defaults: { maxAttempts: 2, timeoutMs: 120_000 },
      async run(ctx) {
        const sb = await ctx.readJson<StoryboardDoc>("storyboard.json")
        const outPath = join(ctx.workDir, "thumbnail.jpg")
        await ctx.call<MediaProvider, void>("media", (m) =>
          m.renderThumbnail({
            title: sb.title,
            kicker: sb.scenes[0]?.kicker ?? "ENGINEERING STORY",
            statValue: sb.thumbnailStat,
            statLabel: sb.thumbnailStatLabel,
            outputPath: outPath,
            signal: ctx.signal,
          }),
        )
        await ctx.upload("thumbnail.jpg", outPath, "image/jpeg")
      },
    },
  ],
}
