// Renders the channel banner (2560x1440) in the videos' notebook style, plus a preview with YouTube's crop guides.
// Usage: node --import tsx scripts/channel-banner.ts   -> ./data/channel-kit/banner.png, banner-guides.png
import { execFile } from "node:child_process"
import { copyFile, mkdir, mkdtemp } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { promisify } from "node:util"
import { renderScenePreviewStills } from "../src/modules/video/remotion.js"

const run = promisify(execFile)
const out = "./data/channel-kit"
await mkdir(out, { recursive: true })

// Coordinates are in the 1920x1080 composition (rendered at 4/3 = 2560x1440).
// Desktop shows the full-width strip y 381-698; phones show only the centre 1160x317 (x 380-1540).
const code = `import React from 'react'
import { interpolate } from 'remotion'
import { Lightbulb, Gamepad2, Globe, FlaskConical, Landmark, Rocket, Sparkles, Search } from 'lucide-react'
import { PaperStage, FONT_MARKER, FONT_HAND, INK, PAPER, usePaperTheme } from './paper'

const Badge: React.FC<{ x: number; y: number; r: number; color: string; children: React.ReactNode }> = ({ x, y, r, color, children }) => (
  <div style={{ position: 'absolute', left: x - 62, top: y - 62, width: 124, height: 124, borderRadius: '50%', border: '6px solid ' + INK, background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: 'rotate(' + r + 'deg)', boxShadow: '0 8px 0 rgba(31,41,51,0.85)' }}>
    {children}
  </div>
)

export default function Scene({ frame, durationInFrames }: { frame: number; fps: number; durationInFrames: number }) {
  const t = usePaperTheme()
  const settle = interpolate(frame, [0, durationInFrames], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const ic = { size: 64, color: INK, strokeWidth: 2.4 }
  return (
    <PaperStage frame={Math.round(settle * 3)}>
      <Badge x={110} y={470} r={-8} color={t.accents[2]}><Lightbulb {...ic} /></Badge>
      <Badge x={250} y={610} r={6} color={t.accents[1]}><Gamepad2 {...ic} /></Badge>
      <Badge x={160} y={1000} r={0} color={PAPER}><Search {...ic} /></Badge>
      <Badge x={1670} y={460} r={7} color={t.accents[0]}><Rocket {...ic} /></Badge>
      <Badge x={1810} y={610} r={-6} color={t.accents[3]}><Globe {...ic} /></Badge>
      <Badge x={1540 + 80} y={1000} r={0} color={PAPER}><Landmark {...ic} /></Badge>
      <Badge x={330} y={110} r={0} color={PAPER}><FlaskConical {...ic} /></Badge>
      <Badge x={1600} y={100} r={0} color={PAPER}><Sparkles {...ic} /></Badge>
      <div style={{ position: 'absolute', left: 380, top: 381, width: 1160, height: 317, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <div style={{ fontFamily: FONT_MARKER, fontWeight: 700, fontSize: 104, lineHeight: 1, color: INK, letterSpacing: '-0.01em' }}>
          Curious about{' '}
          <span style={{ background: t.accents[0], color: PAPER, borderRadius: 16, padding: '0 20px 8px', display: 'inline-block', transform: 'rotate(-2deg)', boxShadow: '0 10px 0 rgba(31,41,51,0.9)' }}>everything</span>
        </div>
        <div style={{ marginTop: 34, fontFamily: FONT_HAND, fontSize: 38, color: INK }}>
          strange facts · games · science · history · the stories behind the news
        </div>
      </div>
    </PaperStage>
  )
}
`
const work = await mkdtemp(join(tmpdir(), "yf-banner-"))
const r = await renderScenePreviewStills({ workDir: work, episodeId: 3, sceneIndex: 0, code, durationInFrames: 45, outDir: join(work, "stills"), scale: 4 / 3 })
await copyFile(r.latePath, join(out, "banner.png"))
// Guides: red = desktop strip (2560x423), green = phone/safe area (1546x423).
await run("ffmpeg", ["-y", "-v", "error", "-i", join(out, "banner.png"), "-vf",
  "drawbox=x=0:y=508:w=2560:h=423:color=red@0.9:t=6,drawbox=x=507:y=508:w=1546:h=423:color=green@0.9:t=6,scale=1280:720",
  join(out, "banner-guides.png")])
const { stdout } = await run("ffprobe", ["-v", "error", "-show_entries", "stream=width,height", "-of", "csv=p=0", join(out, "banner.png")])
console.log("banner", stdout.trim(), "->", join(out, "banner.png"))
process.exit(0)
