import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { packBundle, unpackBundle } from "../src/kernel/bundle.js"
import type { FactoryModule } from "../src/kernel/types.js"
import { animateModule, validateSceneCode, type AnimatedScenesDoc, type SceneBriefDoc } from "../src/modules/animate/index.js"
import { fetchIconifyIcons, fetchReadyModel3D } from "../src/modules/assets/index.js"
import { directorModule } from "../src/modules/director/index.js"
import { illustrateModule } from "../src/modules/illustrate/index.js"
import { publishModule } from "../src/modules/publish/index.js"
import { studioModule } from "../src/modules/studio/index.js"
import { exportModule, type ExportManifest } from "../src/modules/export/index.js"
import type { LlmProvider } from "../src/modules/llm/index.js"
import { picturesModule, type ImageProvider } from "../src/modules/pictures/index.js"
import { qcModule, runQcChecks } from "../src/modules/qc/index.js"
import { researchModule, type SearchProvider } from "../src/modules/research/index.js"
import { scriptModule } from "../src/modules/script/index.js"
import { shortsModule } from "../src/modules/shorts/index.js"
import { storyboardModule } from "../src/modules/storyboard/index.js"
import { thumbnailModule } from "../src/modules/thumbnail/index.js"
import { topicsModule } from "../src/modules/topics/index.js"
import { trendsModule } from "../src/modules/trends/index.js"
import { videoModule, type MediaProvider } from "../src/modules/video/index.js"
import { chunkTextForTts, concatWavBuffers, voiceModule, wavDurationSec, type TtsProvider } from "../src/modules/voice/index.js"
import { assertPrivateUpload } from "../src/modules/youtube/index.js"
import { fakeTrendsModule, testKernel } from "./helpers.js"

const FAKE_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4])

function makeSilentWav(seconds: number, sampleRate = 24000): Buffer {
  const bytesPerSample = 2
  const dataLen = Math.round(seconds * sampleRate) * bytesPerSample
  const buf = Buffer.alloc(44 + dataLen)
  buf.write("RIFF", 0, "ascii")
  buf.writeUInt32LE(36 + dataLen, 4)
  buf.write("WAVE", 8, "ascii")
  buf.write("fmt ", 12, "ascii")
  buf.writeUInt32LE(16, 16)
  buf.writeUInt16LE(1, 20) // PCM
  buf.writeUInt16LE(1, 22) // mono
  buf.writeUInt32LE(sampleRate, 24)
  buf.writeUInt32LE(sampleRate * bytesPerSample, 28)
  buf.writeUInt16LE(bytesPerSample, 32)
  buf.writeUInt16LE(16, 34)
  buf.write("data", 36, "ascii")
  buf.writeUInt32LE(dataLen, 40)
  return buf
}

describe("full local episode pipeline", () => {
  test("binary bundle round-trip", () => {
    const packed = packBundle([
      { name: "scene-01.png", data: FAKE_PNG },
      { name: "short-01.png", data: Buffer.from("abc") },
    ])
    const out = unpackBundle(packed)
    assert.deepEqual(out.get("scene-01.png"), FAKE_PNG)
    assert.equal(out.get("short-01.png")?.toString(), "abc")
  })

  test("TTS chunking stays under 180 chars and WAV concatenation preserves duration", () => {
    const longText = "First sentence is here. Second sentence is a bit longer so we can verify splitting works cleanly across boundaries. Third sentence finishes it up."
    const chunks = chunkTextForTts(longText, 90)
    assert.ok(chunks.length >= 2)
    for (const c of chunks) assert.ok(c.length <= 90)

    const combined = concatWavBuffers([makeSilentWav(1), makeSilentWav(2)])
    assert.equal(Math.round(wavDurationSec(combined) ?? 0), 3)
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

  test("validateSceneCode accepts clean SVG/React scene with primitives + lucide and rejects unsafe imports", () => {
    const good = `import React from 'react'
import { interpolate } from 'remotion'
import { Zap } from 'lucide-react'
import { CameraMove, ForceArrow, CalloutPin } from './primitives'
export default function Scene({ frame, durationInFrames }: { frame: number; fps: number; durationInFrames: number }) {
  const p = interpolate(frame, [0, durationInFrames], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <CameraMove frame={frame} durationInFrames={durationInFrames}>
      <Zap color="#f59e0b" />
      <svg viewBox="0 0 1920 1080">
        <ForceArrow x1={200} y1={500} x2={800} y2={500} progress={p} label="WIND LOAD" />
        <CalloutPin x={800} y={500} label="STAY CABLE" progress={p} />
      </svg>
    </CameraMove>
  )
}`
    assert.equal(validateSceneCode(good), null)
    assert.match(validateSceneCode(`import fs from 'node:fs'\nexport default function Scene(){ return <div/> }`) ?? "", /forbidden/)

    const studio3dScene = `import React from 'react'
import { Studio3DStage, StudioModel3D, MapFlyover3D, D3TelemetryChart, IconifyIcon, GlassCard, StageBadge } from './primitives'
export default function Scene({ frame, fps, durationInFrames }: { frame: number; fps: number; durationInFrames: number }) {
  return (
    <Studio3DStage frame={frame} durationInFrames={durationInFrames} overlay={
      <GlassCard frame={frame} fps={fps} style={{ position: 'absolute', left: 80, bottom: 80, maxWidth: 420 }}>
        <StageBadge label="ACT I" />
        <IconifyIcon name="mdi:bridge" size={36} />
        <D3TelemetryChart frame={frame} width={360} height={180} data={[{ label: '01', value: 12 }, { label: '02', value: 64 }]} />
      </GlassCard>
    }>
      <StudioModel3D modelKey="bridge" shader="clay" fallbackKind="bridge" />
    </Studio3DStage>
  )
}`
    assert.equal(validateSceneCode(studio3dScene), null)

    const mapScene = `import React from 'react'
import { MapFlyover3D, ActChapterCard } from './primitives'
export default function Scene({ frame, fps, durationInFrames }: { frame: number; fps: number; durationInFrames: number }) {
  return (
    <MapFlyover3D from={[8.934, 44.4056]} to={[9.19, 45.4642]} frame={frame} durationInFrames={durationInFrames} overlay={
      <ActChapterCard actLabel="ACT II" title="THE COLLAPSE" frame={frame} fps={fps} />
    } />
  )
}`
    assert.equal(validateSceneCode(mapScene), null)
  })

  test("ready-made 3D GLB and Iconify vector fetchers cache assets cleanly", async () => {
    const cacheDir = await mkdtemp(join(tmpdir(), "yf-assets-"))
    try {
      const fakeGlb = Buffer.alloc(512, 0x42)
      const model = await fetchReadyModel3D("cargo ship", {
        polyPizzaKey: "pp_test",
        cacheDir: join(cacheDir, "3d"),
        fetchImpl: async (url) => {
          if (String(url).includes("api.poly.pizza")) {
            return new Response(
              JSON.stringify({
                results: [{ ID: "1", Title: "Cargo Ship", Download: "https://static.poly.pizza/ship.glb", Attribution: "CC0" }],
              }),
              { status: 200 },
            )
          }
          return new Response(fakeGlb, { status: 200 })
        },
      })
      assert.ok(model)
      assert.equal(model.key, "cargo-ship")
      assert.equal(model.sizeBytes, 512)

      const icons = await fetchIconifyIcons(["lucide:cpu"], {
        cacheDir: join(cacheDir, "icons"),
        fetchImpl: async () =>
          new Response(JSON.stringify({ width: 24, height: 24, icons: { cpu: { body: '<rect width="12" height="12"/>' } } }), {
            status: 200,
          }),
      })
      assert.ok(icons["lucide:cpu"]?.body.includes("<rect"))
    } finally {
      await rm(cacheDir, { recursive: true, force: true })
    }
  })

  test("runs end-to-end and exports video.mp4, short.mp4, and thumbnail.jpg locally without uploading", async () => {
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
        // Turn 3 writes the script; turn 4 is the editor pass over it.
        if (llmTurn === 3 || llmTurn === 4) {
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
          text: `\`\`\`tsx
import React from 'react'
import { interpolate } from 'remotion'
export default function Scene({ frame, durationInFrames }: { frame: number; fps: number; durationInFrames: number }) {
  const x = interpolate(frame, [0, durationInFrames], [200, 1200], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return <svg viewBox="0 0 1920 1080"><rect x={x} y={400} width={160} height={80} fill="#38bdf8" /></svg>
}
\`\`\``,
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
        return { audio: makeSilentWav(1), contentType: "audio/wav", durationSec: isShort ? 32 : 108 }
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

    const mockProviders: FactoryModule = {
      name: "mocks",
      providers: [
        { capability: "llm", name: "mock-llm", impl: fakeLlm },
        { capability: "search", name: "mock-search", impl: fakeSearch },
        { capability: "tts", name: "mock-tts", impl: fakeTts },
        { capability: "image", name: "mock-img", impl: fakeImage },
        { capability: "media", name: "mock-media", impl: fakeMedia },
      ],
    }

    const outDir = await mkdtemp(join(tmpdir(), "yf-export-"))
    const { kernel, cleanup } = await testKernel([
      mockProviders,
      trendsModule,
      fakeTrendsModule,
      topicsModule,
      researchModule,
      scriptModule,
      animateModule,
      voiceModule,
      directorModule,
      illustrateModule,
      picturesModule,
      videoModule,
      shortsModule,
      thumbnailModule,
      qcModule,
      publishModule,
      studioModule,
      exportModule,
    ])

    try {
      const ws = await kernel.workspaceId()
      await kernel.store.setSetting(ws, "providers.llm", ["mock-llm"])
      await kernel.store.setSetting(ws, "providers.search", ["mock-search"])
      await kernel.store.setSetting(ws, "providers.tts", ["mock-tts"])
      await kernel.store.setSetting(ws, "providers.image", ["mock-img"])
      await kernel.store.setSetting(ws, "providers.media", ["mock-media"])

      const ep = await kernel.createEpisode({ pipeline: "episode", params: { niche: "engineering", outputDir: outDir } })

      // 1-click end-to-end: topics -> research -> script -> storyboard -> voice -> video -> shorts -> thumbnail -> qc -> export
      await kernel.drain()
      const d = await kernel.detail(ep.id)
      assert.equal(d.episode.status, "done", JSON.stringify(d.runs.filter((r) => r.error).map((r) => ({ stage: r.stage, error: r.error }))))

      const expArt = await kernel.store.latestArtifact(ep.id, "export.json")
      assert.ok(expArt)
      const exp = JSON.parse((await kernel.storage.get(expArt.storageKey)).toString("utf8")) as ExportManifest
      assert.equal((await readFile(join(exp.folder, "video.mp4"))).toString(), "FAKE-MP4-DATA")
      assert.equal((await readFile(join(exp.folder, "short.mp4"))).toString(), "FAKE-MP4-DATA")
      assert.equal((await readFile(join(exp.folder, "thumbnail.jpg"))).toString(), "FAKE-JPG-DATA")
    } finally {
      await cleanup()
      await rm(outDir, { recursive: true, force: true })
    }
  })

  test("local-studio pipeline exports scene-brief, pauses at scenes.review, and loads multi-file components", async () => {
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
              visualStyle: "dark minimalist tech",
              musicMood: "muted upright bass",
              targetDurationSec: 110,
              shortAngle: "Why a 3,000-ton concrete hull floats",
              whyUnique: "Focuses on displacement physics.",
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
        return {
          model: "fake-groq",
          text: JSON.stringify({
            title: "Why Concrete Ships Floated",
            beats: [
              { heading: "Launch", narration: "In 1918 shipyards poured concrete into hull molds.", visualCue: "Hull mold" },
              { heading: "Physics", narration: "A hollow hull displaces more water than it weighs.", visualCue: "Buoyancy" },
              { heading: "Legacy", narration: "Thick hulls burned extra fuel, ending the fleet.", visualCue: "Wreck" },
            ],
            shortScript: {
              title: "How Concrete Floats",
              narration: "A solid concrete block sinks, but a hollow hull pushes aside more water than its own weight.",
              visualCue: "Displacement diagram",
            },
            description: "How wartime concrete ships worked.",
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
        return { audio: makeSilentWav(1), contentType: "audio/wav", durationSec: isShort ? 32 : 108 }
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

    const mockProviders: FactoryModule = {
      name: "mocks",
      providers: [
        { capability: "llm", name: "mock-llm", impl: fakeLlm },
        { capability: "search", name: "mock-search", impl: fakeSearch },
        { capability: "tts", name: "mock-tts", impl: fakeTts },
        { capability: "media", name: "mock-media", impl: fakeMedia },
      ],
    }

    const outDir = await mkdtemp(join(tmpdir(), "yf-studio-out-"))
    const scenesRoot = await mkdtemp(join(tmpdir(), "yf-studio-scenes-"))
    const { kernel, cleanup } = await testKernel([
      mockProviders,
      trendsModule,
      fakeTrendsModule,
      topicsModule,
      researchModule,
      scriptModule,
      animateModule,
      voiceModule,
      directorModule,
      illustrateModule,
      videoModule,
      shortsModule,
      thumbnailModule,
      qcModule,
      publishModule,
      studioModule,
      exportModule,
    ])

    try {
      const ws = await kernel.workspaceId()
      await kernel.store.setSetting(ws, "providers.llm", ["mock-llm"])
      await kernel.store.setSetting(ws, "providers.search", ["mock-search"])
      await kernel.store.setSetting(ws, "providers.tts", ["mock-tts"])
      await kernel.store.setSetting(ws, "providers.media", ["mock-media"])

      const ep = await kernel.createEpisode({
        pipeline: "local-studio",
        params: { niche: "engineering", outputDir: outDir, scenesDir: scenesRoot },
      })

      await kernel.drain()
      assert.equal((await kernel.detail(ep.id)).episode.currentStage, "scenes.review")

      const briefArt = await kernel.store.latestArtifact(ep.id, "scene-brief.json")
      assert.ok(briefArt)
      const brief = JSON.parse((await kernel.storage.get(briefArt.storageKey)).toString("utf8")) as SceneBriefDoc
      assert.equal(brief.beats.length, 3)
      assert.match(brief.masterPrompt, /components\//)

      // Simulate authoring multi-file scenes + helper component locally (via Cursor / Grok / Gemini)
      await mkdir(join(brief.scenesDir, "components"), { recursive: true })
      await writeFile(
        join(brief.scenesDir, "components", "HullShape.tsx"),
        `import React from 'react'\nexport const HullShape = () => <rect x={100} y={200} width={300} height={80} fill="#38bdf8" />`,
      )
      for (const b of brief.beats) {
        await writeFile(
          join(brief.scenesDir, b.file),
          `import React from 'react'\nimport { interpolate } from 'remotion'\nimport { HullShape } from './components/HullShape'\nexport default function Scene({ frame, durationInFrames }: { frame: number; fps: number; durationInFrames: number }) {\n  const x = interpolate(frame, [0, durationInFrames], [0, 200], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })\n  return <svg viewBox="0 0 1920 1080"><g transform={\`translate(\${x},0)\`}><HullShape /></g></svg>\n}`,
        )
      }

      await kernel.approve(ep.id, "authored 3 custom scenes + HullShape")
      await kernel.drain()

      const d = await kernel.detail(ep.id)
      assert.equal(d.episode.status, "done")
      const scenesArt = await kernel.store.latestArtifact(ep.id, "scenes.json")
      assert.ok(scenesArt)
      const scenesDoc = JSON.parse((await kernel.storage.get(scenesArt.storageKey)).toString("utf8")) as AnimatedScenesDoc
      assert.equal(scenesDoc.scenes.length, 3)
      assert.ok(scenesDoc.extraFiles?.["components/HullShape.tsx"])
    } finally {
      await cleanup()
      await rm(outDir, { recursive: true, force: true })
      await rm(scenesRoot, { recursive: true, force: true })
    }
  })
})
