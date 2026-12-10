import { describe, test } from "node:test"
import assert from "node:assert/strict"
import {
  createLiveTrendsProvider,
  dedupeTrends,
  parseApproxTraffic,
  parseGoogleTrendsRss,
  parseHackerNewsItems,
  parseWikipediaTop,
} from "../src/modules/trends/index.js"

const RSS = `<?xml version="1.0"?><rss xmlns:ht="https://trends.google.com/trending/rss" version="2.0"><channel>
<item><title>apple iphone settlement</title><ht:approx_traffic>2K+</ht:approx_traffic>
<ht:news_item><ht:news_item_title>Apple to pay &amp; settle</ht:news_item_title><ht:news_item_url>https://example.com/a</ht:news_item_url><ht:news_item_source>Example News</ht:news_item_source></ht:news_item></item>
<item><title>Hoover Dam</title><ht:approx_traffic>100+</ht:approx_traffic></item>
</channel></rss>`

describe("trends", () => {
  test("parses Google Trends RSS items, traffic and news context", () => {
    const items = parseGoogleTrendsRss(RSS)
    assert.equal(items.length, 2)
    assert.equal(items[0]!.title, "apple iphone settlement")
    assert.equal(items[0]!.source, "google")
    assert.match(items[0]!.context ?? "", /Apple to pay & settle \(Example News\)/)
    assert.equal(items[0]!.url, "https://example.com/a")
    assert.ok(items[0]!.score > items[1]!.score)
  })

  test("parseApproxTraffic handles K/M suffixes", () => {
    assert.equal(parseApproxTraffic("200+"), 200)
    assert.equal(parseApproxTraffic("2K+"), 2000)
    assert.equal(parseApproxTraffic("1.5M+"), 1_500_000)
    assert.equal(parseApproxTraffic(undefined), 0)
  })

  test("parses Wikipedia top pages and drops meta pages", () => {
    const items = parseWikipediaTop({
      items: [
        {
          articles: [
            { article: "Main_Page", views: 9, rank: 1 },
            { article: "Special:Search", views: 8, rank: 2 },
            { article: "Wikipedia:Featured_pictures", views: 7, rank: 3 },
            { article: "Hoover_Dam", views: 1234, rank: 4 },
            { article: "-", views: 1, rank: 5 },
          ],
        },
      ],
    })
    assert.deepEqual(items.map((i) => i.title), ["Hoover Dam"])
    assert.match(items[0]!.context ?? "", /1,234/)
  })

  test("parses Hacker News stories and skips untitled ones", () => {
    const items = parseHackerNewsItems([{ title: "A new chip", score: 420, id: 1 }, {}, { title: "Other", score: 5, url: "https://x.test" }])
    assert.equal(items.length, 2)
    assert.equal(items[0]!.url, "https://news.ycombinator.com/item?id=1")
    assert.equal(items[1]!.url, "https://x.test")
  })

  test("dedupe boosts a subject that trends on several sources", () => {
    const merged = dedupeTrends([
      { title: "Hoover Dam", source: "google", score: 60 },
      { title: "hoover  dam!", source: "wikipedia", score: 50, context: "ctx" },
      { title: "Solo", source: "hackernews", score: 65 },
    ])
    assert.equal(merged.length, 2)
    assert.equal(merged[0]!.title, "Hoover Dam")
    assert.equal(merged[0]!.context, "ctx")
    assert.ok(merged[0]!.score > 65)
  })

  test("live provider degrades gracefully when sources fail", async () => {
    const fetchImpl = (async (url: string | URL | Request) => {
      const u = String(url)
      if (u.includes("trends.google.com")) return new Response(RSS, { status: 200 })
      return new Response("nope", { status: 500 })
    }) as typeof fetch
    const doc = await createLiveTrendsProvider({ fetchImpl }).fetchTrends({ geo: "US" })
    assert.deepEqual(doc.sourcesOk, ["google"])
    assert.deepEqual(doc.sourcesFailed.map((f) => f.source).sort(), ["hackernews", "wikipedia"])
    assert.equal(doc.items.length, 2)
  })
})
