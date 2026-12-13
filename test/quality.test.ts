import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { mkdtemp, readdir, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { anchorPrompt, createCloudflareProvider, createGeminiImageProvider, createIllustrateModule, episodeSeed, panelCropFilter, planSheets, referencedScenePrompt, type IllustrationProvider, type IllustrationRequest } from "../src/modules/illustrate/index.js"
import type { BeatsDoc } from "../src/modules/director/index.js"
import { groupCaptionPhrases } from "../src/remotion/paper.js"
import { extractArticleText, fetchArticleText } from "../src/modules/research/providers.js"
import { findRepetitions } from "../src/modules/script/index.js"
import { alignOriginalWords, snapWordsToPauses, breathAfter, createElevenLabsProvider, normalizeForSpeech, splitSpokenSentences, wordsFromCharAlignment } from "../src/modules/voice/index.js"
import { testKernel } from "./helpers.js"

describe("script repetition lint", () => {
  test("flags an identifier said many times, repeated phrases and overused words", () => {
    const text =
      "Cloudflare runs 1.1.1.1 worldwide. Belgium blocked 1.1.1.1 last year. People still use 1.1.1.1 every day. " +
      "The routing decision changed routing again. More routing followed, and routing kept changing, with routing everywhere."
    const found = findRepetitions(text)
    assert.ok(found.some((f) => f.includes("1.1.1.1") && f.includes("3 times")))
    assert.ok(found.some((f) => f.includes("routing")))
  })
  test("clean narration has no findings", () => {
    assert.deepEqual(findRepetitions("A judge in Brussels signed an order. By Friday the address was gone from every Belgian phone."), [])
  })
  test("a repeated four-word phrase is reported", () => {
    const found = findRepetitions("Between the mid eighties and the nineties it grew. Between the mid eighties and the nineties it shrank.")
    assert.ok(found.some((f) => f.includes("mid eighties")))
  })
  test("a long story may name its character often and echo a phrase once", () => {
    const filler = Array.from({ length: 170 }, (_, i) => `w${i}a w${i}b w${i}c w${i}d.`).join(" ")
    const text = `${filler} Voyager turned. Voyager slept. Voyager woke. Voyager called home. Voyager waited. Voyager listened. ` +
      "Beyond the last planet it drifted. Beyond the last planet it waited."
    assert.deepEqual(findRepetitions(text), [])
    assert.ok(findRepetitions(`${filler} the signal signal signal signal signal signal signal signal signal signal`).some((f) => f.includes("signal")))
  })
})

describe("speech preparation", () => {
  test("IP-style numbers, acronyms, money and percentages are spoken naturally", () => {
    const out = normalizeForSpeech("BGP routes 1.1.1.1 traffic; $375M lost, 93% online, NASA noticed.")
    assert.match(out, /B G P/)
    assert.match(out, /1 dot 1 dot 1 dot 1/)
    assert.match(out, /375 million dollars/)
    assert.match(out, /93 percent/)
    assert.match(out, /NASA/)
  })
  test("sentences split with their punctuation and breaths vary by sentence", () => {
    const s = splitSpokenSentences("It was 1936. Nobody knew why? The dam opened, and water rushed through the valley below.")
    assert.equal(s.length, 3)
    assert.ok(breathAfter(s[1]!) > breathAfter(s[2]!))
    assert.ok(breathAfter(s[0]!) > breathAfter(s[2]!))
  })
  test("original words keep their own timings or spread over the spoken span", () => {
    const same = alignOriginalWords("one two three", [{ text: "one", startSec: 0, endSec: 1 }, { text: "two", startSec: 1, endSec: 2 }, { text: "three", startSec: 2, endSec: 3 }], 0, 3)
    assert.deepEqual(same.map((w) => w.startSec), [0, 1, 2])
    const spread = alignOriginalWords("BGP is 93%", [{ text: "B", startSec: 0, endSec: 0.3 }, { text: "G", startSec: 0.3, endSec: 0.6 }, { text: "P", startSec: 0.6, endSec: 0.9 }, { text: "is", startSec: 0.9, endSec: 1.1 }, { text: "93", startSec: 1.1, endSec: 1.6 }, { text: "percent", startSec: 1.6, endSec: 2.2 }], 0, 2.2)
    assert.deepEqual(spread.map((w) => w.text), ["BGP", "is", "93%"])
    assert.equal(spread[0]!.startSec, 0)
    assert.ok(Math.abs(spread[2]!.endSec - 2.2) < 0.01)
  })
  test("words spelled out in the script stay on their spoken time across a pause", () => {
    // Whisper writes "1993" for "nineteen ninety-three"; the long pause before "it" must not drift the later words
    const heard = [
      { text: "In", startSec: 0, endSec: 0.2 }, { text: "1993,", startSec: 0.2, endSec: 1.4 },
      { text: "it", startSec: 3.0, endSec: 3.2 }, { text: "lit", startSec: 3.2, endSec: 3.5 }, { text: "up.", startSec: 3.5, endSec: 3.8 },
    ]
    const w = alignOriginalWords("In nineteen ninety-three, it lit up.", heard, 0, 4)
    assert.deepEqual(w.map((x) => x.text), ["In", "nineteen", "ninety-three,", "it", "lit", "up."])
    assert.equal(w[1]!.startSec, 0.2)
    assert.ok(Math.abs(w[2]!.endSec - 1.4) < 0.01)
    assert.equal(w[3]!.startSec, 3.0)
    assert.equal(w[5]!.endSec, 3.8)
  })

  test("words move off measured pauses (Whisper's times run end to end)", () => {
    const pauses: [number, number][] = [[1.0, 1.6], [3.0, 3.5], [5.0, 5.4]]
    const w = snapWordsToPauses([
      { text: "drift.", startSec: 0.5, endSec: 1.0 }, { text: "So", startSec: 1.2, endSec: 1.9 }, // starts in the pause
      { text: "Earth.", startSec: 2.5, endSec: 3.0 }, { text: "More", startSec: 3.0, endSec: 3.8 }, // ends at it, starts at it
      { text: "the", startSec: 4.6, endSec: 4.8 }, { text: "ice,", startSec: 4.8, endSec: 5.6 }, // pause inside, after a phrase end
      { text: "then", startSec: 5.6, endSec: 5.9 },
    ], pauses)
    assert.equal(w[1]!.startSec, 1.6)
    assert.equal(w[3]!.startSec, 3.5)
    assert.equal(w[5]!.endSec, 5.0) // "ice," was said before the pause
    assert.equal(w[6]!.startSec, 5.6)
    const glued = snapWordsToPauses([{ text: "petabytes.", startSec: 18.6, endSec: 19.1 }, { text: "More", startSec: 19.1, endSec: 20.2 }], [[19.5, 19.95]])
    assert.deepEqual([glued[0]!.endSec, glued[1]!.startSec], [19.5, 19.95]) // the speech before the pause was "petabytes."
    const mid = snapWordsToPauses([{ text: "dollars", startSec: 3.27, endSec: 3.48 }, { text: "for", startSec: 3.48, endSec: 4.88 }], [[4.11, 4.58]])
    assert.deepEqual([mid[0]!.endSec, mid[1]!.startSec], [4.11, 4.58]) // no punctuation: the pause still comes before "for"
  })
})

describe("elevenlabs provider", () => {
  test("groups character alignment into words", () => {
    const w = wordsFromCharAlignment(["H", "i", " ", "y", "o", "u"], [0, 0.1, 0.2, 0.3, 0.4, 0.5], [0.1, 0.2, 0.3, 0.4, 0.5, 0.6])
    assert.deepEqual(w.map((x) => x.text), ["Hi", "you"])
    assert.equal(w[1]!.startSec, 0.3)
  })
  test("requires configuration and parses the timestamped response", async () => {
    const old = { ...process.env }
    try {
      delete process.env.ELEVENLABS_API_KEY
      await assert.rejects(() => createElevenLabsProvider().synthesize({ text: "x" }), /not set/)
      process.env.ELEVENLABS_API_KEY = "k"
      process.env.ELEVENLABS_VOICE_ID = "v1"
      const fetchImpl = (async (url: string | URL | Request) => {
        assert.match(String(url), /text-to-speech\/v1\/with-timestamps/)
        return new Response(JSON.stringify({ audio_base64: Buffer.from("abc").toString("base64"), alignment: { characters: ["o", "k"], character_start_times_seconds: [0, 0.1], character_end_times_seconds: [0.1, 0.2] } }), { status: 200 })
      }) as typeof fetch
      const r = await createElevenLabsProvider({ fetchImpl }).synthesize({ text: "ok" })
      assert.equal(r.contentType, "audio/mpeg")
      assert.deepEqual(r.words?.map((x) => x.text), ["ok"])
    } finally {
      process.env = old
    }
  })
  test("v3 sends the delivery as an audio tag and keeps it out of the word timings", async () => {
    const old = { ...process.env }
    try {
      Object.assign(process.env, { ELEVENLABS_API_KEY: "k", ELEVENLABS_VOICE_ID: "v1", ELEVENLABS_MODEL: "eleven_v3" })
      let sent: { text: string; voice_settings: { stability: number } } | undefined
      const chars = [..."[sad] no"]
      const fetchImpl = (async (_url: string | URL | Request, init?: RequestInit) => {
        sent = JSON.parse(String(init?.body))
        return new Response(JSON.stringify({ audio_base64: Buffer.from("abc").toString("base64"), alignment: { characters: chars, character_start_times_seconds: chars.map((_, i) => i / 10), character_end_times_seconds: chars.map((_, i) => (i + 1) / 10) } }), { status: 200 })
      }) as typeof fetch
      const r = await createElevenLabsProvider({ fetchImpl }).synthesize({ text: "no", delivery: "sad" })
      assert.equal(sent?.text, "[sad] no")
      assert.equal(sent?.voice_settings.stability, 0)
      assert.deepEqual(r.words?.map((x) => x.text), ["no"])
    } finally {
      process.env = old
    }
  })
})

describe("research article reader", () => {
  const html = `<html><head><style>p{}</style></head><body><nav><p>menu menu menu menu menu menu menu menu menu menu menu menu menu menu menu</p></nav>
  <article><p>A Belgian court ordered internet providers to block the DNS address, and within days millions of people could no longer reach it from home.</p>
  <p>Cloudflare said it would not comply for users outside the country, but engineers admitted they could not hide the address from only one nation.</p>
  <p>Subscribe to our newsletter for more stories like this one every single morning without fail.</p></article></body></html>`
  test("extracts article paragraphs and skips navigation and promos", () => {
    const t = extractArticleText(html)
    assert.match(t, /Belgian court/)
    assert.match(t, /Cloudflare said/)
    assert.doesNotMatch(t, /menu menu/)
    assert.doesNotMatch(t, /newsletter/)
  })
  test("fetch returns null for blocked pages and short pages", async () => {
    assert.equal(await fetchArticleText("https://x.test/a", { fetchImpl: (async () => new Response("no", { status: 403 })) as typeof fetch }), null)
    assert.equal(await fetchArticleText("https://x.test/a", { fetchImpl: (async () => new Response("<p>tiny</p>", { status: 200, headers: { "content-type": "text/html" } })) as typeof fetch }), null)
  })
})

describe("captions", () => {
  test("phrases break at punctuation and stay short", () => {
    const words = "A judge signed an order, and by Friday the address was gone from every Belgian phone.".split(" ").map((text, i) => ({ text, startSec: i * 0.3, endSec: i * 0.3 + 0.28 }))
    const phrases = groupCaptionPhrases(words)
    assert.ok(phrases.length >= 3)
    for (const p of phrases) assert.ok(p.words.length <= 5)
    assert.ok(phrases.some((p) => p.words.at(-1)!.text === "order,"))
  })
})

describe("illustrations", () => {
  test("sheets plan four panels each and crop to 16:9 panels", () => {
    const prompts = Array.from({ length: 6 }, (_, i) => ({ beatId: i + 2, file: `beat-0${i + 2}.png`, scene: "s", prompt: "p" }))
    const sheets = planSheets(prompts)
    assert.equal(sheets.length, 2)
    assert.equal(sheets[0]!.file, "sheet-01.png")
    assert.equal(sheets[0]!.panels.length, 4)
    assert.equal(sheets[1]!.panels.length, 2)
    assert.match(panelCropFilter(3, 2048, 1152), /^crop=\d+:\d+:\d+:\d+,scale=1920:1080/)
    const m = panelCropFilter(0, 2000, 2000).match(/crop=(\d+):(\d+)/)!
    assert.ok(Math.abs(Number(m[1]) / Number(m[2]) - 16 / 9) < 0.02)
  })

  test("providers are skipped when unconfigured and parse their responses", async () => {
    const old = { ...process.env }
    try {
      delete process.env.CLOUDFLARE_ACCOUNT_ID
      delete process.env.CLOUDFLARE_ACCOUNT_ID_IMAGE
      delete process.env.CLOUDFLARE_API_TOKEN_IMAGE
      assert.equal(createCloudflareProvider().available(), false)
      process.env.CLOUDFLARE_ACCOUNT_ID_IMAGE = "acc-img"
      process.env.CLOUDFLARE_API_TOKEN_IMAGE = "tok-img"
      assert.equal(createCloudflareProvider().available(), true)
      delete process.env.CLOUDFLARE_ACCOUNT_ID_IMAGE
      delete process.env.CLOUDFLARE_API_TOKEN_IMAGE
      process.env.CLOUDFLARE_ACCOUNT_ID = "acc"
      process.env.CLOUDFLARE_API_TOKEN = "tok"
      const cf = createCloudflareProvider({ fetchImpl: (async () => new Response(JSON.stringify({ success: true, result: { image: Buffer.from("jpg").toString("base64") } }), { status: 200 })) as typeof fetch })
      assert.equal(cf.available(), true)
      assert.equal((await cf.generate({ prompt: "a cat" })).data.toString(), "jpg")
      process.env.GEMINI_API_KEY = "g"
      const gem = createGeminiImageProvider({ fetchImpl: (async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: "image/png", data: Buffer.from("png").toString("base64") } }] } }] }), { status: 200 })) as typeof fetch })
      assert.equal((await gem.generate({ prompt: "a cat" })).mime, "image/png")
    } finally {
      process.env = old
    }
  })

  test("stage keeps saved pictures, generates the rest, stops a provider after a quota error", async () => {
    const dir = await mkdtemp(join(tmpdir(), "yf-ill-"))
    const { writeFile } = await import("node:fs/promises")
    await writeFile(join(dir, "beat-02.png"), Buffer.from("saved"))
    let cfCalls = 0
    const quota: IllustrationProvider = { available: () => true, generate: async () => { throw Object.assign(new Error("Gemini image HTTP 429: quota"), {}) } }
    const cf: IllustrationProvider = { available: () => true, generate: async () => { cfCalls++; return { data: Buffer.from(`cf${cfCalls}`), mime: "image/jpeg" } } }
    const { kernel, cleanup } = await testKernel([
      createIllustrateModule({ gem: quota, cf }),
      { name: "seed", stages: [{ name: "seed.beats", needs: [], produces: ["beats.json"], async run(ctx) {
        const doc: BeatsDoc = { title: "t", cast: [], imageStyle: "s", director: "fallback", beats: [], imagesDir: dir,
          imagePrompts: [2, 3, 4].map((id) => ({ beatId: id, file: `beat-0${id}.png`, scene: "s", prompt: "p" })) }
        await ctx.writeJson("beats.json", doc)
      } }], pipelines: [{ name: "ill", steps: [{ stage: "seed.beats" }, { stage: "illustrate" }] }] },
    ])
    try {
      const ep = await kernel.createEpisode({ pipeline: "ill", params: {} })
      await kernel.drain()
      assert.equal((await kernel.detail(ep.id)).episode.status, "done")
      const files = (await readdir(dir)).sort()
      assert.deepEqual(files, ["beat-02.png", "beat-03.jpg", "beat-04.jpg"])
      assert.equal(cfCalls, 2)
    } finally {
      await cleanup()
      await rm(dir, { recursive: true, force: true })
    }
  })

  test("cloudflare FLUX.2 sends a multipart request with size, seed and reference pictures", async () => {
    const old = { ...process.env }
    try {
      process.env.CLOUDFLARE_ACCOUNT_ID = "acc"
      process.env.CLOUDFLARE_API_TOKEN = "tok"
      delete process.env.CLOUDFLARE_IMAGE_MODEL
      let seenUrl = ""
      let seenForm: FormData | undefined
      const cf = createCloudflareProvider({
        fetchImpl: (async (url: string | URL | Request, init?: RequestInit) => {
          seenUrl = String(url)
          seenForm = init?.body as FormData
          return new Response(JSON.stringify({ result: { image: Buffer.from("img").toString("base64") }, success: true }), { status: 200 })
        }) as typeof fetch,
      })
      assert.equal(cf.maxReferences, 3)
      await cf.generate({ prompt: "a cat", seed: 42, referenceImages: [{ data: Buffer.from("a"), mime: "image/jpeg" }, { data: Buffer.from("b"), mime: "image/png" }] })
      assert.match(seenUrl, /flux-2-klein-4b$/)
      assert.equal(seenForm!.get("prompt"), "a cat")
      assert.equal(seenForm!.get("width"), "1280")
      assert.equal(seenForm!.get("height"), "720")
      assert.equal(seenForm!.get("seed"), "42")
      assert.ok(seenForm!.get("input_image_0") instanceof Blob)
      assert.ok(seenForm!.get("input_image_1") instanceof Blob)
      assert.equal(seenForm!.get("input_image_2"), null)
      process.env.CLOUDFLARE_IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell"
      assert.equal(cf.maxReferences, 0)
    } finally {
      process.env = old
    }
  })

  test("with a reference-capable provider the stage makes one anchor, then reuses it for every scene", async () => {
    const dir = await mkdtemp(join(tmpdir(), "yf-anchor-"))
    const calls: IllustrationRequest[] = []
    const ref: IllustrationProvider = {
      available: () => true,
      maxReferences: 3,
      generate: async (req) => {
        calls.push(req)
        return { data: Buffer.from(`img${calls.length}`), mime: "image/jpeg" }
      },
    }
    const { kernel, cleanup } = await testKernel([
      createIllustrateModule({ ref }),
      { name: "seed", stages: [{ name: "seed.beats", needs: [], produces: ["beats.json"], async run(ctx) {
        const doc: BeatsDoc = { title: "t", cast: ["Mina: round bald head, navy sweater"], imageStyle: "STYLE.", director: "fallback", beats: [], imagesDir: dir,
          imagePrompts: [2, 3].map((id) => ({ beatId: id, file: `beat-0${id}.png`, scene: `scene ${id}`, prompt: "plain" })) }
        await ctx.writeJson("beats.json", doc)
      } }], pipelines: [{ name: "ill2", steps: [{ stage: "seed.beats" }, { stage: "illustrate" }] }] },
    ])
    try {
      const ep = await kernel.createEpisode({ pipeline: "ill2", params: {} })
      await kernel.drain()
      assert.equal((await kernel.detail(ep.id)).episode.status, "done")
      assert.equal(calls.length, 3)
      assert.equal(calls[0]!.prompt, anchorPrompt("STYLE.", ["Mina: round bald head, navy sweater"]))
      assert.equal(calls[0]!.referenceImages, undefined)
      assert.equal(calls[1]!.referenceImages!.length, 1)
      assert.equal(calls[1]!.prompt, referencedScenePrompt("STYLE.", ["Mina: round bald head, navy sweater"], "scene 2"))
      assert.equal(calls[2]!.referenceImages!.length, 2)
      assert.equal(calls[2]!.referenceImages![0]!.data.toString(), "img1")
      assert.notEqual(calls[1]!.seed, calls[2]!.seed)
      assert.equal(calls[1]!.seed, episodeSeed(ep.id) + 2)
      const files = (await readdir(dir)).sort()
      assert.deepEqual(files, ["_style-anchor.jpg", "beat-02.jpg", "beat-03.jpg"])
    } finally {
      await cleanup()
      await rm(dir, { recursive: true, force: true })
    }
  })
})

describe("background music", () => {
  test("never downloads online tracks unless MUSIC_ONLINE=on; falls back to the generated bed", async () => {
    const { resolveDocumentaryMusicTrack } = await import("../src/modules/voice/audio.js")
    const old = { ...process.env }
    const musicDir = await mkdtemp(join(tmpdir(), "yf-music-"))
    const dest = await mkdtemp(join(tmpdir(), "yf-music-out-"))
    const realFetch = globalThis.fetch
    let fetched = 0
    globalThis.fetch = (async () => {
      fetched++
      return new Response("{}", { status: 500 })
    }) as typeof fetch
    try {
      process.env.MUSIC_DIR = musicDir
      delete process.env.MUSIC_ONLINE
      const track = await resolveDocumentaryMusicTrack(11, dest, { allowNetwork: true })
      assert.equal(fetched, 0)
      assert.ok(!track || /ambient-drone\.wav$/.test(track))
    } finally {
      globalThis.fetch = realFetch
      process.env = old
      await rm(musicDir, { recursive: true, force: true })
      await rm(dest, { recursive: true, force: true })
    }
  })
})
