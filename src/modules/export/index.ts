import { copyFile, mkdir, writeFile } from "node:fs/promises"
import { join, resolve } from "node:path"
import type { FactoryModule } from "../../kernel/types.js"
import type { QcReport } from "../qc/index.js"
import type { AnimatedScenesDoc } from "../animate/index.js"
import type { ScriptDoc } from "../script/index.js"

export interface ExportManifest {
  folder: string
  files: string[]
  exportedAt: string
}

function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "episode"
  )
}

export const exportModule: FactoryModule = {
  name: "export",
  stages: [
    {
      name: "export",
      description: "Saves the finished video, Short, thumbnail, captions, and script into a local output folder for review (no YouTube upload).",
      needs: ["script.json", "scenes.json", "qc.json", "video.mp4", "short.mp4", "thumbnail.jpg", "narration.srt"],
      produces: ["export.json"],
      defaults: { maxAttempts: 2, timeoutMs: 60_000 },
      async run(ctx) {
        const [script, qc, scenes] = await Promise.all([
          ctx.readJson<ScriptDoc>("script.json"),
          ctx.readJson<QcReport>("qc.json"),
          ctx.readJson<AnimatedScenesDoc>("scenes.json"),
        ])
        const baseDir = resolve(
          (typeof ctx.episode.params.outputDir === "string" && ctx.episode.params.outputDir.trim()) ||
            (process.env.OUTPUT_DIR ?? "").trim() ||
            "./output",
        )
        const folder = join(baseDir, `episode-${ctx.episode.id}-${slugify(script.title)}`)
        await mkdir(folder, { recursive: true })

        const [videoSrc, shortSrc, thumbSrc, srtText] = await Promise.all([
          ctx.download("video.mp4"),
          ctx.download("short.mp4"),
          ctx.download("thumbnail.jpg"),
          ctx.readText("narration.srt"),
        ])

        await Promise.all([
          copyFile(videoSrc, join(folder, "video.mp4")),
          copyFile(shortSrc, join(folder, "short.mp4")),
          copyFile(thumbSrc, join(folder, "thumbnail.jpg")),
          writeFile(join(folder, "narration.srt"), srtText, "utf8"),
          writeFile(join(folder, "script.json"), JSON.stringify(script, null, 2), "utf8"),
          writeFile(join(folder, "qc.json"), JSON.stringify(qc, null, 2), "utf8"),
          // Ready-to-paste YouTube description: summary + sources + photo credits (Commons licences require attribution).
          writeFile(
            join(folder, "description.txt"),
            [script.description, scenes.credits?.length ? `Photo credits:\n${scenes.credits.map((c) => `- ${c}`).join("\n")}` : ""]
              .filter(Boolean)
              .join("\n\n"),
            "utf8",
          ),
        ])

        const manifest: ExportManifest = {
          folder,
          files: ["video.mp4", "short.mp4", "thumbnail.jpg", "narration.srt", "script.json", "qc.json", "description.txt"],
          exportedAt: new Date().toISOString(),
        }
        ctx.log(`saved episode to ${folder}`)
        await ctx.writeJson("export.json", manifest)
      },
    },
  ],
  pipelines: [
    {
      name: "episode",
      description:
        "Fully automatic, free-tier: trending topic -> research -> human-voice script -> voice -> template scenes (real photos, maps, charts) -> 2-3 min video + Short + thumbnail -> QC -> ./output/. No gates; press Cancel any time.",
      steps: [
        { stage: "trends" },
        { stage: "topics" },
        { stage: "research" },
        { stage: "script" },
        { stage: "voice" },
        { stage: "beats" },
        { stage: "illustrate" },
        { stage: "scenes.template" },
        { stage: "video" },
        { stage: "shorts" },
        { stage: "thumbnail" },
        { stage: "qc" },
        { stage: "export" },
      ],
    },
    {
      name: "local-studio",
      description: "Local Studio pipeline: auto-generates script + mastered voice + timestamped scene-brief, pauses so you author Remotion components in Cursor/Grok/Gemini, then renders & exports.",
      steps: [
        { stage: "trends" },
        { stage: "topics" },
        { stage: "research" },
        { stage: "script" },
        { stage: "voice" },
        { stage: "scene-brief" },
        { gate: "scenes.review" },
        { stage: "scenes.load" },
        { stage: "video" },
        { stage: "shorts" },
        { stage: "thumbnail" },
        { stage: "qc" },
        { stage: "export" },
      ],
    },
    {
      name: "episode-illustrated",
      description:
        "Automatic up to the cut: after the beat plan it writes images/episode-<id>/PROMPTS.md and pauses so you can generate the illustrations (Gemini app / Flow), save them as beat-NN.png and press Approve. Missing images fall back to text cards.",
      steps: [
        { stage: "trends" },
        { stage: "topics" },
        { stage: "research" },
        { stage: "script" },
        { stage: "voice" },
        { stage: "beats" },
        { stage: "illustrate" },
        { gate: "images.drop" },
        { stage: "scenes.template" },
        { stage: "video" },
        { stage: "shorts" },
        { stage: "thumbnail" },
        { stage: "qc" },
        { stage: "export" },
      ],
    },
    {
      name: "episode-reviewed",
      description: "Same automatic pipeline, pausing for human review after topics and script.",
      steps: [
        { stage: "trends" },
        { stage: "topics" },
        { gate: "topic.review" },
        { stage: "research" },
        { stage: "script" },
        { gate: "script.review" },
        { stage: "voice" },
        { stage: "beats" },
        { stage: "illustrate" },
        { stage: "scenes.template" },
        { stage: "video" },
        { stage: "shorts" },
        { stage: "thumbnail" },
        { stage: "qc" },
        { stage: "export" },
      ],
    },
  ],
}
