// Renders profile-picture options (800x800, readable when YouTube shrinks it to a small circle).
// Usage: node --import tsx scripts/channel-avatar.ts   -> ./data/channel-kit/avatar-*.png
import { execFile } from "node:child_process"
import { mkdir, mkdtemp } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { promisify } from "node:util"
import { renderScenePreviewStills } from "../src/modules/video/remotion.js"

const run = promisify(execFile)
const out = "./data/channel-kit"
await mkdir(out, { recursive: true })

// Everything is drawn inside the centre 1080x1080 square (x 420-1500) and kept inside its inscribed circle.
const frame = (inner: string) => `import React from 'react'
import { interpolate } from 'remotion'
import { Search, Sparkles } from 'lucide-react'
import { FONT_MARKER, INK, PAPER, usePaperTheme } from './paper'
export default function Scene({ frame, durationInFrames }: { frame: number; fps: number; durationInFrames: number }) {
  const t = usePaperTheme()
  const k = interpolate(frame, [0, durationInFrames], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <div style={{ position: 'absolute', inset: 0, background: PAPER, opacity: 0.999 + k * 0.001 }}>
      <div style={{ position: 'absolute', left: 420, top: 0, width: 1080, height: 1080, background: t.accents[0], display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 760, height: 760, borderRadius: '50%', background: PAPER, border: '22px solid ' + INK, boxShadow: '0 26px 0 rgba(31,41,51,0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
          ${inner}
        </div>
      </div>
    </div>
  )
}
`
const options: Record<string, string> = {
  question: `<div style={{ fontFamily: FONT_MARKER, fontWeight: 700, fontSize: 620, lineHeight: 1, color: INK, transform: 'rotate(-6deg) translateY(-14px)' }}>?</div>
          <div style={{ position: 'absolute', right: 80, top: 70 }}><Sparkles size={170} color={t.accents[2]} strokeWidth={2.6} fill={t.accents[2]} /></div>`,
  magnifier: `<Search size={470} color={INK} strokeWidth={2.6} />
          <div style={{ position: 'absolute', left: 205, top: 185, fontFamily: FONT_MARKER, fontWeight: 700, fontSize: 230, color: t.accents[0] }}>?</div>`,
}
const work = await mkdtemp(join(tmpdir(), "yf-avatar-"))
let i = 0
for (const [name, inner] of Object.entries(options)) {
  const r = await renderScenePreviewStills({ workDir: work, episodeId: 3, sceneIndex: i++, code: frame(inner), durationInFrames: 45, outDir: join(work, name) })
  const dest = join(out, `avatar-${name}.png`)
  await run("ffmpeg", ["-y", "-v", "error", "-i", r.latePath, "-vf", "crop=1080:1080:420:0,scale=800:800:flags=lanczos", dest])
  console.log(dest)
}
// Preview: each option as YouTube shows it (circle) at large and small size.
await run("ffmpeg", ["-y", "-v", "error", "-i", join(out, "avatar-question.png"), "-i", join(out, "avatar-magnifier.png"), "-filter_complex",
  "[0]scale=400:400,format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='if(lte(hypot(X-200,Y-200),200),255,0)'[a];" +
  "[1]scale=400:400,format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='if(lte(hypot(X-200,Y-200),200),255,0)'[b];" +
  "[0]scale=64:64[c];[1]scale=64:64[d];" +
  "color=white:s=1000x460[bg];[bg][a]overlay=20:30[t1];[t1][b]overlay=460:30[t2];[t2][c]overlay=900:60[t3];[t3][d]overlay=900:160",
  "-frames:v", "1", join(out, "avatar-preview.png")])
console.log(join(out, "avatar-preview.png"))
process.exit(0)
