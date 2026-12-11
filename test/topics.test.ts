import { describe, test } from "node:test"
import assert from "node:assert/strict"
import type { FactoryModule } from "../src/kernel/types.js"
import type { LlmProvider, LlmRequest } from "../src/modules/llm/index.js"
import { parseTopicSpec, topicsModule, type TopicSpec } from "../src/modules/topics/index.js"
import { trendsModule } from "../src/modules/trends/index.js"
import { fakeTrendsModule, testKernel } from "./helpers.js"

const SAMPLE_TOPIC: TopicSpec = {
  title: "Why Concrete Ships Floated in WWII",
  subject: "WWII Liberty-era ferro-cement cargo ships",
  angle: "How steel shortages forced engineers to pour floating hulls and why one still sits off Virginia",
  structure: "case-study",
  visualStyle: "archival black-and-white shipyard photos mixed with clean blueprint cutaway diagrams",
  musicMood: "restrained upright bass and muted brushed snare",
  targetDurationSec: 135,
  shortAngle: "The 3-second physics trick that lets a 3,000-ton concrete hull float",
  whyUnique: "Focuses on a single surviving hull's engineering trade-offs rather than a generic WWII trivia list.",
  searchQueries: [
    "SS Atlantus concrete ship Cape May",
    "WWII Maritime Commission concrete ships McCloskey",
    "ferro-cement hull buoyancy engineering",
  ],
}

describe("topics module", () => {
  test("produces topic.json and pauses at topic.review gate", async () => {
    let seenPrompt = ""
    const fakeLlm: LlmProvider = {
      async complete(req: LlmRequest) {
        seenPrompt = req.messages.map((m) => m.content).join("\n")
        return { text: JSON.stringify(SAMPLE_TOPIC), model: "fake-groq" }
      },
    }
    const fakeMod: FactoryModule = {
      name: "fake-llm",
      providers: [{ capability: "llm", name: "groq", impl: fakeLlm }],
      providerOrder: { llm: ["groq"] },
    }

    const { kernel, cleanup } = await testKernel([fakeMod, trendsModule, fakeTrendsModule, topicsModule])
    try {
      const ep = await kernel.createEpisode({
        pipeline: "topics",
        params: {
          niche: "forgotten engineering",
          avoidTopics: ["Panama Canal locks"],
          avoidStructures: ["mystery-reveal"],
        },
      })
      await kernel.drain()

      const d = await kernel.detail(ep.id)
      assert.equal(d.episode.status, "waiting")
      assert.equal(d.episode.currentStage, "topic.review")
      assert.ok(d.runs.some((r) => r.provider === "llm:groq"))
      assert.match(seenPrompt, /forgotten engineering/)
      assert.match(seenPrompt, /Trending right now/)
      assert.match(seenPrompt, /concrete ships/)
      assert.match(seenPrompt, /Panama Canal locks/)
      assert.doesNotMatch(seenPrompt, /"mystery-reveal"/)

      const art = await kernel.store.latestArtifact(ep.id, "topic.json")
      assert.ok(art)
      const saved = JSON.parse((await kernel.storage.get(art.storageKey)).toString("utf8")) as TopicSpec
      assert.equal(saved.title, SAMPLE_TOPIC.title)
      assert.equal(saved.structure, "case-study")
      assert.equal(saved.targetDurationSec, 135)

      await kernel.approve(ep.id, "good angle")
      await kernel.drain()
      assert.equal((await kernel.detail(ep.id)).episode.status, "done")
    } finally {
      await cleanup()
    }
  })

  test("parseTopicSpec clamps duration to 90-600s and rejects invalid structures", () => {
    const clamped = parseTopicSpec({ ...SAMPLE_TOPIC, targetDurationSec: 900 })
    assert.equal(clamped.targetDurationSec, 600)
    assert.equal(parseTopicSpec({ ...SAMPLE_TOPIC, targetDurationSec: 540 }).targetDurationSec, 540)

    const clampedLow = parseTopicSpec({ ...SAMPLE_TOPIC, targetDurationSec: 30 })
    assert.equal(clampedLow.targetDurationSec, 90)

    assert.throws(() => parseTopicSpec({ ...SAMPLE_TOPIC, structure: "top-10-list" }), /invalid structure/)
    assert.throws(() => parseTopicSpec({ ...SAMPLE_TOPIC, searchQueries: ["only one"] }), /at least 2 searchQueries/)
  })
})
