import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { writeFile } from "node:fs/promises"
import { packBundle, unpackBundle } from "../src/kernel/bundle.js"
import type { FactoryModule } from "../src/kernel/types.js"
import { analyticsModule } from "../src/modules/analytics/index.js"
import type { LlmProvider } from "../src/modules/llm/index.js"
import { picturesModule, type ImageProvider } from "../src/modules/pictures/index.js"
import { qcModule, runQcChecks } from "../src/modules/qc/index.js"
import { researchModule, type SearchProvider } from "../src/modules/research/index.js"
import { scriptModule } from "../src/modules/script/index.js"
import { shortsModule } from "../src/modules/shorts/index.js"
import { storyboardModule } from "../src/modules/storyboard/index.js"
import { thumbnailModule } from "../src/modules/thumbnail/index.js"
import { topicsModule } from "../src/modules/topics/index.js"
import { videoModule, type MediaProvider } from "../src/modules/video/index.js"
import { voiceModule, type TtsProvider } from "../src/modules/voice/index.js"
import {
  assertPrivateUpload,
  youtubeModule,
  type YouTubeProvider,
  type YouTubeUploadRequest,
} from "../src/modules/youtube/index.js"
import { testKernel } from "./helpers.js"

const FAKE_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4])
const FAKE_WAV = Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(64)])

describe("full episode pipeline", () => {
  test("binary bundle round-trip", () => {
    const packed = packBundle([
      { name: "scene-01.png", data: FAKE_PNG },
      { name: "short-01.png", data: Buffer.from("abc") },
    ])
    const out = unpackBundle(packed)
    assert.deepEqual(out.get("scene-01.png"), FAKE_PNG)
    assert.equal(out.get("short-01.png")?.toString(), "abc")
  })

  test("youtube upload guard refuses non-private or scheduled uploads", () => {
    assert.throws(() => assertPrivateUpload({ privacyStatus: "public" }), /must be "private"/)
    assert.throws(() => assertPrivateUpload({ privacyStatus: "unlisted" }), /must be "private"/)
    assert.throws(() => assertPrivateUpload({ privacyStatus: undefined }), /must be "private"/)
    assert.throws(
      () => assertPrivateUpload({ privacyStatus: "private", publishAt: "2026-12-10T10:00:00Z" }),
      /public scheduling/,
    )
    assert.doesNotThrow(() => assertPrivateUpload({ privacyStatus: "private" }))
  })

  test("qc rejects AI-slop clichés and padded 5-minute videos", () => {
    const bad = runQcChecks({
      topic: {
        title: "t",
        subject: "s",
        angle: "a",
        structure: "case-study",
        visualStyle: "v",
        musicMood: "m",
        targetDurationSec: 120,
        shortAngle: "sa",
        whyUnique: "u",
        searchQueries: ["q1", "q2"],
      },
      script: {
        title: "t",
        structure: "case-study",
        visualStyle: "v",
        musicMood: "m",
        beats: [],
        fullNarration: "In this video we will explore concrete ships. Buckle up!",
        wordCount: 10,
        estimatedDurationSec: 320,
        shortScript: { title: "s", narration: "n", visualCue: "v", estimatedDurationSec: 30 },
        description: "No sources here",
      },
      video: { width: 1920, height: 1080, durationSec: 320, sceneCount: 3 },
      short: { title: "s", width: 1080, height: 1920, durationSec: 30 },
      videoBytes: 1000,
      shortBytes: 500,
      thumbBytes: 200,
    })
    assert.equal(bad.passed, false)
    const failedNames = bad.checks.filter((c) => !c.passed).map((c) => c.name)
    assert.ok(failedNames.includes("main_video_duration"))
    assert.ok(failedNames.includes("no_template_cliches"))
    assert.ok(failedNames.includes("sources_attributed"))
  })

  test("runs all 15 steps end-to-end with 3 human gates and private-only YouTube upload", async () => {
    let llmTurn = 0
    const fakeLlm: LlmProvider = {
      async complete() {
        llmTurn++
        if (llmTurn === 1) {
          return {
            model: "fake-groq",
            text: JSON.stringify({
              title: "Why Concrete Ships Floated",
              subject: "WWI concrete cargo ships",
              angle: "Engineering trade-offs of ferro-cement hulls",
              structure: "case-study",
              visualStyle: "archival shipyard photos and clean blueprint diagrams",
              musicMood: "muted upright bass",
              targetDurationSec: 110,
              shortAngle: "Why a 3,000-ton concrete hull floats",
              whyUnique: "Focuses on one surviving hull's physics and fuel cost.",
              searchQueries: ["SS Atlantus", "buoyancy physics"],
            }),
          }
        }
        if (llmTurn === 2) {
          return {
            model: "fake-groq",
            text: JSON.stringify({
              summary: "Shipyards built reinforced concrete hulls during wartime steel shortages.",
              keyFacts: [
                { fact: "SS Atlantus launched in 1918.", sourceUrl: "https://en.wikipedia.org/wiki/SS_Atlantus", sourceTitle: "SS Atlantus" },
                { fact: "Buoyancy depends on displaced water weight.", sourceUrl: "https://en.wikipedia.org/wiki/Buoyancy", sourceTitle: "Buoyancy" },
                { fact: "The wreck still sits off Cape May.", sourceUrl: "https://en.wikipedia.org/wiki/SS_Atlantus", sourceTitle: "SS Atlantus" },
              ],
              surprisingDetail: "Thicker walls increased fuel consumption.",
              shortFact: "Hollow shapes displace more water than their mass.",
            }),
          }
        }
        if (llmTurn === 3) {
          return {
            model: "fake-groq",
            text: JSON.stringify({
              title: "Why Concrete Ships Floated",
              beats: [
                { heading: "Launch", narration: "In 1918 shipyards poured concrete into hull molds.", visualCue: "Archival launch photo" },
                { heading: "Physics", narration: "A hollow hull displaces more water than it weighs.", visualCue: "Blueprint cutaway" },
                { heading: "Legacy", narration: "Thick hulls burned extra fuel, ending the fleet.", visualCue: "Cape May wreck" },
              ],
              shortScript: {
                title: "How Concrete Floats",
                narration: "A solid concrete block sinks, but a hollow hull pushes aside more water than its own weight.",
                visualCue: "Displacement diagram",
              },
              description: "How wartime concrete ships worked.",
            }),
          }
        }
        return {
          model: "fake-groq",
          text: JSON.stringify({
            scenes: [
              { beatId: 1, durationSec: 35, prompt: "1918 concrete ship launch, archival monochrome", stockQuery: "vintage ship", motion: "zoom-in", caption: "1918 launch" },
              { beatId: 2, durationSec: 40, prompt: "clean blueprint cutaway of ship buoyancy", stockQuery: "blueprint diagram", motion: "pan-right", caption: "Displacement" },
              { beatId: 3, durationSec: 35, prompt: "weathered concrete ship hull in coastal surf", stockQuery: "shipwreck coast", motion: "zoom-out", caption: "Cape May wreck" },
            ],
            shortScene: { prompt: "vertical diagram of concrete hull floating", stockQuery: "cargo ship", caption: "How it floats" },
            thumbnailPrompt: "dramatic 16:9 archival concrete ship hull in mist, high contrast",
          }),
        }
      },
    }

    const fakeSearch: SearchProvider = {
      async search(q) {
        return [{ title: q, url: `https://en.wikipedia.org/wiki/${encodeURIComponent(q)}`, snippet: `Facts about ${q}`, source: "wikipedia" }]
      },
    }
    const fakeTts: TtsProvider = {
      async synthesize(req) {
        const isShort = req.text.length < 130
        return { audio: FAKE_WAV, contentType: "audio/wav", durationSec: isShort ? 32 : 108 }
      },
    }
    const fakeImage: ImageProvider = {
      async generate() {
        return { data: FAKE_PNG, contentType: "image/png" }
      },
    }
    const fakeMedia: MediaProvider = {
      async renderSlideshow(req) {
        await writeFile(req.outputPath, Buffer.from("FAKE-MP4-DATA"))
        return { durationSec: req.width > req.height ? 108 : 32 }
      },
      async renderThumbnail(req) {
        await writeFile(req.outputPath, Buffer.from("FAKE-JPG-DATA"))
      },
    }
    let uploadedReq: YouTubeUploadRequest | null = null
    const fakeYoutube: YouTubeProvider = {
      async uploadPrivate(req) {
        assertPrivateUpload(req)
        uploadedReq = req
        return {
          videoId: "yt_test_123",
          url: "https://studio.youtube.com/video/yt_test_123/edit",
          privacyStatus: "private",
          uploadedAt: new Date().toISOString(),
        }
      },
      async fetchStats(videoId) {
        return { videoId, views: 42, likes: 5, comments: 1, fetchedAt: new Date().toISOString() }
      },
    }

    const mockProviders: FactoryModule = {
      name: "mocks",
      providers: [
        { capability: "llm", name: "mock-llm", impl: fakeLlm },
        { capability: "search", name: "mock-search", impl: fakeSearch },
        { capability: "tts", name: "mock-tts", impl: fakeTts },
        { capability: "image", name: "mock-img", impl: fakeImage },
        { capability: "media", name: "mock-media", impl: fakeMedia },
        { capability: "youtube", name: "mock-yt", impl: fakeYoutube },
      ],
    }

    const { kernel, cleanup } = await testKernel([
      mockProviders,
      topicsModule,
      researchModule,
      scriptModule,
      storyboardModule,
      voiceModule,
      picturesModule,
      videoModule,
      shortsModule,
      thumbnailModule,
      qcModule,
      youtubeModule,
      analyticsModule,
    ])

    try {
      const ws = await kernel.workspaceId()
      await kernel.store.setSetting(ws, "providers.llm", ["mock-llm"])
      await kernel.store.setSetting(ws, "providers.search", ["mock-search"])
      await kernel.store.setSetting(ws, "providers.tts", ["mock-tts"])
      await kernel.store.setSetting(ws, "providers.image", ["mock-img"])
      await kernel.store.setSetting(ws, "providers.media", ["mock-media"])
      await kernel.store.setSetting(ws, "providers.youtube", ["mock-yt"])

      const ep = await kernel.createEpisode({ pipeline: "episode", params: { niche: "engineering" } })

      // Gate 1: topic.review
      await kernel.drain()
      assert.equal((await kernel.detail(ep.id)).episode.currentStage, "topic.review")
      await kernel.approve(ep.id)

      // Gate 2: script.review
      await kernel.drain()
      assert.equal((await kernel.detail(ep.id)).episode.currentStage, "script.review")
      await kernel.approve(ep.id)

      // Production stages -> Gate 3: upload.review
      await kernel.drain()
      let d = await kernel.detail(ep.id)
      assert.equal(d.episode.status, "waiting")
      assert.equal(d.episode.currentStage, "upload.review")
      assert.equal(uploadedReq, null, "must not upload before human approval")

      // Approve upload -> private upload + analytics -> done
      await kernel.approve(ep.id)
      await kernel.drain()

      d = await kernel.detail(ep.id)
      assert.equal(d.episode.status, "done")
      assert.equal((uploadedReq as YouTubeUploadRequest | null)?.privacyStatus, "private")

      const statsArt = await kernel.store.latestArtifact(ep.id, "analytics.json")
      assert.ok(statsArt)
      const stats = JSON.parse((await kernel.storage.get(statsArt.storageKey)).toString("utf8")) as { views: number }
      assert.equal(stats.views, 42)
    } finally {
      await cleanup()
    }
  })
})
