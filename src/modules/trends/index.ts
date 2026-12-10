import type { FactoryModule } from "../../kernel/types.js"

export type TrendSource = "google" | "hackernews" | "wikipedia"

export interface TrendItem {
  title: string
  source: TrendSource
  /** 0-100, comparable across sources (rank-based, boosted by reported traffic/points). */
  score: number
  /** Why it is trending / what the news says, when the source tells us. */
  context?: string
  url?: string
}

export interface TrendsDoc {
  fetchedAt: string
  geo: string
  items: TrendItem[]
  sourcesOk: TrendSource[]
  sourcesFailed: { source: TrendSource; error: string }[]
}

export interface TrendsProvider {
  fetchTrends(opts: { geo: string; signal?: AbortSignal }): Promise<TrendsDoc>
}

const UA = "yt-automation/0.1 (trend reader)"
const SOURCE_TIMEOUT_MS = 15_000

// ---------- parsers (pure, unit-tested) ----------

function decodeXml(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim()
}

function tag(block: string, name: string): string | undefined {
  const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"))
  return m ? decodeXml(m[1]!) : undefined
}

/** "200+" -> 200, "2K+" -> 2000, "1M+" -> 1_000_000 */
export function parseApproxTraffic(raw: string | undefined): number {
  if (!raw) return 0
  const m = raw.replace(/,/g, "").match(/([\d.]+)\s*([KkMm])?/)
  if (!m) return 0
  const n = Number(m[1])
  if (!Number.isFinite(n)) return 0
  const mult = m[2] ? (m[2].toLowerCase() === "m" ? 1_000_000 : 1_000) : 1
  return n * mult
}

export function parseGoogleTrendsRss(xml: string): TrendItem[] {
  const items: TrendItem[] = []
  const blocks = xml.match(/<item>[\s\S]*?<\/item>/gi) ?? []
  blocks.forEach((block, idx) => {
    const title = tag(block, "title")
    if (!title) return
    const traffic = parseApproxTraffic(tag(block, "ht:approx_traffic"))
    const newsTitle = tag(block, "ht:news_item_title")
    const newsUrl = tag(block, "ht:news_item_url")
    const newsSource = tag(block, "ht:news_item_source")
    const rankScore = 100 - idx * (60 / Math.max(10, blocks.length))
    const trafficBoost = Math.min(20, Math.log10(Math.max(1, traffic)) * 4)
    items.push({
      title,
      source: "google",
      score: Math.max(1, Math.min(100, Math.round(rankScore * 0.8 + trafficBoost))),
      context: newsTitle ? `${newsTitle}${newsSource ? ` (${newsSource})` : ""}` : undefined,
      url: newsUrl,
    })
  })
  return items
}

const WIKI_SKIP = /^(Main_Page|Special:|Wikipedia:|Portal:|Help:|File:|Category:|Template:|Talk:|User:|-$)/

export function parseWikipediaTop(json: unknown, limit = 30): TrendItem[] {
  const articles = (json as { items?: { articles?: { article?: string; views?: number }[] }[] })?.items?.[0]?.articles ?? []
  const out: TrendItem[] = []
  for (const a of articles) {
    const raw = a.article ?? ""
    if (!raw || WIKI_SKIP.test(raw)) continue
    const title = decodeURIComponent(raw).replace(/_/g, " ")
    out.push({
      title,
      source: "wikipedia",
      score: Math.max(1, 90 - out.length * 3),
      context: typeof a.views === "number" ? `${a.views.toLocaleString("en-US")} Wikipedia views yesterday` : undefined,
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(raw)}`,
    })
    if (out.length >= limit) break
  }
  return out
}

export function parseHackerNewsItems(stories: { title?: string; score?: number; url?: string; id?: number }[]): TrendItem[] {
  return stories
    .filter((s) => s.title)
    .map((s, idx) => ({
      title: s.title!,
      source: "hackernews" as const,
      score: Math.max(1, Math.min(100, Math.round(Math.log10(Math.max(1, s.score ?? 1)) * 33 - idx * 0.4))),
      context: `${s.score ?? 0} points on Hacker News`,
      url: s.url ?? (s.id ? `https://news.ycombinator.com/item?id=${s.id}` : undefined),
    }))
}

// ---------- live fetchers ----------

async function timedFetch(fetchImpl: typeof fetch, url: string, signal?: AbortSignal): Promise<Response> {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), SOURCE_TIMEOUT_MS)
  const onAbort = () => ctl.abort()
  signal?.addEventListener("abort", onAbort, { once: true })
  try {
    const res = await fetchImpl(url, { headers: { "user-agent": UA, accept: "*/*" }, signal: ctl.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return res
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener("abort", onAbort)
  }
}

export function createLiveTrendsProvider(opts: { fetchImpl?: typeof fetch } = {}): TrendsProvider {
  const fetchImpl = opts.fetchImpl ?? fetch

  async function google(geo: string, signal?: AbortSignal): Promise<TrendItem[]> {
    const res = await timedFetch(fetchImpl, `https://trends.google.com/trending/rss?geo=${encodeURIComponent(geo)}`, signal)
    return parseGoogleTrendsRss(await res.text())
  }

  async function hackerNews(signal?: AbortSignal): Promise<TrendItem[]> {
    const idsRes = await timedFetch(fetchImpl, "https://hacker-news.firebaseio.com/v0/topstories.json", signal)
    const ids = ((await idsRes.json()) as number[]).slice(0, 25)
    const stories = await Promise.all(
      ids.map((id) =>
        timedFetch(fetchImpl, `https://hacker-news.firebaseio.com/v0/item/${id}.json`, signal)
          .then((r) => r.json() as Promise<{ title?: string; score?: number; url?: string; id?: number }>)
          .catch(() => ({}) as { title?: string }),
      ),
    )
    return parseHackerNewsItems(stories)
  }

  async function wikipedia(signal?: AbortSignal): Promise<TrendItem[]> {
    // The daily top list lags ~1 day; try yesterday, then the day before.
    for (const daysAgo of [1, 2]) {
      const d = new Date(Date.now() - daysAgo * 86_400_000)
      const path = `${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${String(d.getUTCDate()).padStart(2, "0")}`
      try {
        const res = await timedFetch(
          fetchImpl,
          `https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia.org/all-access/${path}`,
          signal,
        )
        const items = parseWikipediaTop(await res.json())
        if (items.length) return items
      } catch (err) {
        if (daysAgo === 2) throw err
      }
    }
    return []
  }

  return {
    async fetchTrends({ geo, signal }) {
      const jobs: [TrendSource, Promise<TrendItem[]>][] = [
        ["google", google(geo, signal)],
        ["hackernews", hackerNews(signal)],
        ["wikipedia", wikipedia(signal)],
      ]
      const settled = await Promise.allSettled(jobs.map(([, p]) => p))
      const items: TrendItem[] = []
      const sourcesOk: TrendSource[] = []
      const sourcesFailed: TrendsDoc["sourcesFailed"] = []
      settled.forEach((r, i) => {
        const source = jobs[i]![0]
        if (r.status === "fulfilled" && r.value.length) {
          sourcesOk.push(source)
          items.push(...r.value)
        } else {
          sourcesFailed.push({
            source,
            error: r.status === "rejected" ? (r.reason instanceof Error ? r.reason.message : String(r.reason)) : "empty",
          })
        }
      })
      return { fetchedAt: new Date().toISOString(), geo, items: dedupeTrends(items), sourcesOk, sourcesFailed }
    },
  }
}

/** Merge near-identical titles across sources; a topic trending on several sources ranks higher. */
export function dedupeTrends(items: TrendItem[]): TrendItem[] {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
  const byKey = new Map<string, TrendItem & { hits: number }>()
  for (const it of items) {
    const key = norm(it.title)
    if (!key) continue
    const prev = byKey.get(key)
    if (prev) {
      prev.hits += 1
      prev.score = Math.min(100, Math.max(prev.score, it.score) + 10)
      prev.context = prev.context ?? it.context
      prev.url = prev.url ?? it.url
    } else {
      byKey.set(key, { ...it, hits: 1 })
    }
  }
  return [...byKey.values()]
    .sort((a, b) => b.score - a.score)
    .map(({ hits: _hits, ...rest }) => rest)
}

export const trendsModule: FactoryModule = {
  name: "trends",
  providers: [{ capability: "trends", name: "live", impl: createLiveTrendsProvider() }],
  providerOrder: { trends: ["live"] },
  stages: [
    {
      name: "trends",
      description:
        "Reads what the world is searching for right now (Google Trends, Hacker News, Wikipedia top pages). Never fails the episode: if every source is down it writes an empty list and topics falls back to the channel niche.",
      needs: [],
      produces: ["trends.json"],
      defaults: { maxAttempts: 2, timeoutMs: 60_000 },
      async run(ctx) {
        const geo = (typeof ctx.episode.params.geo === "string" && ctx.episode.params.geo.trim()) || (process.env.TRENDS_GEO ?? "").trim() || "US"
        let doc: TrendsDoc
        try {
          doc = await ctx.call<TrendsProvider, TrendsDoc>("trends", (p) => p.fetchTrends({ geo, signal: ctx.signal }))
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err)
          ctx.log(`trend sources unavailable (${msg}); continuing without trends`)
          doc = { fetchedAt: new Date().toISOString(), geo, items: [], sourcesOk: [], sourcesFailed: [] }
        }
        ctx.log(
          `trends: ${doc.items.length} candidate(s) from [${doc.sourcesOk.join(", ") || "none"}]` +
            (doc.sourcesFailed.length ? `; failed: ${doc.sourcesFailed.map((f) => `${f.source} (${f.error})`).join(", ")}` : ""),
        )
        await ctx.writeJson("trends.json", doc)
      },
    },
  ],
}
