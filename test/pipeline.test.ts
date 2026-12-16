import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { packBundle, unpackBundle } from "../src/kernel/bundle.js"
import type { FactoryModule } from "../src/kernel/types.js"
import { animateModule, validateSceneCode, type AnimatedScenesDoc, type SceneBriefDoc } from "../src/modules/animate/index.js"
import { fetchIconifyIcons, fetchReadyModel3D } from "../src/modules/assets/index.js"
import { checkVisualPlan, directorModule, type BeatsDoc } from "../src/modules/director/index.js"
import { illustrateModule } from "../src/modules/illustrate/index.js"
import { publishModule } from "../src/modules/publish/index.js"
import { findRecordings, renderVoiceoverSheet, studioDir, studioModule, voiceoverFileNames } from "../src/modules/studio/index.js"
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
import { chunkTextForTts, concatWavBuffers, voiceModule, wavDurationSec, type TtsProvider, type VoiceManifest } from "../src/modules/voice/index.js"
import type { ScriptDoc } from "../src/modules/script/index.js"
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
    const badInput: Parameters<typeof runQcChecks>[0] = {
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
    }
    const bad = runQcChecks(badInput)
    assert.equal(bad.passed, false)
    const failedNames = bad.checks.filter((c) => !c.passed).map((c) => c.name)
    assert.ok(failedNames.includes("main_video_duration"))
    assert.ok(failedNames.includes("no_template_cliches"))
    assert.ok(failedNames.includes("sources_attributed"))
    // an imagined story (a fable Short) has no facts, so it needs no Sources section
    const fable = runQcChecks({ ...badInput, fiction: true })
    assert.ok(fable.checks.find((c) => c.name === "sources_attributed")!.passed)
  })

  test("qc skips the Short's checks for a long episode whose Shorts come later", () => {
    const r = runQcChecks({
      topic: { title: "t", subject: "s", angle: "a", structure: "case-study", visualStyle: "v", musicMood: "m", targetDurationSec: 570, shortAngle: "sa", whyUnique: "u", searchQueries: [] },
      script: {
        title: "t", structure: "case-study", visualStyle: "v", musicMood: "m", beats: [], fullNarration: "A plain line.", wordCount: 3, estimatedDurationSec: 560,
        shortScript: { title: "s", narration: "n", visualCue: "v", estimatedDurationSec: 30 }, description: "x\n\nSources:\n- a",
      },
      video: { width: 1920, height: 1080, durationSec: 564, sceneCount: 0 },
      videoBytes: 1000,
      thumbBytes: 200,
    })
    assert.ok(!r.checks.some((c) => c.name === "short_duration"))
    assert.equal(r.checks.find((c) => c.name === "non_empty_media")?.passed, true)
  })

  test("qc lets a 9-minute story pass the length check when it targets 9 minutes", () => {
    const input = {
      topic: {
        title: "t",
        subject: "s",
        angle: "a",
        structure: "case-study",
        visualStyle: "v",
        musicMood: "m",
        targetDurationSec: 540,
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
      video: { width: 1920, height: 1080, durationSec: 560, sceneCount: 3 },
      short: { title: "s", width: 1080, height: 1920, durationSec: 30 },
      videoBytes: 1000,
      shortBytes: 500,
      thumbBytes: 200,
    } as Parameters<typeof runQcChecks>[0]
    const bad = runQcChecks(input)
    const length = bad.checks.find((c) => c.name === "main_video_duration")!
    assert.equal(length.passed, true, length.detail)
    // a user-written film longer than the generator's cap passes when its own target says so
    const long = runQcChecks({ ...input, topic: { ...input.topic, targetDurationSec: 1000 }, video: { ...input.video, durationSec: 992 } })
    assert.equal(long.checks.find((c) => c.name === "main_video_duration")!.passed, true)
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
  test("visual plan check: exact narration coverage and known, complete kinds", () => {
    const script = { beats: [{ id: 1, narration: "In 1918 shipyards poured concrete into hull molds." }, { id: 2, narration: "A hollow hull floats." }] } as unknown as ScriptDoc
    const ok = [
      { section: 1, text: "In 1918 shipyards poured concrete", visual: { kind: "hook", statement: { text: "Concrete ships", emphasis: ["Concrete"] } } },
      { section: 1, text: "into hull molds.", visual: { kind: "illustration", illustration: { prompt: "Workers pour concrete into a wooden hull mold" } } },
      { section: 2, text: "A hollow hull floats.", visual: { kind: "stat", stat: { value: "1918", label: "launch" } } },
    ]
    assert.deepEqual(checkVisualPlan(script, ok), [])
    const bad = checkVisualPlan(script, [
      { section: 1, text: "In 1918 shipyards poured concrete", visual: { kind: "sparkles" } },
      { section: 1, text: "into molds.", visual: { kind: "illustration" } },
      { section: 3, text: "extra", visual: { kind: "statement", statement: { text: "x" } } },
    ])
    assert.ok(bad.some((p) => p.includes("section 3, which does not exist")))
    assert.ok(bad.some((p) => p.includes("section 1: beat texts do not join up")))
    assert.ok(bad.some((p) => p.includes('"sparkles" is unknown')))
    assert.ok(bad.some((p) => p.includes('"illustration" is unknown or missing its data')))
    assert.ok(bad.some((p) => p.includes("section 2 has no beats")))
  })

  test("voiceover sheet names one file per section plus the Short; recordings are found in any accepted format", async () => {
    const script = {
      title: "T",
      beats: [{ id: 1, heading: "Launch", narration: "First part." }, { id: 2, heading: "Physics", narration: "Second part." }],
      shortScript: { title: "S", narration: "Short part." },
    } as unknown as ScriptDoc
    const md = renderVoiceoverSheet(7, "/x/voice", script)
    assert.match(md, /## section-01\.wav {2}\(section 1 of 2: Launch\)/)
    assert.match(md, /## section-02\.wav/)
    assert.match(md, /## short\.wav/)
    assert.match(md, /First part\./)
    const dir = await mkdtemp(join(tmpdir(), "yf-rec-"))
    try {
      await writeFile(join(dir, "section-01.WAV"), "x")
      await writeFile(join(dir, "short.mp3"), "x")
      const names = voiceoverFileNames(2)
      const { found, missing } = await findRecordings(dir, [...names.sections, names.short])
      assert.deepEqual(missing, ["section-02"])
      assert.ok(found.get("short")!.endsWith("short.mp3"))
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  test("episode-voiced: voiceover sheet -> waits for recordings -> imports them -> Claude's visual plan -> export", async () => {
    const studioRoot = await mkdtemp(join(tmpdir(), "yf-voiced-studio-"))
    const outDir = await mkdtemp(join(tmpdir(), "yf-voiced-out-"))
    const imagesRoot = await mkdtemp(join(tmpdir(), "yf-voiced-img-"))
    const oldStudio = process.env.STUDIO_DIR
    const oldGroq = process.env.GROQ_API_KEY
    process.env.STUDIO_DIR = studioRoot
    delete process.env.GROQ_API_KEY

    const sections = [
      "In 1918 shipyards poured concrete into hull molds.",
      "A hollow hull displaces more water than it weighs.",
      "Thick hulls burned extra fuel, ending the fleet.",
    ]
    const shortNarration = "A solid concrete block sinks, but a hollow hull pushes aside more water than its own weight."
    let llmTurn = 0
    const fakeLlm: LlmProvider = {
      async complete() {
        llmTurn++
        if (llmTurn === 1) {
          return {
            model: "fake",
            text: JSON.stringify({
              title: "Why Concrete Ships Floated", subject: "WWI concrete cargo ships", angle: "Ferro-cement hulls", structure: "case-study",
              visualStyle: "paper", musicMood: "calm", targetDurationSec: 110, shortAngle: "Why concrete floats", whyUnique: "One hull's physics.",
              searchQueries: ["SS Atlantus", "buoyancy"],
            }),
          }
        }
        if (llmTurn === 2) {
          return {
            model: "fake",
            text: JSON.stringify({
              summary: "Shipyards built concrete hulls during steel shortages.",
              keyFacts: [
                { fact: "SS Atlantus launched in 1918.", sourceUrl: "https://en.wikipedia.org/wiki/SS_Atlantus", sourceTitle: "SS Atlantus" },
                { fact: "Buoyancy depends on displaced water.", sourceUrl: "https://en.wikipedia.org/wiki/Buoyancy", sourceTitle: "Buoyancy" },
                { fact: "The wreck sits off Cape May.", sourceUrl: "https://en.wikipedia.org/wiki/SS_Atlantus", sourceTitle: "SS Atlantus" },
              ],
              surprisingDetail: "Thicker walls burned more fuel.",
              shortFact: "Hollow shapes displace more water than their mass.",
            }),
          }
        }
        return {
          model: "fake",
          text: JSON.stringify({
            title: "Why Concrete Ships Floated",
            beats: sections.map((narration, i) => ({ heading: `Part ${i + 1}`, narration, visualCue: "v" })),
            shortScript: { title: "How Concrete Floats", narration: shortNarration, visualCue: "v" },
            description: "How wartime concrete ships worked.",
          }),
        }
      },
    }
    const noTts: TtsProvider = {
      async synthesize() {
        throw new Error("the voice-in flow must never synthesize a voice")
      },
    }
    const mocks: FactoryModule = {
      name: "mocks",
      providers: [
        { capability: "llm", name: "mock-llm", impl: fakeLlm },
        { capability: "search", name: "mock-search", impl: { async search(q: string) { return [{ title: q, url: `https://en.wikipedia.org/wiki/${encodeURIComponent(q)}`, snippet: q, source: "wikipedia" }] } } satisfies SearchProvider },
        { capability: "tts", name: "no-tts", impl: noTts },
        { capability: "image", name: "mock-img", impl: { async generate() { return { data: FAKE_PNG, contentType: "image/png" } } } satisfies ImageProvider },
        {
          capability: "media",
          name: "mock-media",
          impl: {
            async renderSlideshow(req) {
              await writeFile(req.outputPath, Buffer.from("FAKE-MP4-DATA"))
              return { durationSec: req.width > req.height ? 108 : 32 }
            },
            async renderThumbnail(req) {
              await writeFile(req.outputPath, Buffer.from("FAKE-JPG-DATA"))
            },
          } satisfies MediaProvider,
        },
      ],
    }
    // The real episode-voiced pipeline from its voiceover step on; the script comes from the (mocked) script stage
    // here instead of the two studio gates, which test/studio.test.ts covers.
    const voiced = exportModule.pipelines!.find((p) => p.name === "episode-voiced")!
    const from = voiced.steps.findIndex((s) => "stage" in s && s.stage === "voiceover-sheet")
    const testPipeline: FactoryModule = {
      name: "voiced-test",
      pipelines: [{ name: "voiced-test", steps: [{ stage: "trends" }, { stage: "topics" }, { stage: "research" }, { stage: "script" }, ...voiced.steps.slice(from)] }],
    }
    const { kernel, cleanup } = await testKernel([
      mocks, trendsModule, fakeTrendsModule, topicsModule, researchModule, scriptModule, animateModule, voiceModule, directorModule,
      illustrateModule, picturesModule, videoModule, shortsModule, thumbnailModule, qcModule, publishModule, studioModule, exportModule, testPipeline,
    ])
    try {
      assert.deepEqual(kernel.validate(voiced.steps), [])
      const ws = await kernel.workspaceId()
      for (const [cap, name] of [["llm", "mock-llm"], ["search", "mock-search"], ["tts", "no-tts"], ["image", "mock-img"], ["media", "mock-media"]]) {
        await kernel.store.setSetting(ws, `providers.${cap}`, [name])
      }
      const ep = await kernel.createEpisode({ pipeline: "voiced-test", params: { niche: "engineering", outputDir: outDir, imagesDir: imagesRoot } })
      await kernel.drain()
      assert.equal((await kernel.detail(ep.id)).episode.currentStage, "voice.record")

      const dir = studioDir(ep.id)
      const sheet = await readFile(join(dir, "VOICEOVER.md"), "utf8")
      assert.match(sheet, /section-03\.wav/)
      assert.match(sheet, /short\.wav/)

      // Approving before recording fails with a clear list of what is missing.
      await kernel.approve(ep.id, "voice is in")
      await kernel.drain()
      let d = await kernel.detail(ep.id)
      assert.equal(d.episode.status, "failed")
      assert.match(d.runs.find((r) => r.stage === "voice.import" && r.status === "failed")!.error ?? "", /missing recordings.*section-01\.wav.*short\.wav/)

      // The user saves the recordings; Claude writes the visual plan; resume from voice.import.
      await writeFile(join(dir, "voice", "section-01.wav"), makeSilentWav(8))
      await writeFile(join(dir, "voice", "section-02.wav"), makeSilentWav(8))
      await writeFile(join(dir, "voice", "section-03.wav"), makeSilentWav(8))
      await writeFile(join(dir, "voice", "short.wav"), makeSilentWav(5))
      await writeFile(
        join(dir, "visual-plan.json"),
        JSON.stringify({
          cast: ["Mina: round bald head, navy sweater"],
          beats: [
            { section: 1, text: "In 1918 shipyards poured concrete", heading: "Concrete", visual: { kind: "hook", statement: { text: "Ships made of concrete", emphasis: ["concrete"] } } },
            { section: 1, text: "into hull molds.", visual: { kind: "illustration", illustration: { prompt: "Mina watches workers pour concrete into a wooden hull mold" } } },
            { section: 2, text: "A hollow hull displaces more water than it weighs.", visual: { kind: "statement", statement: { text: "Hollow beats heavy", emphasis: ["Hollow"], icon: "lucide:waves" } } },
            { section: 3, text: "Thick hulls burned extra fuel, ending the fleet.", visual: { kind: "illustration", illustration: { prompt: "A grey concrete ship rusting off a sandy beach" } } },
          ],
        }),
      )
      await kernel.rerunFrom(ep.id, "voice.import")
      await kernel.drain()
      d = await kernel.detail(ep.id)
      assert.equal(d.episode.status, "done", JSON.stringify(d.runs.filter((r) => r.error).map((r) => ({ stage: r.stage, error: r.error }))))

      const read = async <T>(name: string) => JSON.parse((await kernel.storage.get((await kernel.store.latestArtifact(ep.id, name))!.storageKey)).toString("utf8")) as T
      const voice = await read<VoiceManifest>("voice.json")
      assert.equal(voice.voice, "recorded")
      assert.equal(voice.beatTimings?.length, 3)
      assert.ok(voice.mainDurationSec > 24 && voice.mainDurationSec < 25.5, String(voice.mainDurationSec))
      assert.equal(voice.mainWords.map((w) => w.text).join(" "), sections.join(" ")) // captions keep the script's words
      assert.equal(voice.shortWords.map((w) => w.text).join(" "), shortNarration)
      const beats = await read<BeatsDoc>("beats.json")
      assert.equal(beats.director, "claude")
      assert.deepEqual(beats.beats.map((b) => b.sceneKind), ["hook", "illustration", "statement", "illustration"])
      assert.deepEqual(beats.cast, ["Mina: round bald head, navy sweater"])
      const exp = await read<ExportManifest>("export.json")
      assert.equal((await readFile(join(exp.folder, "video.mp4"))).toString(), "FAKE-MP4-DATA")
      assert.ok(exp.files.includes("UPLOAD.md"))
    } finally {
      await cleanup()
      if (oldStudio === undefined) delete process.env.STUDIO_DIR
      else process.env.STUDIO_DIR = oldStudio
      if (oldGroq !== undefined) process.env.GROQ_API_KEY = oldGroq
      for (const d of [studioRoot, outDir, imagesRoot]) await rm(d, { recursive: true, force: true })
    }
  })
})
