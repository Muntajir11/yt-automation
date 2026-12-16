// Voices a documentary film line by line with ElevenLabs (each beat of script.json is one line, read in the voice of
// its "speaker" from script.json "voices", else ELEVENLABS_VOICE_ID, with its "delivery" as the v3 audio tag and
// "pauseAfter" seconds of silence after it), then writes everything the film and the kit need:
//   studio/episode-N/film/<out>/audio/  take-<hash>.mp3/.json (cached), narration.wav (-14 LUFS), voice.json
//   studio/episode-N/film/<out>/voice.js            the timing module the film page imports
//   studio/episode-N/audio/voice.json + narration.srt   what `kit finish` reads        (full film only)
//   studio/episode-N/TRANSCRIPT.txt                  the whole narration to read       (full film only)
// A take is keyed by voice + delivery + text: re-running only voices lines that changed, so credits are spent once.
// Run from the repo root:
//   node --env-file=.env --import tsx .claude/skills/make-video/doc-film/tools/voice-lines.ts 27          (full film)
//   node --env-file=.env --import tsx .claude/skills/make-video/doc-film/tools/voice-lines.ts 27 --pilot  (beats with "pilot": true)
//   node --env-file=.env --import tsx .claude/skills/make-video/doc-film/tools/voice-lines.ts studio/episode-27/shorts/short-1
//     (a Short: its own script.json in that folder; audio/ and voice.js are written there; copy the film's cached
//     take-*.mp3/.json into its audio/ first and reused lines cost nothing)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { execFileSync } from "node:child_process"
import { join, resolve } from "node:path"
import { createHash } from "node:crypto"
import { buildSrtFromWords, createElevenLabsProvider, normalizeForSpeech } from "../../../../../src/modules/voice/index.js"
import { transcriptText } from "../../../../../src/kit.js"

const arg = process.argv[2] ?? ""
const SHORT = arg !== "" && !/^\d+$/.test(arg)   // a folder path: a Short with its own script.json
if (!arg) throw new Error("usage: voice-lines.ts <episode number | short folder> [--pilot]")
const PILOT = process.argv.includes("--pilot")
const EP = SHORT ? resolve(arg) : resolve("studio", `episode-${arg}`)
const FILM = SHORT ? EP : join(EP, "film", PILOT ? "pilot" : "full")
const OUT = join(FILM, "audio")
mkdirSync(OUT, { recursive: true })
const script = JSON.parse(readFileSync(join(EP, "script.json"), "utf8"))
// "say": optional text sent to the voice instead of "narration" (a phonetic spelling); captions keep "narration"
type Beat = { heading: string; narration: string; say?: string; speaker?: string; delivery?: string; pauseAfter?: number; pilot?: boolean; id?: string }
const lines: Beat[] = PILOT ? script.beats.filter((b: Beat) => b.pilot) : script.beats
const tts = createElevenLabsProvider()
const ff = process.env.FFMPEG_BIN || "ffmpeg"
const probe = process.env.FFPROBE_BIN || "ffprobe"

type Word = { text: string; startSec: number; endSec: number }
const out: { n: number; speaker: string; text: string; startSec: number; endSec: number; words: Word[] }[] = []
let cursor = 0.15 // a breath before the first line
const parts: string[] = []
for (const [i, b] of lines.entries()) {
  const voice = (b.speaker && script.voices?.[b.speaker]) || process.env.ELEVENLABS_VOICE_ID
  const spoken = b.say ?? b.narration
  const key = createHash("sha1").update(`${voice}|${b.delivery ?? ""}|${spoken}`).digest("hex").slice(0, 12)
  const mp3 = join(OUT, `take-${key}.mp3`)
  const wj = mp3.replace(".mp3", ".json")
  if (!existsSync(mp3)) {
    if (!voice) throw new Error(`no voice for line ${i + 1}: set ELEVENLABS_VOICE_ID or script.json voices`)
    const r = await tts.synthesize({ text: normalizeForSpeech(spoken), voice, delivery: b.delivery })
    writeFileSync(mp3, r.audio)
    writeFileSync(wj, JSON.stringify(r.words))
    console.log(`voiced line ${i + 1}: ${b.narration.length} chars`)
  }
  const words: Word[] = JSON.parse(readFileSync(wj, "utf8"))
  const dur = Number(execFileSync(probe, ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp3]).toString().trim())
  const at = (t: number) => +(cursor + t).toFixed(3)
  out.push({ n: i + 1, speaker: b.speaker ?? "NARRATOR", text: b.narration, startSec: at(0), endSec: at(dur), words: words.map((w) => ({ text: w.text, startSec: at(w.startSec), endSec: at(w.endSec) })) })
  parts.push(mp3)
  cursor += dur + (b.pauseAfter ?? 0.2)
}
const durationSec = +(cursor + 0.6).toFixed(2)

// one clock: each line delayed to its start, mixed, mastered to -14 LUFS
const inputs = parts.flatMap((p) => ["-i", p])
const delays = out.map((l, i) => `[${i}:a]aresample=48000,adelay=${Math.round(l.startSec * 1000)}:all=1[a${i}]`).join(";")
const mix = out.map((_, i) => `[a${i}]`).join("") + `amix=inputs=${out.length}:normalize=0,apad=whole_dur=${durationSec},loudnorm=I=-14:TP=-1.5:LRA=11[o]`
execFileSync(ff, ["-y", "-v", "error", ...inputs, "-filter_complex", `${delays};${mix}`, "-map", "[o]", "-ar", "48000", "-ac", "2", join(OUT, "narration.wav")])
const voiceJson = JSON.stringify({ durationSec, lines: out }, null, 2)
writeFileSync(join(OUT, "voice.json"), voiceJson)
writeFileSync(join(FILM, "voice.js"), `export const VOICE = ${voiceJson};\n`)

if (!PILOT && !SHORT) {
  const mainWords = out.flatMap((l) => l.words)
  const beatTimings = out.map((l, i) => ({ id: lines[i].id ?? `b${i + 1}`, startSec: l.startSec, speechEndSec: l.endSec, endSec: i + 1 < out.length ? out[i + 1].startSec : durationSec }))
  const sections = lines.map((b, i) => ({ heading: b.heading, narration: b.narration, ...beatTimings[i] }))
  mkdirSync(join(EP, "audio"), { recursive: true })
  writeFileSync(join(EP, "audio", "voice.json"), JSON.stringify({ mainDurationSec: durationSec, shortDurationSec: 0, voice: "elevenlabs", mainWords, shortWords: [], beatTimings, source: "engine", sections }, null, 2))
  writeFileSync(join(EP, "audio", "narration.srt"), buildSrtFromWords(mainWords, 7))
  writeFileSync(join(EP, "TRANSCRIPT.txt"), transcriptText(script.title, sections))
}
console.log(`${SHORT ? "short" : PILOT ? "pilot" : "film"} voice: ${out.length} lines, ${durationSec} s -> ${FILM}`)
