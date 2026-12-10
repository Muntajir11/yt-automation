import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import type { ScriptDoc } from "../script/index.js"
import type { ShortManifest } from "../shorts/index.js"
import type { TopicSpec } from "../topics/index.js"
import type { VideoManifest } from "../video/index.js"

const BANNED_PHRASES = [
  "in this video we will explore",
  "welcome back to our channel",
  "smash that subscribe",
  "hit the bell icon",
  "buckle up",
  "let's dive right in",
  "without further ado",
]

export interface QcCheck {
  name: string
  passed: boolean
  detail: string
}

export interface QcReport {
  passed: boolean
  checks: QcCheck[]
  checkedAt: string
}

export function runQcChecks(input: {
  topic: TopicSpec
  script: ScriptDoc
  video: VideoManifest
  short: ShortManifest
  videoBytes: number
  shortBytes: number
  thumbBytes: number
}): QcReport {
  const lower = input.script.fullNarration.toLowerCase()
  const foundCliches = BANNED_PHRASES.filter((p) => lower.includes(p))

  const maxMainDur = Math.max(270, Math.round((input.topic.targetDurationSec || 165) * 1.45))

  const checks: QcCheck[] = [
    {
      name: "main_video_duration",
      passed: input.video.durationSec >= 60 && input.video.durationSec <= maxMainDur,
      detail: `${input.video.durationSec}s (allowed 60-${maxMainDur}s for target ${input.topic.targetDurationSec}s)`,
    },
    {
      name: "short_duration",
      passed: input.short.durationSec >= 15 && input.short.durationSec <= 62,
      detail: `${input.short.durationSec}s (allowed 15-62s)`,
    },
    {
      name: "non_empty_media",
      passed: input.videoBytes > 0 && input.shortBytes > 0 && input.thumbBytes > 0,
      detail: `video=${input.videoBytes}B short=${input.shortBytes}B thumb=${input.thumbBytes}B`,
    },
    {
      name: "no_template_cliches",
      passed: foundCliches.length === 0,
      detail: foundCliches.length === 0 ? "clean" : `found: ${foundCliches.join(", ")}`,
    },
    {
      name: "sources_attributed",
      passed: input.script.description.includes("Sources:"),
      detail: input.script.description.includes("Sources:") ? "sources included" : "missing Sources section",
    },
    {
      name: "distinct_structure",
      passed: Boolean(input.topic.structure && input.topic.visualStyle && input.topic.musicMood),
      detail: `structure=${input.topic.structure}`,
    },
  ]

  return {
    passed: checks.every((c) => c.passed),
    checks,
    checkedAt: new Date().toISOString(),
  }
}

export const qcModule: FactoryModule = {
  name: "qc",
  stages: [
    {
      name: "qc",
      description: "Automated quality and anti-spam checks before human upload approval.",
      needs: ["topic.json", "script.json", "video.json", "short.json", "video.mp4", "short.mp4", "thumbnail.jpg"],
      produces: ["qc.json"],
      defaults: { maxAttempts: 1, timeoutMs: 30_000 },
      async run(ctx) {
        const [topic, script, video, short, videoBuf, shortBuf, thumbBuf] = await Promise.all([
          ctx.readJson<TopicSpec>("topic.json"),
          ctx.readJson<ScriptDoc>("script.json"),
          ctx.readJson<VideoManifest>("video.json"),
          ctx.readJson<ShortManifest>("short.json"),
          ctx.read("video.mp4"),
          ctx.read("short.mp4"),
          ctx.read("thumbnail.jpg"),
        ])

        const report = runQcChecks({
          topic,
          script,
          video,
          short,
          videoBytes: videoBuf.length,
          shortBytes: shortBuf.length,
          thumbBytes: thumbBuf.length,
        })

        await ctx.writeJson("qc.json", report)
        if (!report.passed) {
          const failed = report.checks.filter((c) => !c.passed).map((c) => `${c.name} (${c.detail})`)
          throw new StageError(`QC failed: ${failed.join("; ")}`, false)
        }
        ctx.log(`QC passed (${report.checks.length}/${report.checks.length} checks)`)
      },
    },
  ],
}
