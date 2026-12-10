// Dev tool: renders a ~20 s paper-look clip end to end (real Kokoro voice, director timing, template scenes, Remotion).
// Usage: node --import tsx scripts/preview-episode.ts   -> ./data/preview-episode/clip.mp4
import { mkdir, mkdtemp, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { buildAssetCatalogModuleTs, fetchIconifyIcons } from "../src/modules/assets/index.js"
import { buildTemplateSceneCode } from "../src/modules/animate/templates.js"
import { validateSceneCode, type GeneratedScene } from "../src/modules/animate/index.js"
import { buildDirectedBeats, type RawDirectedBeat } from "../src/modules/director/index.js"
import { createRemotionProvider } from "../src/modules/video/remotion.js"
import { ensureProceduralSfx } from "../src/modules/voice/index.js"
import { alignOriginalWords, concatWavBuffers, createKokoroLocalProvider, normalizeForSpeech, wavDurationSec, type VoiceManifest, type WordTiming } from "../src/modules/voice/index.js"
import type { ScriptDoc } from "../src/modules/script/index.js"

const SECTIONS = [
  "Sit still for three hours, and your legs quietly start to fail. Not because of your heart. Because your calf is a second pump.",
  "Every tiny fidget squeezes the veins. One way valves snap shut, and blood climbs back toward your chest. Stop moving, and the pump just stops.",
]
const RAW: RawDirectedBeat[] = [
  { section: 1, text: "Sit still for three hours, and your legs quietly start to fail.", visual: { kind: "hook", statement: { text: "Sit still for three hours and your legs start to fail.", emphasis: ["three", "hours", "fail"] } } },
  { section: 1, text: "Not because of your heart.", visual: { kind: "statement", statement: { text: "Not your heart.", emphasis: ["heart"], icon: "lucide:heart" } } },
  { section: 1, text: "Because your calf is a second pump.", visual: { kind: "stat", stat: { value: "2nd", label: "pump in your body" } } },
  { section: 2, text: "Every tiny fidget squeezes the veins. One way valves snap shut, and blood climbs back toward your chest.", visual: { kind: "flow", flow: { title: "How the calf pump works", steps: [{ label: "Squeeze", icon: "lucide:hand" }, { label: "Valves shut", icon: "lucide:lock" }, { label: "Blood climbs", icon: "lucide:arrow-up" }, { label: "Chest", icon: "lucide:heart" }] } } },
  { section: 2, text: "Stop moving, and the pump just stops.", visual: { kind: "split", split: { left: { title: "Still leg", note: "pump idle", verdict: "no" }, right: { title: "Fidgeting leg", note: "pump working", verdict: "yes" } } } },
]

const out = "./data/preview-episode"
await mkdir(out, { recursive: true })
const kokoro = createKokoroLocalProvider()
const silent = (sec: number): Buffer => {
  const rate = 24000
  const n = Math.round(sec * rate) * 2
  const b = Buffer.alloc(44 + n)
  b.write("RIFF", 0); b.writeUInt32LE(36 + n, 4); b.write("WAVE", 8); b.write("fmt ", 12); b.writeUInt32LE(16, 16)
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34)
  b.write("data", 36); b.writeUInt32LE(n, 40)
  return b
}
const parts: Buffer[] = []
const words: WordTiming[] = []
const beatTimings: VoiceManifest["beatTimings"] = []
let cursor = 0
for (let i = 0; i < SECTIONS.length; i++) {
  const r = await kokoro.synthesize({ text: normalizeForSpeech(SECTIONS[i]!), voice: "af_heart", speed: 1.0 })
  const dur = wavDurationSec(r.audio) ?? r.durationSec
  words.push(...alignOriginalWords(SECTIONS[i]!, r.words?.map((w) => ({ ...w, startSec: w.startSec + cursor, endSec: w.endSec + cursor })), cursor, cursor + dur))
  beatTimings.push({ id: i + 1, startSec: cursor, speechEndSec: cursor + dur, endSec: cursor + dur + (i < SECTIONS.length - 1 ? 0.3 : 0) })
  parts.push(r.audio)
  cursor += dur
  if (i < SECTIONS.length - 1) { parts.push(silent(0.3)); cursor += 0.3 }
}
const audio = concatWavBuffers(parts)
await writeFile(join(out, "voice.wav"), audio)
const script = { title: "preview", beats: SECTIONS.map((n, i) => ({ id: i + 1, heading: `S${i + 1}`, narration: n, visualCue: "", estimatedSec: 8 })) } as unknown as ScriptDoc
const voice = { mainDurationSec: cursor, mainWords: words, beatTimings } as unknown as VoiceManifest
const { beats } = buildDirectedBeats({ script, voice, raw: RAW })
console.log("beats:", beats.map((b) => `${b.sceneKind}@${b.startSec.toFixed(1)}-${b.endSec.toFixed(1)}`).join(" "))

const icons = await fetchIconifyIcons(["lucide:hand", "lucide:lock", "lucide:arrow-up", "lucide:heart"])
const catalog = buildAssetCatalogModuleTs({ models: [], icons, photos: [] })
const scenes: GeneratedScene[] = beats.map((b, i) => {
  const code = buildTemplateSceneCode(b, { index: i, total: beats.length, photoKeys: new Set(), modelKeys: new Set(), iconKeys: new Set(Object.keys(icons)), look: "paper" })
  const err = validateSceneCode(code)
  if (err) throw new Error(`scene ${i + 1}: ${err}`)
  return { id: b.id, sceneKind: b.sceneKind, foley: b.sceneKind === "illustration" ? undefined : "click", heading: b.heading, narration: b.narration, startSec: b.startSec, endSec: b.endSec, durationSec: b.endSec - b.startSec, code }
})
const work = await mkdtemp(join(tmpdir(), "yf-clip-"))
const sfxPaths = await ensureProceduralSfx(join(work, "sfx"))
await writeFile(join(work, "narration.wav"), audio) // the asset server only serves files under workDir
const t0 = Date.now()
await createRemotionProvider().renderSlideshow({
  episodeId: 3, title: "preview", slides: [], generatedScenes: scenes, extraSceneFiles: { "asset-catalog.ts": catalog }, look: "paper",
  beatTimings: beatTimings!.map((b) => ({ id: b.id, startSec: b.startSec, speechEndSec: b.speechEndSec, endSec: b.endSec })),
  sfxPaths, audioPath: join(work, "narration.wav"), words, durationSec: cursor, outputPath: join(out, "clip.mp4"), workDir: work, width: 1920, height: 1080,
})
console.log(`rendered ${cursor.toFixed(1)}s clip in ${Math.round((Date.now() - t0) / 1000)}s -> ${join(out, "clip.mp4")}`)
process.exit(0)
