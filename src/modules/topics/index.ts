import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import { completeJson, type LlmProvider } from "../llm/index.js"
import { loadEpisodeHistory, outputRoot } from "../history/index.js"
import type { TrendsDoc } from "../trends/index.js"

export const NARRATIVE_STRUCTURES = [
  "mystery-reveal",
  "timeline-breakdown",
  "comparison",
  "case-study",
  "myth-vs-fact",
  "mechanism-deep-dive",
] as const

export type NarrativeStructure = (typeof NARRATIVE_STRUCTURES)[number]

export interface TopicSpec {
  title: string
  subject: string
  angle: string
  structure: NarrativeStructure
  visualStyle: string
  musicMood: string
  targetDurationSec: number
  shortAngle: string
  whyUnique: string
  searchQueries: string[]
  /** The trending item this episode is built around (absent when no trend source was reachable). */
  trend?: { title: string; source: string; url?: string; context?: string }
  /** The single most surprising true claim of the video, in one sentence (the hook). */
  hook?: string
  /** Why an ordinary viewer should care, in one sentence. */
  stakes?: string
}

/** Episode length bounds (seconds). /make-video episodes are 8-10 minute stories; the default stays short for the older pipelines. */
export const MIN_EPISODE_SEC = 90
export const MAX_EPISODE_SEC = 600
export const DEFAULT_EPISODE_SEC = 150

const DEFAULT_NICHE =
  "explainers on whatever is trending right now in technology, science, engineering, space, infrastructure, economics and the history behind the news"

function strList(v: unknown): string[] {
  if (!Array.isArray(v)) return []
  return v.filter((x): x is string => typeof x === "string" && x.trim() !== "").map((x) => x.trim())
}

function nonEmpty(obj: Record<string, unknown>, key: string): string {
  const v = obj[key]
  if (typeof v !== "string" || v.trim() === "") throw new StageError(`topics output missing "${key}"`, true)
  return v.trim()
}

export function parseTopicSpec(raw: unknown, overrideDurationSec?: number): TopicSpec {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new StageError("topics output must be a JSON object", true)
  }
  const obj = raw as Record<string, unknown>

  const structure = nonEmpty(obj, "structure")
  if (!NARRATIVE_STRUCTURES.includes(structure as NarrativeStructure)) {
    throw new StageError(`invalid structure "${structure}" (must be one of: ${NARRATIVE_STRUCTURES.join(", ")})`, true)
  }

  const dur = overrideDurationSec && Number.isFinite(overrideDurationSec) ? overrideDurationSec : Number(obj.targetDurationSec)
  if (!Number.isFinite(dur)) throw new StageError("topics output missing numeric targetDurationSec", true)
  const targetDurationSec = Math.round(Math.min(MAX_EPISODE_SEC, Math.max(MIN_EPISODE_SEC, dur)))

  const searchQueries = strList(obj.searchQueries)
  if (searchQueries.length < 2) throw new StageError("topics output must include at least 2 searchQueries", true)

  const rawTrend = typeof obj.trend === "object" && obj.trend !== null ? (obj.trend as Record<string, unknown>) : null
  const trend =
    rawTrend && typeof rawTrend.title === "string" && rawTrend.title.trim()
      ? { title: rawTrend.title.trim(), source: typeof rawTrend.source === "string" ? rawTrend.source.trim() : "unknown" }
      : undefined

  const optText = (k: string): string | undefined => (typeof obj[k] === "string" && (obj[k] as string).trim() ? (obj[k] as string).trim().slice(0, 240) : undefined)

  return {
    title: nonEmpty(obj, "title"),
    subject: nonEmpty(obj, "subject"),
    angle: nonEmpty(obj, "angle"),
    structure: structure as NarrativeStructure,
    visualStyle: nonEmpty(obj, "visualStyle"),
    musicMood: nonEmpty(obj, "musicMood"),
    targetDurationSec,
    shortAngle: nonEmpty(obj, "shortAngle"),
    whyUnique: nonEmpty(obj, "whyUnique"),
    searchQueries: searchQueries.slice(0, 6),
    ...(trend ? { trend } : {}),
    hook: optText("hook"),
    stakes: optText("stakes"),
  }
}

export const topicsModule: FactoryModule = {
  name: "topics",
  stages: [
    {
      name: "topics",
      description: "Picks the best trending subject (from trends.json) and turns it into an original explainer: angle, structure, research queries.",
      needs: ["trends.json"],
      produces: ["topic.json"],
      defaults: { maxAttempts: 3, timeoutMs: 90_000 },
      async run(ctx) {
        const niche =
          (typeof ctx.episode.params.niche === "string" && ctx.episode.params.niche.trim()) ||
          (process.env.CHANNEL_NICHE ?? "").trim() ||
          DEFAULT_NICHE
        const forcedTopic =
          typeof ctx.episode.params.topic === "string" && ctx.episode.params.topic.trim()
            ? ctx.episode.params.topic.trim()
            : null

        const paramDur = Number(ctx.episode.params.targetDurationSec ?? process.env.EPISODE_DURATION_SEC ?? DEFAULT_EPISODE_SEC)
        const desiredDurationSec =
          Number.isFinite(paramDur) && paramDur >= MIN_EPISODE_SEC
            ? Math.min(MAX_EPISODE_SEC, Math.round(paramDur))
            : DEFAULT_EPISODE_SEC
        const explicitOverride =
          ctx.episode.params.targetDurationSec !== undefined && Number.isFinite(Number(ctx.episode.params.targetDurationSec))
            ? desiredDurationSec
            : undefined

        // Never repeat a past subject, and rotate away from the last two story structures.
        const history = await loadEpisodeHistory(outputRoot(ctx.episode.params), `episode-${ctx.episode.id}-`)
        const avoidTopics = [...strList(ctx.episode.params.avoidTopics), ...history.slice(-40).map((h) => h.title)]
        const recentStructures = history.slice(-2).map((h) => h.structure).filter((x): x is string => Boolean(x))
        const avoidStructures = [...strList(ctx.episode.params.avoidStructures), ...recentStructures]
        const allowedStructures = NARRATIVE_STRUCTURES.filter((s) => !avoidStructures.includes(s))
        const structuresToOffer = allowedStructures.length > 0 ? allowedStructures : [...NARRATIVE_STRUCTURES]

        const minDur = Math.max(MIN_EPISODE_SEC, Math.round(desiredDurationSec * 0.85))
        const maxDur = Math.min(MAX_EPISODE_SEC, Math.round(desiredDurationSec * 1.15))

        const trends = await ctx.readJson<TrendsDoc>("trends.json").catch(() => null)
        const candidates = (trends?.items ?? []).slice(0, 40)
        const candidateBlock = candidates
          .map((c, i) => `${i + 1}. [${c.source}] ${c.title}${c.context ? ` — ${c.context}` : ""}`)
          .join("\n")

        const system = [
          "You are the editor of a small, trusted YouTube explainer channel. Viewers come for a clear, honest answer to \"what is actually going on with X, and why does it matter?\"",
          "Return ONLY a valid JSON object matching the requested schema.",
          "Hard rules:",
          "- The video must be about something people are searching for RIGHT NOW (choose from the trending list when one is given), but explained with real substance and history, not hype.",
          "- Skip candidates that are celebrity gossip, deaths or tragedies of named people, crime reports, partisan politics, sports scores, lotteries, medical or financial advice, or anything you cannot explain from reliable public sources.",
          "- MASS-APPEAL TEST: a curious friend with no technical background must care within 5 seconds. Prefer stories about people, money, safety, food, health, power, secrets, mistakes and surprising everyday things. Reject subjects that need jargon to even state (protocols, standards, acronyms) unless you can tell them as a human story with stakes.",
          "- The video needs ONE hook: the most surprising TRUE claim, which makes someone ask 'wait, what?'. Write it in `hook`. Also write `stakes`: why this matters to the viewer's own life.",
          "- Prefer subjects with a concrete mechanism, number, place or timeline that a viewer can SEE (a map, a chart, a comparison, a real photo).",
          "- The title states the real question or claim in plain words. No clickbait, no ALL CAPS, no \"you won't believe\".",
          `- Target ${minDur} to ${maxDur} seconds (around ${desiredDurationSec}s). Never longer than ${MAX_EPISODE_SEC}s.`,
          "- Vary structure, visualStyle, and musicMood so episodes feel distinct from each other.",
          "- shortAngle must make its own standalone point for a 30-50s vertical Short.",
        ].join("\n")

        const userLines = [
          `Channel focus: ${niche}`,
          forcedTopic
            ? `Required topic seed (overrides the trend list): ${forcedTopic}`
            : candidates.length
              ? `Trending right now (${trends?.geo ?? "US"}, fetched ${trends?.fetchedAt ?? "now"}):\n${candidateBlock}\n\nPick the ONE candidate with the best explainable story for this channel and set "trend" to it. If none fits, pick your own timely subject and omit "trend".`
              : "No trend data was reachable. Pick one timely, specific, well-documented subject in the channel focus.",
          `Choose structure from: ${structuresToOffer.join(", ")}`,
          avoidTopics.length ? `Do NOT repeat or closely resemble these past topics: ${avoidTopics.join(" | ")}` : "",
          "",
          "Return a JSON object with these exact keys:",
          "{",
          '  "title": "plain-language title that states the question or claim (under 68 chars)",',
          '  "subject": "the concrete real-world event, system, company, place or phenomenon",',
          '  "angle": "the specific question this video answers and the surprising thing behind the headline",',
          `  "structure": one of ${JSON.stringify(structuresToOffer)},`,
          '  "visualStyle": "short note on the visual mix: real photos, maps, charts, timelines, big numbers",',
          '  "musicMood": "e.g. restrained low pulse / warm piano / tense minimal synth",',
          `  "targetDurationSec": integer between ${minDur} and ${maxDur},`,
          '  "shortAngle": "one standalone high-curiosity point for a 30-50s Short on this subject",',
          '  "hook": "the most surprising true claim, one plain sentence a stranger would repeat to a friend",',
          '  "stakes": "one sentence: why an ordinary viewer should care",',
          '  "whyUnique": "1-2 sentences on what makes this take different from the usual coverage",',
          '  "searchQueries": ["3 to 5 concise 2-4 word Wikipedia search queries (exact event, organisation, place, technology)"],',
          '  "trend": { "title": "the chosen trending item, verbatim", "source": "google | hackernews | wikipedia" } (omit if none chosen)',
          "}",
        ].filter(Boolean)

        const { data, response } = await ctx.call<LlmProvider, { data: unknown; response: { model: string } }>(
          "llm",
          (llm) =>
            completeJson(llm, {
              messages: [
                { role: "system", content: system },
                { role: "user", content: userLines.join("\n") },
              ],
              temperature: 0.8,
              maxTokens: 2500,
              signal: ctx.signal,
            }),
        )

        const spec = parseTopicSpec(data, explicitOverride)
        if (spec.trend) {
          const key = spec.trend.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
          const match = candidates.find((c) => c.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() === key)
          if (match) spec.trend = { ...spec.trend, url: match.url, context: match.context }
        }
        ctx.log(
          `model=${response.model} structure=${spec.structure} target=${spec.targetDurationSec}s trend=${spec.trend ? `"${spec.trend.title}" (${spec.trend.source})` : "none"} title="${spec.title}"`,
        )
        await ctx.writeJson("topic.json", spec)
      },
    },
  ],
  pipelines: [
    {
      name: "topics",
      description: "Read trends, generate a topic proposal and pause for human review.",
      steps: [{ stage: "trends" }, { stage: "topics" }, { gate: "topic.review" }],
    },
  ],
}
