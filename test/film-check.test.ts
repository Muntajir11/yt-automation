import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { judge, mergeSpans, parseLoudness, parseSpans } from "../src/film-check.js"

describe("film-check", () => {
  test("reads still and black stretches and the loudness summary from ffmpeg's log", () => {
    const log = [
      "[freezedetect @ 0x1] lavfi.freezedetect.freeze_start: 12.5",
      "[freezedetect @ 0x1] lavfi.freezedetect.freeze_duration: 2.1",
      "[freezedetect @ 0x1] lavfi.freezedetect.freeze_end: 14.6",
      "[freezedetect @ 0x1] lavfi.freezedetect.freeze_start: 27",
      "[blackdetect @ 0x2] black_start:0 black_end:0.3 black_duration:0.3",
      "[blackdetect @ 0x2] black_start:8.1 black_end:9.0 black_duration:0.9",
      "[Parsed_ebur128_2 @ 0x3] Summary:",
      "  Integrated loudness:", "    I:         -14.3 LUFS", "  True peak:", "    Peak:       -1.8 dBFS",
    ].join("\n")
    assert.deepEqual(parseSpans(log, "freeze"), [{ start: 12.5, end: 14.6 }, { start: 27, end: Number.POSITIVE_INFINITY }])
    assert.deepEqual(parseSpans(log, "black"), [{ start: 0, end: 0.3 }, { start: 8.1, end: 9 }])
    assert.deepEqual(parseLoudness(log), { lufs: -14.3, peak: -1.8 })
    assert.deepEqual(parseLoudness("no audio"), { lufs: null, peak: null })
  })

  test("flags stills, black frames, loudness and format, but allows the closing hold", () => {
    const ok = { durationSec: 30, width: 1920, height: 1080, fps: 30, videoCodec: "h264", audioCodec: "aac", freezes: [{ start: 26, end: Number.POSITIVE_INFINITY }], blacks: [{ start: 0, end: 0.3 }], loudnessLufs: -14.2, truePeakDb: -1.6 }
    assert.deepEqual(judge(ok), [])
    const bad = judge({ ...ok, width: 1280, audioCodec: "", freezes: [{ start: 5, end: 7.5 }], blacks: [{ start: 10, end: 11 }], loudnessLufs: -20, truePeakDb: 0.2 })
    assert.equal(bad.length, 6, bad.join("; "))
    assert.match(bad.join("; "), /still picture 5\.0-7\.5s/)
    assert.deepEqual(judge({ ...ok, width: 1080, height: 1920 }, { vertical: true }), [])
  })

  test("near-still stretches that touch are joined, and the closing hold is left out", () => {
    const spans = [{ start: 54.3, end: 56 }, { start: 56, end: 57.7 }, { start: 66, end: 68 }, { start: 595, end: 600 }]
    assert.deepEqual(mergeSpans(spans, 594), [{ start: 54.3, end: 57.7 }, { start: 66, end: 68 }])
  })
})
