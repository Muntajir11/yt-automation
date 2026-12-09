import React from "react"
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion"
import type { WordTiming } from "../modules/voice/index.js"
import { Captions } from "./Captions.js"

export interface VfxShowcaseProps {
  audioUrl: string
  words: WordTiming[]
}

/** Deterministic drifting star / dust particles (pure code, zero images). */
const ParticleField: React.FC<{ count?: number; color?: string }> = ({ count = 36, color = "#38bdf8" }) => {
  const frame = useCurrentFrame()
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {Array.from({ length: count }, (_, i) => {
        const seed = (i + 1) * 9301 + 49297
        const x = ((seed * 17) % 1000) / 10
        const y0 = ((seed * 31) % 1000) / 10
        const speed = 0.04 + ((seed % 7) * 0.015)
        const y = (y0 - frame * speed + 200) % 100
        const size = 2 + (seed % 4)
        const opacity = 0.12 + ((seed % 5) * 0.06)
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

/** Subtle CRT scanlines + radial vignette VFX layer. */
const CinemaVfxOverlay: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none", zIndex: 30 }}>
    <AbsoluteFill
      style={{
        backgroundImage:
          "repeating-linear-gradient(0deg, rgba(0,0,0,0.12) 0px, rgba(0,0,0,0.12) 1px, transparent 1px, transparent 4px)",
        opacity: 0.35,
      }}
    />
    <AbsoluteFill
      style={{
        background: "radial-gradient(ellipse at center, transparent 58%, rgba(4,6,10,0.75) 100%)",
      }}
    />
  </AbsoluteFill>
)

/** Scene 1 (0-5s): Animated SVG launch trajectory + lightning strike + camera shake. */
const SceneLaunchStrike: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const strikeFrame = 84 // 2.8s
  const hit = frame >= strikeFrame

  // Camera shake right after lightning impact
  const shakeDecay = hit ? Math.max(0, 1 - (frame - strikeFrame) / 18) : 0
  const shakeX = Math.sin(frame * 3.7) * 18 * shakeDecay
  const shakeY = Math.cos(frame * 4.3) * 12 * shakeDecay
  const flash = hit ? Math.max(0, 1 - (frame - strikeFrame) / 8) * 0.75 : 0

  const pathDraw = interpolate(frame, [0, 130], [1000, 0], { extrapolateRight: "clamp" })
  const altFeet = Math.round(interpolate(frame, [0, 145], [0, 6400], { extrapolateRight: "clamp" }))
  const missionSec = (30 + (frame / fps) * 1.4).toFixed(1)
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 120 } })

  return (
    <AbsoluteFill style={{ transform: `translate(${shakeX}px, ${shakeY}px)` }}>
      {/* Top tactical header */}
      <div
        style={{
          position: "absolute",
          top: 44,
          left: 80,
          right: 80,
          display: "flex",
          justifyContent: "space-between",
          fontFamily: "Consolas, ui-monospace, monospace",
          fontSize: 20,
          color: hit ? "#ef4444" : "#38bdf8",
          letterSpacing: "0.14em",
        }}
      >
        <span>APOLLO 12 // TELEMETRY FEED</span>
        <span>
          T+00:{missionSec} · ALT {altFeet.toLocaleString("en-US")} FT
        </span>
      </div>

      {/* Animated SVG trajectory + lightning bolt */}
      <svg viewBox="0 0 1920 1080" style={{ width: "100%", height: "100%" }}>
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Radar rings */}
        <circle cx="960" cy="780" r="240" fill="none" stroke="rgba(56,189,248,0.12)" strokeWidth="1.5" />
        <circle cx="960" cy="780" r="440" fill="none" stroke="rgba(56,189,248,0.08)" strokeWidth="1.5" strokeDasharray="8 8" />
        <circle cx="960" cy="780" r="640" fill="none" stroke="rgba(56,189,248,0.06)" strokeWidth="1.5" />

        {/* Trajectory arc drawing itself */}
        <path
          d="M 220 820 Q 720 680 1280 280"
          fill="none"
          stroke={hit ? "#ef4444" : "#38bdf8"}
          strokeWidth="6"
          strokeDasharray="1000"
          strokeDashoffset={pathDraw}
          filter="url(#glow)"
        />

        {/* Rocket marker */}
        <circle
          cx={interpolate(frame, [0, 130], [220, 1280], { extrapolateRight: "clamp" })}
          cy={interpolate(frame, [0, 130], [820, 280], { extrapolateRight: "clamp" })}
          r={hit ? 14 : 10}
          fill={hit ? "#f59e0b" : "#ffffff"}
          filter="url(#glow)"
        />

        {/* Lightning bolt on impact */}
        {hit && frame < strikeFrame + 24 ? (
          <path
            d="M 960 40 L 890 210 L 950 230 L 860 420 L 920 440 L 840 610"
            fill="none"
            stroke="#e0f2fe"
            strokeWidth={frame < strikeFrame + 6 ? 12 : 5}
            filter="url(#glow)"
            opacity={interpolate(frame, [strikeFrame, strikeFrame + 24], [1, 0])}
          />
        ) : null}
      </svg>

      {/* Left HUD card */}
      <div
        style={{
          position: "absolute",
          left: 84,
          top: 150,
          background: "rgba(11,14,20,0.88)",
          border: `1px solid ${hit ? "rgba(239,68,68,0.65)" : "rgba(56,189,248,0.35)"}`,
          borderLeft: `6px solid ${hit ? "#ef4444" : "#38bdf8"}`,
          borderRadius: 12,
          padding: "26px 34px",
          transform: `translateY(${interpolate(enter, [0, 1], [24, 0])}px)`,
        }}
      >
        <div style={{ fontFamily: "Consolas, ui-monospace, monospace", fontSize: 18, color: hit ? "#ef4444" : "#38bdf8", letterSpacing: "0.12em" }}>
          {hit ? "⚠ ALERT: DIRECT LIGHTNING STRIKE" : "STAGE 01 // ASCENT"}
        </div>
        <div style={{ fontFamily: "Inter, Segoe UI, Arial, sans-serif", fontSize: 52, fontWeight: 900, color: "#fff", marginTop: 8 }}>
          {hit ? "FUEL CELLS OFFLINE" : "36.5 SECONDS"}
        </div>
        <div style={{ fontFamily: "Consolas, ui-monospace, monospace", fontSize: 20, color: "#9ca3af", marginTop: 8 }}>
          {hit ? "ALL 3 MAIN POWER BUSES LOST" : "SATURN V · NOVEMBER 14, 1969"}
        </div>
      </div>

      {/* White-cyan lightning flash */}
      {flash > 0 ? <AbsoluteFill style={{ background: `rgba(186, 230, 253, ${flash})` }} /> : null}
    </AbsoluteFill>
  )
}

/** Scene 2 (5-10s): Animated SVG circuit schematic + SCE to AUX switch flip. */
const SceneCircuitSwitch: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const flipFrame = 72 // 2.4s into scene 2
  const restored = frame >= flipFrame
  const switchSpring = spring({ frame: Math.max(0, frame - flipFrame), fps, config: { damping: 12, stiffness: 160 } })
  const flowOffset = -(frame * 8)

  const traceColor = restored ? "#22d3ee" : "#ef4444"

  return (
    <AbsoluteFill style={{ padding: "80px 90px 150px" }}>
      <div style={{ fontFamily: "Consolas, ui-monospace, monospace", fontSize: 19, color: restored ? "#22d3ee" : "#f59e0b", letterSpacing: "0.14em" }}>
        02 / 03 · SIGNAL CONDITIONING ELECTRONICS
      </div>
      <div style={{ fontFamily: "Inter, Segoe UI, Arial, sans-serif", fontSize: 52, fontWeight: 900, color: "#fff", marginTop: 6 }}>
        {restored ? "SCE → AUX : TELEMETRY RESTORED" : "GARBLED TELEMETRY · ZERO READINGS"}
      </div>

      {/* Animated SVG circuit board */}
      <svg viewBox="0 0 1740 560" style={{ width: "100%", height: 520, marginTop: 24 }}>
        <defs>
          <filter id="cglow">
            <feGaussianBlur stdDeviation="5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Circuit paths */}
        <path d="M 140 280 H 560 V 150 H 860" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="8" />
        <path d="M 140 280 H 560 V 410 H 860" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="8" />
        <path d="M 1060 280 H 1580" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="8" />

        {/* Live animated current pulses */}
        <path
          d={restored ? "M 140 280 H 560 V 410 H 860" : "M 140 280 H 560 V 150 H 860"}
          fill="none"
          stroke={traceColor}
          strokeWidth="8"
          strokeDasharray="24 18"
          strokeDashoffset={flowOffset}
          filter="url(#cglow)"
        />
        {restored ? (
          <path
            d="M 1060 280 H 1580"
            fill="none"
            stroke="#22d3ee"
            strokeWidth="8"
            strokeDasharray="24 18"
            strokeDashoffset={flowOffset}
            filter="url(#cglow)"
          />
        ) : null}

        {/* Nodes */}
        <rect x="40" y="220" width="220" height="120" rx="12" fill="#111622" stroke={traceColor} strokeWidth="3" />
        <text x="150" y="275" fill="#fff" fontSize="24" fontFamily="Consolas" textAnchor="middle" fontWeight="700">
          FUEL CELLS
        </text>
        <text x="150" y="308" fill={traceColor} fontSize="18" fontFamily="Consolas" textAnchor="middle">
          {restored ? "ONLINE" : "TRIPPED"}
        </text>

        {/* Central SCE Switch Box */}
        <rect x="820" y="130" width="280" height="300" rx="18" fill="#0f141e" stroke={restored ? "#22d3ee" : "#f59e0b"} strokeWidth="4" />
        <text x="960" y="175" fill="#9ca3af" fontSize="20" fontFamily="Consolas" textAnchor="middle">
          SCE POWER
        </text>
        <text x="960" y="218" fill={restored ? "#64748b" : "#ef4444"} fontSize="22" fontFamily="Consolas" textAnchor="middle" fontWeight="700">
          NORM
        </text>
        <text x="960" y="395" fill={restored ? "#22d3ee" : "#64748b"} fontSize="26" fontFamily="Consolas" textAnchor="middle" fontWeight="800">
          AUX
        </text>
        {/* Animated toggle lever */}
        <rect x="935" y="236" width="50" height="120" rx="25" fill="#1e293b" />
        <circle
          cx="960"
          cy={interpolate(switchSpring, [0, 1], [262, 330])}
          r="22"
          fill={restored ? "#22d3ee" : "#f59e0b"}
          filter="url(#cglow)"
        />

        {/* Mission Control Node */}
        <rect x="1480" y="220" width="230" height="120" rx="12" fill="#111622" stroke={restored ? "#22d3ee" : "#334155"} strokeWidth="3" />
        <text x="1595" y="275" fill="#fff" fontSize="22" fontFamily="Consolas" textAnchor="middle" fontWeight="700">
          HOUSTON
        </text>
        <text x="1595" y="308" fill={restored ? "#22d3ee" : "#64748b"} fontSize="18" fontFamily="Consolas" textAnchor="middle">
          {restored ? "SIGNAL LOCK" : "NO DATA"}
        </text>
      </svg>
    </AbsoluteFill>
  )
}

/** Scene 3 (10-15s): Counting-up impact stat + radial progress ring. */
const ScenePayoff: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const p = interpolate(frame, [0, 38], [0, 1], { extrapolateRight: "clamp" })
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 120 } })
  const ringOffset = interpolate(p, [0, 1], [628, 0])
  const costVal = Math.round(375 * p)

  return (
    <AbsoluteFill style={{ padding: "110px 120px 170px", display: "flex", flexDirection: "row", alignItems: "center", gap: 80 }}>
      <div style={{ flex: 1, transform: `translateY(${interpolate(enter, [0, 1], [28, 0])}px)` }}>
        <div style={{ fontFamily: "Consolas, ui-monospace, monospace", fontSize: 20, color: "#38bdf8", letterSpacing: "0.16em" }}>
          03 / 03 · MISSION SAVED
        </div>
        <div style={{ fontFamily: "Inter, Segoe UI, Arial, sans-serif", fontSize: 126, fontWeight: 900, color: "#f59e0b", lineHeight: 1.0, marginTop: 14 }}>
          ${costVal}M
        </div>
        <div style={{ fontFamily: "Inter, Segoe UI, Arial, sans-serif", fontSize: 46, fontWeight: 800, color: "#fff", marginTop: 14 }}>
          Saved by one obscure switch.
        </div>
        <div style={{ fontFamily: "Consolas, ui-monospace, monospace", fontSize: 22, color: "#9ca3af", marginTop: 12 }}>
          NO AI IMAGES · 100% CODE-DRIVEN REMOTION VFX
        </div>
      </div>

      {/* Animated radial gauge */}
      <svg width="280" height="280" viewBox="0 0 240 240">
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
        <text x="120" y="130" fill="#fff" fontSize="42" fontFamily="Consolas" fontWeight="800" textAnchor="middle">
          {Math.round(p * 100)}%
        </text>
      </svg>
    </AbsoluteFill>
  )
}

export const VfxShowcase: React.FC<VfxShowcaseProps> = ({ audioUrl, words }) => {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  const gridShift = (frame * 0.6) % 48
  const progress = Math.min(100, (frame / Math.max(1, durationInFrames)) * 100)

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#07090e",
        backgroundImage:
          "linear-gradient(rgba(56,189,248,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.045) 1px, transparent 1px)",
        backgroundSize: "48px 48px",
        backgroundPosition: `${gridShift}px ${gridShift}px`,
      }}
    >
      <ParticleField count={40} color="#38bdf8" />

      {/* Top progress bar */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 5, background: "rgba(255,255,255,0.08)", zIndex: 40 }}>
        <div style={{ width: `${progress}%`, height: "100%", background: "linear-gradient(90deg, #38bdf8, #f59e0b)" }} />
      </div>

      <Sequence from={0} durationInFrames={150}>
        <SceneLaunchStrike />
      </Sequence>
      <Sequence from={150} durationInFrames={150}>
        <SceneCircuitSwitch />
      </Sequence>
      <Sequence from={300} durationInFrames={150}>
        <ScenePayoff />
      </Sequence>

      <Captions words={words} wordsPerLine={6} fontSize={38} bottomOffset={38} />
      <CinemaVfxOverlay />
      {audioUrl ? <Audio src={audioUrl} /> : null}
    </AbsoluteFill>
  )
}
