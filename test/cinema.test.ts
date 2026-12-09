import { describe, test } from "node:test"
import assert from "node:assert/strict"
import type { FactoryModule } from "../src/kernel/types.js"
import { cinemaModule, type CinemaConcept, type CinemaShotlist } from "../src/modules/cinema/index.js"
import type { LlmProvider } from "../src/modules/llm/index.js"
import { testKernel } from "./helpers.js"

const SAMPLE_CONCEPT = {
  title: "The Second Shadow",
  logline: "A night watchman discovers his shadow arrives three seconds before he does.",
  premise: "Inside a silent brutalist museum after closing, a watchman notices his shadow turning corners ahead of him and follows it into a sealed gallery.",
  twist: "When he steps through the final doorway, he realizes he is the shadow being pulled forward by a version of himself already standing inside.",
  visualBible: {
    palette: "obsidian shadows, cold cyan moonlight, sparse tungsten amber floor lamps",
    lighting: "hard low-angle chiaroscuro with long architectural shadows",
    cameraStyle: "anamorphic 35mm, slow deliberate dolly moves, shallow depth of field",
    atmosphere: "quiet polished concrete, faint dust motes, eerie stillness",
  },
  musicMood: "low bowed cello drone with distant sub-bass pulse",
  characters: [
    {
      name: "Maren",
      role: "protagonist",
      nanoBananaPrompt: "Portrait of a weary 42-year-old night watchman in a dark charcoal wool coat, short silver-streaked beard, holding a brass flashlight, clean neutral studio backdrop, dramatic side lighting, 35mm film photography",
    },
  ],
  targetDurationSec: 90,
  shotCount: 12,
}

const SAMPLE_SHOTLIST = {
  posterPrompt: "Wide 16:9 cinema poster frame of a solitary watchman in a dark brutalist concrete hallway whose long shadow walks ahead around a glowing amber corner, anamorphic 35mm, no text",
  shortTeaserShots: [1, 4, 6],
  shots: Array.from({ length: 6 }, (_, i) => ({
    act: i < 2 ? "SETUP" : i < 4 ? "ESCALATION" : i === 4 ? "TWIST" : "AFTERIMAGE",
    durationSec: 8,
    attachCharacters: ["Maren"],
    beatNote: `Visual beat ${i + 1}`,
    keyframePrompt: `16:9 dark brutalist museum hallway shot ${i + 1} with Maren and elongated shadow`,
    motionPrompt: `Slow dolly push-in for shot ${i + 1}, footsteps echoing on stone, distant low hum, no dialogue`,
    soundCue: "echoing footsteps and low sub-bass hum",
  })),
}

describe("cinema short-film pipeline", () => {
  test("generates concept.json and shotlist.json with review gates and guides clip drop-in", async () => {
    let call = 0
    const fakeLlm: LlmProvider = {
      async complete() {
        call++
        return {
          model: "fake-groq",
          text: JSON.stringify(call === 1 ? SAMPLE_CONCEPT : SAMPLE_SHOTLIST),
        }
      },
    }
    const mockMod: FactoryModule = {
      name: "mock-llm",
      providers: [{ capability: "llm", name: "groq", impl: fakeLlm }],
      providerOrder: { llm: ["groq"] },
    }

    const { kernel, cleanup } = await testKernel([mockMod, cinemaModule])
    try {
      const ep = await kernel.createEpisode({ pipeline: "cinema", params: { durationSec: 90 } })
      await kernel.drain()
      assert.equal((await kernel.detail(ep.id)).episode.currentStage, "concept.review")

      const conceptArt = await kernel.store.latestArtifact(ep.id, "concept.json")
      assert.ok(conceptArt)
      const concept = JSON.parse((await kernel.storage.get(conceptArt.storageKey)).toString("utf8")) as CinemaConcept
      assert.equal(concept.title, "The Second Shadow")
      assert.equal(concept.characters.length, 1)

      await kernel.approve(ep.id)
      await kernel.drain()
      assert.equal((await kernel.detail(ep.id)).episode.currentStage, "shots.review")

      const slArt = await kernel.store.latestArtifact(ep.id, "shotlist.json")
      assert.ok(slArt)
      const sl = JSON.parse((await kernel.storage.get(slArt.storageKey)).toString("utf8")) as CinemaShotlist
      assert.equal(sl.shots.length, 6)
      assert.ok(sl.posterPrompt.length > 10)

      // Approving without clips fails clearly with the exact drop-in folder path.
      await kernel.approve(ep.id)
      await kernel.drain()
      const failed = await kernel.detail(ep.id)
      assert.equal(failed.episode.status, "failed")
      assert.match(failed.episode.error ?? "", /No shot clips found/)
    } finally {
      await cleanup()
    }
  })
})
