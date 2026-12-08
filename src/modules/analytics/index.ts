import type { FactoryModule } from "../../kernel/types.js"
import type { YouTubeProvider, YouTubeUploadResult, YouTubeVideoStats } from "../youtube/index.js"

export const analyticsModule: FactoryModule = {
  name: "analytics",
  stages: [
    {
      name: "analytics",
      description: "Fetches view, like, and comment counts for the uploaded video to inform future topics.",
      needs: ["youtube.json"],
      produces: ["analytics.json"],
      defaults: { maxAttempts: 3, timeoutMs: 60_000 },
      async run(ctx) {
        const yt = await ctx.readJson<YouTubeUploadResult>("youtube.json")
        const stats = await ctx.call<YouTubeProvider, YouTubeVideoStats>("youtube", (p) =>
          p.fetchStats(yt.videoId, ctx.signal),
        )
        ctx.log(`video ${stats.videoId}: views=${stats.views} likes=${stats.likes} comments=${stats.comments}`)
        await ctx.writeJson("analytics.json", stats)
      },
    },
  ],
  pipelines: [
    {
      name: "episode",
      description: "Full end-to-end episode pipeline with human review gates before research, production, and private upload.",
      steps: [
        { stage: "topics" },
        { gate: "topic.review" },
        { stage: "research" },
        { stage: "script" },
        { gate: "script.review" },
        { stage: "storyboard" },
        { stage: "voice" },
        { stage: "pictures" },
        { stage: "video" },
        { stage: "shorts" },
        { stage: "thumbnail" },
        { stage: "qc" },
        { gate: "upload.review" },
        { stage: "youtube" },
        { stage: "analytics" },
      ],
    },
  ],
}
