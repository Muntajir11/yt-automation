import { describe, test } from "node:test"
import assert from "node:assert/strict"
import {
  alignBeatStarts,
  buildDirectedBeats,
  buildImagePrompts,
  composeImagePrompt,
  DEFAULT_ILLUSTRATION_STYLE,
  splitSectionDeterministic,
  type RawDirectedBeat,
} from "../src/modules/director/index.js"
import type { ScriptDoc } from "../src/modules/script/index.js"
import type { VoiceManifest, WordTiming } from "../src/modules/voice/index.js"

function wordsFor(text: string, start: number, perWord = 0.36): WordTiming[] {
  return text.split(/\s+/).map((w, i) => ({ text: w, startSec: Number((start + i * perWord).toFixed(3)), endSec: Number((start + (i + 1) * perWord).toFixed(3)) }))
}

const S1 = "Sit still for three hours and your legs quietly start to fail. Not because of your heart. Because your calf is a second pump."
const S2 = "Every tiny fidget squeezes the veins. One way valves snap shut, and blood climbs back toward your chest. Stop moving and the pump just stops."

function fixture(): { script: ScriptDoc; voice: VoiceManifest } {
  const w1 = wordsFor(S1, 0)
  const end1 = w1.at(-1)!.endSec
  const w2 = wordsFor(S2, end1 + 0.3)
  const end2 = w2.at(-1)!.endSec
  const script = {
    title: "Why sitting hurts",
    beats: [
      { id: 1, heading: "Hook", narration: S1, visualCue: "", estimatedSec: 8 },
      { id: 2, heading: "Pump", narration: S2, visualCue: "", estimatedSec: 8 },
    ],
  } as unknown as ScriptDoc
  const voice = {
    mainDurationSec: end2 + 0.5,
    mainWords: [...w1, ...w2],
    beatTimings: [
      { id: 1, startSec: 0, speechEndSec: end1, endSec: end1 + 0.3 },
      { id: 2, startSec: end1 + 0.3, speechEndSec: end2, endSec: end2 },
    ],
  } as unknown as VoiceManifest
  return { script, voice }
}

describe("director", () => {
  test("deterministic splitter makes beat-sized pieces that rebuild the text", () => {
    const pieces = splitSectionDeterministic(S1)
    assert.ok(pieces.length >= 2)
    for (const p of pieces) assert.ok(p.split(/\s+/).length <= 16, p)
    assert.equal(pieces.join(" ").replace(/\s+/g, " "), S1)
  })

  test("beat starts follow word share and stay increasing", () => {
    const words = wordsFor("one two three four five six seven eight nine ten", 10)
    const starts = alignBeatStarts(["one two three four five", "six seven eight nine ten"], words, 10, 13.6)
    assert.equal(starts[0], 10)
    assert.ok(starts[1]! > 11.5 && starts[1]! < 12.5)
  })

  test("fallback plan covers the whole audio with contiguous timed beats", () => {
    const { script, voice } = fixture()
    const { beats, usedFallback } = buildDirectedBeats({ script, voice })
    assert.equal(usedFallback, true)
    assert.ok(beats.length >= 4)
    assert.equal(beats[0]!.startSec, 0)
    assert.equal(beats.at(-1)!.endSec, Number(voice.mainDurationSec.toFixed(3)))
    for (let i = 1; i < beats.length; i++) assert.equal(beats[i]!.startSec, beats[i - 1]!.endSec)
    assert.ok(beats.every((b) => b.endSec - b.startSec >= 1))
    assert.ok(beats.some((b) => b.sceneKind === "illustration") && beats.some((b) => b.sceneKind === "statement"))
  })

  test("model beats are used when their text matches the narration; heavy cards on short beats become statements", () => {
    const { script, voice } = fixture()
    const raw: RawDirectedBeat[] = [
      { section: 1, text: "Sit still for three hours and your legs quietly start to fail.", visual: { kind: "illustration", illustration: { prompt: "A tired person at a desk" } } },
      { section: 1, text: "Not because of your heart.", visual: { kind: "flow", flow: { steps: [{ label: "Squeeze" }, { label: "Valves" }] } } },
      { section: 1, text: "Because your calf is a second pump.", visual: { kind: "statement", statement: { text: "A second pump", emphasis: ["pump"] } } },
      { section: 2, text: "Every tiny fidget squeezes the veins. One way valves snap shut, and blood climbs back toward your chest.", visual: { kind: "stat", stat: { value: "4x", label: "per second" } } },
      { section: 2, text: "Stop moving and the pump just stops.", visual: { kind: "statement", statement: { text: "The pump just stops", emphasis: ["stops"] } } },
    ]
    const { beats, usedFallback } = buildDirectedBeats({ script, voice, raw })
    assert.equal(usedFallback, false)
    assert.equal(beats.length, 5)
    // The opener is always forced into a hook card.
    assert.equal(beats[0]!.sceneKind, "hook")
    // 'flow' only has about 1.8 s on screen, so it must degrade to a readable statement.
    assert.equal(beats[1]!.sceneKind, "statement")
    assert.equal(beats[3]!.sceneKind, "stat")
    assert.equal(beats[4]!.statement?.text, "The pump just stops")
  })

  test("a section whose model text does not match falls back, others keep the model plan", () => {
    const { script, voice } = fixture()
    const raw: RawDirectedBeat[] = [{ section: 1, text: "totally unrelated words", visual: { kind: "statement", statement: { text: "x" } } }]
    const { usedFallback, beats } = buildDirectedBeats({ script, voice, raw })
    assert.equal(usedFallback, true)
    assert.ok(beats.length >= 4)
  })

  test("illustrations are capped and a card kind never repeats three times in a row", () => {
    const { script, voice } = fixture()
    const capped = buildDirectedBeats({ script, voice, maxIllustrations: 1 }).beats
    assert.ok(capped.filter((b) => b.sceneKind === "illustration").length <= 1)

    const stat = (text: string, section: number): RawDirectedBeat => ({ section, text, visual: { kind: "stat", stat: { value: "9", label: "x" } } })
    const raw: RawDirectedBeat[] = [
      stat("Sit still for three hours and your legs quietly start to fail.", 1),
      stat("Not because of your heart. Because your calf is a second pump.", 1),
      stat("Every tiny fidget squeezes the veins. One way valves snap shut, and blood climbs back toward your chest.", 2),
      stat("Stop moving and the pump just stops.", 2),
    ]
    const { beats } = buildDirectedBeats({ script, voice, raw })
    assert.equal(beats[2]!.sceneKind, "statement")
    for (let i = 2; i < beats.length; i++) {
      assert.ok(!(beats[i]!.sceneKind === "stat" && beats[i - 1]!.sceneKind === "stat" && beats[i - 2]!.sceneKind === "stat"))
    }
  })

  test("image prompts combine style, cast and scene and use zero-padded file names", () => {
    const { script, voice } = fixture()
    const { beats } = buildDirectedBeats({ script, voice })
    const prompts = buildImagePrompts(beats, DEFAULT_ILLUSTRATION_STYLE, ["the narrator: a round-headed person in a green sweater"])
    assert.ok(prompts.length >= 1)
    assert.match(prompts[0]!.file, /^beat-\d\d\.png$/)
    assert.match(prompts[0]!.prompt, /hand-inked editorial illustration/i)
    assert.match(prompts[0]!.prompt, /green sweater/)
    assert.match(composeImagePrompt("S.", [], "a cat"), /^S\. Scene: a cat$/)
  })
})
