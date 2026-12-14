import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import { loadEpisodeHistory, mostSimilar, outputRoot } from "../history/index.js"
import { findSlopPhrases, type ScriptDoc } from "../script/index.js"
import type { ShortManifest } from "../shorts/index.js"
import { MAX_EPISODE_SEC, type TopicSpec } from "../topics/index.js"
import type { VideoManifest } from "../video/index.js"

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
  /** Absent for a long episode whose Shorts come later: the Short's checks are skipped. */
  short?: ShortManifest
  videoBytes: number
  shortBytes?: number
  thumbBytes: number
  /** Highest similarity to any earlier episode's narration (0..1). */
  pastSimilarity?: { score: number; title?: string }
  /** An imagined story told as one (script.json "fiction"): it has no facts, so it needs no Sources section. */
  fiction?: boolean
}): QcReport {
  const foundCliches = findSlopPhrases(`${input.script.fullNarration}\n${input.script.shortScript.narration}`)

  // The video may run up to 30% over its own target (closing card, credits, pauses). No global cap here: a script the
  // user wrote sets its own length (the generator still keeps its targets under MAX_EPISODE_SEC).
  const maxMainDur = Math.max(120, Math.round((input.topic.targetDurationSec || 150) * 1.3))

  // A written reason (shorts.md Rule 5) lets a Short run up to YouTube's 3-minute Shorts limit.
  const maxShortDur = input.script.shortScript.lengthReason?.trim() ? 180 : 62

  const checks: QcCheck[] = [
    {
      name: "main_video_duration",
      passed: input.video.durationSec >= 60 && input.video.durationSec <= maxMainDur,
      detail: `${input.video.durationSec}s (allowed 60-${maxMainDur}s for target ${input.topic.targetDurationSec}s)`,
    },
    ...(input.short
      ? [{
          name: "short_duration",
          passed: input.short.durationSec >= 15 && input.short.durationSec <= maxShortDur,
          detail: `${input.short.durationSec}s (allowed 15-${maxShortDur}s)`,
        }]
      : []),
    {
      name: "non_empty_media",
      passed: input.videoBytes > 0 && (!input.short || (input.shortBytes ?? 0) > 0) && input.thumbBytes > 0,
      detail: `video=${input.videoBytes}B short=${input.short ? `${input.shortBytes ?? 0}B` : "none yet"} thumb=${input.thumbBytes}B`,
    },
    {
      name: "no_template_cliches",
      passed: foundCliches.length === 0,
      detail: foundCliches.length === 0 ? "clean" : `found: ${foundCliches.join(", ")}`,
    },
    {
      name: "sources_attributed",
      passed: Boolean(input.fiction) || input.script.description.includes("Sources:"),
      detail: input.script.description.includes("Sources:") ? "sources included" : input.fiction ? "fiction: no sources needed" : "missing Sources section",
    },
    {
      name: "original_vs_past_episodes",
      passed: (input.pastSimilarity?.score ?? 0) <= 0.25,
      detail: input.pastSimilarity?.title
        ? `${Math.round((input.pastSimilarity.score ?? 0) * 100)}% overlap with "${input.pastSimilarity.title}" (max 25%)`
        : "no earlier episodes to compare",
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

        const history = await loadEpisodeHistory(outputRoot(ctx.episode.params), `episode-${ctx.episode.id}-`)
        const report = runQcChecks({
          pastSimilarity: mostSimilar(script.fullNarration, history),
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
