import React from "react"
import { interpolate, spring } from "remotion"

/** Smooth cubic easing helpers (better-motion discipline: never linear robotic slides). */
export const easeOutCubic = (t: number): number => {
  const c = Math.max(0, Math.min(1, t))
  return 1 - (1 - c) ** 3
}

export const easeInOutCubic = (t: number): number => {
  const c = Math.max(0, Math.min(1, t))
  return c < 0.5 ? 4 * c * c * c : 1 - (-2 * c + 2) ** 3 / 2
}

/**
 * Subtle cinematic camera wrapper (push-in, pull-out, pan, or impact shake).
 * Gives every bespoke SVG scene filmic depth instead of looking flat/static.
 */
export const CameraMove: React.FC<{
  frame: number
  durationInFrames: number
  zoomFrom?: number
  zoomTo?: number
  panXFrom?: number
  panXTo?: number
  panYFrom?: number
  panYTo?: number
  shakeAt?: number
  shakeStrength?: number
  children: React.ReactNode
}> = ({
  frame,
  durationInFrames,
  zoomFrom = 1.0,
  zoomTo = 1.05,
  panXFrom = 0,
  panXTo = 0,
  panYFrom = 0,
  panYTo = 0,
  shakeAt,
  shakeStrength = 14,
  children,
}) => {
  const t = easeInOutCubic(frame / Math.max(1, durationInFrames))
  const scale = zoomFrom + (zoomTo - zoomFrom) * t
  const tx = panXFrom + (panXTo - panXFrom) * t
  const ty = panYFrom + (panYTo - panYFrom) * t

  let sx = 0
  let sy = 0
  if (shakeAt !== undefined && frame >= shakeAt) {
    const decay = Math.max(0, 1 - (frame - shakeAt) / 18)
    sx = Math.sin(frame * 3.9) * shakeStrength * decay
    sy = Math.cos(frame * 4.5) * (shakeStrength * 0.7) * decay
  }

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        transform: `translate(${tx + sx}px, ${ty + sy}px) scale(${scale})`,
        transformOrigin: "center center",
      }}
    >
      {children}
    </div>
  )
}

/** Translucent dark-tech glass panel with spring entrance and accent edge. */
export const GlassCard: React.FC<{
  frame: number
  fps: number
  delay?: number
  accent?: string
  style?: React.CSSProperties
  children: React.ReactNode
}> = ({ frame, fps, delay = 0, accent = "#38bdf8", style, children }) => {
  const enter = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 16, stiffness: 130 } })
  return (
    <div
      style={{
        background: "rgba(12, 16, 24, 0.86)",
        border: `1px solid ${accent}44`,
        borderLeft: `4px solid ${accent}`,
        borderRadius: 14,
        padding: "20px 26px",
        boxShadow: "0 20px 50px rgba(0, 0, 0, 0.55)",
        opacity: Math.min(1, enter * 1.4),
        transform: `translateY(${interpolate(enter, [0, 1], [22, 0])}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  )
}

/** Uppercase monospace section badge with subtle glowing indicator dot. */
export const StageBadge: React.FC<{ label: string; color?: string }> = ({ label, color = "#38bdf8" }) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 10,
      fontFamily: "Consolas, ui-monospace, monospace",
      fontSize: 16,
      letterSpacing: "0.14em",
      textTransform: "uppercase",
      color,
    }}
  >
    <span style={{ width: 8, height: 8, borderRadius: "50%", background: color, boxShadow: `0 0 12px ${color}` }} />
    {label}
  </div>
)

/** Animated counting number with prefix/suffix formatting. */
export const DataCounter: React.FC<{
  frame: number
  startFrame?: number
  durationFrames?: number
  from?: number
  to: number
  decimals?: number
  prefix?: string
  suffix?: string
  color?: string
  fontSize?: number
}> = ({
  frame,
  startFrame = 4,
  durationFrames = 32,
  from = 0,
  to,
  decimals = 0,
  prefix = "",
  suffix = "",
  color = "#f59e0b",
  fontSize = 84,
}) => {
  const t = easeOutCubic((frame - startFrame) / Math.max(1, durationFrames))
  const val = from + (to - from) * t
  const text = decimals > 0 ? val.toFixed(decimals) : Math.round(val).toLocaleString("en-US")
  return (
    <span
      style={{
        fontFamily: "Inter, Segoe UI, Arial, sans-serif",
        fontSize,
        fontWeight: 900,
        letterSpacing: "-0.03em",
        color,
        lineHeight: 1,
      }}
    >
      {prefix}
      {text}
      {suffix}
    </span>
  )
}

/** SVG animated force/flow arrow that draws itself cleanly between (x1,y1) and (x2,y2). */
export const ForceArrow: React.FC<{
  x1: number
  y1: number
  x2: number
  y2: number
  progress: number
  color?: string
  strokeWidth?: number
  label?: string
}> = ({ x1, y1, x2, y2, progress, color = "#f59e0b", strokeWidth = 5, label }) => {
  const p = easeOutCubic(progress)
  if (p <= 0.01) return null
  const cx = x1 + (x2 - x1) * p
  const cy = y1 + (y2 - y1) * p
  const angle = Math.atan2(y2 - y1, x2 - x1)
  const head = 16
  const hx1 = cx - head * Math.cos(angle - Math.PI / 6)
  const hy1 = cy - head * Math.sin(angle - Math.PI / 6)
  const hx2 = cx - head * Math.cos(angle + Math.PI / 6)
  const hy2 = cy - head * Math.sin(angle + Math.PI / 6)
  const mx = (x1 + x2) / 2
  const my = (y1 + y2) / 2 - 14

  return (
    <g>
      <line x1={x1} y1={y1} x2={cx} y2={cy} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
      <polygon points={`${cx},${cy} ${hx1},${hy1} ${hx2},${hy2}`} fill={color} />
      {label && p > 0.65 ? (
        <text
          x={mx}
          y={my}
          fill={color}
          fontSize="18"
          fontFamily="Consolas, monospace"
          fontWeight="700"
          textAnchor="middle"
          opacity={Math.min(1, (p - 0.65) * 3)}
        >
          {label}
        </text>
      ) : null}
    </g>
  )
}

/** SVG animated technical callout pin with leader line and crisp label. */
export const CalloutPin: React.FC<{
  x: number
  y: number
  dx?: number
  dy?: number
  label: string
  sublabel?: string
  progress: number
  color?: string
}> = ({ x, y, dx = 90, dy = -60, label, sublabel, progress, color = "#38bdf8" }) => {
  const p = easeOutCubic(progress)
  if (p <= 0.02) return null
  const ex = x + dx * p
  const ey = y + dy * p
  const anchor = dx >= 0 ? "start" : "end"
  const tx = dx >= 0 ? ex + 10 : ex - 10
  return (
    <g opacity={Math.min(1, p * 1.6)}>
      <circle cx={x} cy={y} r={6} fill={color} />
      <circle cx={x} cy={y} r={14 * p} fill="none" stroke={color} strokeWidth="2" opacity={0.45} />
      <polyline points={`${x},${y} ${ex},${ey}`} fill="none" stroke={color} strokeWidth="2.5" />
      <text x={tx} y={ey - 4} fill="#f4f4f5" fontSize="20" fontFamily="Consolas, monospace" fontWeight="700" textAnchor={anchor}>
        {label}
      </text>
      {sublabel ? (
        <text x={tx} y={ey + 18} fill="#9ca3af" fontSize="15" fontFamily="Consolas, monospace" textAnchor={anchor}>
          {sublabel}
        </text>
      ) : null}
    </g>
  )
}

/** SVG expanding pulse ring for impacts, beacons, radar pings, or failure points. */
export const PulseRing: React.FC<{
  cx: number
  cy: number
  frame: number
  maxRadius?: number
  color?: string
}> = ({ cx, cy, frame, maxRadius = 90, color = "#ef4444" }) => {
  const t = (frame % 45) / 45
  return (
    <circle
      cx={cx}
      cy={cy}
      r={10 + t * maxRadius}
      fill="none"
      stroke={color}
      strokeWidth={3 * (1 - t)}
      opacity={1 - t}
    />
  )
}
