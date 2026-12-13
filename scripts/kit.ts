// The episode kit: the repetitive steps of one video, run on studio/episode-N/ (no server, no database).
// Claude does the creative work; see .claude/skills/make-video/SKILL.md and src/kit.ts for the folder layout.
//
//   npm run kit -- new                 make studio/episode-N/ (next free number)
//   npm run kit -- check N             check script.json (length, stock phrases, repetition, originality, sources)
//   npm run kit -- voice N             narrate with the engine's default voice -> audio/ (narration, short, srt, voice.json)
//   npm run kit -- voiceover N         (recording instead) write VOICEOVER.md: one numbered block per file to record
//   npm run kit -- voice N --recorded  (recording instead) join the user's recordings in voice/, -14 LUFS, word timings
//   npm run kit -- pilot-voice N 1,2,7 (before the full voice) the pilot's sections from voice/ -> film/pilot/audio/
//   npm run kit -- film-check <video> [--every 2] [--vertical]   still/black/loudness/format checks, near-still stretches to look at, a contact sheet
//   npm run kit -- finish N            QC the finished media and build output/episode-N-<slug>/ with UPLOAD.md
//   npm run kit -- upload N            upload to YouTube as PRIVATE. Only the user runs this.
//   nightly Shorts (docs/nightly-shorts.md):
//   npm run kit -- timing N            (night) film/short/timing.json from the guide voice's word timings
//   npm run kit -- merge N             (morning) narrator takes -> pick -> place on timing.json -> mix, mux, check, finish
//   npm run kit -- morning             (morning) import every new night folder from NIGHT_INBOX, then merge each
import { filmCheck } from "../src/film-check.js"
import { buildPilotVoice, buildVoice, checkEpisode, finishEpisode, KitError, mergeNarrator, morning, newEpisode, uploadEpisode, writeTiming, writeVoiceover } from "../src/kit.js"

const args = process.argv.slice(2)
const recorded = args.includes("--recorded")
const everyAt = args.indexOf("--every")
const every = everyAt >= 0 ? Number(args[everyAt + 1]) : undefined
const [cmd, arg] = args.filter((a, i) => !a.startsWith("--") && !(everyAt >= 0 && i === everyAt + 1))
const id = Number(arg)
const needId = () => {
  if (!Number.isInteger(id) || id < 1) throw new KitError(`usage: npm run kit -- ${cmd} <episode number>`)
}

try {
  switch (cmd) {
    case "new": {
      const ep = await newEpisode()
      console.log(`episode ${ep.id}: ${ep.dir}`)
      break
    }
    case "check": {
      needId()
      const { doc, problems } = await checkEpisode(id)
      console.log(`${doc.beats.length} sections, ${doc.wordCount} words, about ${doc.estimatedDurationSec}s; Short ${doc.shortScript.narration.split(/\s+/).length} words`)
      if (problems.length) {
        console.log("FAIL:")
        for (const p of problems) console.log(`- ${p}`)
        process.exitCode = 1
      } else console.log("OK")
      break
    }
    case "voiceover": {
      needId()
      const v = await writeVoiceover(id)
      console.log(`sheet: ${v.sheet}\nsave ${v.files.length} files into: ${v.voiceDir}\n  ${v.files.join(", ")}`)
      break
    }
    case "voice": {
      needId()
      const v = await buildVoice(id, recorded ? { kind: "recorded" } : { kind: "engine" }, console.log)
      console.log(`audio ready in ${v.dir}: ${v.files.join(", ")}`)
      console.log(`${recorded ? "your recordings" : `engine voice (${v.manifest.voice})`}: main ${v.manifest.mainDurationSec}s, Short ${v.manifest.shortDurationSec}s, ${v.manifest.beatTimings?.length ?? 0} sections timed`)
      break
    }
    case "finish": {
      needId()
      const r = await finishEpisode(id)
      console.log(`folder: ${r.folder}`)
      for (const c of r.qc.checks) console.log(`${c.passed ? "ok  " : "FAIL"} ${c.name}: ${c.detail}`)
      console.log(r.qc.passed ? "QC passed. Watch it, then upload with: npm run kit -- upload " + id : "QC FAILED: fix the items above, then run finish again.")
      if (!r.qc.passed) process.exitCode = 1
      break
    }
    case "timing": {
      needId()
      console.log(`timing written: ${await writeTiming(id)}`)
      break
    }
    case "merge": {
      needId()
      const r = await mergeNarrator(id, console.log)
      for (const p of r.placements) console.log(`  ${p.at.toFixed(2)}s  ${p.text}${p.at - p.wanted > 0.15 ? `  (late: wanted ${p.wanted.toFixed(2)}s)` : ""}`)
      console.log(r.finish.qc.passed ? `ready: ${r.finish.folder}` : "QC FAILED: see above")
      if (!r.finish.qc.passed) process.exitCode = 1
      break
    }
    case "morning": {
      const r = await morning(console.log)
      console.log(`ready to watch and upload: ${r.ready.length ? r.ready.map((n) => `episode ${n}`).join(", ") : "none"}`)
      for (const s of r.stuck) console.log(`stuck at night: ${s}`)
      for (const f of r.failed) console.log(`failed this morning: ${f}`)
      if (r.failed.length) process.exitCode = 1
      break
    }
    case "pilot-voice": {
      needId()
      const list = args.filter((a) => !a.startsWith("--"))[2] ?? ""
      const v = await buildPilotVoice(id, list.split(",").filter(Boolean).map(Number), console.log)
      console.log(`pilot narration ${v.manifest.mainDurationSec}s, ${v.manifest.mainWords?.length ?? 0} words timed -> ${v.dir}`)
      break
    }
    case "film-check": {
      if (!arg) throw new KitError("usage: npm run kit -- film-check <video file> [--every 2] [--vertical]")
      const c = await filmCheck(arg, { every, vertical: args.includes("--vertical") })
      console.log(`${c.width}x${c.height} ${c.fps} fps, ${c.durationSec}s, ${c.videoCodec}/${c.audioCodec}, ${c.loudnessLufs ?? "?"} LUFS, peak ${c.truePeakDb ?? "?"} dBFS`)
      console.log(`contact sheet: ${c.sheet}`)
      // Not failures: each one is looked at, then fixed or justified (a held picture under grain looks like this).
      for (const s of c.lowMotion) console.log(`LOOK: almost nothing moves ${s.start.toFixed(1)}-${s.end.toFixed(1)}s`)
      if (c.problems.length) {
        console.log("FAIL:")
        for (const p of c.problems) console.log(`- ${p}`)
        process.exitCode = 1
      } else console.log("OK")
      break
    }
    case "upload": {
      needId()
      let last = ""
      const rec = await uploadEpisode(id, (p) => {
        if (p.message !== last) console.log(`${String(p.percent).padStart(3)}%  ${p.message}`)
        last = p.message
      })
      if (rec.video) console.log(`video (private): ${rec.video.url}`)
      if (rec.short) console.log(`Short (private): ${rec.short.url}`)
      if (rec.thumbnail && "error" in rec.thumbnail) console.log(`thumbnail not set: ${rec.thumbnail.error}`)
      if (rec.captions && "error" in rec.captions) console.log(`captions not added: ${rec.captions.error}`)
      break
    }
    default:
      console.log("usage: npm run kit -- <new | check N | voice N [--recorded] | voiceover N | pilot-voice N 1,2 | film-check <video> | finish N | upload N>")
      if (cmd) process.exitCode = 2
  }
} catch (err) {
  console.error(`ERROR: ${err instanceof Error ? err.message : String(err)}`)
  process.exitCode = 1
}
