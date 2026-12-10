import { describe, test } from "node:test"
import assert from "node:assert/strict"
import type { FactoryModule } from "../src/kernel/types.js"
import type { LlmProvider } from "../src/modules/llm/index.js"
import { researchModule, type ResearchBrief, type SearchProvider } from "../src/modules/research/index.js"
import { scriptModule, type ScriptDoc } from "../src/modules/script/index.js"
import { topicsModule, type TopicSpec } from "../src/modules/topics/index.js"
import { trendsModule } from "../src/modules/trends/index.js"
import { fakeTrendsModule, testKernel } from "./helpers.js"

const SAMPLE_TOPIC: TopicSpec = {
  title: "Why Concrete Ships Floated",
  subject: "WWII ferro-cement cargo ships",
  angle: "Steel shortages forced engineers to pour floating hulls",
  structure: "case-study",
  visualStyle: "archival shipyard photos and clean blueprint cutaways",
  musicMood: "muted upright bass",
  targetDurationSec: 120,
  shortAngle: "Why a 3,000-ton concrete hull floats",
  whyUnique: "Focuses on engineering trade-offs of one surviving hull.",
  searchQueries: ["SS Atlantus concrete ship", "ferro-cement hull buoyancy"],
}

const SAMPLE_RESEARCH = {
  summary: "During wartime steel shortages, shipbuilders poured reinforced concrete hulls that floated by displacing more water than their weight.",
  keyFacts: [
    { fact: "SS Atlantus was launched in 1918 as part of a 12-ship emergency fleet.", sourceUrl: "https://en.wikipedia.org/wiki/SS_Atlantus", sourceTitle: "SS Atlantus" },
    { fact: "A hull floats when the weight of displaced water exceeds the weight of the ship.", sourceUrl: "https://en.wikipedia.org/wiki/Buoyancy", sourceTitle: "Buoyancy" },
    { fact: "The wreck of SS Atlantus remains visible off Cape May, New Jersey.", sourceUrl: "https://en.wikipedia.org/wiki/SS_Atlantus", sourceTitle: "SS Atlantus" },
  ],
  surprisingDetail: "Concrete hulls required far more fuel to push through water because their walls were thicker than steel.",
  shortFact: "Buoyancy depends on displaced water volume, not whether the hull material itself floats.",
}

const SAMPLE_SCRIPT = {
  title: "Why Concrete Ships Actually Floated",
  beats: [
    {
      heading: "Hook",
      narration: "In 1918, shipyards poured liquid concrete into molds and launched a three-thousand-ton cargo ship.",
      visualCue: "Archival photo of SS Atlantus hull being launched",
    },
    {
      heading: "Physics",
      narration: "Concrete sinks on its own, yet the ship floated because its hollow shape displaced more water than its weight.",
      visualCue: "Clean blueprint cutaway comparing hull weight to displaced water",
    },
    {
      heading: "Tradeoff",
      narration: "Thick concrete walls burned extra fuel, so once steel returned, the fleet retired—leaving SS Atlantus visible off Cape May.",
      visualCue: "Modern coastal view of the concrete wreck at Sunset Beach",
    },
  ],
  shortScript: {
    title: "How a 3,000-Ton Concrete Ship Floats",
    narration: "Drop a concrete block in water and it sinks. Shape that same concrete into a hollow hull that pushes aside more water than it weighs, and it floats.",
    visualCue: "Side-by-side diagram of solid block vs hollow hull displacement",
  },
  description: "How wartime steel shortages led to concrete cargo ships, and the buoyancy physics behind them.",
}

describe("draft pipeline (topics -> research -> script)", () => {
  test("runs end to end with both review gates and writes script.json + narration.txt", async () => {
    let llmCall = 0
    const fakeLlm: LlmProvider = {
      async complete() {
        llmCall++
        if (llmCall === 1) return { text: JSON.stringify(SAMPLE_TOPIC), model: "fake-groq" }
        if (llmCall === 2) return { text: JSON.stringify(SAMPLE_RESEARCH), model: "fake-groq" }
        return { text: JSON.stringify(SAMPLE_SCRIPT), model: "fake-groq" }
      },
    }
    const fakeSearch: SearchProvider = {
      async search(q) {
        return [
          {
            title: q.includes("Atlantus") ? "SS Atlantus" : "Buoyancy",
            url: q.includes("Atlantus") ? "https://en.wikipedia.org/wiki/SS_Atlantus" : "https://en.wikipedia.org/wiki/Buoyancy",
            snippet: `Verified excerpt for ${q}`,
            source: "wikipedia",
          },
        ]
      },
    }
    const fakes: FactoryModule = {
      name: "fakes",
      providers: [
        { capability: "llm", name: "groq", impl: fakeLlm },
        { capability: "search", name: "mock", impl: fakeSearch },
      ],
      providerOrder: { llm: ["groq"], search: ["mock"] },
    }

    const { kernel, cleanup } = await testKernel([fakes, trendsModule, fakeTrendsModule, topicsModule, researchModule, scriptModule])
    try {
      await kernel.store.setSetting(await kernel.workspaceId(), "providers.search", ["mock"])

      const ep = await kernel.createEpisode({ pipeline: "draft", params: { niche: "engineering" } })
      await kernel.drain()
      assert.equal((await kernel.detail(ep.id)).episode.currentStage, "topic.review")

      await kernel.approve(ep.id)
      await kernel.drain()

      const d = await kernel.detail(ep.id)
      assert.equal(d.episode.status, "waiting")
      assert.equal(d.episode.currentStage, "script.review")

      const researchArt = await kernel.store.latestArtifact(ep.id, "research.json")
      const scriptArt = await kernel.store.latestArtifact(ep.id, "script.json")
      const narrationArt = await kernel.store.latestArtifact(ep.id, "narration.txt")
      assert.ok(researchArt && scriptArt && narrationArt)

      const research = JSON.parse((await kernel.storage.get(researchArt.storageKey)).toString("utf8")) as ResearchBrief
      const script = JSON.parse((await kernel.storage.get(scriptArt.storageKey)).toString("utf8")) as ScriptDoc
      const narration = (await kernel.storage.get(narrationArt.storageKey)).toString("utf8")

      assert.equal(research.keyFacts.length, 3)
      assert.equal(script.beats.length, 3)
      assert.match(script.description, /https:\/\/en\.wikipedia\.org\/wiki\/SS_Atlantus/)
      assert.match(narration, /three-thousand-ton cargo ship/)

      await kernel.approve(ep.id)
      await kernel.drain()
      assert.equal((await kernel.detail(ep.id)).episode.status, "done")
    } finally {
      await cleanup()
    }
  })
})
