// Dev tool: checks character/style consistency of the Cloudflare image setup before a real episode.
// It makes a style/character anchor, then 4 different scenes that reuse it, and a contact sheet.
// Needs CLOUDFLARE_ACCOUNT_ID_IMAGE and CLOUDFLARE_API_TOKEN_IMAGE in .env.   Usage: node --env-file=.env --import tsx scripts/illustration-test.ts
import { execFile } from "node:child_process"
import { mkdir, writeFile } from "node:fs/promises"
import { promisify } from "node:util"
import { DEFAULT_ILLUSTRATION_STYLE } from "../src/modules/director/index.js"
import { anchorPrompt, createCloudflareProvider, episodeSeed, referencedScenePrompt } from "../src/modules/illustrate/index.js"

const run = promisify(execFile)
const cast = [
  "Mina: round bald head, tiny dot eyes, round black glasses, navy sweater, grey trousers",
  "Theo: round head with short black hair, tiny dot eyes, mustard yellow jacket, brown trousers",
]
const scenes = [
  "Mina and Theo stand in a server room full of tall humming racks, Mina pointing at a blinking light, wide shot.",
  "Theo sits at a desk covered in papers and a coffee cup, looking worried, Mina leans over his shoulder, medium shot.",
  "A judge's wooden gavel hits a desk, a map of Belgium glows beside it, no characters, close-up.",
  "Mina walks alone along a long road that splits into two paths at a signpost, wide shot.",
]
const cf = createCloudflareProvider()
if (!cf.available()) {
  console.log("Set CLOUDFLARE_ACCOUNT_ID_IMAGE and CLOUDFLARE_API_TOKEN_IMAGE in .env first.")
  process.exit(1)
}
const out = "./data/illustration-test"
await mkdir(out, { recursive: true })
const seed = episodeSeed(1)
console.log("model:", process.env.CLOUDFLARE_IMAGE_MODEL || "@cf/black-forest-labs/flux-2-klein-4b (default)")
const t0 = Date.now()
const anchor = await cf.generate({ prompt: anchorPrompt(DEFAULT_ILLUSTRATION_STYLE, cast), seed })
await writeFile(`${out}/0-anchor.jpg`, anchor.data)
console.log("anchor ok", Math.round((Date.now() - t0) / 1000) + "s")
let last = anchor
for (let i = 0; i < scenes.length; i++) {
  const r = await cf.generate({ prompt: referencedScenePrompt(DEFAULT_ILLUSTRATION_STYLE, cast, scenes[i]!), referenceImages: [anchor, last], seed: seed + i + 1 })
  await writeFile(`${out}/${i + 1}.jpg`, r.data)
  last = r
  console.log("scene", i + 1, "ok", Math.round((Date.now() - t0) / 1000) + "s")
}
await run("ffmpeg", ["-y", "-v", "error", "-i", `${out}/0-anchor.jpg`, "-i", `${out}/1.jpg`, "-i", `${out}/2.jpg`, "-i", `${out}/3.jpg`, "-i", `${out}/4.jpg`,
  "-filter_complex", "[0]scale=640:360[a];[1]scale=640:360[b];[2]scale=640:360[c];[3]scale=640:360[d];[4]scale=640:360[e];[a][b][c][d][e]xstack=inputs=5:layout=0_0|640_0|1280_0|0_360|640_360:fill=white", "-frames:v", "1", `${out}/sheet.jpg`])
console.log("done ->", out + "/sheet.jpg")
