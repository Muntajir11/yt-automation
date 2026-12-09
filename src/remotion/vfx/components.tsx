import React from "react"
import { AbsoluteFill, Audio, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion"
import type { SfxUrls, VfxScene } from "./types.js"

/** Deterministic glowing particles drifting across the dark tech canvas. */
export const ParticleField: React.FC<{ count?: number; color?: string }> = ({ count = 38, color = "#38bdf8" }) => {
  const frame = useCurrentFrame()
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {Array.from({ length: count }, (_, i) => {
        const seed = (i + 1) * 9301 + 49297
        const x = ((seed * 17) % 1000) / 10
        const y0 = ((seed * 31) % 1000) / 10
        const speed = 0.035 + (seed % 7) * 0.014
        const y = (y0 - frame * speed + 200) % 100
        const size = 2 + (seed % 4)
        const opacity = 0.1 + (seed % 5) * 0.055
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${x}%`,
              top: `${y}%`,
              width: size,
              height: size,
              borderRadius: "50%",
              background: color,
              opacity,
              boxShadow: `0 0 ${size * 3}px ${color}`,
            }}
          />
        )
      })}
    </AbsoluteFill>
  )
}

/** Subtle CRT scanlines + radial cinema vignette. */
export const CinemaVfxOverlay: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none", zIndex: 30 }}>
    <AbsoluteFill
      style={{
        backgroundImage:
          "repeating-linear-gradient(0deg, rgba(0,0,0,0.11) 0px, rgba(0,0,0,0.11) 1px, transparent 1px, transparent 4px)",
        opacity: 0.32,
      }}
    />
    <AbsoluteFill
      style={{
        background: "radial-gradient(ellipse at center, transparent 58%, rgba(4,6,10,0.74) 100%)",
      }}
    />
  </AbsoluteFill>
)

/** Animate numeric metrics counting up smoothly (e.g. "$375M", "1912", "99.9%"). */
export function animatedMetric(raw: string, progress: number): string {
  const m = raw.match(/^([^0-9]*)([0-9][0-9,]*(?:\.[0-9]+)?)(.*)$/)
  if (!m) return raw
  const [, prefix, numStr, suffix] = m
  const clean = numStr!.replace(/,/g, "")
  const target = Number(clean)
  if (!Number.isFinite(target)) return raw
  const decimals = clean.includes(".") ? clean.split(".")[1]!.length : 0
  const val = target * Math.min(1, progress)
  const formatted =
    decimals > 0
      ? val.toFixed(decimals)
      : numStr!.includes(",")
        ? Math.round(val).toLocaleString("en-US")
        : String(Math.round(val))
  return `${prefix}${formatted}${suffix}`
}

interface SceneRenderProps {
  scene: VfxScene
  index: number
  total: number
  durationFrames: number
  sfx?: SfxUrls
}

/** 1. Kinetic Hook: bold animated title reveal + glowing radar sweep + accent bar. */
const KineticHookScene: React.FC<SceneRenderProps> = ({ scene, index, total, durationFrames }) => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const enter = spring({ frame, fps, config: { damping: 15, stiffness: 120 } })
  const barW = interpolate(enter, [0, 1], [0, 180])
  const ringRot = frame * 1.1
  const stepTag = `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`
  const fadeOut = interpolate(frame, [Math.max(1, durationFrames - 8), durationFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  })

  return (
    <AbsoluteFill style={{ opacity: fadeOut, padding: "110px 120px 170px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
      {/* Decorative rotating vector radar ring on right */}
      <svg
        width="680"
        height="680"
        viewBox="0 0 400 400"
        style={{ position: "absolute", right: -100, top: "50%", marginTop: -340, opacity: 0.25, pointerEvents: "none" }}
      >
        <circle cx="200" cy="200" r="170" fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="10 8" transform={`rotate(${ringRot} 200 200)`} />
        <circle cx="200" cy="200" r="120" fill="none" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4 10" transform={`rotate(${-ringRot * 1.4} 200 200)`} />
        <circle cx="200" cy="200" r="70" fill="none" stroke="#38bdf8" strokeWidth="1" />
      </svg>

      <div style={{ transform: `translateY(${interpolate(enter, [0, 1], [32, 0])}px)`, maxWidth: 1380 }}>
        <div style={{ fontFamily: "Consolas, ui-monospace, monospace", fontSize: 20, letterSpacing: "0.18em", color: "#38bdf8", marginBottom: 18 }}>
          // {stepTag} · {scene.kicker}
        </div>
        <div
          style={{
            fontFamily: "Inter, Segoe UI, Arial, sans-serif",
            fontSize: 82,
            fontWeight: 900,
            lineHeight: 1.06,
            letterSpacing: "-0.03em",
            color: "#ffffff",
          }}
        >
          {scene.headline}
        </div>
        <div style={{ width: barW, height: 6, background: "linear-gradient(90deg, #f59e0b, #38bdf8)", borderRadius: 3, marginTop: 28 }} />
        {scene.subtext ? (
          <div style={{ fontFamily: "Consolas, ui-monospace, monospace", fontSize: 22, color: "#9ca3af", marginTop: 22, maxWidth: 1050 }}>
            {scene.subtext}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  )
}

/** 2. Trajectory HUD: live SVG curve + telemetry rings + optional alert impact & camera shake. */
const TrajectoryHudScene: React.FC<SceneRenderProps> = ({ scene, index, total, durationFrames, sfx }) => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const triggerPct = scene.alertEvent?.triggerPct ?? 0.52
  const strikeFrame = Math.round(durationFrames * triggerPct)
  const hit = Boolean(scene.alertEvent) && frame >= strikeFrame

  const shakeDecay = hit ? Math.max(0, 1 - (frame - strikeFrame) / 16) : 0
  const shakeX = Math.sin(frame * 3.7) * 16 * shakeDecay
  const shakeY = Math.cos(frame * 4.3) * 11 * shakeDecay
  const flash = hit ? Math.max(0, 1 - (frame - strikeFrame) / 7) * 0.65 : 0

  const drawProgress = interpolate(frame, [0, Math.max(1, durationFrames - 18)], [0, 1], { extrapolateRight: "clamp" })
  const pathOffset = interpolate(drawProgress, [0, 1], [1100, 0])
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 120 } })
  const accent = hit ? "#ef4444" : "#38bdf8"
  const stepTag = `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`

  return (
    <AbsoluteFill style={{ transform: `translate(${shakeX}px, ${shakeY}px)` }}>
      {scene.alertEvent && sfx?.impact ? (
        <Sequence from={strikeFrame} durationInFrames={45}>
          <Audio src={sfx.impact} volume={0.65} />
        </Sequence>
      ) : null}

      <svg viewBox="0 0 1920 1080" style={{ width: "100%", height: "100%" }}>
        <defs>
          <filter id="tGlow">
            <feGaussianBlur stdDeviation="6" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle cx="1120" cy="760" r="220" fill="none" stroke="rgba(56,189,248,0.12)" strokeWidth="1.5" />
        <circle cx="1120" cy="760" r="410" fill="none" stroke="rgba(56,189,248,0.08)" strokeWidth="1.5" strokeDasharray="8 8" />
        <circle cx="1120" cy="760" r="600" fill="none" stroke="rgba(56,189,248,0.05)" strokeWidth="1.5" />

        <path
          d="M 240 820 Q 820 690 1560 250"
          fill="none"
          stroke={accent}
          strokeWidth="6"
          strokeDasharray="1100"
          strokeDashoffset={pathOffset}
          filter="url(#tGlow)"
        />
        <circle
          cx={interpolate(drawProgress, [0, 1], [240, 1560])}
          cy={interpolate(drawProgress, [0, 1], [820, 250])}
          r={hit ? 14 : 10}
          fill={hit ? "#f59e0b" : "#ffffff"}
          filter="url(#tGlow)"
        />
        {hit && frame < strikeFrame + 22 ? (
          <path
            d="M 1100 60 L 1030 220 L 1085 240 L 1005 420 L 1060 440 L 980 590"
            fill="none"
            stroke="#e0f2fe"
            strokeWidth={frame < strikeFrame + 6 ? 11 : 4}
            filter="url(#tGlow)"
            opacity={interpolate(frame, [strikeFrame, strikeFrame + 22], [1, 0])}
          />
        ) : null}
      </svg>

      <div
        style={{
          position: "absolute",
          left: 84,
          top: 130,
          maxWidth: 820,
          background: "rgba(11,14,20,0.9)",
          border: `1px solid ${hit ? "rgba(239,68,68,0.65)" : "rgba(56,189,248,0.35)"}`,
          borderLeft: `6px solid ${accent}`,
          borderRadius: 14,
          padding: "28px 36px",
          transform: `translateY(${interpolate(enter, [0, 1], [24, 0])}px)`,
        }}
      >
        <div style={{ fontFamily: "Consolas, ui-monospace, monospace", fontSize: 18, color: accent, letterSpacing: "0.14em" }}>
          {hit ? `⚠ ALERT // ${scene.kicker}` : `${stepTag} · ${scene.kicker}`}
        </div>
        <div style={{ fontFamily: "Inter, Segoe UI, Arial, sans-serif", fontSize: 50, fontWeight: 900, color: "#fff", marginTop: 10, lineHeight: 1.1 }}>
          {hit && scene.alertEvent ? scene.alertEvent.alertTitle : scene.headline}
        </div>
        <div style={{ fontFamily: "Consolas, ui-monospace, monospace", fontSize: 20, color: "#9ca3af", marginTop: 12 }}>
          {hit && scene.alertEvent ? scene.alertEvent.alertDetail : scene.subtext || scene.statValue || "LIVE TELEMETRY"}
        </div>
      </div>

      {flash > 0 ? <AbsoluteFill style={{ background: `rgba(186, 230, 253, ${flash})` }} /> : null}
    </AbsoluteFill>
  )
}

/** 3. Circuit Flow: animated SVG schematic + glowing current pulses + mid-scene toggle switch. */
const CircuitFlowScene: React.FC<SceneRenderProps> = ({ scene, index, total, durationFrames, sfx }) => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const flipFrame = Math.round(durationFrames * 0.48)
  const restored = frame >= flipFrame
  const switchSpring = spring({ frame: Math.max(0, frame - flipFrame), fps, config: { damping: 12, stiffness: 160 } })
  const flowOffset = -(frame * 8)
  const traceColor = restored ? "#22d3ee" : "#ef4444"
  const c = scene.circuit ?? {
    leftLabel: "INPUT",
    switchLabel: "CONTROL",
    stateBefore: "FAULT",
    stateAfter: "ACTIVE",
    rightLabel: "OUTPUT",
  }
  const stepTag = `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`

  return (
    <AbsoluteFill style={{ padding: "84px 90px 150px" }}>
      {sfx?.click ? (
        <Sequence from={flipFrame} durationInFrames={30}>
          <Audio src={sfx.click} volume={0.7} />
        </Sequence>
      ) : null}

      <div style={{ fontFamily: "Consolas, ui-monospace, monospace", fontSize: 19, color: restored ? "#22d3ee" : "#f59e0b", letterSpacing: "0.14em" }}>
        {stepTag} · {scene.kicker}
      </div>
      <div style={{ fontFamily: "Inter, Segoe UI, Arial, sans-serif", fontSize: 48, fontWeight: 900, color: "#fff", marginTop: 6 }}>
        {scene.headline}
      </div>

      <svg viewBox="0 0 1740 540" style={{ width: "100%", height: 500, marginTop: 20 }}>
        <defs>
          <filter id="cGlow">
            <feGaussianBlur stdDeviation="5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path d="M 260 270 H 560 V 150 H 820" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="8" />
        <path d="M 260 270 H 560 V 390 H 820" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="8" />
        <path d="M 1100 270 H 1480" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="8" />

        <path
          d={restored ? "M 260 270 H 560 V 390 H 820" : "M 260 270 H 560 V 150 H 820"}
          fill="none"
          stroke={traceColor}
          strokeWidth="8"
          strokeDasharray="24 18"
          strokeDashoffset={flowOffset}
          filter="url(#cGlow)"
        />
        {restored ? (
          <path
            d="M 1100 270 H 1480"
            fill="none"
            stroke="#22d3ee"
            strokeWidth="8"
            strokeDasharray="24 18"
            strokeDashoffset={flowOffset}
            filter="url(#cGlow)"
          />
        ) : null}

        <rect x="30" y="210" width="240" height="120" rx="12" fill="#111622" stroke={traceColor} strokeWidth="3" />
        <text x="150" y="264" fill="#fff" fontSize="22" fontFamily="Consolas" textAnchor="middle" fontWeight="700">
          {c.leftLabel.slice(0, 14)}
        </text>
        <text x="150" y="298" fill={traceColor} fontSize="17" fontFamily="Consolas" textAnchor="middle">
          {restored ? "NOMINAL" : "OFFLINE"}
        </text>

        <rect x="820" y="120" width="280" height="300" rx="18" fill="#0f141e" stroke={restored ? "#22d3ee" : "#f59e0b"} strokeWidth="4" />
        <text x="960" y="164" fill="#9ca3af" fontSize="19" fontFamily="Consolas" textAnchor="middle">
          {c.switchLabel.slice(0, 16)}
        </text>
        <text x="960" y="206" fill={restored ? "#64748b" : "#ef4444"} fontSize="20" fontFamily="Consolas" textAnchor="middle" fontWeight="700">
          {c.stateBefore.slice(0, 12)}
        </text>
        <text x="960" y="388" fill={restored ? "#22d3ee" : "#64748b"} fontSize="24" fontFamily="Consolas" textAnchor="middle" fontWeight="800">
          {c.stateAfter.slice(0, 12)}
        </text>
        <rect x="935" y="226" width="50" height="120" rx="25" fill="#1e293b" />
        <circle cx="960" cy={interpolate(switchSpring, [0, 1], [252, 320])} r="22" fill={restored ? "#22d3ee" : "#f59e0b"} filter="url(#cGlow)" />

        <rect x="1470" y="210" width="240" height="120" rx="12" fill="#111622" stroke={restored ? "#22d3ee" : "#334155"} strokeWidth="3" />
        <text x="1590" y="264" fill="#fff" fontSize="22" fontFamily="Consolas" textAnchor="middle" fontWeight="700">
          {c.rightLabel.slice(0, 14)}
        </text>
        <text x="1590" y="298" fill={restored ? "#22d3ee" : "#64748b"} fontSize="17" fontFamily="Consolas" textAnchor="middle">
          {restored ? "LOCKED" : "WAITING"}
        </text>
      </svg>
    </AbsoluteFill>
  )
}

/** 4. Radial Stat: giant counting-up metric + animated radial telemetry gauge. */
const RadialStatScene: React.FC<SceneRenderProps> = ({ scene, index, total, sfx }) => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const p = interpolate(frame, [0, 34], [0, 1], { extrapolateRight: "clamp" })
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 120 } })
  const targetPct = Math.max(10, Math.min(100, scene.gaugePct ?? 100))
  const ringOffset = interpolate(p, [0, 1], [628, 628 * (1 - targetPct / 100)])
  const stepTag = `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`
  const displayStat = animatedMetric(scene.statValue || `${targetPct}%`, p)

  return (
    <AbsoluteFill style={{ padding: "110px 120px 170px", display: "flex", flexDirection: "row", alignItems: "center", gap: 84 }}>
      {sfx?.chime ? (
        <Sequence from={6} durationInFrames={45}>
          <Audio src={sfx.chime} volume={0.45} />
        </Sequence>
      ) : null}

      <div style={{ flex: 1, transform: `translateY(${interpolate(enter, [0, 1], [28, 0])}px)` }}>
        <div style={{ fontFamily: "Consolas, ui-monospace, monospace", fontSize: 20, color: "#38bdf8", letterSpacing: "0.16em" }}>
          {stepTag} · {scene.kicker}
        </div>
        <div style={{ fontFamily: "Inter, Segoe UI, Arial, sans-serif", fontSize: 122, fontWeight: 900, color: "#f59e0b", lineHeight: 1.0, marginTop: 14 }}>
          {displayStat}
        </div>
        <div style={{ fontFamily: "Inter, Segoe UI, Arial, sans-serif", fontSize: 44, fontWeight: 800, color: "#fff", marginTop: 16, lineHeight: 1.15 }}>
          {scene.headline}
        </div>
        {scene.statLabel || scene.subtext ? (
          <div style={{ fontFamily: "Consolas, ui-monospace, monospace", fontSize: 20, color: "#9ca3af", marginTop: 14 }}>
            {scene.statLabel || scene.subtext}
          </div>
        ) : null}
      </div>

      <svg width="310" height="310" viewBox="0 0 240 240">
        <circle cx="120" cy="120" r="100" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="14" />
        <circle
          cx="120"
          cy="120"
          r="100"
          fill="none"
          stroke="#22d3ee"
          strokeWidth="14"
          strokeDasharray="628"
          strokeDashoffset={ringOffset}
          strokeLinecap="round"
          transform="rotate(-90 120 120)"
        />
        <text x="120" y="132" fill="#fff" fontSize="42" fontFamily="Consolas" fontWeight="800" textAnchor="middle">
          {Math.round(targetPct * p)}%
        </text>
      </svg>
    </AbsoluteFill>
  )
}

/** 5. Bar Compare: animated spring horizontal comparison bars with glowing tips. */
const BarCompareScene: React.FC<SceneRenderProps> = ({ scene, index, total }) => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const bars = scene.bars?.length
    ? scene.bars.slice(0, 4)
    : [
        { label: "Baseline", value: 40, displayValue: "40%" },
        { label: "Peak Load", value: 95, displayValue: "95%", highlight: true },
      ]
  const maxVal = Math.max(...bars.map((b) => Math.max(1, b.value)), 1)
  const stepTag = `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`

  return (
    <AbsoluteFill style={{ padding: "100px 120px 170px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <div style={{ fontFamily: "Consolas, ui-monospace, monospace", fontSize: 19, color: "#38bdf8", letterSpacing: "0.14em" }}>
        {stepTag} · {scene.kicker}
      </div>
      <div style={{ fontFamily: "Inter, Segoe UI, Arial, sans-serif", fontSize: 50, fontWeight: 900, color: "#fff", marginTop: 8, marginBottom: 42 }}>
        {scene.headline}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
        {bars.map((b, i) => {
          const grow = spring({ frame: Math.max(0, frame - i * 8), fps, config: { damping: 16, stiffness: 110 } })
          const pct = (b.value / maxVal) * 100 * grow
          const barColor = b.highlight ? "#f59e0b" : "#38bdf8"
          return (
            <div key={i}>
              <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "Consolas, ui-monospace, monospace", fontSize: 22, marginBottom: 10 }}>
                <span style={{ color: "#e4e4e7" }}>{b.label}</span>
                <span style={{ color: barColor, fontWeight: 700 }}>{animatedMetric(b.displayValue, grow)}</span>
              </div>
              <div style={{ width: "100%", height: 22, background: "rgba(255,255,255,0.08)", borderRadius: 6, overflow: "hidden" }}>
                <div
                  style={{
                    width: `${pct}%`,
                    height: "100%",
                    background: barColor,
                    borderRadius: 6,
                    boxShadow: `0 0 18px ${barColor}`,
                  }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </AbsoluteFill>
  )
}

/** 6. Timeline Track: animated sequential engineering milestones lighting up in order. */
const TimelineTrackScene: React.FC<SceneRenderProps> = ({ scene, index, total }) => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const items = scene.milestones?.length
    ? scene.milestones.slice(0, 4)
    : [
        { time: "PHASE 01", label: scene.headline },
        { time: "PHASE 02", label: scene.subtext || "System escalation" },
      ]
  const stepTag = `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`

  return (
    <AbsoluteFill style={{ padding: "100px 120px 170px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <div style={{ fontFamily: "Consolas, ui-monospace, monospace", fontSize: 19, color: "#38bdf8", letterSpacing: "0.14em" }}>
        {stepTag} · {scene.kicker}
      </div>
      <div style={{ fontFamily: "Inter, Segoe UI, Arial, sans-serif", fontSize: 50, fontWeight: 900, color: "#fff", marginTop: 8, marginBottom: 40 }}>
        {scene.headline}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 24, borderLeft: "3px solid rgba(56,189,248,0.3)", paddingLeft: 36, marginLeft: 12 }}>
        {items.map((m, i) => {
          const appear = spring({ frame: Math.max(0, frame - i * 14), fps, config: { damping: 16, stiffness: 120 } })
          const isLast = i === items.length - 1
          const dotColor = isLast ? "#f59e0b" : "#38bdf8"
          return (
            <div
              key={i}
              style={{
                position: "relative",
                opacity: appear,
                transform: `translateX(${interpolate(appear, [0, 1], [24, 0])}px)`,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: -47,
                  top: 6,
                  width: 18,
                  height: 18,
                  borderRadius: "50%",
                  background: dotColor,
                  boxShadow: `0 0 16px ${dotColor}`,
                }}
              />
              <div style={{ fontFamily: "Consolas, ui-monospace, monospace", fontSize: 18, color: dotColor, letterSpacing: "0.1em" }}>
                {m.time}
              </div>
              <div style={{ fontFamily: "Inter, Segoe UI, Arial, sans-serif", fontSize: 32, fontWeight: 700, color: "#f4f4f5", marginTop: 4 }}>
                {m.label}
              </div>
            </div>
          )
        })}
      </div>
    </AbsoluteFill>
  )
}

export const VfxSceneRenderer: React.FC<SceneRenderProps> = (props) => {
  const { scene, sfx } = props
  let content: React.ReactNode
  switch (scene.component) {
    case "trajectory-hud":
      content = <TrajectoryHudScene {...props} />
      break
    case "circuit-flow":
      content = <CircuitFlowScene {...props} />
      break
    case "radial-stat":
      content = <RadialStatScene {...props} />
      break
    case "bar-compare":
      content = <BarCompareScene {...props} />
      break
    case "timeline-track":
      content = <TimelineTrackScene {...props} />
      break
    case "kinetic-hook":
    default:
      content = <KineticHookScene {...props} />
      break
  }

  return (
    <AbsoluteFill>
      {sfx?.whoosh ? (
        <Sequence from={0} durationInFrames={30}>
          <Audio src={sfx.whoosh} volume={0.32} />
        </Sequence>
      ) : null}
      {content}
    </AbsoluteFill>
  )
}
