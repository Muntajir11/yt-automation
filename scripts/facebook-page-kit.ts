// Renders the Facebook Page images in the channel's notebook style (same look as the YouTube banner and avatar).
// Usage: node --import tsx scripts/facebook-page-kit.ts   -> ./data/channel-kit/facebook-page/
//   cover.png 1640x624 (title kept inside the centre that phones show), cover-guides.png,
//   welcome-post.png 1080x1080 (the pinned first post), profile-picture.png (the channel avatar).
import { execFile } from "node:child_process"
import { copyFile, mkdir, mkdtemp } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { promisify } from "node:util"
import { renderScenePreviewStills } from "../src/modules/video/remotion.js"

const run = promisify(execFile)
const out = "./data/channel-kit/facebook-page"
await mkdir(out, { recursive: true })

const head = `import React from 'react'
import { interpolate } from 'remotion'
import { Lightbulb, Gamepad2, Globe, FlaskConical, Landmark, Rocket, Sparkles, Search, Play } from 'lucide-react'
import { PaperStage, FONT_MARKER, FONT_HAND, INK, PAPER, usePaperTheme } from './paper'

const Badge: React.FC<{ x: number; y: number; r: number; color: string; s?: number; children: React.ReactNode }> = ({ x, y, r, color, s = 124, children }) => (
  <div style={{ position: 'absolute', left: x - s / 2, top: y - s / 2, width: s, height: s, borderRadius: '50%', border: '6px solid ' + INK, background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: 'rotate(' + r + 'deg)', boxShadow: '0 8px 0 rgba(31,41,51,0.85)' }}>
    {children}
  </div>
)
`

// Cover: the 1920x1080 composition is cropped to its middle 1920x730 strip (y 175-905) = Facebook's 2.63:1.
// Phones show only the middle 16:9 of that (x 311-1609), so all text stays in x 380-1540.
const cover = `${head}
export default function Scene({ frame, durationInFrames }: { frame: number; fps: number; durationInFrames: number }) {
  const t = usePaperTheme()
  const settle = interpolate(frame, [0, durationInFrames], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const ic = { size: 64, color: INK, strokeWidth: 2.4 }
  return (
    <PaperStage frame={Math.round(settle * 3)}>
      <Badge x={150} y={330} r={-8} color={t.accents[2]}><Lightbulb {...ic} /></Badge>
      <Badge x={210} y={560} r={6} color={t.accents[1]}><Gamepad2 {...ic} /></Badge>
      <Badge x={140} y={780} r={0} color={PAPER}><FlaskConical {...ic} /></Badge>
      <Badge x={1770} y={320} r={0} color={PAPER}><Sparkles {...ic} /></Badge>
      <Badge x={1710} y={560} r={7} color={t.accents[0]}><Rocket {...ic} /></Badge>
      <Badge x={1790} y={780} r={-6} color={t.accents[3]}><Globe {...ic} /></Badge>
      <div style={{ position: 'absolute', left: 380, top: 250, width: 1160, height: 580, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <div style={{ fontFamily: FONT_HAND, fontSize: 44, color: INK, opacity: 0.75, marginBottom: 26 }}>hi, we're Curiosaurus</div>
        <div style={{ fontFamily: FONT_MARKER, fontWeight: 700, fontSize: 112, lineHeight: 1, color: INK, letterSpacing: '-0.01em' }}>
          Curious about{' '}
          <span style={{ background: t.accents[0], color: PAPER, borderRadius: 16, padding: '0 20px 8px', display: 'inline-block', transform: 'rotate(-2deg)', boxShadow: '0 10px 0 rgba(31,41,51,0.9)' }}>everything</span>
        </div>
        <div style={{ marginTop: 40, fontFamily: FONT_HAND, fontSize: 40, color: INK }}>
          strange facts · games · science · history · the stories behind the news
        </div>
      </div>
    </PaperStage>
  )
}
`

// Welcome post: square, drawn in the composition's centre 1080x1080 (x 420-1500).
const welcome = `${head}
export default function Scene({ frame, durationInFrames }: { frame: number; fps: number; durationInFrames: number }) {
  const t = usePaperTheme()
  const settle = interpolate(frame, [0, durationInFrames], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const ic = { size: 56, color: INK, strokeWidth: 2.4 }
  const row: [React.ReactNode, string, string][] = [
    [<Search {...ic} />, PAPER, 'questions you didn\\'t know you had'],
    [<Landmark {...ic} />, t.accents[2], 'real sources, listed every time'],
    [<Play {...ic} />, t.accents[3], 'a few minutes, no filler'],
  ]
  return (
    <PaperStage frame={Math.round(settle * 3)}>
      <div style={{ position: 'absolute', left: 420, top: 0, width: 1080, height: 1080, padding: '110px 100px', display: 'flex', flexDirection: 'column', gap: 34 }}>
        <div style={{ fontFamily: FONT_HAND, fontSize: 48, color: INK, opacity: 0.75 }}>hi, we're</div>
        <div style={{ fontFamily: FONT_MARKER, fontWeight: 700, fontSize: 140, lineHeight: 0.95, color: INK }}>
          <span style={{ background: t.accents[0], color: PAPER, borderRadius: 18, padding: '0 24px 12px', display: 'inline-block', transform: 'rotate(-2deg)', boxShadow: '0 12px 0 rgba(31,41,51,0.9)' }}>Curiosaurus</span>
        </div>
        <div style={{ fontFamily: FONT_MARKER, fontWeight: 700, fontSize: 58, lineHeight: 1.15, color: INK, marginTop: 18 }}>Short, hand-drawn videos about strange facts, science, history and games.</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 26, marginTop: 14 }}>
          {row.map(([icon, color, text], i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 30 }}>
              <div style={{ position: 'relative', width: 110, height: 110, flex: 'none' }}><Badge x={55} y={55} r={i % 2 ? 5 : -5} color={color} s={104}>{icon}</Badge></div>
              <div style={{ fontFamily: FONT_HAND, fontSize: 50, color: INK }}>{text}</div>
            </div>
          ))}
        </div>
      </div>
      <Badge x={1400} y={170} r={8} color={t.accents[1]}><Sparkles size={64} color={INK} strokeWidth={2.4} /></Badge>
    </PaperStage>
  )
}
`

const work = await mkdtemp(join(tmpdir(), "yf-fbpage-"))
const c = await renderScenePreviewStills({ workDir: work, episodeId: 3, sceneIndex: 0, code: cover, durationInFrames: 45, outDir: join(work, "cover"), scale: 4 / 3 })
// 2560x1440 render -> middle 2560x973 strip -> 1640x624.
await run("ffmpeg", ["-y", "-v", "error", "-i", c.latePath, "-vf", "crop=2560:973:0:233,scale=1640:624:flags=lanczos", join(out, "cover.png")])
// Guides: red = phone view (middle 16:9, 1110x624), the rest shows on computers only.
await run("ffmpeg", ["-y", "-v", "error", "-i", join(out, "cover.png"), "-vf", "drawbox=x=265:y=0:w=1110:h=624:color=red@0.9:t=5", join(out, "cover-guides.png")])

const w = await renderScenePreviewStills({ workDir: work, episodeId: 3, sceneIndex: 1, code: welcome, durationInFrames: 45, outDir: join(work, "welcome") })
await run("ffmpeg", ["-y", "-v", "error", "-i", w.latePath, "-vf", "crop=1080:1080:420:0", join(out, "welcome-post.png")])

await copyFile("./data/channel-kit/avatar-question.png", join(out, "profile-picture.png"))
for (const f of ["cover.png", "cover-guides.png", "welcome-post.png", "profile-picture.png"]) console.log(join(out, f))
process.exit(0)
