import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react"
import { AbsoluteFill, Easing, Img, continueRender, delayRender, interpolate, spring, useVideoConfig } from "remotion"
import { ThreeCanvas } from "@remotion/three"
import { useThree } from "@react-three/fiber"
import { loadFont as loadSpaceGrotesk } from "@remotion/google-fonts/SpaceGrotesk"
import { loadFont as loadJetBrainsMono } from "@remotion/google-fonts/JetBrainsMono"
import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import * as maplibregl from "maplibre-gl"
import * as turf from "@turf/turf"
import { area as d3Area, curveCatmullRom, line as d3Line } from "d3-shape"
import { scaleLinear } from "d3-scale"

const isBrowser = typeof window !== "undefined" && typeof document !== "undefined"

// Load broadcast editorial fonts in Chromium (safe no-op fallback during Node SSR validation)
const displayFontInfo = isBrowser
  ? loadSpaceGrotesk("normal", { weights: ["500", "700"], subsets: ["latin"] })
  : { fontFamily: "Space Grotesk, Inter, system-ui, sans-serif" }
const monoFontInfo = isBrowser
  ? loadJetBrainsMono("normal", { weights: ["500", "700"], subsets: ["latin"] })
  : { fontFamily: "JetBrains Mono, Consolas, ui-monospace, monospace" }

export const FONT_DISPLAY = displayFontInfo.fontFamily
export const FONT_MONO = monoFontInfo.fontFamily

export interface DocumentaryPalette {
  id: string
  bg: string
  bgAlt: string
  grid: string
  primary: string
  secondary: string
  danger: string
  ok: string
  text: string
  muted: string
}

export const DOCUMENTARY_PALETTES: readonly DocumentaryPalette[] = [
  {
    id: "sonar-cyan",
    bg: "#06090f",
    bgAlt: "#0d1422",
    grid: "rgba(56, 189, 248, 0.055)",
    primary: "#38bdf8",
    secondary: "#f59e0b",
    danger: "#ef4444",
    ok: "#10b981",
    text: "#f4f6fb",
    muted: "#94a3b8",
  },
  {
    id: "industrial-amber",
    bg: "#090807",
    bgAlt: "#171310",
    grid: "rgba(245, 158, 11, 0.05)",
    primary: "#f59e0b",
    secondary: "#38bdf8",
    danger: "#f43f5e",
    ok: "#22c55e",
    text: "#fafaf9",
    muted: "#a8a29e",
  },
  {
    id: "cobalt-blueprint",
    bg: "#050a14",
    bgAlt: "#0c1930",
    grid: "rgba(96, 165, 250, 0.065)",
    primary: "#60a5fa",
    secondary: "#34d399",
    danger: "#fb7185",
    ok: "#34d399",
    text: "#eff6ff",
    muted: "#93c5fd",
  },
  {
    id: "classified-crimson",
    bg: "#0a0608",
    bgAlt: "#190e13",
    grid: "rgba(244, 63, 94, 0.05)",
    primary: "#fb7185",
    secondary: "#fbbf24",
    danger: "#ef4444",
    ok: "#2dd4bf",
    text: "#fff1f2",
    muted: "#fda4af",
  },
  {
    id: "obsidian-emerald",
    bg: "#050b09",
    bgAlt: "#0c1c17",
    grid: "rgba(52, 211, 153, 0.055)",
    primary: "#34d399",
    secondary: "#38bdf8",
    danger: "#f87171",
    ok: "#10b981",
    text: "#ecfdf5",
    muted: "#86efac",
  },
] as const

export function getEpisodePalette(seed: number | string = 0): DocumentaryPalette {
  const idx =
    typeof seed === "number"
      ? Math.abs(seed) % DOCUMENTARY_PALETTES.length
      : Math.abs([...seed].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)) % DOCUMENTARY_PALETTES.length
  return DOCUMENTARY_PALETTES[idx]!
}

export interface EpisodeAssetContextValue {
  assetBaseUrl: string
  models: Record<string, { file: string; title: string; source: string; attribution: string }>
  icons: Record<string, { body: string; width: number; height: number }>
  /** Real photographs (Wikimedia Commons) staged for this episode, keyed by `photoKey`. */
  photos?: Record<string, { file: string; title: string; credit: string; width: number; height: number }>
  palette: DocumentaryPalette
}

export const EpisodeAssetContext = createContext<EpisodeAssetContextValue>({
  assetBaseUrl: "",
  models: {},
  icons: {},
  photos: {},
  palette: DOCUMENTARY_PALETTES[0]!,
})

export const useEpisodeAssets = (): EpisodeAssetContextValue => useContext(EpisodeAssetContext)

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
  zoomTo = 1.045,
  panXFrom = 0,
  panXTo = 0,
  panYFrom = 0,
  panYTo = 0,
  shakeAt,
  shakeStrength = 12,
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
        position: "relative",
        overflow: "hidden",
        fontFamily: FONT_DISPLAY,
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
}> = ({ frame, fps, delay = 0, accent, style, children }) => {
  const { palette } = useEpisodeAssets()
  const edge = accent ?? palette.primary
  const enter = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 18, stiffness: 130 } })
  return (
    <div
      style={{
        background: "rgba(9, 13, 22, 0.84)",
        backdropFilter: "blur(12px)",
        border: `1px solid ${edge}3d`,
        borderLeft: `4px solid ${edge}`,
        borderRadius: 12,
        padding: "20px 26px",
        boxShadow: "0 22px 54px rgba(0, 0, 0, 0.62)",
        fontFamily: FONT_DISPLAY,
        color: palette.text,
        opacity: Math.min(1, enter * 1.4),
        transform: `translateY(${interpolate(enter, [0, 1], [20, 0])}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  )
}

/** Uppercase monospace section badge with subtle glowing indicator dot. */
export const StageBadge: React.FC<{ label: string; color?: string }> = ({ label, color }) => {
  const { palette } = useEpisodeAssets()
  const c = color ?? palette.primary
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        fontFamily: FONT_MONO,
        fontSize: 15,
        fontWeight: 700,
        letterSpacing: "0.15em",
        textTransform: "uppercase",
        color: c,
      }}
    >
      <span style={{ width: 8, height: 8, borderRadius: "50%", background: c, boxShadow: `0 0 12px ${c}` }} />
      {label}
    </div>
  )
}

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
  durationFrames = 34,
  from = 0,
  to,
  decimals = 0,
  prefix = "",
  suffix = "",
  color,
  fontSize = 82,
}) => {
  const { palette } = useEpisodeAssets()
  const c = color ?? palette.secondary
  const t = easeOutCubic((frame - startFrame) / Math.max(1, durationFrames))
  const val = from + (to - from) * t
  const text = decimals > 0 ? val.toFixed(decimals) : Math.round(val).toLocaleString("en-US")
  return (
    <span
      style={{
        fontFamily: FONT_DISPLAY,
        fontSize,
        fontWeight: 700,
        letterSpacing: "-0.03em",
        color: c,
        lineHeight: 1,
        fontVariantNumeric: "tabular-nums",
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
          fontFamily={FONT_MONO}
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
      <text x={tx} y={ey - 4} fill="#f4f4f5" fontSize="20" fontFamily={FONT_DISPLAY} fontWeight="700" textAnchor={anchor}>
        {label}
      </text>
      {sublabel ? (
        <text x={tx} y={ey + 19} fill="#94a3b8" fontSize="15" fontFamily={FONT_MONO} textAnchor={anchor}>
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

/**
 * Render any pre-cached Iconify vector from the 275,000+ open-source icon catalog
 * (e.g. `mdi:bridge`, `mdi:submarine`, `mdi:airplane`, `mdi:satellite-variant`, `carbon:network-4`, `lucide:cpu`).
 * Never renders blank: falls back to a crisp technical hexagon crosshair if an unknown key is requested.
 */
export const IconifyIcon: React.FC<{
  name: string
  size?: number
  color?: string
  style?: React.CSSProperties
}> = ({ name, size = 48, color, style }) => {
  const { icons, palette } = useEpisodeAssets()
  const c = color ?? palette.primary
  const entry = icons[name.trim().toLowerCase()]
  if (!entry) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" style={style}>
        <polygon points="12 2 21 7 21 17 12 22 3 17 3 7 12 2" />
        <circle cx="12" cy="12" r="3.5" />
      </svg>
    )
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${entry.width} ${entry.height}`}
      style={{ color: c, display: "inline-block", flexShrink: 0, ...style }}
      dangerouslySetInnerHTML={{ __html: entry.body }}
    />
  )
}

/**
 * D3-powered smooth telemetry curve / area chart (zero freehand SVG polyline jank).
 * Animates line reveal + active playhead dot + optional critical threshold band.
 */
export const D3TelemetryChart: React.FC<{
  data: { label: string; value: number }[]
  frame: number
  startFrame?: number
  durationFrames?: number
  width?: number
  height?: number
  color?: string
  threshold?: number
  thresholdLabel?: string
  unit?: string
  title?: string
}> = ({
  data,
  frame,
  startFrame = 6,
  durationFrames = 54,
  width = 860,
  height = 380,
  color,
  threshold,
  thresholdLabel = "CRITICAL LIMIT",
  unit = "",
  title,
}) => {
  const { palette } = useEpisodeAssets()
  const stroke = color ?? palette.primary
  const safeData = data.length >= 2 ? data : [{ label: "T0", value: 10 }, { label: "T1", value: 45 }, { label: "T2", value: 82 }]
  const pad = { top: 44, right: 44, bottom: 52, left: 72 }
  const innerW = Math.max(100, width - pad.left - pad.right)
  const innerH = Math.max(80, height - pad.top - pad.bottom)

  const vals = safeData.map((d) => d.value)
  if (threshold !== undefined) vals.push(threshold)
  const lo = Math.min(...vals)
  const hi = Math.max(...vals)
  // When every value sits far above zero (e.g. a reservoir level of 1040-1200 ft) a zero baseline flattens the story,
  // so zoom the axis to the data with generous padding instead.
  const zoomed = lo > 0 && (hi - lo) / hi < 0.6
  const minV = zoomed ? Math.max(0, lo - (hi - lo) * 0.45) : Math.min(0, lo)
  const maxV = zoomed ? hi + (hi - lo) * 0.18 : Math.max(minV + 1, hi) * 1.12

  const xScale = scaleLinear().domain([0, safeData.length - 1]).range([0, innerW])
  const yScale = scaleLinear().domain([minV, maxV]).range([innerH, 0])

  const lineGen = d3Line<{ label: string; value: number }>()
    .x((_, i) => xScale(i))
    .y((d) => yScale(d.value))
    .curve(curveCatmullRom.alpha(0.5))

  const areaGen = d3Area<{ label: string; value: number }>()
    .x((_, i) => xScale(i))
    .y0(innerH)
    .y1((d) => yScale(d.value))
    .curve(curveCatmullRom.alpha(0.5))

  const linePath = lineGen(safeData) ?? ""
  const areaPath = areaGen(safeData) ?? ""
  const reveal = easeOutCubic((frame - startFrame) / Math.max(1, durationFrames))
  const clipId = `d3-clip-${width}-${height}-${safeData.length}`
  const gradId = `d3-grad-${width}-${height}-${safeData.length}`

  const activeFloat = reveal * (safeData.length - 1)
  const activeIdx = Math.min(safeData.length - 1, Math.max(0, Math.round(activeFloat)))
  const activePt = safeData[activeIdx]!
  const dotX = xScale(activeIdx)
  const dotY = yScale(activePt.value)
  const ticks = yScale.ticks(4)

  return (
    <div style={{ width, height, position: "relative" }}>
      {title ? (
        <div
          style={{
            position: "absolute",
            top: 4,
            left: pad.left,
            fontFamily: FONT_MONO,
            fontSize: 14,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: palette.muted,
          }}
        >
          {title}
        </div>
      ) : null}
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <defs>
          <clipPath id={clipId}>
            <rect x={0} y={-20} width={innerW * reveal} height={innerH + 40} />
          </clipPath>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity={0.34} />
            <stop offset="100%" stopColor={stroke} stopOpacity={0.0} />
          </linearGradient>
        </defs>
        <g transform={`translate(${pad.left}, ${pad.top})`}>
          {ticks.map((tVal, idx) => {
            const y = yScale(tVal)
            return (
              <g key={idx}>
                <line x1={0} y1={y} x2={innerW} y2={y} stroke="rgba(148,163,184,0.14)" strokeDasharray="4 6" />
                <text x={-12} y={y + 5} fill={palette.muted} fontSize="13" fontFamily={FONT_MONO} textAnchor="end">
                  {Math.round(tVal)}
                  {unit}
                </text>
              </g>
            )
          })}

          {threshold !== undefined ? (
            <g>
              <line
                x1={0}
                y1={yScale(threshold)}
                x2={innerW}
                y2={yScale(threshold)}
                stroke={palette.danger}
                strokeWidth={2}
                strokeDasharray="8 6"
              />
              <text
                x={8}
                y={yScale(threshold) - 10}
                fill={palette.danger}
                fontSize="18"
                fontFamily={FONT_MONO}
                fontWeight="700"
                textAnchor="start"
              >
                {thresholdLabel} ({threshold}
                {unit})
              </text>
            </g>
          ) : null}

          <g clipPath={`url(#${clipId})`}>
            <path d={areaPath} fill={`url(#${gradId})`} />
            <path d={linePath} fill="none" stroke={stroke} strokeWidth={4} strokeLinecap="round" />
          </g>

          {safeData.map((d, i) => {
            if (i > activeFloat + 0.25 && i !== 0) return null
            return (
              <text
                key={i}
                x={xScale(i)}
                y={innerH + 28}
                fill={palette.muted}
                fontSize="13"
                fontFamily={FONT_MONO}
                textAnchor="middle"
              >
                {d.label}
              </text>
            )
          })}

          {reveal > 0.02 ? (
            <g>
              <circle cx={dotX} cy={dotY} r={13} fill={stroke} opacity={0.22} />
              <circle cx={dotX} cy={dotY} r={6} fill="#ffffff" stroke={stroke} strokeWidth={3} />
              <text x={dotX} y={dotY - 16} fill="#ffffff" fontSize="16" fontFamily={FONT_MONO} fontWeight="700" textAnchor="middle">
                {activePt.value}
                {unit}
              </text>
            </g>
          ) : null}
        </g>
      </svg>
    </div>
  )
}

/**
 * Sleek investigative documentary Act / Chapter divider overlay or full-frame card
 * (LEMMiNO / Fern style: minimal thin rule, tracked monospace chapter number, bold Space Grotesk title).
 */
export const ActChapterCard: React.FC<{
  actLabel: string
  title: string
  subtitle?: string
  frame: number
  fps: number
  accent?: string
}> = ({ actLabel, title, subtitle, frame, fps, accent }) => {
  const { palette } = useEpisodeAssets()
  const c = accent ?? palette.primary
  const enter = spring({ frame, fps, config: { damping: 20, stiffness: 110 } })
  const lineW = interpolate(enter, [0, 1], [0, 320])
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none",
        textAlign: "center",
        padding: "0 140px",
      }}
    >
      <div
        style={{
          fontFamily: FONT_MONO,
          fontSize: 18,
          fontWeight: 700,
          letterSpacing: "0.32em",
          textTransform: "uppercase",
          color: c,
          opacity: enter,
          marginBottom: 16,
        }}
      >
        {actLabel}
      </div>
      <div style={{ width: lineW, height: 2, background: c, boxShadow: `0 0 18px ${c}`, marginBottom: 24 }} />
      <div
        style={{
          fontFamily: FONT_DISPLAY,
          fontSize: 72,
          fontWeight: 700,
          letterSpacing: "-0.03em",
          color: palette.text,
          lineHeight: 1.08,
          opacity: enter,
          transform: `translateY(${interpolate(enter, [0, 1], [24, 0])}px)`,
        }}
      >
        {title}
      </div>
      {subtitle ? (
        <div
          style={{
            marginTop: 18,
            fontFamily: FONT_MONO,
            fontSize: 20,
            color: palette.muted,
            letterSpacing: "0.06em",
            opacity: interpolate(frame, [10, 26], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          }}
        >
          {subtitle}
        </div>
      ) : null}
    </div>
  )
}

export type StudioShaderStyle = "clay" | "wireframe" | "metallic" | "xray"
export type Procedural3DKind =
  | "bridge"
  | "ship"
  | "aircraft"
  | "submarine"
  | "satellite"
  | "server"
  | "turbine"
  | "tower"
  | "pipeline"
  | "mechanism"

function makeStudioMaterial(shader: StudioShaderStyle, accentHex: string): THREE.Material {
  const accent = new THREE.Color(accentHex)
  if (shader === "wireframe") {
    return new THREE.MeshBasicMaterial({ color: accent, wireframe: true, transparent: true, opacity: 0.76 })
  }
  if (shader === "metallic") {
    return new THREE.MeshStandardMaterial({ color: new THREE.Color("#2b394f"), roughness: 0.28, metalness: 0.82 })
  }
  if (shader === "xray") {
    return new THREE.MeshPhysicalMaterial({
      color: accent,
      transparent: true,
      opacity: 0.42,
      roughness: 0.18,
      metalness: 0.1,
      depthWrite: false,
    })
  }
  // Default "clay" (Fern / Imperial architectural documentary matte clay)
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color("#d6deeb"),
    roughness: 0.72,
    metalness: 0.08,
  })
}

/**
 * Multi-mesh Three.js 3D engineering assembly shaded with the unified documentary material.
 * Used directly for animated structural cutaways/forces AND as an automatic zero-blank fallback for `<StudioModel3D>`.
 */
export const Procedural3DAssembly: React.FC<{
  kind?: Procedural3DKind
  shader?: StudioShaderStyle
  accent?: string
  progress?: number
  stress?: number
  spin?: number
}> = ({ kind = "mechanism", shader = "clay", accent = "#38bdf8", progress = 0.5, stress = 0, spin = 0 }) => {
  const mat = useMemo(() => makeStudioMaterial(shader, accent), [shader, accent])
  const accentMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(stress > 0.5 ? "#ef4444" : accent),
        emissive: new THREE.Color(stress > 0.5 ? "#ef4444" : accent),
        emissiveIntensity: 0.45,
        roughness: 0.35,
        metalness: 0.4,
      }),
    [accent, stress],
  )
  const wireOverlayMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: new THREE.Color(accent), wireframe: true, transparent: true, opacity: 0.16 }),
    [accent],
  )

  const sag = -stress * 0.38

  if (kind === "bridge") {
    return (
      <group rotation={[0, spin, 0]}>
        {/* Cable-stayed bridge deck + twin A-frame pylons + tensioned stay cables */}
        <mesh position={[0, 0.05 + sag * 0.5, 0]} material={mat}>
          <boxGeometry args={[4.4, 0.12, 0.62]} />
        </mesh>
        {[-1.25, 1.25].map((px, idx) => (
          <group key={idx} position={[px, 0, 0]}>
            <mesh position={[0, 0.85, 0.24]} rotation={[0.08, 0, 0]} material={mat}>
              <boxGeometry args={[0.16, 2.3, 0.16]} />
            </mesh>
            <mesh position={[0, 0.85, -0.24]} rotation={[-0.08, 0, 0]} material={mat}>
              <boxGeometry args={[0.16, 2.3, 0.16]} />
            </mesh>
            <mesh position={[0, -0.65, 0]} material={mat}>
              <cylinderGeometry args={[0.26, 0.34, 0.9, 16]} />
            </mesh>
            {[-0.95, -0.65, -0.35, 0.35, 0.65, 0.95].map((dx, ci) => {
              const len = Math.hypot(dx, 1.55)
              const ang = Math.atan2(dx, 1.55)
              const isStressed = stress > 0.3 && idx === 0 && ci >= 3
              return (
                <mesh
                  key={ci}
                  position={[dx / 2, 0.82 + (isStressed ? sag * 0.4 : 0), 0]}
                  rotation={[0, 0, -ang]}
                  material={isStressed ? accentMat : wireOverlayMat}
                >
                  <cylinderGeometry args={[0.014, 0.014, len, 8]} />
                </mesh>
              )
            })}
          </group>
        ))}
      </group>
    )
  }

  if (kind === "ship" || kind === "submarine") {
    const isSub = kind === "submarine"
    return (
      <group rotation={[0, spin, stress * 0.18]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={mat}>
          <capsuleGeometry args={[isSub ? 0.46 : 0.52, 2.6, 12, 24]} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]} material={wireOverlayMat}>
          <capsuleGeometry args={[isSub ? 0.465 : 0.525, 2.61, 8, 16]} />
        </mesh>
        {/* Conning tower / bridge superstructure */}
        <mesh position={[0.25, 0.62, 0]} material={mat}>
          <boxGeometry args={[isSub ? 0.65 : 1.05, 0.52, isSub ? 0.28 : 0.68]} />
        </mesh>
        <mesh position={[-1.72, 0, 0]} rotation={[progress * Math.PI * 6, 0, Math.PI / 2]} material={accentMat}>
          <torusGeometry args={[0.22, 0.04, 10, 20]} />
        </mesh>
      </group>
    )
  }

  if (kind === "aircraft") {
    return (
      <group rotation={[stress * 0.14, spin, -0.08 + stress * 0.2]}>
        {/* Fuselage */}
        <mesh rotation={[0, 0, Math.PI / 2]} material={mat}>
          <capsuleGeometry args={[0.32, 2.9, 12, 24]} />
        </mesh>
        {/* Swept wings */}
        <mesh position={[0.1, -0.04, 0]} rotation={[0, 0, 0]} material={mat}>
          <boxGeometry args={[0.72, 0.06, 3.6]} />
        </mesh>
        {/* Vertical stabilizer */}
        <mesh position={[-1.38, 0.48, 0]} rotation={[0, 0, -0.32]} material={accentMat}>
          <boxGeometry args={[0.55, 0.78, 0.06]} />
        </mesh>
        {/* Twin underwing nacelles */}
        {[-0.95, 0.95].map((z, i) => (
          <mesh key={i} position={[0.25, -0.22, z]} rotation={[0, 0, Math.PI / 2]} material={accentMat}>
            <cylinderGeometry args={[0.14, 0.12, 0.62, 18]} />
          </mesh>
        ))}
      </group>
    )
  }

  if (kind === "satellite") {
    return (
      <group rotation={[0.2, spin, 0.12]}>
        <mesh material={mat}>
          <octahedronGeometry args={[0.58, 1]} />
        </mesh>
        <mesh position={[0, 0.62, 0]} rotation={[Math.PI, 0, 0]} material={accentMat}>
          <coneGeometry args={[0.55, 0.32, 24, 1, true]} />
        </mesh>
        {[-1.75, 1.75].map((x, i) => (
          <group key={i} position={[x, 0, 0]}>
            <mesh material={mat}>
              <boxGeometry args={[2.1, 0.05, 0.78]} />
            </mesh>
            <mesh material={wireOverlayMat}>
              <boxGeometry args={[2.12, 0.055, 0.8]} />
            </mesh>
          </group>
        ))}
      </group>
    )
  }

  if (kind === "server" || kind === "tower") {
    return (
      <group rotation={[0, spin, 0]}>
        {[-1.1, 0, 1.1].map((x, col) => (
          <group key={col} position={[x, 0, 0]}>
            <mesh material={mat}>
              <boxGeometry args={[0.76, 2.35, 0.86]} />
            </mesh>
            <mesh material={wireOverlayMat}>
              <boxGeometry args={[0.77, 2.36, 0.87]} />
            </mesh>
            {Array.from({ length: 6 }, (_, row) => {
              const active = (row + col) % 2 === 0 || stress > 0.4
              return (
                <mesh key={row} position={[0, -0.85 + row * 0.34, 0.44]} material={active ? accentMat : mat}>
                  <boxGeometry args={[0.62, 0.14, 0.04]} />
                </mesh>
              )
            })}
          </group>
        ))}
      </group>
    )
  }

  // Default: precision multi-ring turbine / reactor / mechanical core cutaway
  return (
    <group rotation={[0.18, spin, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]} material={mat}>
        <cylinderGeometry args={[0.42, 0.42, 2.6, 24]} />
      </mesh>
      {[-0.85, -0.28, 0.28, 0.85].map((x, ringIdx) => (
        <group key={ringIdx} position={[x, 0, 0]} rotation={[progress * Math.PI * (ringIdx % 2 === 0 ? 3 : -3), 0, 0]}>
          <mesh rotation={[0, Math.PI / 2, 0]} material={ringIdx === 1 && stress > 0.3 ? accentMat : mat}>
            <torusGeometry args={[0.98 - ringIdx * 0.08, 0.08, 14, 32]} />
          </mesh>
          {Array.from({ length: 8 }, (_, bi) => {
            const a = (bi / 8) * Math.PI * 2
            return (
              <mesh key={bi} position={[0, Math.cos(a) * 0.68, Math.sin(a) * 0.68]} rotation={[a, 0, 0]} material={accentMat}>
                <boxGeometry args={[0.08, 0.48, 0.14]} />
              </mesh>
            )
          })}
        </group>
      ))}
    </group>
  )
}

/**
 * Load and shade a ready-made `.glb` 3D model from Sketchfab / Poly Pizza (`READY_3D_MODELS`),
 * auto-centering and auto-normalizing its bounding box to `3.0 * scale` units and applying our
 * unified documentary studio shader (`clay`, `wireframe`, `metallic`, or `xray`).
 * Automatically falls back to `<Procedural3DAssembly>` if the key isn't present.
 */
export const StudioModel3D: React.FC<{
  modelKey: string
  shader?: StudioShaderStyle
  accent?: string
  scale?: number
  rotateY?: number
  fallbackKind?: Procedural3DKind
  progress?: number
  stress?: number
}> = ({ modelKey, shader = "clay", accent, scale = 1, rotateY = 0, fallbackKind = "mechanism", progress = 0.5, stress = 0 }) => {
  const { assetBaseUrl, models, palette } = useEpisodeAssets()
  const c = accent ?? palette.primary
  const key = modelKey.trim().toLowerCase()
  const entry = models[key]
  const [loadedGroup, setLoadedGroup] = useState<THREE.Group | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!isBrowser || !entry || !assetBaseUrl) {
      setFailed(true)
      return
    }
    const handle = delayRender(`Loading 3D GLB model: ${key}`)
    let settled = false
    const finish = () => {
      if (!settled) {
        settled = true
        continueRender(handle)
      }
    }

    const loader = new GLTFLoader()
    const url = `${assetBaseUrl.replace(/\/+$/, "")}/${entry.file.replace(/^\/+/, "")}`
    loader.load(
      url,
      (gltf) => {
        try {
          const root = gltf.scene.clone(true)
          const box = new THREE.Box3().setFromObject(root)
          const size = box.getSize(new THREE.Vector3())
          const center = box.getCenter(new THREE.Vector3())
          const maxDim = Math.max(0.001, size.x, size.y, size.z)
          const normScale = 3.0 / maxDim

          root.position.set(-center.x * normScale, -center.y * normScale, -center.z * normScale)
          root.scale.setScalar(normScale)

          const studioMat = makeStudioMaterial(shader, c)
          const wireMat = new THREE.MeshBasicMaterial({
            color: new THREE.Color(c),
            wireframe: true,
            transparent: true,
            opacity: shader === "clay" ? 0.14 : 0.25,
          })

          root.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh
              mesh.material = studioMat
              mesh.castShadow = true
              mesh.receiveShadow = true
              if (shader === "clay" || shader === "metallic") {
                const wireClone = new THREE.Mesh(mesh.geometry, wireMat)
                mesh.add(wireClone)
              }
            }
          })

          const wrapper = new THREE.Group()
          wrapper.add(root)
          setLoadedGroup(wrapper)
        } catch {
          setFailed(true)
        } finally {
          finish()
        }
      },
      undefined,
      () => {
        setFailed(true)
        finish()
      },
    )

    return () => finish()
  }, [assetBaseUrl, c, entry, key, shader])

  if (!entry || failed || !loadedGroup) {
    return (
      <Procedural3DAssembly
        kind={fallbackKind}
        shader={shader}
        accent={c}
        progress={progress}
        stress={stress}
        spin={rotateY}
      />
    )
  }

  return (
    <group scale={scale} rotation={[0, rotateY, 0]}>
      <primitive object={loadedGroup} />
    </group>
  )
}

const CameraRig3D: React.FC<{ azimuth: number; elevation: number; distance: number; lookAtY?: number }> = ({
  azimuth,
  elevation,
  distance,
  lookAtY = 0.15,
}) => {
  const { camera } = useThree()
  const x = Math.sin(azimuth) * Math.cos(elevation) * distance
  const y = Math.sin(elevation) * distance + lookAtY
  const z = Math.cos(azimuth) * Math.cos(elevation) * distance

  camera.position.set(x, y, z)
  camera.lookAt(0, lookAtY, 0)
  camera.updateProjectionMatrix()

  return null
}

/**
 * Full 1920x1080 WebGL 3D Documentary Stage (`@remotion/three`) with 3-point studio lighting,
 * subtle 3D floor reference grid, deterministic `frame`-driven camera orbit/dolly, and 2D HUD overlay slot.
 * Safe during Node SSR dry-run validation (`validateSceneCode`).
 */
export const Studio3DStage: React.FC<{
  frame: number
  durationInFrames: number
  azimuthFrom?: number
  azimuthTo?: number
  elevation?: number
  distanceFrom?: number
  distanceTo?: number
  accent?: string
  showFloorGrid?: boolean
  children: React.ReactNode
  overlay?: React.ReactNode
}> = ({
  frame,
  durationInFrames,
  azimuthFrom = -0.52,
  azimuthTo = 0.48,
  elevation = 0.34,
  distanceFrom = 5.6,
  distanceTo = 4.6,
  accent,
  showFloorGrid = true,
  children,
  overlay,
}) => {
  const { width, height } = useVideoConfig()
  const { palette } = useEpisodeAssets()
  const c = accent ?? palette.primary
  const t = easeInOutCubic(frame / Math.max(1, durationInFrames))
  const azimuth = azimuthFrom + (azimuthTo - azimuthFrom) * t
  const distance = distanceFrom + (distanceTo - distanceFrom) * t

  if (!isBrowser) {
    return (
      <div data-ssr="studio-3d-stage" style={{ width: "100%", height: "100%", position: "relative" }}>
        {overlay}
      </div>
    )
  }

  return (
    <AbsoluteFill style={{ backgroundColor: palette.bg }}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ fov: 36, near: 0.1, far: 150, position: [0, 2, distance] }}
        style={{ width: "100%", height: "100%" }}
      >
        <color attach="background" args={[palette.bg]} />
        <fog attach="fog" args={[palette.bg, 7.5, 20]} />
        <CameraRig3D azimuth={azimuth} elevation={elevation} distance={distance} />

        <ambientLight intensity={0.65} />
        <directionalLight position={[6, 9, 6]} intensity={1.85} color="#ffffff" />
        <directionalLight position={[-6, 4, -5]} intensity={0.85} color={c} />
        <pointLight position={[0, 3.2, 2.5]} intensity={0.9} color={palette.secondary} />

        {showFloorGrid ? (
          <group position={[0, -1.15, 0]}>
            <gridHelper args={[22, 28, c, "#1e293b"]} />
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
              <ringGeometry args={[1.85, 1.9, 64]} />
              <meshBasicMaterial color={c} transparent opacity={0.45} side={THREE.DoubleSide} />
            </mesh>
          </group>
        ) : null}

        {children}
      </ThreeCanvas>
      {overlay ? <AbsoluteFill style={{ pointerEvents: "none" }}>{overlay}</AbsoluteFill> : null}
    </AbsoluteFill>
  )
}

/**
 * Deterministic 3D Map & Extruded-Building Flyover powered by OpenFreeMap + MapLibre GL + Turf.js.
 * Follows official `remotion-maps` lifecycle rules (`preserveDrawingBuffer: true`, `fadeDuration: 0`,
 * `delayRender`/`continueRender` around `idle` + `triggerRepaint()`, zero API key required).
 */
export const MapFlyover3D: React.FC<{
  from: [number, number]
  to?: [number, number]
  fromLabel?: string
  toLabel?: string
  zoomFrom?: number
  zoomTo?: number
  pitch?: number
  bearingFrom?: number
  bearingTo?: number
  accent?: string
  frame: number
  durationInFrames: number
  overlay?: React.ReactNode
}> = ({
  from,
  to,
  fromLabel,
  toLabel,
  zoomFrom = 13.8,
  zoomTo = 15.6,
  pitch = 56,
  bearingFrom = -18,
  bearingTo = 28,
  accent,
  frame,
  durationInFrames,
  overlay,
}) => {
  const { width, height } = useVideoConfig()
  const { palette } = useEpisodeAssets()
  const c = accent ?? palette.primary
  const containerRef = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<maplibregl.Map | null>(null)
  const failedRef = useRef(false)

  const hasRoute = Boolean(to && (Math.abs(to[0] - from[0]) > 0.0005 || Math.abs(to[1] - from[1]) > 0.0005))

  const routeLine = useMemo(() => {
    if (!hasRoute || !to) return null
    const gc = turf.greatCircle(from, to, { npoints: 96 })
    if (gc.geometry.type === "LineString") return turf.lineString(gc.geometry.coordinates)
    const longest = gc.geometry.coordinates.reduce((a, b) => (b.length > a.length ? b : a))
    return turf.lineString(longest)
  }, [from, hasRoute, to])

  const routeDistance = useMemo(() => (routeLine ? Math.max(0.01, turf.length(routeLine)) : 0), [routeLine])

  useEffect(() => {
    if (!isBrowser || !containerRef.current) return
    const loadHandle = delayRender("Loading OpenFreeMap 3D vector tiles")
    let settled = false
    const finish = () => {
      if (!settled) {
        settled = true
        continueRender(loadHandle)
      }
    }

    const safetyTimer = setTimeout(() => {
      failedRef.current = true
      finish()
    }, 18_000)

    try {
      // maplibre-gl v6 derives its worker URL from import.meta.url, which webpack rewrites to a file:// URL, so the
      // default resolves to "" and the worker never starts. Point it at the copy served next to bundle.js
      // (video/remotion.ts copies maplibre-gl-worker.mjs there).
      maplibregl.setWorkerUrl(`${window.location.origin}/maplibre-gl-worker.mjs`)
      const instance = new maplibregl.Map({
        container: containerRef.current,
        style: "https://tiles.openfreemap.org/styles/liberty",
        center: from,
        zoom: zoomFrom,
        pitch,
        bearing: bearingFrom,
        interactive: false,
        attributionControl: false,
        fadeDuration: 0,
        canvasContextAttributes: { preserveDrawingBuffer: true },
      })

      instance.on("error", () => {
        // Ignore non-fatal tile warnings; safety timer handles hard offline failures.
      })

      instance.on("load", () => {
        try {
          if (routeLine) {
            instance.addSource("doc-route", {
              type: "geojson",
              data: turf.lineSliceAlong(routeLine, 0, 0.001),
            })
            instance.addLayer({
              id: "doc-route-glow",
              type: "line",
              source: "doc-route",
              layout: { "line-cap": "round", "line-join": "round" },
              paint: { "line-color": c, "line-width": 12, "line-opacity": 0.28 },
            })
            instance.addLayer({
              id: "doc-route-core",
              type: "line",
              source: "doc-route",
              layout: { "line-cap": "round", "line-join": "round" },
              paint: { "line-color": c, "line-width": 5 },
            })
          }

          const pts = [
            turf.point(from, { name: fromLabel ?? "" }),
            ...(to && hasRoute ? [turf.point(to, { name: toLabel ?? "" })] : []),
          ]
          instance.addSource("doc-markers", {
            type: "geojson",
            data: turf.featureCollection(pts),
          })
          instance.addLayer({
            id: "doc-marker-halo",
            type: "circle",
            source: "doc-markers",
            paint: {
              "circle-color": c,
              "circle-radius": 18,
              "circle-opacity": 0.25,
            },
          })
          instance.addLayer({
            id: "doc-marker-dot",
            type: "circle",
            source: "doc-markers",
            paint: {
              "circle-color": palette.secondary,
              "circle-radius": 8,
              "circle-stroke-color": "#ffffff",
              "circle-stroke-width": 3,
            },
          })
        } catch {
          // ignore duplicate layer warnings
        }

        instance.jumpTo({ center: from, zoom: zoomFrom, pitch, bearing: bearingFrom })
        instance.once("idle", () => {
          clearTimeout(safetyTimer)
          setMap(instance)
          finish()
        })
        instance.triggerRepaint()
      })
    } catch {
      clearTimeout(safetyTimer)
      failedRef.current = true
      finish()
    }

    return () => {
      clearTimeout(safetyTimer)
      finish()
    }
  }, [])

  useEffect(() => {
    if (!isBrowser || !map || failedRef.current) return
    const frameHandle = delayRender(`MapLibre frame ${frame}`)
    let done = false
    const finish = () => {
      if (!done) {
        done = true
        continueRender(frameHandle)
      }
    }
    const timer = setTimeout(finish, 6000)

    const p = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.45, 0.02, 0.25, 1),
    })

    const bearing = bearingFrom + (bearingTo - bearingFrom) * p
    const zoom = zoomFrom + (zoomTo - zoomFrom) * p

    if (routeLine && hasRoute && to) {
      const dist = Math.max(0.001, routeDistance * p)
      const partial = turf.lineSliceAlong(routeLine, 0, dist)
      const src = map.getSource("doc-route") as maplibregl.GeoJSONSource | undefined
      src?.setData(partial)
      const currentPos = turf.along(routeLine, dist).geometry.coordinates as [number, number]
      map.jumpTo({ center: currentPos, zoom, pitch, bearing })
    } else {
      map.jumpTo({ center: from, zoom, pitch, bearing })
    }

    map.once("idle", () => {
      clearTimeout(timer)
      finish()
    })
    map.triggerRepaint()

    return () => {
      clearTimeout(timer)
      finish()
    }
  }, [bearingFrom, bearingTo, durationInFrames, frame, from, hasRoute, map, pitch, routeDistance, routeLine, to, zoomFrom, zoomTo])

  if (!isBrowser) {
    return (
      <div data-ssr="map-flyover-3d" style={{ width: "100%", height: "100%", position: "relative" }}>
        {overlay}
      </div>
    )
  }

  return (
    <AbsoluteFill style={{ backgroundColor: palette.bg }}>
      {/* Dark documentary color-grade over OpenFreeMap Liberty 3D building tiles */}
      <div
        ref={containerRef}
        style={{
          width,
          height,
          position: "absolute",
          filter: "invert(0.91) hue-rotate(185deg) saturate(0.85) brightness(0.86) contrast(1.16)",
        }}
      />
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at center, transparent 48%, rgba(5, 8, 15, 0.78) 100%)",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: 18,
          right: 26,
          fontFamily: FONT_MONO,
          fontSize: 11,
          color: "rgba(148,163,184,0.55)",
          pointerEvents: "none",
        }}
      >
        © OpenFreeMap · © OpenStreetMap contributors
      </div>
      {overlay ? <AbsoluteFill style={{ pointerEvents: "none" }}>{overlay}</AbsoluteFill> : null}
    </AbsoluteFill>
  )
}


// ---------------------------------------------------------------------------------------------
// Editorial scene primitives: real photos, big numbers, bars, timelines, quotes, headlines.
// Pure 2D, deterministic, driven only by `frame` props (safe to render in Node SSR validation).
// ---------------------------------------------------------------------------------------------

const clamp01 = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const

/** Subtle animated film grain. Breaks up the flat "generated" look of pure gradients. */
export const FilmGrain: React.FC<{ frame: number; opacity?: number }> = ({ frame, opacity = 0.09 }) => (
  <svg
    width="100%"
    height="100%"
    style={{ position: "absolute", inset: 0, pointerEvents: "none", mixBlendMode: "overlay", opacity }}
    xmlns="http://www.w3.org/2000/svg"
  >
    <filter id={`grain-${Math.floor(frame / 2) % 6}`}>
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={Math.floor(frame / 2) % 6} stitchTiles="stitch" />
      <feColorMatrix type="saturate" values="0" />
    </filter>
    <rect width="100%" height="100%" filter={`url(#grain-${Math.floor(frame / 2) % 6})`} />
  </svg>
)

/** Dark editorial background: soft radial light that drifts, faint grid, grain, vignette. */
export const SceneBackdrop: React.FC<{ frame: number; variant?: number; children?: React.ReactNode }> = ({
  frame,
  variant = 0,
  children,
}) => {
  const { palette } = useEpisodeAssets()
  const drift = Math.sin(frame / 90 + variant) * 6
  const lx = [28, 72, 50, 35][variant % 4]! + drift
  return (
    <AbsoluteFill style={{ background: palette.bg, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse 70% 60% at ${lx}% 38%, ${palette.bgAlt} 0%, ${palette.bg} 70%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `linear-gradient(${palette.grid} 1px, transparent 1px), linear-gradient(90deg, ${palette.grid} 1px, transparent 1px)`,
          backgroundSize: "96px 96px",
        }}
      />
      {children}
      <FilmGrain frame={frame} />
      <div style={{ position: "absolute", inset: 0, boxShadow: "inset 0 0 220px rgba(0,0,0,0.55)", pointerEvents: "none" }} />
    </AbsoluteFill>
  )
}

/** Full-bleed REAL photograph with slow Ken Burns move, grain, vignette, caption and an on-screen credit. */
export const PhotoPlate: React.FC<{
  photoKey: string
  frame: number
  fps: number
  durationInFrames: number
  caption?: string
  kicker?: string
  variant?: number
}> = ({ photoKey, frame, fps, durationInFrames, caption, kicker, variant = 0 }) => {
  const { assetBaseUrl, photos, palette } = useEpisodeAssets()
  const entry = photos?.[photoKey.trim().toLowerCase()]
  const t = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 1], clamp01)
  const dir = variant % 2 === 0 ? 1 : -1
  const scale = interpolate(t, [0, 1], [1.06, 1.17])
  const panX = interpolate(t, [0, 1], [-22 * dir, 22 * dir])
  const panY = interpolate(t, [0, 1], [10, -10])
  const enter = spring({ frame, fps, config: { damping: 22, stiffness: 120 } })
  const fadeIn = interpolate(frame, [0, 10], [0, 1], clamp01)
  const src = entry ? `${assetBaseUrl.replace(/\/+$/, "")}/${entry.file.replace(/^\/+/, "")}` : ""
  return (
    <AbsoluteFill style={{ background: palette.bg, overflow: "hidden" }}>
      {src ? (
        <Img
          src={src}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: `translate(${panX}px, ${panY}px) scale(${scale})`,
            filter: "contrast(1.06) saturate(0.88) brightness(0.9)",
            opacity: fadeIn,
          }}
        />
      ) : null}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 28%, rgba(0,0,0,0) 52%, rgba(0,0,0,0.82) 100%)",
        }}
      />
      <FilmGrain frame={frame} opacity={0.11} />
      <div style={{ position: "absolute", inset: 0, boxShadow: "inset 0 0 260px rgba(0,0,0,0.6)" }} />
      {caption ? (
        <div
          style={{
            position: "absolute",
            left: 96,
            bottom: 108,
            maxWidth: 1100,
            opacity: Math.min(1, enter * 1.3),
            transform: `translateY(${interpolate(enter, [0, 1], [18, 0])}px)`,
          }}
        >
          {kicker ? (
            <div style={{ fontFamily: FONT_MONO, fontSize: 18, letterSpacing: "0.28em", color: palette.primary, marginBottom: 12, textTransform: "uppercase" }}>
              {kicker}
            </div>
          ) : null}
          <div style={{ fontFamily: FONT_DISPLAY, fontSize: 60, fontWeight: 700, color: palette.text, letterSpacing: "-0.02em", lineHeight: 1.06, textShadow: "0 4px 30px rgba(0,0,0,0.7)" }}>
            {caption}
          </div>
        </div>
      ) : null}
      {entry ? (
        <div style={{ position: "absolute", right: 36, bottom: 28, fontFamily: FONT_MONO, fontSize: 13, color: "rgba(244,246,251,0.62)", maxWidth: 780, textAlign: "right" }}>
          Photo: {entry.credit}
        </div>
      ) : null}
    </AbsoluteFill>
  )
}

function splitNumeric(value: string): { prefix: string; num: number; decimals: number; suffix: string } | null {
  const m = value.match(/^([^\d-]*)(-?[\d,]*\.?\d+)(.*)$/)
  if (!m) return null
  const raw = m[2]!.replace(/,/g, "")
  const num = Number(raw)
  if (!Number.isFinite(num)) return null
  const decimals = raw.includes(".") ? raw.split(".")[1]!.length : 0
  return { prefix: m[1]!, num, decimals, suffix: m[3]! }
}

/** One big animated number with a label. Counts up when the value is numeric. */
export const BigStat: React.FC<{
  value: string
  label: string
  frame: number
  fps: number
  kicker?: string
  variant?: number
}> = ({ value, label, frame, fps, kicker, variant = 0 }) => {
  const { palette } = useEpisodeAssets()
  const enter = spring({ frame, fps, config: { damping: 20, stiffness: 120 } })
  const parts = splitNumeric(value)
  // Years (1900-2100 with no suffix) read better static than counting up from zero.
  const isYear = parts && parts.decimals === 0 && !parts.suffix && !parts.prefix && parts.num >= 1800 && parts.num <= 2100
  let shown = value
  if (parts && !isYear) {
    const p = easeOutCubic(interpolate(frame, [6, 54], [0, 1], clamp01))
    const cur = parts.num * p
    const body = parts.decimals > 0 ? cur.toFixed(parts.decimals) : Math.round(cur).toLocaleString("en-US")
    shown = `${parts.prefix}${body}${parts.suffix}`
  }
  const left = variant % 2 === 0
  return (
    <SceneBackdrop frame={frame} variant={variant}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: left ? "flex-start" : "flex-end",
          textAlign: left ? "left" : "right",
          padding: "0 150px",
        }}
      >
        {kicker ? (
          <div style={{ fontFamily: FONT_MONO, fontSize: 20, letterSpacing: "0.3em", color: palette.primary, textTransform: "uppercase", marginBottom: 18, opacity: enter }}>
            {kicker}
          </div>
        ) : null}
        <div
          style={{
            fontFamily: FONT_DISPLAY,
            fontWeight: 700,
            fontSize: shown.length > 9 ? 190 : 250,
            lineHeight: 0.95,
            letterSpacing: "-0.04em",
            color: palette.text,
            transform: `translateY(${interpolate(enter, [0, 1], [30, 0])}px)`,
            opacity: Math.min(1, enter * 1.4),
          }}
        >
          {shown}
        </div>
        <div style={{ width: interpolate(enter, [0, 1], [0, 220]), height: 4, background: palette.primary, margin: "26px 0 22px", boxShadow: `0 0 18px ${palette.primary}` }} />
        <div
          style={{
            fontFamily: FONT_DISPLAY,
            fontSize: 44,
            color: palette.muted,
            maxWidth: 1000,
            lineHeight: 1.18,
            opacity: interpolate(frame, [14, 30], [0, 1], clamp01),
          }}
        >
          {label}
        </div>
      </div>
    </SceneBackdrop>
  )
}

/** 2-4 horizontal bars drawn to scale. The highlighted bar uses the accent colour. */
export const BarCompare: React.FC<{
  bars: { label: string; value: number; displayValue?: string; highlight?: boolean }[]
  frame: number
  fps: number
  title?: string
  variant?: number
}> = ({ bars, frame, fps, title, variant = 0 }) => {
  const { palette } = useEpisodeAssets()
  const max = Math.max(...bars.map((b) => b.value), 1)
  const enter = spring({ frame, fps, config: { damping: 20, stiffness: 120 } })
  return (
    <SceneBackdrop frame={frame} variant={variant}>
      <div style={{ position: "absolute", inset: 0, padding: "130px 170px 110px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
        {title ? (
          <div style={{ fontFamily: FONT_DISPLAY, fontSize: 52, fontWeight: 700, color: palette.text, letterSpacing: "-0.02em", marginBottom: 54, opacity: enter }}>
            {title}
          </div>
        ) : null}
        {bars.map((b, i) => {
          const start = 8 + i * 9
          const p = easeOutCubic(interpolate(frame, [start, start + 40], [0, 1], clamp01))
          const color = b.highlight ? palette.secondary : palette.primary
          return (
            <div key={`${b.label}-${i}`} style={{ marginBottom: 38 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontFamily: FONT_DISPLAY, fontSize: 34, color: palette.text, marginBottom: 12 }}>
                <span style={{ opacity: Math.min(1, p * 2) }}>{b.label}</span>
                <span style={{ fontFamily: FONT_MONO, color, opacity: Math.min(1, p * 2) }}>{b.displayValue ?? b.value}</span>
              </div>
              <div style={{ height: 34, background: "rgba(255,255,255,0.07)", borderRadius: 6, overflow: "hidden" }}>
                <div style={{ width: `${(b.value / max) * 100 * p}%`, height: "100%", background: color, borderRadius: 6, boxShadow: `0 0 22px ${color}66` }} />
              </div>
            </div>
          )
        })}
      </div>
    </SceneBackdrop>
  )
}

/** 3-5 dated steps along a horizontal line. */
export const TimelineSteps: React.FC<{
  items: { time: string; label: string }[]
  frame: number
  fps: number
  title?: string
  variant?: number
}> = ({ items, frame, fps, title, variant = 0 }) => {
  const { palette } = useEpisodeAssets()
  const enter = spring({ frame, fps, config: { damping: 20, stiffness: 120 } })
  const lineP = easeInOutCubic(interpolate(frame, [4, 50], [0, 1], clamp01))
  return (
    <SceneBackdrop frame={frame} variant={variant}>
      <div style={{ position: "absolute", inset: 0, padding: "0 140px" }}>
        {title ? (
          <div style={{ position: "absolute", top: 150, left: 140, fontFamily: FONT_DISPLAY, fontSize: 50, fontWeight: 700, color: palette.text, letterSpacing: "-0.02em", opacity: enter }}>
            {title}
          </div>
        ) : null}
        <div style={{ position: "absolute", left: "12%", right: "12%", top: 590, height: 3, background: "rgba(255,255,255,0.12)" }}>
          <div style={{ width: `${lineP * 100}%`, height: "100%", background: palette.primary, boxShadow: `0 0 16px ${palette.primary}` }} />
        </div>
        {items.map((it, i) => {
          const x = items.length === 1 ? 50 : (i / (items.length - 1)) * 100
          const start = 12 + i * 14
          const p = spring({ frame: Math.max(0, frame - start), fps, config: { damping: 18, stiffness: 140 } })
          const up = i % 2 === 0
          return (
            <div
              key={`${it.time}-${i}`}
              style={{
                position: "absolute",
                left: `${12 + x * 0.76}%`,
                top: up ? 400 : 630,
                width: 300,
                transform: `translate(-50%, ${interpolate(p, [0, 1], [up ? 20 : -20, 0])}px)`,
                opacity: Math.min(1, p * 1.4),
                textAlign: "center",
              }}
            >
              <div style={{ fontFamily: FONT_MONO, fontSize: 34, fontWeight: 700, color: palette.primary }}>{it.time}</div>
              <div style={{ fontFamily: FONT_DISPLAY, fontSize: 28, color: palette.text, marginTop: 8, lineHeight: 1.2 }}>{it.label}</div>
            </div>
          )
        })}
        {items.map((_, i) => {
          const x = items.length === 1 ? 50 : (i / (items.length - 1)) * 100
          const start = 12 + i * 14
          const p = spring({ frame: Math.max(0, frame - start), fps, config: { damping: 18, stiffness: 140 } })
          return (
            <div
              key={`dot-${i}`}
              style={{
                position: "absolute",
                left: `${12 + x * 0.76}%`,
                top: 578,
                width: 28,
                height: 28,
                borderRadius: 14,
                background: palette.bg,
                border: `4px solid ${palette.primary}`,
                transform: `translate(-50%, 0) scale(${p})`,
              }}
            />
          )
        })}
      </div>
    </SceneBackdrop>
  )
}

/** A short real quote with attribution. */
export const QuoteCard: React.FC<{
  text: string
  attribution: string
  frame: number
  fps: number
  variant?: number
}> = ({ text, attribution, frame, fps, variant = 0 }) => {
  const { palette } = useEpisodeAssets()
  const enter = spring({ frame, fps, config: { damping: 22, stiffness: 100 } })
  return (
    <SceneBackdrop frame={frame} variant={variant}>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 220px" }}>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 200, lineHeight: 0.6, color: palette.primary, opacity: 0.85 * enter, height: 90 }}>“</div>
        <div
          style={{
            fontFamily: FONT_DISPLAY,
            fontSize: text.length > 90 ? 54 : 66,
            fontWeight: 500,
            lineHeight: 1.22,
            color: palette.text,
            letterSpacing: "-0.01em",
            opacity: Math.min(1, enter * 1.4),
            transform: `translateY(${interpolate(enter, [0, 1], [24, 0])}px)`,
          }}
        >
          {text}
        </div>
        <div
          style={{
            marginTop: 36,
            fontFamily: FONT_MONO,
            fontSize: 24,
            letterSpacing: "0.12em",
            color: palette.muted,
            textTransform: "uppercase",
            opacity: interpolate(frame, [16, 32], [0, 1], clamp01),
          }}
        >
          — {attribution}
        </div>
      </div>
    </SceneBackdrop>
  )
}

/** Big headline card. Used as the safe fallback when a beat has no data or image of its own. */
export const HeadlineCard: React.FC<{
  title: string
  kicker?: string
  subtitle?: string
  iconName?: string
  frame: number
  fps: number
  variant?: number
}> = ({ title, kicker, subtitle, iconName, frame, fps, variant = 0 }) => {
  const { palette } = useEpisodeAssets()
  const enter = spring({ frame, fps, config: { damping: 20, stiffness: 110 } })
  const left = variant % 2 === 0
  return (
    <SceneBackdrop frame={frame} variant={variant}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: left ? "flex-start" : "flex-end",
          textAlign: left ? "left" : "right",
          padding: "0 150px",
        }}
      >
        {iconName ? <IconifyIcon name={iconName} size={72} style={{ opacity: enter, marginBottom: 28 }} /> : null}
        {kicker ? (
          <div style={{ fontFamily: FONT_MONO, fontSize: 20, letterSpacing: "0.3em", color: palette.primary, textTransform: "uppercase", marginBottom: 18, opacity: enter }}>
            {kicker}
          </div>
        ) : null}
        <div
          style={{
            fontFamily: FONT_DISPLAY,
            fontSize: title.length > 28 ? 96 : 124,
            fontWeight: 700,
            lineHeight: 1.02,
            letterSpacing: "-0.035em",
            color: palette.text,
            maxWidth: 1450,
            transform: `translateY(${interpolate(enter, [0, 1], [28, 0])}px)`,
            opacity: Math.min(1, enter * 1.4),
          }}
        >
          {title}
        </div>
        {subtitle ? (
          <div style={{ marginTop: 28, fontFamily: FONT_DISPLAY, fontSize: 38, color: palette.muted, maxWidth: 1100, lineHeight: 1.22, opacity: interpolate(frame, [12, 28], [0, 1], clamp01) }}>
            {subtitle}
          </div>
        ) : null}
      </div>
    </SceneBackdrop>
  )
}
