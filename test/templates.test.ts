import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { validateSceneCode, type AlignedBeat } from "../src/modules/animate/index.js"
import { buildTemplateSceneCode, proceduralKindFor, safeText } from "../src/modules/animate/templates.js"
import { photoKeyFor } from "../src/modules/assets/index.js"
import { findSlopPhrases, parseScriptDoc } from "../src/modules/script/index.js"
import type { TopicSpec } from "../src/modules/topics/index.js"

const base = (over: Partial<AlignedBeat>): AlignedBeat => ({
  id: 1,
  heading: "The Dam",
  narration: "It was 1936 when the dam opened.",
  visualCue: "x",
  startSec: 0,
  endSec: 7,
  ...over,
})

const ctx = (extra: Partial<Parameters<typeof buildTemplateSceneCode>[1]> = {}) => ({
  index: 2,
  total: 10,
  photoKeys: new Set<string>(),
  modelKeys: new Set<string>(),
  iconKeys: new Set<string>(["lucide:cpu"]),
  ...extra,
})

describe("template scenes", () => {
  const cases: [string, Partial<AlignedBeat>, Partial<Parameters<typeof buildTemplateSceneCode>[1]>][] = [
    ["photo", { sceneKind: "photo", photoQuery: "Hoover Dam aerial" }, { photoKeys: new Set([photoKeyFor("Hoover Dam aerial")]) }],
    ["stat", { sceneKind: "stat", stat: { value: "$375M", label: "Cost of the delay" } }, {}],
    ["stat-year", { sceneKind: "stat", stat: { value: "1936", label: "Year it opened" } }, {}],
    ["compare", { sceneKind: "compare", bars: [{ label: "A", value: 40, displayValue: "40 GW" }, { label: "B", value: 90, highlight: true }] }, {}],
    ["timeline", { sceneKind: "timeline", timeline: [{ time: "1931", label: "Start" }, { time: "1935", label: "Done" }, { time: "1936", label: "Open" }] }, {}],
    ["quote", { sceneKind: "quote", quote: { text: "We built it in five years.", attribution: "Chief engineer" } }, {}],
    ["chart", { sceneKind: "d3-telemetry", chart: { title: "Water level", unit: "m", threshold: 80, data: [{ label: "A", value: 10 }, { label: "B", value: 50 }, { label: "C", value: 90 }] } }, {}],
    ["chapter", { sceneKind: "chapter-card", act: "PART 1" }, {}],
    ["map", { sceneKind: "3d-map", mapCoords: { from: [-114.7377, 36.0161], fromLabel: "Hoover Dam" } }, {}],
    ["model", { sceneKind: "3d-model", model3dQuery: "cargo ship" }, {}],
    ["headline", { sceneKind: "headline", iconifyIcons: ["lucide:cpu"] }, {}],
    ["photo-without-download-falls-back", { sceneKind: "photo", photoQuery: "Nothing found" }, {}],
    ["no-kind", {}, {}],
  ]
  for (const [name, beat, c] of cases) {
    test(`${name} scene validates and renders`, () => {
      const code = buildTemplateSceneCode(base(beat), ctx(c))
      assert.equal(validateSceneCode(code), null)
      assert.match(code, /export default function Scene/)
    })
  }

  test("a photo beat without a downloaded photo becomes a headline card", () => {
    const code = buildTemplateSceneCode(base({ sceneKind: "photo", photoQuery: "Nothing found" }), ctx())
    assert.match(code, /HeadlineCard/)
    assert.doesNotMatch(code, /PhotoPlate/)
  })

  test("free text that looks like a forbidden API cannot break validation", () => {
    const code = buildTemplateSceneCode(
      base({ heading: "Why we fetch the document. Then window.open", sceneKind: "headline" }),
      ctx(),
    )
    assert.equal(validateSceneCode(code), null)
    assert.doesNotMatch(code, /document\./)
    assert.match(safeText("fetch"), /^f­etch$/)
  })

  test("procedural fallback shape follows the 3D query", () => {
    assert.equal(proceduralKindFor("cargo ship"), "ship")
    assert.equal(proceduralKindFor("data center"), "server")
    assert.equal(proceduralKindFor("mystery"), "mechanism")
  })
})

describe("paper-look cards", () => {
  const paperCases: [string, Partial<AlignedBeat>][] = [
    ["statement", { sceneKind: "statement", statement: { text: "Sit still for three hours and your legs fail.", emphasis: ["three", "fail"], icon: "lucide:cpu" } }],
    ["cta", { sceneKind: "cta", statement: { text: "Like and subscribe." } }],
    ["flow", { sceneKind: "flow", flow: { title: "Pump", steps: [{ label: "Squeeze" }, { label: "Valves shut", icon: "lucide:cpu" }, { label: "Blood climbs" }] } }],
    ["pie", { sceneKind: "pie", pie: { slices: [{ label: "A", value: 70 }, { label: "B", value: 30 }] } }],
    ["split", { sceneKind: "split", split: { left: { title: "Still", verdict: "no" }, right: { title: "Moving", note: "stayed open", verdict: "yes" } } }],
    ["list", { sceneKind: "list", list: { items: ["one", "two", "three"] } }],
    ["map", { sceneKind: "map", map: { highlight: ["Egypt"], pins: [{ label: "Cairo", lon: 31.2, lat: 30 }], route: { from: [31.2, 30], to: [12.5, 41.9], label: "far" } } }],
    ["stat", { sceneKind: "stat", stat: { value: "2.6%", label: "swelling" } }],
    ["compare", { sceneKind: "compare", bars: [{ label: "A", value: 2.6 }, { label: "B", value: 0.15, highlight: true }] }],
    ["timeline", { sceneKind: "timeline", timeline: [{ time: "1", label: "a" }, { time: "2", label: "b" }, { time: "3", label: "c" }] }],
    ["quote", { sceneKind: "quote", quote: { text: "A short quote.", attribution: "Someone" } }],
    ["headline", { sceneKind: "headline" }],
    ["no-kind", {}],
    ["illustration-without-image", { sceneKind: "illustration", illustration: { prompt: "a cat on a table", caption: "The cat" } }],
  ]
  for (const [name, beat] of paperCases) {
    test(`${name} paper scene validates and renders`, () => {
      const code = buildTemplateSceneCode(base(beat), ctx({ look: "paper" }))
      assert.equal(validateSceneCode(code), null)
      assert.match(code, /from '\.\/paper'/)
    })
  }

  test("illustration with a staged image uses the illustration plate", () => {
    const code = buildTemplateSceneCode(base({ id: 7, sceneKind: "illustration", illustration: { prompt: "p" } }), ctx({ look: "paper", photoKeys: new Set(["beat-7"]) }))
    assert.match(code, /IllustrationPlate/)
    assert.match(code, /imageKey=\{"beat-7"\}/)
    assert.equal(validateSceneCode(code), null)
  })
})

describe("script style rules", () => {
  test("slop phrase finder catches machine-sounding filler, including curly apostrophes", () => {
    assert.deepEqual(findSlopPhrases("Let’s dive into a game-changer."), ["let's dive", "game-changer"])
    assert.deepEqual(findSlopPhrases("It was 1936 when the dam opened."), [])
  })

  const topic = { structure: "case-study", visualStyle: "v", musicMood: "m" } as unknown as TopicSpec
  const research = { sources: [] } as never

  test("beats keep only the data their scene kind needs and degrade to headline when data is missing", () => {
    const doc = parseScriptDoc(
      {
        title: "T",
        description: "D",
        shortScript: { title: "s", narration: "short words here", visualCue: "v" },
        beats: [
          { sceneKind: "stat", heading: "A", narration: "one two three", visualCue: "v", stat: { value: "36 s", label: "Time" } },
          { sceneKind: "stat", heading: "B", narration: "four five six", visualCue: "v" },
          { sceneKind: "compare", heading: "C", narration: "seven eight nine", visualCue: "v", bars: [{ label: "x", value: 1 }] },
          { sceneKind: "photo", heading: "D", narration: "ten eleven twelve", visualCue: "v", photoQuery: "Hoover Dam" },
        ],
      },
      topic,
      research,
    )
    assert.equal(doc.beats[0]!.sceneKind, "stat")
    assert.deepEqual(doc.beats[0]!.stat, { value: "36 s", label: "Time" })
    assert.equal(doc.beats[1]!.sceneKind, "headline")
    assert.equal(doc.beats[2]!.sceneKind, "headline")
    assert.equal(doc.beats[3]!.photoQuery, "Hoover Dam")
  })
})
