import React from "react"
import { AbsoluteFill, Audio, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion"
import { Captions } from "../Captions.js"
import { CinemaVfxOverlay, ParticleField, VfxSceneRenderer, animatedMetric } from "./components.js"
import type { VfxEpisodeProps, VfxShortProps, VfxThumbnailProps } from "./types.js"

/** Main 1920x1080 100% code-driven Remotion episode composition. */
export const VfxEpisodeVideo: React.FC<VfxEpisodeProps> = ({ title, audioUrl, musicUrl, sfx, durationSec, scenes, words }) => {
  const frame = useCurrentFrame()
  const { fps, durationInFrames } = useVideoConfig()
  const gridShift = (frame * 0.45) % 48
  const progress = Math.min(100, (frame / Math.max(1, durationInFrames)) * 100)

  const rawTotal = scenes.reduce((a, s) => a + Math.max(1, s.durationSec), 0) || 1
  let cursor = 0
  const slices = scenes.map((s, i) => {
    const start = cursor
    const len =
      i === scenes.length - 1
        ? Math.max(1, durationInFrames - cursor)
        : Math.max(fps * 2, Math.round((Math.max(1, s.durationSec) / rawTotal) * durationInFrames))
    cursor += len
    return { scene: s, start, len }
  })

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#07090e",
        backgroundImage:
          "linear-gradient(rgba(56,189,248,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.04) 1px, transparent 1px)",
        backgroundSize: "48px 48px",
        backgroundPosition: `${gridShift}px ${gridShift}px`,
      }}
    >
      <ParticleField count={38} color="#38bdf8" />

      {/* Top progress bar */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 5, background: "rgba(255,255,255,0.08)", zIndex: 40 }}>
        <div style={{ width: `${progress}%`, height: "100%", background: "linear-gradient(90deg, #38bdf8, #f59e0b)" }} />
      </div>

      {/* Subtle header bar */}
      <div
        style={{
          position: "absolute",
          top: 22,
          left: 84,
          right: 84,
          display: "flex",
          justifyContent: "space-between",
          fontFamily: "Consolas, ui-monospace, monospace",
          fontSize: 15,
          color: "rgba(244,244,245,0.65)",
          zIndex: 25,
        }}
      >
        <span>{title}</span>
        <span>{Math.round(durationSec)}s</span>
      </div>

      {slices.map(({ scene, start, len }, i) => (
        <Sequence key={scene.id} from={start} durationInFrames={len}>
          <VfxSceneRenderer scene={scene} index={i} total={scenes.length} durationFrames={len} sfx={sfx} />
        </Sequence>
      ))}

      <Captions words={words} wordsPerLine={7} fontSize={36} bottomOffset={34} />
      <CinemaVfxOverlay />

      {audioUrl ? <Audio src={audioUrl} /> : null}
      {musicUrl ? (
        <Audio
          src={musicUrl}
          loop
          volume={(f) =>
            Math.min(
              interpolate(f, [0, fps], [0, 0.14], { extrapolateRight: "clamp" }),
              interpolate(f, [Math.max(1, durationInFrames - fps * 1.5), durationInFrames], [0.14, 0], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            )
          }
        />
      ) : null}
    </AbsoluteFill>
  )
}

/** Vertical 1080x1920 100% code-driven Short composition. */
export const VfxShortVideo: React.FC<VfxShortProps> = ({ title, kicker, statValue, audioUrl, musicUrl, sfx, words }) => {
  const frame = useCurrentFrame()
  const { fps, durationInFrames } = useVideoConfig()
  const gridShift = (frame * 0.5) % 44
  const progress = Math.min(1, frame / Math.max(1, durationInFrames))
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 120 } })
  const ringOffset = interpolate(progress, [0, 1], [628, 0])

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#07090e",
        backgroundImage:
          "linear-gradient(rgba(56,189,248,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.045) 1px, transparent 1px)",
        backgroundSize: "44px 44px",
        backgroundPosition: `${gridShift}px ${gridShift}px`,
      }}
    >
      <ParticleField count={32} color="#38bdf8" />
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 6, background: "rgba(255,255,255,0.1)", zIndex: 40 }}>
        <div style={{ width: `${progress * 100}%`, height: "100%", background: "linear-gradient(90deg, #38bdf8, #f59e0b)" }} />
      </div>

      {/* Top headline */}
      <div style={{ position: "absolute", top: 130, left: 64, right: 64, transform: `translateY(${interpolate(enter, [0, 1], [24, 0])}px)` }}>
        <div style={{ fontFamily: "Consolas, ui-monospace, monospace", fontSize: 22, letterSpacing: "0.16em", color: "#38bdf8", marginBottom: 14 }}>
          // {kicker}
        </div>
        <div style={{ fontFamily: "Inter, Segoe UI, Arial, sans-serif", fontSize: 58, fontWeight: 900, lineHeight: 1.08, color: "#fff" }}>
          {title}
        </div>
      </div>

      {/* Center animated telemetry radar + metric */}
      <div style={{ position: "absolute", top: 540, left: 0, right: 0, display: "flex", justifyContent: "center", alignItems: "center" }}>
        <svg width="460" height="460" viewBox="0 0 240 240">
          <circle cx="120" cy="120" r="108" fill="none" stroke="rgba(56,189,248,0.12)" strokeWidth="2" strokeDasharray="6 6" />
          <circle cx="120" cy="120" r="100" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
          <circle
            cx="120"
            cy="120"
            r="100"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="10"
            strokeDasharray="628"
            strokeDashoffset={ringOffset}
            strokeLinecap="round"
            transform="rotate(-90 120 120)"
          />
          <text x="120" y="132" fill="#fff" fontSize="34" fontFamily="Consolas" fontWeight="800" textAnchor="middle">
            {statValue ? animatedMetric(statValue, Math.min(1, frame / 35)) : `${Math.round(progress * 100)}%`}
          </text>
        </svg>
      </div>

      <Captions words={words} wordsPerLine={4} fontSize={48} bottomOffset={340} />
      <CinemaVfxOverlay />

      {sfx?.whoosh ? (
        <Sequence from={0} durationInFrames={30}>
          <Audio src={sfx.whoosh} volume={0.35} />
        </Sequence>
      ) : null}
      {audioUrl ? <Audio src={audioUrl} /> : null}
      {musicUrl ? (
        <Audio
          src={musicUrl}
          loop
          volume={(f) =>
            Math.min(
              interpolate(f, [0, fps], [0, 0.14], { extrapolateRight: "clamp" }),
              interpolate(f, [Math.max(1, durationInFrames - fps), durationInFrames], [0.14, 0], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            )
          }
        />
      ) : null}
    </AbsoluteFill>
  )
}

/** 1280x720 100% code-driven Dark Minimalist Tech thumbnail still. */
export const VfxThumbnailCard: React.FC<VfxThumbnailProps> = ({ title, kicker, statValue, statLabel }) => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#07090e",
        backgroundImage:
          "linear-gradient(rgba(56,189,248,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.06) 1px, transparent 1px)",
        backgroundSize: "40px 40px",
      }}
    >
      <AbsoluteFill
        style={{
          background: "radial-gradient(circle at 78% 48%, rgba(56,189,248,0.22) 0%, rgba(7,9,14,0.92) 68%)",
        }}
      />

      {/* Right glowing vector radar graphic */}
      <svg width="540" height="540" viewBox="0 0 240 240" style={{ position: "absolute", right: 30, top: 90 }}>
        <circle cx="120" cy="120" r="105" fill="none" stroke="rgba(56,189,248,0.2)" strokeWidth="2" strokeDasharray="8 6" />
        <circle cx="120" cy="120" r="88" fill="none" stroke="rgba(245,158,11,0.35)" strokeWidth="8" strokeDasharray="420 140" />
        <circle cx="120" cy="120" r="64" fill="none" stroke="rgba(56,189,248,0.3)" strokeWidth="2" />
        {statValue ? (
          <text x="120" y="132" fill="#f59e0b" fontSize="34" fontFamily="Consolas" fontWeight="900" textAnchor="middle">
            {statValue.slice(0, 10)}
          </text>
        ) : null}
        {statLabel ? (
          <text x="120" y="160" fill="#9ca3af" fontSize="11" fontFamily="Consolas" textAnchor="middle">
            {statLabel.slice(0, 22).toUpperCase()}
          </text>
        ) : null}
      </svg>

      {/* Left bold typography */}
      <div style={{ position: "absolute", top: 72, left: 68, bottom: 72, width: "62%", display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div
          style={{
            display: "inline-block",
            alignSelf: "flex-start",
            background: "#f59e0b",
            color: "#07090e",
            fontFamily: "Consolas, ui-monospace, monospace",
            fontSize: 22,
            fontWeight: 900,
            letterSpacing: "0.1em",
            padding: "8px 16px",
            borderRadius: 6,
            marginBottom: 22,
          }}
        >
          {kicker}
        </div>
        <div
          style={{
            fontFamily: "Inter, Segoe UI, Arial, sans-serif",
            fontSize: 72,
            fontWeight: 900,
            lineHeight: 1.06,
            color: "#ffffff",
            letterSpacing: "-0.025em",
          }}
        >
          {title}
        </div>
        <div style={{ width: 120, height: 6, background: "#38bdf8", borderRadius: 3, marginTop: 26 }} />
      </div>
    </AbsoluteFill>
  )
}
