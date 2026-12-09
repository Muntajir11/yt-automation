import { execFile } from "node:child_process"
import { createReadStream } from "node:fs"
import { mkdir, rm, writeFile } from "node:fs/promises"
import { createServer } from "node:http"
import type { AddressInfo } from "node:net"
import { join, resolve } from "node:path"
import { promisify } from "node:util"
import { bundle } from "@remotion/bundler"
import { renderMedia, selectComposition } from "@remotion/renderer"
import { createEdgeTtsProvider } from "../src/modules/voice/index.js"

const execFileAsync = promisify(execFile)

async function main() {
  const workDir = resolve("./data/showcase-tmp")
  const outPath = resolve("./output/vfx-showcase-15s.mp4")
  await mkdir(workDir, { recursive: true })
  await mkdir(resolve("./output"), { recursive: true })

  const script =
    "Thirty-six seconds after liftoff, lightning struck Apollo Twelve and knocked every fuel cell offline. One flight controller remembered a single obscure switch, flipping SCE to Aux, restoring telemetry and saving a three hundred seventy five million dollar moon mission."

  console.log("[1/3] Generating voice + exact word timestamps...")
  const tts = createEdgeTtsProvider({ defaultVoice: "en-US-AndrewNeural" })
  const res = await tts.synthesize({ text: script })
  const voicePath = join(workDir, "voice.mp3")
  const mixedPath = join(workDir, "mixed.mp3")
  await writeFile(voicePath, res.audio)

  // Mix subtle cinematic sub-bass drone under the narration via FFmpeg
  const ffmpeg = process.env.FFMPEG_BIN || "ffmpeg"
  await execFileAsync(ffmpeg, [
    "-y",
    "-i",
    voicePath,
    "-f",
    "lavfi",
    "-i",
    "aevalsrc=0.06*sin(2*PI*55*t)+0.03*sin(2*PI*82.4*t)+0.015*sin(2*PI*110*t):d=15.5",
    "-filter_complex",
    "[0:a]volume=1.0[v];[1:a]afade=t=in:d=1,afade=t=out:st=13.5:d=1.8[b];[v][b]amix=inputs=2:duration=longest[a]",
    "-map",
    "[a]",
    "-c:a",
    "libmp3lame",
    "-b:a",
    "192k",
    mixedPath,
  ])

  console.log("[2/3] Bundling Remotion...")
  const serveUrl = await bundle({
    entryPoint: resolve("./src/remotion/index.ts"),
    webpackOverride: (c) => ({
      ...c,
      resolve: { ...c.resolve, extensionAlias: { ".js": [".ts", ".tsx", ".js"] } },
    }),
  })

  const srv = createServer((_req, r) => {
    r.writeHead(200, { "content-type": "audio/mpeg" })
    createReadStream(mixedPath).pipe(r)
  })
  await new Promise<void>((ok) => srv.listen(0, "127.0.0.1", ok))
  const { port } = srv.address() as AddressInfo

  console.log("[3/3] Rendering 15s 1080p MP4...")
  try {
    const inputProps = { audioUrl: `http://127.0.0.1:${port}/mixed.mp3`, words: res.words ?? [] }
    const composition = await selectComposition({ serveUrl, id: "VfxShowcase", inputProps })
    await renderMedia({ composition, serveUrl, codec: "h264", outputLocation: outPath, inputProps })
    console.log("DONE:", outPath)
  } finally {
    srv.close()
    await rm(workDir, { recursive: true, force: true }).catch(() => {})
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
