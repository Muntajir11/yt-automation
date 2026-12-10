// The episode kit: the repetitive steps of one video, run on studio/episode-N/ (no server, no database).
// Claude does the creative work; see .claude/skills/make-video/SKILL.md and src/kit.ts for the folder layout.
//
//   npm run kit -- new                 make studio/episode-N/ (next free number)
//   npm run kit -- check N             check script.json (length, stock phrases, repetition, originality, sources)
//   npm run kit -- voiceover N         write VOICEOVER.md: one numbered block per file for the user to record
//   npm run kit -- voice N             join the recordings, -14 LUFS, word timings -> audio/ (narration, short, srt, voice.json)
//   npm run kit -- finish N            QC the finished media and build output/episode-N-<slug>/ with UPLOAD.md
//   npm run kit -- upload N            upload to YouTube as PRIVATE. Only the user runs this.
import { buildVoice, checkEpisode, finishEpisode, KitError, newEpisode, uploadEpisode, writeVoiceover } from "../src/kit.js"

const [cmd, arg] = process.argv.slice(2)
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
      const v = await buildVoice(id, console.log)
      console.log(`audio ready in ${v.dir}: ${v.files.join(", ")}`)
      console.log(`main ${v.manifest.mainDurationSec}s, Short ${v.manifest.shortDurationSec}s, ${v.manifest.beatTimings?.length ?? 0} sections timed`)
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
      console.log("usage: npm run kit -- <new | check N | voiceover N | voice N | finish N | upload N>")
      if (cmd) process.exitCode = 2
  }
} catch (err) {
  console.error(`ERROR: ${err instanceof Error ? err.message : String(err)}`)
  process.exitCode = 1
}
