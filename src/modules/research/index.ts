import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import { completeJson, type LlmProvider } from "../llm/index.js"
import type { TopicSpec } from "../topics/index.js"
import { createBraveProvider, createWikipediaProvider, fetchArticleText } from "./providers.js"
import type { SearchHit, SearchProvider } from "./types.js"

export type { SearchHit, SearchOptions, SearchProvider } from "./types.js"
export { createBraveProvider, createWikipediaProvider, extractArticleText, fetchArticleText } from "./providers.js"

export interface ResearchFact {
  fact: string
  sourceUrl: string
  sourceTitle: string
}

export interface ResearchBrief {
  topicTitle: string
  summary: string
  keyFacts: ResearchFact[]
  surprisingDetail: string
  shortFact: string
  sources: { title: string; url: string; source: string }[]
}

function nonEmpty(obj: Record<string, unknown>, key: string): string {
  const v = obj[key]
  if (typeof v !== "string" || v.trim() === "") throw new StageError(`research output missing "${key}"`, true)
  return v.trim()
}

export function parseResearchBrief(raw: unknown, topicTitle: string, allowedSources: SearchHit[]): ResearchBrief {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new StageError("research output must be a JSON object", true)
  }
  const obj = raw as Record<string, unknown>

  const rawFacts = Array.isArray(obj.keyFacts) ? obj.keyFacts : []
  const keyFacts: ResearchFact[] = rawFacts
    .filter((f): f is Record<string, unknown> => typeof f === "object" && f !== null)
    .map((f) => ({
      fact: typeof f.fact === "string" ? f.fact.trim() : "",
      sourceUrl: typeof f.sourceUrl === "string" ? f.sourceUrl.trim() : "",
      sourceTitle: typeof f.sourceTitle === "string" ? f.sourceTitle.trim() : "",
    }))
    .filter((f) => f.fact !== "" && f.sourceUrl !== "")

  if (keyFacts.length < 3) {
    throw new StageError(`research output must contain at least 3 sourced keyFacts (got ${keyFacts.length})`, true)
  }

  return {
    topicTitle,
    summary: nonEmpty(obj, "summary"),
    keyFacts,
    surprisingDetail: nonEmpty(obj, "surprisingDetail"),
    shortFact: nonEmpty(obj, "shortFact"),
    sources: allowedSources.map(({ title, url, source }) => ({ title, url, source })),
  }
}

export const researchModule: FactoryModule = {
  name: "research",
  providers: [
    { capability: "search", name: "wikipedia", impl: createWikipediaProvider() },
    { capability: "search", name: "brave", impl: createBraveProvider() },
  ],
  providerOrder: { search: ["wikipedia"] },
  stages: [
    {
      name: "research",
      description: "Gathers factual sources for topic.json and synthesizes a cited research brief.",
      needs: ["topic.json"],
      produces: ["research.json"],
      defaults: { maxAttempts: 3, timeoutMs: 90_000 },
      async run(ctx) {
        const topic = await ctx.readJson<TopicSpec>("topic.json")

        const seenUrls = new Set<string>()
        const hits: SearchHit[] = []
        const queries = [...topic.searchQueries]
        // Also search the concise subject/title as fallback so encyclopedia search finds the main article.
        const shortSubject = topic.title.split(":")[0]?.trim()
        if (shortSubject && !queries.includes(shortSubject)) queries.push(shortSubject)

        for (const query of queries) {
          const found = await ctx.call<SearchProvider, SearchHit[]>("search", (p) =>
            p.search(query, { limit: 3, signal: ctx.signal }),
          )
          for (const h of found) {
            if (!seenUrls.has(h.url)) {
              seenUrls.add(h.url)
              hits.push(h)
            }
          }
        }

        // The news story that made this topic trend is the freshest, most specific source we have: read it first.
        if (topic.trend?.url && process.env.RESEARCH_ARTICLE !== "off" && ctx.episode.params.skipAssets !== true) {
          const article = await fetchArticleText(topic.trend.url, { signal: ctx.signal })
          if (article) {
            // Trend "context" is sometimes just a counter ("87 points on Hacker News"); only use real headlines as the title.
            const headline = topic.trend.context && !/points on Hacker News|Wikipedia views/i.test(topic.trend.context) ? topic.trend.context : topic.trend.title
            hits.unshift({ title: headline, url: topic.trend.url, snippet: article, source: "news" })
            ctx.log(`read the trending news article (${article.length} chars): ${topic.trend.url}`)
          } else {
            ctx.log(`could not read the trending article (${topic.trend.url}); using encyclopedia sources only`)
          }
        }

        if (hits.length === 0) {
          throw new StageError(`no search results found for topic "${topic.title}"`, true)
        }
        ctx.log(`collected ${hits.length} unique source(s) across ${topic.searchQueries.length} queries`)

        const sourceBlock = hits
          .slice(0, 10)
          .map((h, i) => `[${i + 1}] ${h.title}\nURL: ${h.url}\nExcerpt: ${h.snippet.slice(0, h.source === "news" ? 4000 : 900)}`)
          .join("\n\n")

        const system = [
          "You are a fact-checker and researcher for a documentary YouTube channel.",
          "Return ONLY a valid JSON object matching the requested schema.",
          "Hard rules:",
          "- Use ONLY facts supported by the provided source excerpts. Do NOT invent dates, numbers, or quotes.",
          "- Prefer concrete, human details: who did what, when, how much, what went wrong, what happened next, and any direct quotes that appear in the excerpts. Skip dry background (protocol histories, definitions) unless the story cannot be understood without it.",
          "- Return 5 to 8 distinct, specific facts in keyFacts. Every item MUST cite a sourceUrl and sourceTitle from the provided sources.",
        ].join("\n")

        const user = [
          `Topic: ${topic.title}`,
          `Subject: ${topic.subject}`,
          `Angle: ${topic.angle}`,
          `Short angle: ${topic.shortAngle}`,
          "",
          "Sources:",
          sourceBlock,
          "",
          "Return a JSON object with these exact keys:",
          "{",
          '  "summary": "2-4 sentence factual summary grounded in the sources",',
          '  "keyFacts": [',
          '    { "fact": "specific verifiable fact", "sourceUrl": "exact URL from Sources", "sourceTitle": "exact title from Sources" }',
          "  ],",
          '  "surprisingDetail": "one concrete, verified detail that makes the story memorable",',
          '  "shortFact": "the verified core fact supporting the Short angle"',
          "}",
        ].join("\n")

        const { data, response } = await ctx.call<LlmProvider, { data: unknown; response: { model: string } }>(
          "llm",
          (llm) =>
            completeJson(llm, {
              messages: [
                { role: "system", content: system },
                { role: "user", content: user },
              ],
              temperature: 0.3,
              maxTokens: 3000,
              signal: ctx.signal,
            }),
        )

        const brief = parseResearchBrief(data, topic.title, hits.slice(0, 10))
        ctx.log(`model=${response.model} facts=${brief.keyFacts.length} sources=${brief.sources.length}`)
        await ctx.writeJson("research.json", brief)
      },
    },
  ],
}
