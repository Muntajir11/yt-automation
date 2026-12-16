import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { buildPilotVoice, buildVoice, checkEpisode, finishEpisode, KitError, newEpisode, scriptHabits, storyboardHtml, uploadEpisode, writeVoiceover } from "../src/kit.js"
import type { YouTubeMeta } from "../src/modules/publish/index.js"
import type { TtsProvider } from "../src/modules/voice/index.js"
import { existsSync } from "node:fs"

function silentWav(seconds: number, sampleRate = 24000): Buffer {
  const dataLen = Math.round(seconds * sampleRate) * 2
  const b = Buffer.alloc(44 + dataLen)
  b.write("RIFF", 0, "ascii")
  b.writeUInt32LE(36 + dataLen, 4)
  b.write("WAVE", 8, "ascii")
  b.write("fmt ", 12, "ascii")
  b.writeUInt32LE(16, 16)
  b.writeUInt16LE(1, 20)
  b.writeUInt16LE(1, 22)
  b.writeUInt32LE(sampleRate, 24)
  b.writeUInt32LE(sampleRate * 2, 28)
  b.writeUInt16LE(2, 32)
  b.writeUInt16LE(16, 34)
  b.write("data", 36, "ascii")
  b.writeUInt32LE(dataLen, 40)
  return b
}

const hasFfmpeg = (() => {
  try {
    execFileSync("ffprobe", ["-version"], { stdio: "ignore" })
    return true
  } catch {
    return false
  }
})()

/** Distinct words so the originality and repetition checks see a real, non-repeating text. */
const vocab = "harbor lantern keeper storm ledger copper engine signal canyon orchard winter compass bridge mineral archive saddle rocket valley meadow cipher glacier furnace voyage beacon timber anchor quarry falcon prairie thunder".split(" ")
const sentence = (seed: number, n: number) =>
  `${Array.from({ length: n }, (_, i) => `${vocab[(seed * 7 + i * 3) % vocab.length]}${seed}x${i}`).join(" ")}.`

describe("episode kit", { skip: !hasFfmpeg && "ffmpeg / ffprobe not installed" }, () => {
  test("new -> check -> voice (recorded and engine) -> finish builds the upload folder; upload refuses a failed QC", async () => {
    const root = await mkdtemp(join(tmpdir(), "yf-kit-"))
    const old = { studio: process.env.STUDIO_DIR, output: process.env.OUTPUT_DIR, groq: process.env.GROQ_API_KEY }
    process.env.STUDIO_DIR = join(root, "studio")
    process.env.OUTPUT_DIR = join(root, "output")
    delete process.env.GROQ_API_KEY
    try {
      const ep = await newEpisode()
      assert.equal(ep.id, 1)
      const sections = [1, 2, 3, 4, 5].map((s) => ({ heading: `Part ${s}`, narration: `${sentence(s, 14)} ${sentence(s + 10, 14)}` }))
      const script = {
        title: "The Keeper Who Never Slept",
        style: "Watercolor Brush",
        structure: "mystery-reveal",
        musicMood: "quiet strings",
        targetDurationSec: 60,
        beats: sections,
        shortScript: { title: "One light, forty years", narration: `${sentence(40, 35)} ${sentence(41, 35)}`, visualCue: "lighthouse" },
        description: "A keeper, a storm and a light that stayed on.",
        sources: [
          { title: "Lighthouse - Wikipedia", url: "https://en.wikipedia.org/wiki/Lighthouse" },
          { title: "Lighthouse keeper - Wikipedia", url: "https://en.wikipedia.org/wiki/Lighthouse_keeper" },
        ],
      }
      await writeFile(join(ep.dir, "script.json"), JSON.stringify(script))
      assert.deepEqual((await checkEpisode(ep.id)).problems, [])

      const vo = await writeVoiceover(ep.id)
      assert.deepEqual(vo.files, ["section-01.wav", "section-02.wav", "section-03.wav", "section-04.wav", "section-05.wav", "short.wav"])
      assert.match(await readFile(vo.sheet, "utf8"), /## section-05\.wav/)

      await assert.rejects(buildVoice(ep.id, { kind: "recorded" }), /missing recordings.*section-01\.wav/)
      // The pilot needs only its own sections, before the rest is voiced.
      await writeFile(join(vo.voiceDir, "section-01.wav"), silentWav(12))
      await writeFile(join(vo.voiceDir, "section-03.wav"), silentWav(12))
      await assert.rejects(buildPilotVoice(ep.id, [1, 9]), /pilot sections must be numbers 1-5/)
      const pilot = await buildPilotVoice(ep.id, [1, 3])
      assert.equal(pilot.manifest.beatTimings?.length, 2)
      assert.equal(pilot.manifest.mainWords.map((w) => w.text).join(" "), [sections[0]!, sections[2]!].map((s) => s.narration).join(" "))
      assert.ok(existsSync(join(pilot.dir, "voice.json")))
      for (const f of vo.files.slice(0, 5)) await writeFile(join(vo.voiceDir, f), silentWav(12))
      await writeFile(join(vo.voiceDir, "short.wav"), silentWav(20))
      const voice = await buildVoice(ep.id, { kind: "recorded" })
      assert.equal(voice.manifest.voice, "recorded")
      assert.equal(voice.manifest.beatTimings?.length, 5)
      assert.equal(voice.manifest.mainWords.map((w) => w.text).join(" "), sections.map((s) => s.narration).join(" "))
      const voiceJson = JSON.parse(await readFile(join(voice.dir, "voice.json"), "utf8")) as { sections: { heading: string; startSec: number }[] }
      assert.equal(voiceJson.sections[1]!.heading, "Part 2")
      const transcript = await readFile(join(voice.dir, "..", "TRANSCRIPT.txt"), "utf8")
      assert.match(transcript, /\[\d+:\d\d\] Part 2\r\n\r\n/)
      for (const sec of sections) assert.ok(transcript.includes(sec.narration))

      // Default narration: the engine's own voice stage, with its provider fallback order.
      const spoken: string[] = []
      const failing: TtsProvider = {
        async synthesize() {
          throw new Error("offline")
        },
      }
      const fake: TtsProvider = {
        async synthesize(req) {
          spoken.push(req.text)
          return { audio: silentWav(req.text.length > 300 ? 12 : 20), contentType: "audio/wav", durationSec: req.text.length > 300 ? 12 : 20 }
        },
      }
      const engine = await buildVoice(ep.id, { kind: "engine", providers: [{ name: "down", impl: failing }, { name: "fake", impl: fake }] })
      assert.equal(spoken.length, 6) // 5 sections + the Short
      assert.equal(engine.manifest.beatTimings?.length, 5)
      assert.ok(engine.manifest.mainDurationSec > 60, String(engine.manifest.mainDurationSec))
      const engineJson = JSON.parse(await readFile(join(engine.dir, "voice.json"), "utf8")) as { source: string; sections: { heading: string }[] }
      assert.equal(engineJson.source, "engine")
      assert.equal(engineJson.sections[4]!.heading, "Part 5")
      assert.ok(engine.files.every((f) => existsSync(join(engine.dir, f))))

      // A character's section is spoken in its own voice; a speaker without a voice is a check problem.
      const withCast = { ...script, beats: sections.map((b, i) => (i === 1 ? { ...b, speaker: "Rook" } : b)) }
      await writeFile(join(ep.dir, "script.json"), JSON.stringify(withCast))
      assert.match((await checkEpisode(ep.id)).problems.join("\n"), /speaker "Rook" has no voice/)
      await writeFile(join(ep.dir, "script.json"), JSON.stringify({ ...withCast, voices: { Rook: "voice_rook" } }))
      // No narrator voice: every section and the Short must name a speaker.
      delete process.env.ELEVENLABS_VOICE_ID
      process.env.ELEVENLABS_API_KEY = "test-key"
      const noNarrator = (await checkEpisode(ep.id)).problems.join("\n")
      assert.match(noNarrator, /every section needs a "speaker": missing in "Part 1"/)
      assert.match(noNarrator, /"shortScript" needs a "speaker"/)
      const allCast = { ...withCast, beats: sections.map((b) => ({ ...b, speaker: "Rook" })), shortScript: { ...script.shortScript, speaker: "Rook" }, voices: { Rook: "voice_rook" } }
      await writeFile(join(ep.dir, "script.json"), JSON.stringify(allCast))
      assert.deepEqual((await checkEpisode(ep.id)).problems, [])
      process.env.ELEVENLABS_VOICE_ID = "narrator"
      await writeFile(join(ep.dir, "script.json"), JSON.stringify({ ...withCast, voices: { Rook: "voice_rook" } }))
      assert.deepEqual((await checkEpisode(ep.id)).problems, [])
      delete process.env.ELEVENLABS_VOICE_ID
      delete process.env.ELEVENLABS_API_KEY
      const voiced: (string | undefined)[] = []
      const castFake: TtsProvider = {
        async synthesize(req) {
          voiced.push(req.voice)
          return { audio: silentWav(12), contentType: "audio/wav", durationSec: 12 }
        },
      }
      await buildVoice(ep.id, { kind: "engine", providers: [{ name: "fake", impl: castFake }] })
      assert.deepEqual(voiced.slice(0, 5), [undefined, "voice_rook", undefined, undefined, undefined])
      await writeFile(join(ep.dir, "script.json"), JSON.stringify(script))

      await assert.rejects(finishEpisode(ep.id), /youtube\.json is missing/)
      await writeFile(
        join(ep.dir, "youtube.json"),
        JSON.stringify({
          titles: ["The Keeper Who Never Slept", "Why one light never went out"],
          opening: "For forty years one lighthouse never went dark.",
          summary: "The story of the keeper behind it.",
          tags: ["lighthouse", "history", "Lighthouse"],
          hashtags: ["history", "#lighthouse"],
          pinnedComment: "Would you have stayed?",
          short: { title: "One light, forty years", description: "The rule one keeper never broke." },
          thumbnails: [{ file: "thumbnail.jpg", text: "NEVER DARK" }],
        }),
      )
      const final = join(ep.dir, "final")
      const mp4 = (name: string, sec: number, size: string) =>
        execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", `color=c=black:s=${size}:r=1`, "-t", String(sec), "-c:v", "libx264", "-pix_fmt", "yuv420p", join(final, name)])
      mp4("video.mp4", 75, "64x36")
      mp4("short.mp4", 20, "36x64")
      await writeFile(join(final, "thumbnail.jpg"), Buffer.from("JPEG"))

      const r = await finishEpisode(ep.id)
      assert.equal(r.qc.passed, true, JSON.stringify(r.qc.checks.filter((c) => !c.passed)))
      assert.match(r.folder, /episode-1-film-and-short-the-keeper-who-never-slept$/)
      const meta = JSON.parse(await readFile(join(r.folder, "youtube.json"), "utf8")) as YouTubeMeta
      assert.equal(meta.titles[0], "The Keeper Who Never Slept")
      assert.deepEqual(meta.tags, ["lighthouse", "history"])
      assert.deepEqual(meta.hashtags, ["#history", "#lighthouse"])
      assert.match(meta.description, /Chapters\n0:00 Part 1/)
      assert.match(meta.description, /Sources\n- Lighthouse - Wikipedia: https:\/\/en\.wikipedia\.org\/wiki\/Lighthouse/)
      assert.match(await readFile(join(r.folder, "UPLOAD.md"), "utf8"), /NEVER DARK/)
      // one plain text file with everything to paste into YouTube Studio by hand
      const paste = await readFile(join(r.folder, "UPLOAD.txt"), "utf8")
      assert.match(paste, /===== TITLE[^\r]*=====\r\nThe Keeper Who Never Slept/)
      assert.match(paste, /===== TAGS[^\r]*=====\r\nlighthouse, history\r\n/)
      assert.ok(paste.includes(meta.description.trim()))
      assert.ok((await readFile(join(r.folder, "narration.srt"), "utf8")).includes("-->"))

      // The next episode is numbered after the finished one and is compared against it for originality.
      assert.equal((await newEpisode()).id, 2)

      await writeFile(join(r.folder, "qc.json"), JSON.stringify({ ...r.qc, passed: false }))
      await assert.rejects(uploadEpisode(ep.id, () => {}), (err: unknown) => err instanceof KitError && /QC failed/.test(err.message))
    } finally {
      for (const [k, v] of [["STUDIO_DIR", old.studio], ["OUTPUT_DIR", old.output], ["GROQ_API_KEY", old.groq]] as const) {
        if (v === undefined) delete process.env[k]
        else process.env[k] = v
      }
      await rm(root, { recursive: true, force: true })
    }
  })

  test("a Short-only episode: check, voice (recorded), finish with just short.mp4", async () => {
    const root = await mkdtemp(join(tmpdir(), "yf-kit-short-"))
    const old = { studio: process.env.STUDIO_DIR, output: process.env.OUTPUT_DIR }
    process.env.STUDIO_DIR = join(root, "studio")
    process.env.OUTPUT_DIR = join(root, "output")
    try {
      const ep = await newEpisode()
      const script = {
        format: "short",
        title: "One light, forty years",
        style: "Watercolor Brush",
        structure: "single-moment",
        musicMood: "quiet strings",
        shortScript: { title: "One light, forty years", narration: `${sentence(50, 30)} ${sentence(51, 30)}`, visualCue: "lighthouse" },
        description: "A keeper and a light that stayed on.",
        sources: [
          { title: "Lighthouse - Wikipedia", url: "https://en.wikipedia.org/wiki/Lighthouse" },
          { title: "Lighthouse keeper - Wikipedia", url: "https://en.wikipedia.org/wiki/Lighthouse_keeper" },
        ],
      }
      await writeFile(join(ep.dir, "script.json"), JSON.stringify(script))
      assert.deepEqual((await checkEpisode(ep.id)).problems, [])
      await writeFile(join(ep.dir, "script.json"), JSON.stringify({ ...script, shortScript: { ...script.shortScript, narration: sentence(52, 20) } }))
      assert.match((await checkEpisode(ep.id)).problems.join("\n"), /the Short is 20 words/)
      const long = `${sentence(53, 100)} ${sentence(54, 100)}`
      await writeFile(join(ep.dir, "script.json"), JSON.stringify({ ...script, shortScript: { ...script.shortScript, narration: long } }))
      assert.match((await checkEpisode(ep.id)).problems.join("\n"), /the Short is 200 words/)
      await writeFile(join(ep.dir, "script.json"), JSON.stringify({ ...script, shortScript: { ...script.shortScript, narration: long, lengthReason: "a step-by-step build" } }))
      assert.doesNotMatch((await checkEpisode(ep.id)).problems.join("\n"), /the Short is/)
      await writeFile(join(ep.dir, "script.json"), JSON.stringify({ ...script, shortScript: { ...script.shortScript, narration: sentence(55, 30), lengthReason: "the user asked for 15 s" } }))
      assert.doesNotMatch((await checkEpisode(ep.id)).problems.join("\n"), /the Short is/)
      // A fable (fiction) needs no sources; a true story still needs two.
      await writeFile(join(ep.dir, "script.json"), JSON.stringify({ ...script, sources: [] }))
      assert.match((await checkEpisode(ep.id)).problems.join("\n"), /source\(s\)/)
      await writeFile(join(ep.dir, "script.json"), JSON.stringify({ ...script, sources: [], fiction: true }))
      assert.doesNotMatch((await checkEpisode(ep.id)).problems.join("\n"), /source\(s\)/)
      // With no narrator voice, the Short's own speaker covers its one section.
      const env = { key: process.env.ELEVENLABS_API_KEY, voice: process.env.ELEVENLABS_VOICE_ID }
      process.env.ELEVENLABS_API_KEY = "test"; delete process.env.ELEVENLABS_VOICE_ID
      try {
        const spoken = { ...script, voices: { Niko: "v1" }, shortScript: { ...script.shortScript, speaker: "Niko" } }
        await writeFile(join(ep.dir, "script.json"), JSON.stringify(spoken))
        assert.deepEqual((await checkEpisode(ep.id)).problems, [])
      } finally {
        if (env.key === undefined) delete process.env.ELEVENLABS_API_KEY; else process.env.ELEVENLABS_API_KEY = env.key
        if (env.voice !== undefined) process.env.ELEVENLABS_VOICE_ID = env.voice
      }
      await writeFile(join(ep.dir, "script.json"), JSON.stringify(script))

      // Only short.wav is needed.
      await writeFile(join(ep.dir, "voice", "short.wav"), silentWav(25))
      const voice = await buildVoice(ep.id, { kind: "recorded" })
      assert.equal(voice.manifest.beatTimings?.length, 1)

      await writeFile(
        join(ep.dir, "youtube.json"),
        JSON.stringify({ short: { title: "One light, forty years", description: "The rule one keeper never broke.", hashtags: ["lighthouse", "history", "maritime"] } }),
      )
      await assert.rejects(finishEpisode(ep.id), /final\/short\.mp4 is missing/)
      execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "color=c=black:s=36x64:r=1", "-t", "25", "-c:v", "libx264", "-pix_fmt", "yuv420p", join(ep.dir, "final", "short.mp4")])
      const r = await finishEpisode(ep.id)
      assert.equal(r.qc.passed, true, JSON.stringify(r.qc.checks.filter((c) => !c.passed)))
      assert.ok(!r.qc.checks.some((c) => c.name === "main_video_duration"))
      assert.ok(existsSync(join(r.folder, "short.mp4")) && !existsSync(join(r.folder, "video.mp4")))
      assert.match(r.folder, /episode-\d+-short-[a-z0-9-]+$/)
      const meta = JSON.parse(await readFile(join(r.folder, "youtube.json"), "utf8")) as YouTubeMeta
      assert.deepEqual(meta.short.hashtags, ["#lighthouse", "#history"])
      assert.match(meta.short.description, /^The rule one keeper never broke\.\n\nSources\n- Lighthouse - Wikipedia/)
      assert.match(meta.short.description, /#lighthouse #history$/)
      assert.match(await readFile(join(r.folder, "UPLOAD.md"), "utf8"), /Upload `short\.mp4` \(25 s\)/)
      assert.ok((await readFile(join(r.folder, "UPLOAD.txt"), "utf8")).includes(meta.short.description.trim()))
    } finally {
      for (const [k, v] of [["STUDIO_DIR", old.studio], ["OUTPUT_DIR", old.output]] as const) {
        if (v === undefined) delete process.env[k]
        else process.env[k] = v
      }
      await rm(root, { recursive: true, force: true })
    }
  })
})

describe("script habits", () => {
  const doc = (beats: string[], short = "A short of its own.") => ({ beats: beats.map((narration) => ({ narration })), fullNarration: beats.join("\n\n"), wordCount: beats.join(" ").split(/\s+/).length, shortScript: { narration: short } }) as never

  test("a plain story passes", () => {
    assert.deepEqual(scriptHabits(doc(["He drilled for nineteen years.", "Why stop? The rock answered.", "Today a rusty cap sits on it."]), 150), [])
  })

  test("flags question habits, marks the narrator reads badly and too few sections for a long film", () => {
    const p = scriptHabits(doc(["So why did they stop? Why?", "It was hot \u2014 very hot. Could anything survive?", "What will they find?"], "Note: one [pause 300ms] thing."), 570).join(" | ")
    assert.match(p, /4 questions in \d+ words \(at most 2\)/)
    assert.match(p, /3 of 3 sections end on a question/)
    assert.match(p, /the script ends on a question/)
    assert.match(p, /marks the narrator reads badly/)
    assert.match(p, /only 3 sections for 570 s \(need at least 10/)
  })
})

describe("storyboard", () => {
  test("every shot's still, number, length, chapter and line are on the page, escaped", () => {
    const html = storyboardHtml("Robots <dream>", [
      { n: 1, still: "shot-01.png", line: "It starts with a hum.", seconds: 4.5, chapter: "Cold open" },
      { n: 2, still: "shot-02.png", line: 'The robot says "hello" & waves.', seconds: 3, notes: "slow push in" },
    ])
    assert.match(html, /<title>Robots &lt;dream&gt;: storyboard<\/title>/)
    assert.match(html, /2 shots · 0 min 8 s/)
    assert.match(html, /src="shot-02.png"/)
    assert.match(html, /Shot 01<\/b><span>4.5 s · Cold open/)
    assert.match(html, /The robot says &quot;hello&quot; &amp; waves\./)
    assert.match(html, /slow push in/)
  })
})

