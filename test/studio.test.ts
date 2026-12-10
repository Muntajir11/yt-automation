import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import type { FactoryModule } from "../src/kernel/types.js"
import type { LlmProvider } from "../src/modules/llm/index.js"
import { parseScriptDoc } from "../src/modules/script/index.js"
import { checkScript, renderBrief, studioDir, studioModule } from "../src/modules/studio/index.js"
import { trendsModule } from "../src/modules/trends/index.js"
import type { TopicSpec } from "../src/modules/topics/index.js"
import { fakeTrendsModule, testKernel } from "./helpers.js"

const idea = (n: number) => ({
  title: `Story number ${n} about a lighthouse`,
  subject: "lighthouse keepers",
  angle: "why one light stayed on",
  hook: "One keeper never turned the light off for 40 years.",
  stakes: "Ships still rely on it.",
  pitch: "a mystery with a person at the centre",
  structure: "mystery-reveal",
  visualStyle: "v",
  musicMood: "m",
  targetDurationSec: 150,
  shortAngle: "the keeper's rule",
  whyUnique: "u",
  searchQueries: ["lighthouse keeper", "lighthouse history"],
})

describe("studio mode", () => {
  test("5 ideas -> pick -> topic.json; 'more ideas' never repeats earlier ones", async () => {
    const root = await mkdtemp(join(tmpdir(), "yf-studio-"))
    const old = process.env.STUDIO_DIR
    process.env.STUDIO_DIR = root
    const prompts: string[] = []
    let round = 0
    const llm: LlmProvider = {
      async complete(req) {
        prompts.push(req.messages.map((m) => m.content).join("\n"))
        round++
        return { model: "fake", text: JSON.stringify({ ideas: [1, 2, 3, 4, 5].map((i) => idea(round * 10 + i)) }) }
      },
    }
    const mods: FactoryModule[] = [
      { name: "fake-llm", providers: [{ capability: "llm", name: "fake", impl: llm }], providerOrder: { llm: ["fake"] } },
      trendsModule,
      fakeTrendsModule,
      studioModule,
      { name: "p", pipelines: [{ name: "pick", steps: [{ stage: "trends" }, { stage: "topic-ideas" }, { gate: "topic.pick" }, { stage: "topic.choose" }] }] },
    ]
    const { kernel, cleanup } = await testKernel(mods)
    try {
      const ep = await kernel.createEpisode({ pipeline: "pick", params: { topic: "lighthouses", outputDir: join(root, "out") } })
      await kernel.drain()
      assert.equal((await kernel.detail(ep.id)).episode.currentStage, "topic.pick")
      assert.match(prompts[0]!, /videos about: lighthouses/)

      await kernel.rerunFrom(ep.id, "topic-ideas")
      await kernel.drain()
      assert.match(prompts[1]!, /Story number 11 about a lighthouse/) // round-1 ideas are excluded in round 2

      await writeFile(join(studioDir(ep.id), "pick.json"), JSON.stringify({ index: 2 }))
      await kernel.approve(ep.id, "picked")
      await kernel.drain()
      const d = await kernel.detail(ep.id)
      assert.equal(d.episode.status, "done")
      const art = await kernel.store.latestArtifact(ep.id, "topic.json")
      const topic = JSON.parse((await kernel.storage.get(art!.storageKey)).toString()) as TopicSpec & { pitch?: string }
      assert.equal(topic.title, "Story number 23 about a lighthouse")
      assert.equal(topic.pitch, undefined)
    } finally {
      await cleanup()
      process.env.STUDIO_DIR = old
      await rm(root, { recursive: true, force: true })
    }
  })

  test("brief carries the facts, the length and the save path", () => {
    const md = renderBrief({
      episodeId: 12,
      dir: "/x/studio/episode-12",
      targetSec: 150,
      topic: idea(1) as unknown as TopicSpec,
      research: { topicTitle: "t", summary: "S", surprisingDetail: "D", shortFact: "F", sources: [], keyFacts: [{ fact: "The light burned whale oil.", sourceUrl: "https://w", sourceTitle: "W" }] },
    })
    assert.match(md, /episode-12/)
    assert.match(md, /script\.json/)
    assert.match(md, /The light burned whale oil\. \(source: W, https:\/\/w\)/)
    assert.match(md, /375 spoken words/)
  })

  test("checker flags stock phrases, short length and copies of past episodes", () => {
    const topic = idea(1) as unknown as TopicSpec
    const research = { sources: [], keyFacts: [] } as never
    const para = "The keeper climbed one hundred steps every night with a can of oil and a wick trimmer in his coat pocket."
    const doc = parseScriptDoc(
      {
        title: "T",
        description: "D",
        shortScript: { title: "s", narration: Array(70).fill("word").join(" ").replace(/word/g, (_m, i: number) => `w${i}`), visualCue: "v" },
        beats: [1, 2, 3, 4, 5, 6].map((i) => ({ heading: `h${i}`, narration: i === 1 ? `Buckle up. ${para}` : `Section ${i} tells another part of the keeper story in plain words number ${i}.` })),
      },
      topic,
      research,
    )
    const problems = checkScript(doc, 150, [{ folder: "f", title: "Old one", narration: doc.fullNarration }])
    assert.ok(problems.some((p) => p.includes("too short")))
    assert.ok(problems.some((p) => p.includes("buckle up")))
    assert.ok(problems.some((p) => p.includes('"Old one"')))
  })
})
