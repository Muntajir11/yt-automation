// Dev tool: renders the same ~25 s explainer paragraph in several free voices into ./voice-samples/ so you can listen and pick.
// Usage: node --import tsx scripts/voice-samples.ts
import { mkdir, writeFile } from "node:fs/promises"
import { createEdgeTtsProvider, createKokoroLocalProvider } from "../src/modules/voice/index.js"

const TEXT =
  "Sit still for three hours, and your legs quietly start to fail. Not because of your heart. " +
  "Because your calf is a second pump, and it only works when you move. " +
  "Every tiny fidget squeezes the veins, one-way valves snap shut, and blood climbs back toward your chest. " +
  "Stop moving, and that pump just... stops."

const edge = createEdgeTtsProvider()
const kokoro = createKokoroLocalProvider()
const jobs: { name: string; run: () => Promise<{ audio: Buffer; contentType: string }> }[] = [
  ...[
    "en-US-AndrewMultilingualNeural",
    "en-US-BrianMultilingualNeural",
    "en-US-AvaMultilingualNeural",
    "en-US-EmmaMultilingualNeural",
    "en-US-AndrewNeural",
    "en-US-GuyNeural",
    "en-GB-RyanNeural",
    "en-US-ChristopherNeural",
  ].map((v) => ({ name: `edge_${v.replace("en-", "").replace("Neural", "")}`, run: () => edge.synthesize({ text: TEXT, voice: v }) })),
  ...["af_heart", "am_michael", "bf_emma", "bm_george"].map((v) => ({
    name: `kokoro_${v}`,
    run: () => kokoro.synthesize({ text: TEXT, voice: v, speed: 1.0 }),
  })),
]

await mkdir("voice-samples", { recursive: true })
for (const j of jobs) {
  try {
    const r = await j.run()
    const ext = r.contentType.includes("mpeg") ? "mp3" : "wav"
    await writeFile(`voice-samples/${j.name}.${ext}`, r.audio)
    console.log("ok", `${j.name}.${ext}`, Math.round(r.audio.length / 1024) + "KB")
  } catch (e) {
    console.log("FAILED", j.name, String(e).slice(0, 120))
  }
}
process.exit(0)
