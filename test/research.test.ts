import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { StageError } from "../src/kernel/errors.js"
import { createBraveProvider, createWikipediaProvider, parseResearchBrief } from "../src/modules/research/index.js"

describe("search providers", () => {
  test("wikipedia provider fetches search hits and intro extracts", async () => {
    let calls = 0
    const fetchImpl: typeof fetch = async (input) => {
      calls++
      const url = String(input)
      if (url.includes("list=search")) {
        return new Response(
          JSON.stringify({
            query: { search: [{ pageid: 42, title: "SS Atlantus", snippet: "<b>Concrete</b> ship" }] },
          }),
          { status: 200 },
        )
      }
      return new Response(
        JSON.stringify({
          query: {
            pages: {
              "42": {
                pageid: 42,
                title: "SS Atlantus",
                extract: "SS Atlantus was the most famous of the twelve concrete ships built during World War I.",
                fullurl: "https://en.wikipedia.org/wiki/SS_Atlantus",
              },
            },
          },
        }),
        { status: 200 },
      )
    }

    const wiki = createWikipediaProvider({ fetchImpl })
    const hits = await wiki.search("SS Atlantus")
    assert.equal(calls, 2)
    assert.equal(hits.length, 1)
    assert.equal(hits[0]!.url, "https://en.wikipedia.org/wiki/SS_Atlantus")
    assert.match(hits[0]!.snippet, /twelve concrete ships/)
  })

  test("brave provider fails as non-retryable when API key is missing", async () => {
    const brave = createBraveProvider({ apiKey: () => "" })
    await assert.rejects(
      brave.search("test"),
      (err: unknown) => err instanceof StageError && err.retryable === false && /BRAVE_SEARCH_API_KEY/.test(err.message),
    )
  })

  test("parseResearchBrief requires at least 3 sourced facts", () => {
    assert.throws(
      () =>
        parseResearchBrief(
          { summary: "s", surprisingDetail: "d", shortFact: "f", keyFacts: [{ fact: "only one", sourceUrl: "https://x", sourceTitle: "X" }] },
          "Title",
          [],
        ),
      /at least 3 sourced keyFacts/,
    )
  })
})
