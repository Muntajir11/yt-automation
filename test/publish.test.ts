import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { validateSceneCode } from "../src/modules/animate/index.js"
import { textSimilarity, mostSimilar } from "../src/modules/history/index.js"
import { assembleDescription, buildChapters, fitTags, fmtTime, renderUploadSheet, type YouTubeMeta } from "../src/modules/publish/index.js"
import { matchShortIllustrations } from "../src/modules/shorts/index.js"
import { fallbackThumbnailConcepts, parseThumbnailConcepts, thumbnailSceneCode } from "../src/modules/thumbnail/index.js"

describe("youtube metadata", () => {
  test("chapters start at 0:00, skip sections shorter than 10 s, and need at least three", () => {
    const ch = buildChapters([{ title: "Hook", start: 0.4 }, { title: "Tiny", start: 6 }, { title: "Why", start: 31 }, { title: "Twist", start: 74 }, { title: "End", start: 150 }], 165)
    assert.deepEqual(ch.map((c) => c.time), ["0:00", "0:31", "1:14", "2:30"])
    assert.deepEqual(buildChapters([{ title: "a", start: 0 }, { title: "b", start: 40 }], 60), [])
    // a scene split into dialogue sections (same heading) stays one chapter
    const scene = buildChapters([{ title: "Hook", start: 0 }, { title: "The lab", start: 30 }, { title: "The lab", start: 45 }, { title: "The lab", start: 60 }, { title: "Reveal", start: 90 }], 140)
    assert.deepEqual(scene.map((c) => c.title), ["Hook", "The lab", "Reveal"])
    assert.equal(fmtTime(3725), "1:02:05")
  })

  test("tags are cleaned, unique and stay under the length limit", () => {
    const tags = fitTags(["Generic Drugs", "generic drugs", "#pharma", "a,b", ...Array.from({ length: 80 }, (_, i) => `long tag number ${i}`)])
    assert.equal(tags[0], "generic drugs")
    assert.equal(tags.filter((t) => t === "generic drugs").length, 1)
    assert.ok(tags.includes("pharma"))
    assert.ok(tags.join(", ").length <= 500)
  })

  test("description carries opening, chapters, sources, disclosure and hashtags", () => {
    const d = assembleDescription({
      opening: "Who names a drug?",
      summary: "A short summary.",
      chapters: [{ start: 0, time: "0:00", title: "Hook" }, { start: 30, time: "0:30", title: "Rules" }, { start: 60, time: "1:00", title: "End" }],
      sources: [{ title: "WHO INN", url: "https://who.int/inn" }],
      credits: [],
      hashtags: ["#medicine", "#history", "#explained"],
    })
    assert.match(d, /^Who names a drug\?/)
    assert.match(d, /0:00 Hook\n0:30 Rules/)
    assert.match(d, /- WHO INN: https:\/\/who\.int\/inn/)
    assert.match(d, /synthetic voice/)
    assert.match(d, /#medicine #history #explained$/)
  })

  test("description uses the episode's own how-it-was-made line when given", () => {
    const base = { opening: "O", summary: "S", chapters: [], sources: [], credits: [], hashtags: [] }
    assert.match(assembleDescription(base), /AI-assisted artwork/)
    const d = assembleDescription({ ...base, madeWith: "How this video was made: animated in code." })
    assert.match(d, /animated in code\.$/)
    assert.doesNotMatch(d, /AI-assisted/)
  })

  test("upload sheet lists every field to copy", () => {
    const meta: YouTubeMeta = {
      titles: ["T1", "T2", "T3"], description: "DESC", tags: ["a", "b"], hashtags: ["#x"], chapters: [], categoryId: "27", categoryName: "Education",
      pinnedComment: "What would you name it?", madeForKids: false, language: "en", alteredOrSyntheticDisclosure: "No",
      short: { title: "Short T", description: "Short D #shorts", hashtags: ["#shorts"] },
    }
    const sheet = renderUploadSheet(meta, { thumbnails: [{ file: "thumbnail.jpg", text: "WHO?" }], shortDurationSec: 41, qcPassed: true })
    for (const needle of ["1. T1", "DESC", "a, b", "thumbnail.jpg", "Education", "What would you name it?", "Short T", "Short D #shorts", "Test & Compare"]) {
      assert.ok(sheet.includes(needle), needle)
    }
  })
})

describe("thumbnails", () => {
  test("concepts are parsed to at most 4 words with a valid mark; fallback never repeats the full title", () => {
    const c = parseThumbnailConcepts({ variants: [{ text: "Nobody checked the label at all", emphasis: ["Nobody"], mark: "circle", scene: "x" }, { text: "", mark: "x" }, { text: "$40 billion", mark: "weird" }] })
    assert.equal(c.length, 2)
    assert.equal(c[0]!.text, "Nobody checked the label")
    assert.equal(c[1]!.mark, "question")
    const fb = fallbackThumbnailConcepts({ title: "Who invents generic drug names", hook: "A committee of 40 people names every new drug." }, ["Mina: bald"])
    assert.equal(fb.length, 3)
    assert.ok(fb.every((x) => x.text.toLowerCase() !== "who invents generic drug names"))
  })

  test("thumbnail scene code passes the scene validator", () => {
    const code = thumbnailSceneCode({ text: "Nobody checked", emphasis: ["checked"], mark: "arrow", scene: "s" }, "thumb-0", "left")
    assert.equal(validateSceneCode(code), null)
    assert.equal(validateSceneCode(thumbnailSceneCode({ text: "Why?", emphasis: [], mark: "question", scene: "s" }, undefined, "right")), null)
  })
})

describe("shorts", () => {
  test("short beats reuse the best-matching episode illustration, each once while possible", () => {
    const map = matchShortIllustrations(
      [{ id: 2, narration: "the committee meets in Geneva", sceneKind: "illustration" }, { id: 3, narration: "a stamp of approval", sceneKind: "statement" }, { id: 4, narration: "pharmacists hate long names", sceneKind: "illustration" }],
      [{ id: 5, narration: "Pharmacists read long names all day" }, { id: 9, narration: "The committee meets twice a year in Geneva" }],
      { "beat-5": "/p/beat-05.jpg", "beat-9": "/p/beat-09.jpg" },
    )
    assert.deepEqual(map, { "beat-2": "/p/beat-09.jpg", "beat-4": "/p/beat-05.jpg" })
  })
})

describe("originality", () => {
  test("similar scripts score high, different stories score near zero", () => {
    const a = "In 1953 a committee in Geneva started naming every new medicine so doctors everywhere would use the same words."
    const b = "In 1953 a committee in Geneva started naming every new medicine so doctors everywhere could use the same words."
    const c = "A ship made of concrete floated across the Atlantic in 1918 and nobody expected it to survive the trip."
    assert.ok(textSimilarity(a, b) > 0.6)
    assert.ok(textSimilarity(a, c) < 0.05)
    assert.equal(mostSimilar(a, [{ folder: "f", title: "Old", narration: b }]).title, "Old")
  })
})

describe("sources", () => {
  test("only sources that a fact was taken from are listed", async () => {
    const { citedSources } = await import("../src/modules/publish/index.js")
    const s = citedSources({
      sources: [{ title: "A", url: "https://a", source: "wikipedia" }, { title: "States list", url: "https://b", source: "wikipedia" }],
      keyFacts: [{ fact: "x", sourceUrl: "https://a", sourceTitle: "A" }],
    })
    assert.deepEqual(s.map((x) => x.title), ["A"])
  })
})
