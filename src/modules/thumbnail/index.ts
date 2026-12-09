import { join } from "node:path"
import type { FactoryModule } from "../../kernel/types.js"
import type { AnimatedScenesDoc } from "../animate/index.js"
import type { MediaProvider } from "../video/index.js"

export const thumbnailModule: FactoryModule = {
  name: "thumbnail",
  stages: [
    {
      name: "thumbnail",
      description: "Renders a crisp 1280x720 Dark Minimalist Tech thumbnail directly via Remotion.",
      needs: ["scenes.json"],
      produces: ["thumbnail.jpg"],
      defaults: { maxAttempts: 2, timeoutMs: 120_000 },
      async run(ctx) {
        const scenesDoc = await ctx.readJson<AnimatedScenesDoc>("scenes.json")
        const outPath = join(ctx.workDir, "thumbnail.jpg")
        await ctx.call<MediaProvider, void>("media", (m) =>
          m.renderThumbnail({
            title: scenesDoc.title,
            kicker: scenesDoc.scenes[0]?.heading.toUpperCase() ?? "ENGINEERING STORY",
            statValue: scenesDoc.thumbnailStat,
            statLabel: scenesDoc.thumbnailStatLabel,
            outputPath: outPath,
            signal: ctx.signal,
          }),
        )
        await ctx.upload("thumbnail.jpg", outPath, "image/jpeg")
      },
    },
  ],
}
