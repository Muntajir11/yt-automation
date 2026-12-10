import React from "react"
import { AbsoluteFill, Easing, Img, interpolate, spring } from "remotion"
import { loadFont as loadPatrickHand } from "@remotion/google-fonts/PatrickHand"
import { loadFont as loadGaegu } from "@remotion/google-fonts/Gaegu"
import { geoNaturalEarth1, geoPath, geoInterpolate } from "d3-geo"
import { arc as d3Arc, pie as d3Pie } from "d3-shape"
import { feature } from "topojson-client"
import { Bell, Check, ThumbsUp, X as XIcon } from "lucide-react"
import { IconifyIcon, useEpisodeAssets } from "./primitives.js"
import { WORLD_110M } from "./worldData.js"

/**
 * "Field notebook" card engine: warm paper, ink-black handwriting, wobbly hand-drawn strokes.
 * Every card is pure 2D, driven only by `frame`/`fps` props (safe to render in Node SSR validation) and
 * takes plain data, so a beat plan can turn into a finished scene without any generated code.
 */

const isBrowser = typeof window !== "undefined" && typeof document !== "undefined"
const handInfo = isBrowser
  ? loadPatrickHand("normal", { weights: ["400"], subsets: ["latin"] })
  : { fontFamily: "Patrick Hand, Comic Sans MS, cursive" }
const boldInfo = isBrowser
  ? loadGaegu("normal", { weights: ["700"], subsets: ["latin"] })
  : { fontFamily: "Gaegu, Patrick Hand, Comic Sans MS, cursive" }
export const FONT_HAND = handInfo.fontFamily
export const FONT_MARKER = boldInfo.fontFamily

export const PAPER = "#f6f0e0"
export const PAPER_DARK = "#e9dfc4"
export const INK = "#1f2933"
export const INK_SOFT = "#52606d"

const ACCENT_SETS = [
  ["#e4572e", "#15877c", "#e8b339", "#4361ee"],
  ["#15877c", "#e4572e", "#e8b339", "#6a4c93"],
  ["#4361ee", "#e4572e", "#e8b339", "#15877c"],
] as const

export interface PaperTheme {
  ink: string
  soft: string
  paper: string
  /** Four accent colours, strongest first. */
  accents: readonly string[]
}

export function usePaperTheme(): PaperTheme {
  const { palette } = useEpisodeAssets()
  let h = 0
  for (let i = 0; i < palette.id.length; i++) h = (h * 31 + palette.id.charCodeAt(i)) | 0
  return { ink: INK, soft: INK_SOFT, paper: PAPER, accents: ACCENT_SETS[Math.abs(h) % ACCENT_SETS.length]! }
}

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const
const easeOut = Easing.out(Easing.cubic)

function appear(frame: number, fps: number, delay = 0): number {
  return spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 16, stiffness: 150 } })
}

/** Draws 0 -> 1 between two frames, eased. */
function draw(frame: number, start: number, len: number): number {
  return easeOut(interpolate(frame, [start, start + len], [0, 1], clamp))
}

// --------------------------------------------------------------------------------------
// Stage
// --------------------------------------------------------------------------------------

const PaperDefs: React.FC<{ seed: number }> = ({ seed }) => (
  <svg width="0" height="0" style={{ position: "absolute" }}>
    <defs>
      <filter id="pp-wobble" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed={seed + 3} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <filter id="pp-grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="11" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
    </defs>
  </svg>
)

/** Faint hand-drawn doodles drifting in the margins so a card is never a dead, static frame. */
const Doodles: React.FC<{ frame: number }> = ({ frame }) => {
  const t = usePaperTheme()
  const items = [
    { x: 90, y: 120, kind: "star", c: t.accents[2]! },
    { x: 1790, y: 150, kind: "squiggle", c: t.accents[1]! },
    { x: 120, y: 900, kind: "circle", c: t.accents[3]! },
    { x: 1780, y: 880, kind: "arrow", c: t.accents[0]! },
  ]
  return (
    <svg width="1920" height="1080" style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: 0.45 }}>
      <g filter="url(#pp-wobble)" fill="none" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
        {items.map((d, i) => {
          const dx = Math.sin(frame / 40 + i * 1.7) * 10
          const dy = Math.cos(frame / 47 + i) * 8
          const r = Math.sin(frame / 60 + i) * 8
          const tr = `translate(${d.x + dx},${d.y + dy}) rotate(${r})`
          if (d.kind === "star") return <path key={i} transform={tr} stroke={d.c} d="M0,-26 L7,-8 L26,-8 L11,4 L17,24 L0,12 L-17,24 L-11,4 L-26,-8 L-7,-8 Z" />
          if (d.kind === "squiggle") return <path key={i} transform={tr} stroke={d.c} d="M-40,0 C-30,-18 -20,18 -10,0 S10,-18 20,0 S40,18 46,0" />
          if (d.kind === "circle") return <circle key={i} transform={tr} stroke={d.c} r={22} />
          return <path key={i} transform={tr} stroke={d.c} d="M-36,10 C-14,-14 10,-14 30,4 M18,-6 L32,6 L16,16" />
        })}
      </g>
    </svg>
  )
}

/** Paper background with grain, soft vignette and an SVG "line boil" filter for wobbly strokes. */
export const PaperStage: React.FC<{ frame: number; children?: React.ReactNode; dim?: boolean; doodles?: boolean }> = ({ frame, children, dim, doodles = true }) => {
  const seed = Math.floor(frame / 5) % 4
  return (
    <AbsoluteFill style={{ background: dim ? PAPER_DARK : PAPER, overflow: "hidden" }}>
      <PaperDefs seed={seed} />
      {doodles ? <Doodles frame={frame} /> : null}
      {children}
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: 0.07, mixBlendMode: "multiply" }}>
        <rect width="100%" height="100%" filter="url(#pp-grain)" />
      </svg>
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", boxShadow: "inset 0 0 200px rgba(110,84,40,0.28)" }} />
    </AbsoluteFill>
  )
}

const Center: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "90px 140px", ...style }}>
    {children}
  </div>
)

const Title: React.FC<{ text?: string; frame: number; fps: number }> = ({ text, frame, fps }) => {
  const t = usePaperTheme()
  if (!text) return null
  const p = appear(frame, fps)
  return (
    <div
      style={{
        position: "absolute",
        top: 84,
        left: 0,
        right: 0,
        textAlign: "center",
        fontFamily: FONT_MARKER,
        fontWeight: 700,
        fontSize: 66,
        color: t.ink,
        opacity: Math.min(1, p * 1.5),
        transform: `translateY(${interpolate(p, [0, 1], [-16, 0])}px)`,
      }}
    >
      {text}
    </div>
  )
}

/** Hand-drawn underline stroke (draws itself). */
const Underline: React.FC<{ progress: number; color: string; width?: number }> = ({ progress, color, width = 100 }) => (
  <svg viewBox="0 0 100 14" preserveAspectRatio="none" style={{ position: "absolute", left: 0, bottom: -10, width: `${width}%`, height: 16, overflow: "visible" }}>
    <path
      d="M2,8 C20,2 40,12 60,6 S90,4 98,7"
      fill="none"
      stroke={color}
      strokeWidth={6}
      strokeLinecap="round"
      pathLength={1}
      strokeDasharray={1}
      strokeDashoffset={1 - progress}
      filter="url(#pp-wobble)"
    />
  </svg>
)

// --------------------------------------------------------------------------------------
// Statement
// --------------------------------------------------------------------------------------

/** Big handwritten statement. Words pop in one by one; `emphasis` words get colour + a drawn underline. */
export const StatementCard: React.FC<{
  text: string
  emphasis?: string[]
  icon?: string
  frame: number
  fps: number
  variant?: number
}> = ({ text, emphasis = [], icon, frame, fps, variant = 0 }) => {
  const t = usePaperTheme()
  const words = text.split(/\s+/).filter(Boolean)
  const em = new Set(emphasis.map((e) => e.toLowerCase().replace(/[^a-z0-9']/g, "")))
  const n = text.length
  const size = n <= 28 ? 132 : n <= 56 ? 108 : n <= 96 ? 88 : 72
  const stagger = Math.max(2, Math.min(5, Math.round(48 / Math.max(1, words.length))))
  return (
    <PaperStage frame={frame}>
      <Center>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: `0 ${size * 0.26}px`, maxWidth: 1560, textAlign: "center" }}>
          {words.map((w, i) => {
            const p = appear(frame, fps, 4 + i * stagger)
            const isEm = em.has(w.toLowerCase().replace(/[^a-z0-9']/g, ""))
            const color = isEm ? t.accents[(variant + i) % 2]! : t.ink
            return (
              <span
                key={`${w}-${i}`}
                style={{
                  position: "relative",
                  display: "inline-block",
                  fontFamily: FONT_MARKER,
                  fontWeight: 700,
                  fontSize: size,
                  lineHeight: 1.12,
                  color,
                  opacity: Math.min(1, p * 1.6),
                  transform: `translateY(${interpolate(p, [0, 1], [26, 0])}px) rotate(${interpolate(p, [0, 1], [i % 2 ? 2.5 : -2.5, 0])}deg)`,
                }}
              >
                {w}
                {isEm ? <Underline progress={draw(frame, 10 + i * stagger, 16)} color={color} /> : null}
              </span>
            )
          })}
        </div>
        {icon ? (
          <div style={{ marginTop: 46, opacity: draw(frame, 10 + words.length * stagger, 12) }}>
            <IconifyIcon name={icon} size={120} color={t.accents[1]} />
          </div>
        ) : null}
      </Center>
    </PaperStage>
  )
}

// --------------------------------------------------------------------------------------
// Flow (A -> B -> C)
// --------------------------------------------------------------------------------------

export const FlowCard: React.FC<{
  steps: { label: string; icon?: string }[]
  title?: string
  frame: number
  fps: number
}> = ({ steps, title, frame, fps }) => {
  const t = usePaperTheme()
  const n = steps.length
  const gap = 110
  const nodeW = Math.min(330, (1700 - gap * (n - 1)) / n)
  const gapStep = 26
  return (
    <PaperStage frame={frame}>
      <Title text={title} frame={frame} fps={fps} />
      <Center style={{ paddingTop: title ? 150 : 90 }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "center", gap }}>
          {steps.map((s, i) => {
            const delay = 6 + i * gapStep
            const p = appear(frame, fps, delay)
            const last = i === n - 1
            const col = last ? t.accents[0]! : t.accents[(i + 1) % 3 + 1]!
            return (
              <div key={`${s.label}-${i}`} style={{ position: "relative", width: nodeW, textAlign: "center", opacity: Math.min(1, p * 1.5), transform: `translateY(${interpolate(p, [0, 1], [30, 0])}px) scale(${interpolate(p, [0, 1], [0.85, 1])})` }}>
                <div style={{ width: nodeW * 0.62, height: nodeW * 0.62, margin: "0 auto", borderRadius: "50%", border: `6px solid ${col}`, background: last ? `${col}22` : "transparent", display: "flex", alignItems: "center", justifyContent: "center", filter: "url(#pp-wobble)" }}>
                  {s.icon ? (
                    <IconifyIcon name={s.icon} size={nodeW * 0.34} color={col} />
                  ) : (
                    <span style={{ fontFamily: FONT_MARKER, fontWeight: 700, fontSize: nodeW * 0.3, color: col }}>{s.label.charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <div style={{ marginTop: 26, fontFamily: FONT_HAND, fontSize: 46, color: t.ink, lineHeight: 1.12 }}>{s.label}</div>
                {i < n - 1 ? (
                  <svg width={gap + 40} height={60} viewBox="0 0 150 60" style={{ position: "absolute", left: nodeW - 10, top: nodeW * 0.31 - 30 }}>
                    <g filter="url(#pp-wobble)" stroke={t.ink} strokeWidth={6} strokeLinecap="round" fill="none">
                      <path d="M10,30 L125,30" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw(frame, delay + 14, 14)} />
                      <path d="M108,12 L130,30 L108,48" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw(frame, delay + 22, 8)} />
                    </g>
                  </svg>
                ) : null}
              </div>
            )
          })}
        </div>
      </Center>
    </PaperStage>
  )
}

// --------------------------------------------------------------------------------------
// Big stat
// --------------------------------------------------------------------------------------

function splitNumeric(value: string): { prefix: string; num: number; decimals: number; suffix: string } | null {
  const m = value.match(/^([^\d-]*)(-?[\d,]*\.?\d+)(.*)$/)
  if (!m) return null
  const raw = m[2]!.replace(/,/g, "")
  const num = Number(raw)
  if (!Number.isFinite(num)) return null
  return { prefix: m[1]!, num, decimals: raw.includes(".") ? raw.split(".")[1]!.length : 0, suffix: m[3]! }
}

export const StatCardPaper: React.FC<{ value: string; label: string; frame: number; fps: number; variant?: number }> = ({ value, label, frame, fps, variant = 0 }) => {
  const t = usePaperTheme()
  const parts = splitNumeric(value)
  const isYear = parts && parts.decimals === 0 && !parts.prefix && !parts.suffix && parts.num >= 1000 && parts.num <= 2100
  let shown = value
  if (parts && !isYear) {
    const cur = parts.num * draw(frame, 6, 40)
    shown = `${parts.prefix}${parts.decimals ? cur.toFixed(parts.decimals) : Math.round(cur).toLocaleString("en-US")}${parts.suffix}`
  }
  const p = appear(frame, fps, 2)
  const col = t.accents[variant % 2]!
  return (
    <PaperStage frame={frame}>
      <Center>
        <div style={{ position: "relative", transform: `scale(${interpolate(p, [0, 1], [0.8, 1])})`, opacity: Math.min(1, p * 1.5) }}>
          <svg viewBox="0 0 900 360" style={{ position: "absolute", left: "50%", top: "50%", width: 1200, height: 480, transform: "translate(-50%,-52%)", overflow: "visible" }}>
            <ellipse cx="450" cy="180" rx="430" ry="160" fill="none" stroke={col} strokeWidth={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw(frame, 10, 30)} filter="url(#pp-wobble)" />
          </svg>
          <div style={{ position: "relative", fontFamily: FONT_MARKER, fontWeight: 700, fontSize: shown.length > 8 ? 220 : 280, color: t.ink, lineHeight: 1, letterSpacing: "-0.02em", textAlign: "center" }}>{shown}</div>
        </div>
        <div style={{ marginTop: 74, fontFamily: FONT_HAND, fontSize: 60, color: t.soft, textAlign: "center", maxWidth: 1300, lineHeight: 1.15, opacity: draw(frame, 18, 14) }}>{label}</div>
      </Center>
    </PaperStage>
  )
}

// --------------------------------------------------------------------------------------
// Pie
// --------------------------------------------------------------------------------------

export const PieCard: React.FC<{ slices: { label: string; value: number }[]; title?: string; frame: number; fps: number }> = ({ slices, title, frame, fps }) => {
  const t = usePaperTheme()
  const total = slices.reduce((a, s) => a + s.value, 0) || 1
  const arcs = d3Pie<{ label: string; value: number }>().sort(null).value((d) => d.value)(slices)
  const R = 270
  const gen = d3Arc<(typeof arcs)[number]>().innerRadius(0).outerRadius(R)
  const labelArc = d3Arc<(typeof arcs)[number]>().innerRadius(R + 70).outerRadius(R + 70)
  const maxIdx = slices.reduce((best, s, i) => (s.value > slices[best]!.value ? i : best), 0)
  return (
    <PaperStage frame={frame}>
      <Title text={title} frame={frame} fps={fps} />
      <Center style={{ paddingTop: title ? 120 : 60 }}>
        <svg width={1500} height={760} viewBox="-750 -380 1500 760" style={{ overflow: "visible" }}>
          <g filter="url(#pp-wobble)">
            {arcs.map((a, i) => {
              const sweep = draw(frame, 6 + i * 10, 22)
              const cur = { ...a, endAngle: a.startAngle + (a.endAngle - a.startAngle) * sweep }
              const mid = (a.startAngle + a.endAngle) / 2
              const pop = i === maxIdx ? 16 : 0
              return (
                <path
                  key={a.data.label}
                  d={gen(cur) ?? ""}
                  transform={`translate(${Math.sin(mid) * pop},${-Math.cos(mid) * pop})`}
                  fill={`${t.accents[i % 4]}cc`}
                  stroke={t.ink}
                  strokeWidth={5}
                  strokeLinejoin="round"
                />
              )
            })}
          </g>
          {arcs.map((a, i) => {
            const [lx, ly] = labelArc.centroid(a)
            const op = draw(frame, 18 + i * 10, 12)
            const pct = Math.round((a.data.value / total) * 100)
            return (
              <g key={`l-${a.data.label}`} opacity={op}>
                <text x={lx} y={ly} textAnchor={lx >= 0 ? "start" : "end"} fontFamily={FONT_HAND} fontSize={46} fill={t.ink}>
                  {a.data.label}
                </text>
                <text x={lx} y={ly + 46} textAnchor={lx >= 0 ? "start" : "end"} fontFamily={FONT_MARKER} fontWeight={700} fontSize={50} fill={t.accents[i % 4]}>
                  {pct}%
                </text>
              </g>
            )
          })}
        </svg>
      </Center>
    </PaperStage>
  )
}

// --------------------------------------------------------------------------------------
// Split (X? vs Y?)
// --------------------------------------------------------------------------------------

type SplitSide = { title: string; note?: string; verdict?: "yes" | "no" }

export const SplitCard: React.FC<{ left: SplitSide; right: SplitSide; frame: number; fps: number }> = ({ left, right, frame, fps }) => {
  const t = usePaperTheme()
  const Side: React.FC<{ s: SplitSide; delay: number; col: string }> = ({ s, delay, col }) => {
    const p = appear(frame, fps, delay)
    const vp = draw(frame, delay + 20, 14)
    return (
      <div style={{ width: 760, textAlign: "center", opacity: Math.min(1, p * 1.5), transform: `translateY(${interpolate(p, [0, 1], [26, 0])}px)` }}>
        <div style={{ fontFamily: FONT_MARKER, fontWeight: 700, fontSize: 96, color: col, lineHeight: 1.05 }}>{s.title}</div>
        {s.note ? <div style={{ marginTop: 26, fontFamily: FONT_HAND, fontSize: 44, color: t.soft, lineHeight: 1.2 }}>{s.note}</div> : null}
        {s.verdict ? (
          <div style={{ marginTop: 40, opacity: vp, transform: `scale(${interpolate(vp, [0, 1], [0.4, 1])})` }}>
            {s.verdict === "yes" ? <Check size={130} color={t.accents[1]} strokeWidth={4} /> : <XIcon size={130} color={t.accents[0]} strokeWidth={4} />}
          </div>
        ) : null}
      </div>
    )
  }
  return (
    <PaperStage frame={frame}>
      <Center>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 70 }}>
          <Side s={left} delay={4} col={t.accents[0]!} />
          <svg width={14} height={560} style={{ overflow: "visible" }}>
            <line x1={7} y1={0} x2={7} y2={560 * draw(frame, 2, 24)} stroke={t.ink} strokeWidth={6} strokeDasharray="22 16" strokeLinecap="round" filter="url(#pp-wobble)" />
          </svg>
          <Side s={right} delay={16} col={t.accents[1]!} />
        </div>
      </Center>
    </PaperStage>
  )
}

// --------------------------------------------------------------------------------------
// List
// --------------------------------------------------------------------------------------

export const ListCard: React.FC<{ items: string[]; title?: string; frame: number; fps: number }> = ({ items, title, frame, fps }) => {
  const t = usePaperTheme()
  return (
    <PaperStage frame={frame}>
      <Title text={title} frame={frame} fps={fps} />
      <Center style={{ paddingTop: title ? 140 : 70, alignItems: "flex-start", paddingLeft: 380 }}>
        {items.map((it, i) => {
          const p = appear(frame, fps, 8 + i * 12)
          const ck = draw(frame, 14 + i * 12, 10)
          return (
            <div key={`${it}-${i}`} style={{ display: "flex", alignItems: "center", gap: 36, margin: "20px 0", opacity: Math.min(1, p * 1.5), transform: `translateX(${interpolate(p, [0, 1], [-40, 0])}px)` }}>
              <div style={{ width: 78, height: 78, border: `6px solid ${t.ink}`, borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center", filter: "url(#pp-wobble)" }}>
                <div style={{ opacity: ck, transform: `scale(${interpolate(ck, [0, 1], [0.3, 1])})` }}>
                  <Check size={62} color={t.accents[1]} strokeWidth={5} />
                </div>
              </div>
              <div style={{ fontFamily: FONT_HAND, fontSize: 70, color: t.ink, lineHeight: 1.1 }}>{it}</div>
            </div>
          )
        })}
      </Center>
    </PaperStage>
  )
}

// --------------------------------------------------------------------------------------
// Bars
// --------------------------------------------------------------------------------------

export const BarsCardPaper: React.FC<{
  bars: { label: string; value: number; displayValue?: string; highlight?: boolean }[]
  title?: string
  frame: number
  fps: number
}> = ({ bars, title, frame, fps }) => {
  const t = usePaperTheme()
  const max = Math.max(...bars.map((b) => b.value), 1)
  return (
    <PaperStage frame={frame}>
      <Title text={title} frame={frame} fps={fps} />
      <Center style={{ paddingTop: title ? 150 : 70 }}>
        <div style={{ width: 1500 }}>
          {bars.map((b, i) => {
            const p = draw(frame, 8 + i * 9, 34)
            const col = b.highlight ? t.accents[0]! : t.accents[1]!
            return (
              <div key={`${b.label}-${i}`} style={{ display: "flex", alignItems: "center", margin: "30px 0" }}>
                <div style={{ width: 330, textAlign: "right", paddingRight: 30, fontFamily: FONT_HAND, fontSize: 48, color: t.ink, opacity: Math.min(1, p * 3) }}>{b.label}</div>
                <div style={{ flex: 1, position: "relative", height: 70 }}>
                  <div style={{ width: `${(b.value / max) * 100 * p}%`, height: "100%", background: `${col}d9`, border: `5px solid ${t.ink}`, borderRadius: 10, boxSizing: "border-box", filter: "url(#pp-wobble)" }} />
                </div>
                <div style={{ width: 230, paddingLeft: 24, fontFamily: FONT_MARKER, fontWeight: 700, fontSize: 56, color: col, opacity: Math.min(1, p * 3) }}>{b.displayValue ?? b.value}</div>
              </div>
            )
          })}
        </div>
      </Center>
    </PaperStage>
  )
}

// --------------------------------------------------------------------------------------
// Timeline
// --------------------------------------------------------------------------------------

export const TimelineCardPaper: React.FC<{ items: { time: string; label: string }[]; title?: string; frame: number; fps: number }> = ({ items, title, frame, fps }) => {
  const t = usePaperTheme()
  return (
    <PaperStage frame={frame}>
      <Title text={title} frame={frame} fps={fps} />
      <div style={{ position: "absolute", left: 200, right: 200, top: 560, height: 8, background: t.ink, borderRadius: 4, transformOrigin: "left", transform: `scaleX(${draw(frame, 4, 40)})`, filter: "url(#pp-wobble)" }} />
      {items.map((it, i) => {
        const x = items.length === 1 ? 50 : (i / (items.length - 1)) * 100
        const p = appear(frame, fps, 12 + i * 14)
        const up = i % 2 === 0
        const col = t.accents[i % 4]!
        return (
          <React.Fragment key={`${it.time}-${i}`}>
            <div style={{ position: "absolute", left: `${12 + x * 0.76}%`, top: 538, width: 52, height: 52, marginLeft: -26, borderRadius: "50%", background: PAPER, border: `8px solid ${col}`, transform: `scale(${p})`, filter: "url(#pp-wobble)" }} />
            <div style={{ position: "absolute", left: `${12 + x * 0.76}%`, top: up ? 330 : 628, width: 360, marginLeft: -180, textAlign: "center", opacity: Math.min(1, p * 1.5), transform: `translateY(${interpolate(p, [0, 1], [up ? 20 : -20, 0])}px)` }}>
              <div style={{ fontFamily: FONT_MARKER, fontWeight: 700, fontSize: 72, color: col, lineHeight: 1 }}>{it.time}</div>
              <div style={{ fontFamily: FONT_HAND, fontSize: 42, color: t.ink, marginTop: 8, lineHeight: 1.12 }}>{it.label}</div>
            </div>
          </React.Fragment>
        )
      })}
    </PaperStage>
  )
}

// --------------------------------------------------------------------------------------
// Quote + CTA
// --------------------------------------------------------------------------------------

export const QuoteCardPaper: React.FC<{ text: string; attribution: string; frame: number; fps: number }> = ({ text, attribution, frame, fps }) => {
  const t = usePaperTheme()
  const p = appear(frame, fps, 2)
  return (
    <PaperStage frame={frame}>
      <Center style={{ padding: "90px 230px" }}>
        <div style={{ fontFamily: FONT_MARKER, fontWeight: 700, fontSize: 210, lineHeight: 0.5, color: t.accents[0], height: 80, alignSelf: "flex-start", opacity: p }}>“</div>
        <div style={{ fontFamily: FONT_HAND, fontSize: text.length > 90 ? 70 : 88, lineHeight: 1.14, color: t.ink, opacity: Math.min(1, p * 1.5), transform: `translateY(${interpolate(p, [0, 1], [24, 0])}px)` }}>{text}</div>
        <div style={{ alignSelf: "flex-end", marginTop: 40, fontFamily: FONT_MARKER, fontWeight: 700, fontSize: 56, color: t.soft, opacity: draw(frame, 16, 14) }}>— {attribution}</div>
      </Center>
    </PaperStage>
  )
}

export const CtaCard: React.FC<{ text?: string; frame: number; fps: number }> = ({ text = "Like and subscribe.", frame, fps }) => {
  const t = usePaperTheme()
  const p = appear(frame, fps, 3)
  const bell = Math.sin(Math.max(0, frame - 20) / 3) * 12 * Math.exp(-Math.max(0, frame - 20) / 40)
  return (
    <PaperStage frame={frame}>
      <Center>
        <div style={{ display: "flex", alignItems: "center", gap: 70, opacity: Math.min(1, p * 1.5), transform: `scale(${interpolate(p, [0, 1], [0.85, 1])})` }}>
          <ThumbsUp size={190} color={t.accents[1]} strokeWidth={3.2} />
          <div style={{ fontFamily: FONT_MARKER, fontWeight: 700, fontSize: 130, color: t.ink, lineHeight: 1 }}>{text}</div>
          <div style={{ transform: `rotate(${bell}deg)`, transformOrigin: "50% 10%" }}>
            <Bell size={190} color={t.accents[0]} strokeWidth={3.2} />
          </div>
        </div>
      </Center>
    </PaperStage>
  )
}

// --------------------------------------------------------------------------------------
// Flat map
// --------------------------------------------------------------------------------------

type LonLat = [number, number]
interface MapGeometry {
  features: { type: "Feature"; id?: string | number; properties: { name: string }; geometry: unknown }[]
}

let worldCache: MapGeometry | null = null
function world(): MapGeometry {
  if (!worldCache) {
    worldCache = feature(WORLD_110M, (WORLD_110M as unknown as { objects: { countries: never } }).objects.countries) as unknown as MapGeometry
  }
  return worldCache
}

export const MapCard: React.FC<{
  highlight?: string[]
  pins?: { label: string; lon: number; lat: number }[]
  route?: { from: LonLat; to: LonLat; label?: string }
  title?: string
  frame: number
  fps: number
}> = ({ highlight = [], pins = [], route, title, frame, fps }) => {
  const t = usePaperTheme()
  const W = 1640
  const H = 720
  const countries = world().features
  const wanted = highlight.map((h) => h.toLowerCase())
  const isHi = (name: string) => wanted.some((w) => name.toLowerCase().includes(w) || w.includes(name.toLowerCase()))
  const hiFeatures = countries.filter((c) => isHi(c.properties.name))

  const focusPoints: LonLat[] = [...pins.map((p): LonLat => [p.lon, p.lat]), ...(route ? [route.from, route.to] : [])]
  const fitTarget = {
    type: "FeatureCollection",
    features: [
      ...hiFeatures,
      ...focusPoints.map((c) => ({ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: c } })),
    ],
  }
  const projection = geoNaturalEarth1()
  if (fitTarget.features.length > 0) {
    // Fit to what the beat talks about, but never zoom in tighter than a country-sized window.
    projection.fitExtent([[110, 90], [W - 110, H - 90]], fitTarget as never)
    if ((projection.scale() ?? 0) > 2600) projection.scale(2600)
  } else {
    projection.fitExtent([[40, 40], [W - 40, H - 40]], { type: "Sphere" } as never)
  }
  const path = geoPath(projection)
  const reveal = draw(frame, 0, 18)
  const proj = (c: LonLat): [number, number] => (projection(c) ?? [0, 0]) as [number, number]
  const routeLine = route
    ? {
        type: "LineString" as const,
        coordinates: Array.from({ length: 41 }, (_, i) => geoInterpolate(route.from, route.to)(i / 40)),
      }
    : null
  const routeD = routeLine ? path(routeLine as never) : null

  return (
    <PaperStage frame={frame}>
      <Title text={title} frame={frame} fps={fps} />
      <div style={{ position: "absolute", left: (1920 - W) / 2, top: title ? 170 : 110, width: W, height: H, opacity: reveal }}>
        <svg width={W} height={H}>
          <g filter="url(#pp-wobble)">
            {countries.map((c) => {
              const hi = isHi(c.properties.name)
              return (
                <path
                  key={c.properties.name}
                  d={path(c as never) ?? ""}
                  fill={hi ? `${t.accents[0]}b3` : PAPER_DARK}
                  stroke={t.ink}
                  strokeWidth={hi ? 3.2 : 1.4}
                  strokeLinejoin="round"
                />
              )
            })}
          </g>
          {routeD ? (
            <path d={routeD} fill="none" stroke={t.accents[3]} strokeWidth={8} strokeDasharray="4 18" strokeLinecap="round" pathLength={1} style={{ strokeDashoffset: 0 }} opacity={draw(frame, 14, 30)} />
          ) : null}
          {pins.map((p, i) => {
            const [x, y] = proj([p.lon, p.lat])
            const pp = appear(frame, fps, 14 + i * 10)
            const right = x < W - 420
            return (
              <g key={`${p.label}-${i}`} transform={`translate(${x},${y})`} opacity={Math.min(1, pp * 1.5)}>
                <circle r={16 * pp} fill={t.accents[0]} stroke={t.ink} strokeWidth={4} />
                <text x={right ? 28 : -28} y={10} textAnchor={right ? "start" : "end"} fontFamily={FONT_MARKER} fontWeight={700} fontSize={54} fill={t.ink} stroke={PAPER} strokeWidth={9} paintOrder="stroke">
                  {p.label}
                </text>
              </g>
            )
          })}
          {route?.label && routeLine ? (
            (() => {
              const mid = proj(geoInterpolate(route.from, route.to)(0.5) as LonLat)
              return (
                <text x={mid[0]} y={mid[1] - 26} textAnchor="middle" fontFamily={FONT_HAND} fontSize={46} fill={t.ink} stroke={PAPER} strokeWidth={9} paintOrder="stroke" opacity={draw(frame, 30, 12)}>
                  {route.label}
                </text>
              )
            })()
          ) : null}
        </svg>
      </div>
    </PaperStage>
  )
}

// --------------------------------------------------------------------------------------
// Illustration plate (generated or hand-supplied image + camera move)
// --------------------------------------------------------------------------------------

export type IllustrationMotion = "push" | "pull" | "pan-left" | "pan-right" | "rise"

/**
 * Full-frame illustration with a slow camera move. `imageKey` resolves through the episode photo catalog, so
 * generated illustrations are staged exactly like Commons photos. Optional caption sits on a paper label.
 */
export const IllustrationPlate: React.FC<{
  imageKey: string
  frame: number
  fps: number
  durationInFrames: number
  motion?: IllustrationMotion
  caption?: string
}> = ({ imageKey, frame, fps, durationInFrames, motion = "push", caption }) => {
  const { assetBaseUrl, photos } = useEpisodeAssets()
  const t = usePaperTheme()
  const entry = photos?.[imageKey.trim().toLowerCase()]
  const prog = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 1], clamp)
  const [scale, tx, ty] =
    motion === "pull" ? [interpolate(prog, [0, 1], [1.16, 1.03]), 0, 0]
    : motion === "pan-left" ? [1.14, interpolate(prog, [0, 1], [30, -30]), 0]
    : motion === "pan-right" ? [1.14, interpolate(prog, [0, 1], [-30, 30]), 0]
    : motion === "rise" ? [1.14, 0, interpolate(prog, [0, 1], [26, -26])]
    : [interpolate(prog, [0, 1], [1.03, 1.15]), 0, 0]
  const src = entry ? `${assetBaseUrl.replace(/\/+$/, "")}/${entry.file.replace(/^\/+/, "")}` : ""
  const p = appear(frame, fps, 4)
  return (
    <AbsoluteFill style={{ background: PAPER, overflow: "hidden" }}>
      <PaperDefs seed={0} />
      {src ? (
        <Img src={src} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: `translate(${tx}px, ${ty}px) scale(${scale})`, opacity: interpolate(frame, [0, 6], [0, 1], clamp) }} />
      ) : null}
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: 0.06, mixBlendMode: "multiply" }}>
        <rect width="100%" height="100%" filter="url(#pp-grain)" />
      </svg>
      {caption ? (
        <div style={{ position: "absolute", left: 80, top: 70, maxWidth: 1100, background: PAPER, border: `5px solid ${t.ink}`, borderRadius: 14, padding: "12px 30px", fontFamily: FONT_MARKER, fontWeight: 700, fontSize: 60, color: t.ink, opacity: Math.min(1, p * 1.5), transform: `translateY(${interpolate(p, [0, 1], [20, 0])}px) rotate(-1.2deg)` }}>
          {caption}
        </div>
      ) : null}
    </AbsoluteFill>
  )
}

// --------------------------------------------------------------------------------------
// Hook card (pattern interrupt: ink background, marker highlight)
// --------------------------------------------------------------------------------------

/** High-contrast opener: cream marker words on ink, emphasis words get a highlighter swipe. */
export const HookCard: React.FC<{ text: string; emphasis?: string[]; frame: number; fps: number }> = ({ text, emphasis = [], frame, fps }) => {
  const t = usePaperTheme()
  const words = text.split(/\s+/).filter(Boolean)
  const em = new Set(emphasis.map((e) => e.toLowerCase().replace(/[^a-z0-9']/g, "")))
  const size = text.length <= 30 ? 140 : text.length <= 60 ? 112 : 88
  const shake = frame < 8 ? Math.sin(frame * 2.3) * (8 - frame) * 1.2 : 0
  return (
    <AbsoluteFill style={{ background: INK, overflow: "hidden" }}>
      <PaperDefs seed={Math.floor(frame / 5) % 4} />
      <Center style={{ transform: `translateX(${shake}px)` }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: `0 ${size * 0.26}px`, maxWidth: 1600, textAlign: "center" }}>
          {words.map((w, i) => {
            const p = appear(frame, fps, 2 + i * 3)
            const isEm = em.has(w.toLowerCase().replace(/[^a-z0-9']/g, ""))
            const hl = draw(frame, 6 + i * 3, 8)
            return (
              <span key={`${w}-${i}`} style={{ position: "relative", display: "inline-block", fontFamily: FONT_MARKER, fontWeight: 700, fontSize: size, lineHeight: 1.12, color: isEm ? INK : PAPER, opacity: Math.min(1, p * 1.8), transform: `scale(${interpolate(p, [0, 1], [1.4, 1])})` }}>
                {isEm ? (
                  <span style={{ position: "absolute", left: -10, right: -10, top: "18%", bottom: "8%", background: t.accents[2], borderRadius: 10, transformOrigin: "left", transform: `scaleX(${hl}) rotate(-1.5deg)`, zIndex: 0 }} />
                ) : null}
                <span style={{ position: "relative", zIndex: 1 }}>{w}</span>
              </span>
            )
          })}
        </div>
      </Center>
    </AbsoluteFill>
  )
}

// --------------------------------------------------------------------------------------
// Captions
// --------------------------------------------------------------------------------------

interface CaptionWord {
  text: string
  startSec: number
  endSec: number
}

/** Groups words into short caption phrases (max 5 words / ~30 characters, breaking after punctuation). */
export function groupCaptionPhrases(words: CaptionWord[], maxWords = 5, maxChars = 30): { words: CaptionWord[]; start: number; end: number }[] {
  const phrases: { words: CaptionWord[]; start: number; end: number }[] = []
  let cur: CaptionWord[] = []
  const flush = () => {
    if (cur.length) phrases.push({ words: cur, start: cur[0]!.startSec, end: cur[cur.length - 1]!.endSec })
    cur = []
  }
  for (const w of words) {
    const len = cur.reduce((a, x) => a + x.text.length + 1, 0)
    if (cur.length >= maxWords || (cur.length > 0 && len + w.text.length > maxChars)) flush()
    cur.push(w)
    if (/[.!?;:,]$/.test(w.text)) flush()
  }
  flush()
  return phrases
}

/**
 * Subtitles that belong to the notebook: a paper label with an ink border, handwritten marker text, and the
 * word being spoken right now highlighted in the accent colour. Sits low and centred, under every scene.
 */
export const PaperCaptions: React.FC<{ words: CaptionWord[]; frame: number; fps: number; vertical?: boolean }> = ({ words, frame, fps, vertical }) => {
  const t = usePaperTheme()
  const phrases = React.useMemo(() => (vertical ? groupCaptionPhrases(words, 3, 18) : groupCaptionPhrases(words)), [words, vertical])
  const now = frame / fps
  let idx = -1
  for (let i = 0; i < phrases.length; i++) {
    const next = phrases[i + 1]
    const holdUntil = next ? Math.min(next.start, phrases[i]!.end + 0.6) : phrases[i]!.end + 0.6
    if (now >= phrases[i]!.start - 0.04 && now < holdUntil) {
      idx = i
      break
    }
  }
  if (idx < 0) return null
  const ph = phrases[idx]!
  const local = Math.max(0, Math.round((now - ph.start) * fps))
  const pop = spring({ frame: local, fps, config: { damping: 15, stiffness: 220 } })
  return (
    <div style={{ position: "absolute", left: 0, right: 0, ...(vertical ? { top: 1420 } : { bottom: 58 }), display: "flex", justifyContent: "center", pointerEvents: "none", zIndex: 60 }}>
      <div
        style={{
          background: "rgba(246,240,224,0.95)",
          border: `4px solid ${INK}`,
          borderRadius: 16,
          padding: "8px 28px 12px",
          boxShadow: "0 10px 26px rgba(31,41,51,0.25)",
          transform: `scale(${interpolate(pop, [0, 1], [0.9, 1])}) rotate(${idx % 2 ? 0.6 : -0.6}deg)`,
          fontFamily: FONT_MARKER,
          fontWeight: 700,
          fontSize: vertical ? 92 : 60,
          lineHeight: 1.1,
          color: INK,
          whiteSpace: "nowrap",
        }}
      >
        {ph.words.map((w, i) => {
          const active = now >= w.startSec - 0.03 && now < (ph.words[i + 1]?.startSec ?? w.endSec + 0.25)
          return (
            <span key={`${w.text}-${i}`} style={{ color: active ? t.accents[0] : INK, marginRight: i < ph.words.length - 1 ? 16 : 0 }}>
              {w.text}
            </span>
          )
        })}
      </div>
    </div>
  )
}

// --------------------------------------------------------------------------------------
// Thumbnail
// --------------------------------------------------------------------------------------

/**
 * Click-worthy thumbnail: one big illustration (a face with emotion + the key object), 1-4 huge words on a bold
 * plate that ADD to the title instead of repeating it, and one curiosity mark (arrow, circle or "?") pointing at
 * the subject. Built to read at phone size. Rendered at 1920x1080 and scaled to 1280x720.
 */
export const ThumbnailPlate: React.FC<{
  imageKey?: string
  text: string
  emphasis?: string[]
  mark?: "arrow" | "circle" | "question" | "none"
  side?: "left" | "right"
  frame: number
}> = ({ imageKey, text, emphasis = [], mark = "arrow", side = "left", frame }) => {
  const { assetBaseUrl, photos } = useEpisodeAssets()
  const t = usePaperTheme()
  const entry = imageKey ? photos?.[imageKey.trim().toLowerCase()] : undefined
  const src = entry ? `${assetBaseUrl.replace(/\/+$/, "")}/${entry.file.replace(/^\/+/, "")}` : ""
  const words = text.split(/\s+/).filter(Boolean).slice(0, 5)
  const em = new Set(emphasis.map((e) => e.toLowerCase().replace(/[^a-z0-9']/g, "")))
  const left = side === "left"
  // One word per line, sized so the longest word fills the ~820 px text column (big enough to read on a phone).
  const longest = Math.max(...words.map((w) => w.length), 1)
  const size = Math.round(Math.min(270, Math.max(130, 820 / (0.6 * longest))))
  const outline = [-5, 0, 5].flatMap((x) => [-5, 0, 5].map((y) => `${x}px ${y}px 0 ${PAPER}`)).join(", ")
  return (
    <AbsoluteFill style={{ background: PAPER, overflow: "hidden" }}>
      <PaperDefs seed={frame % 4} />
      {src ? (
        <Img
          src={src}
          style={{
            position: "absolute",
            top: 0,
            [left ? "right" : "left"]: 0,
            // Picture keeps to its own side so the subject is never hidden behind the words.
            width: 1180,
            height: 1080,
            objectFit: "cover",
            objectPosition: "50% 40%",
            filter: "saturate(1.25) contrast(1.12) brightness(1.03)",
          }}
        />
      ) : null}
      {/* fade the picture into the text side so the words sit on a clean, high-contrast field */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: left
            ? `linear-gradient(90deg, ${PAPER} 0%, ${PAPER} 38%, rgba(246,240,224,0.6) 42%, rgba(246,240,224,0) 47%)`
            : `linear-gradient(270deg, ${PAPER} 0%, ${PAPER} 38%, rgba(246,240,224,0.6) 42%, rgba(246,240,224,0) 47%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          [left ? "left" : "right"]: 60,
          width: 820,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: left ? "flex-start" : "flex-end",
          textAlign: left ? "left" : "right",
        }}
      >
        {words.map((w, i) => {
          const isEm = em.has(w.toLowerCase().replace(/[^a-z0-9']/g, "")) || (em.size === 0 && i === words.length - 1)
          return (
            <div
              key={`${w}-${i}`}
              style={{
                position: "relative",
                fontFamily: FONT_MARKER,
                fontWeight: 700,
                fontSize: size,
                lineHeight: 0.92,
                letterSpacing: "-0.02em",
                color: isEm ? PAPER : INK,
                padding: isEm ? "6px 22px 14px" : "0 4px",
                margin: "4px 0",
                background: isEm ? t.accents[0] : "transparent",
                borderRadius: isEm ? 18 : 0,
                transform: `rotate(${isEm ? -2.5 : i % 2 ? 1 : -1}deg)`,
                textShadow: isEm ? "0 6px 0 rgba(31,41,51,0.35)" : outline,
                boxShadow: isEm ? "0 14px 0 rgba(31,41,51,0.9)" : "none",
                textTransform: "uppercase",
              }}
            >
              {w}
            </div>
          )
        })}
      </div>
      {mark !== "none" ? (
        <svg width="1920" height="1080" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <g filter="url(#pp-wobble)" fill="none" stroke={t.accents[0]} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round">
            {mark === "arrow" ? (
              left ? (
                <path d="M760,820 C900,880 1040,820 1120,700 M1060,690 L1125,695 L1110,760" />
              ) : (
                <path d="M1160,820 C1020,880 880,820 800,700 M860,690 L795,695 L810,760" />
              )
            ) : mark === "circle" ? (
              <ellipse cx={left ? 1330 : 590} cy={500} rx={320} ry={300} />
            ) : (
              <text x={left ? 1700 : 160} y={300} fontSize={360} fontFamily={FONT_MARKER} fontWeight={700} fill={t.accents[2]} stroke={INK} strokeWidth={10} textAnchor="middle">?</text>
            )}
          </g>
        </svg>
      ) : null}
      <div style={{ position: "absolute", inset: 0, boxShadow: "inset 0 0 0 14px " + INK, pointerEvents: "none" }} />
    </AbsoluteFill>
  )
}
