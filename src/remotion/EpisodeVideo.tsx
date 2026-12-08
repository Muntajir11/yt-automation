import React from "react"
import { AbsoluteFill, Audio, Img, Loop, OffthreadVideo, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion"
import type { MotionKind } from "../modules/storyboard/index.js"
import { Captions } from "./Captions.js"
import type { EpisodeVideoProps, RemotionScene } from "./types.js"

const GRID_BG: React.CSSProperties = {
  backgroundColor: "#0b0d11",
  backgroundImage:
    "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
  backgroundSize: "48px 48px",
}

const KenBurnsImage: React.FC<{ src: string; motion: MotionKind; durationFrames: number }> = ({
  src,
  motion,
  durationFrames,
}) => {
  const frame = useCurrentFrame()
  const progress = Math.min(1, frame / Math.max(1, durationFrames))

  let scale = 1.06
  let tx = 0
  if (motion === "zoom-in") scale = interpolate(progress, [0, 1], [1.0, 1.12])
  else if (motion === "zoom-out") scale = interpolate(progress, [0, 1], [1.12, 1.0])
  else if (motion === "pan-left") {
    scale = 1.12
    tx = interpolate(progress, [0, 1], [2.5, -2.5])
  } else if (motion === "pan-right") {
    scale = 1.12
    tx = interpolate(progress, [0, 1], [-2.5, 2.5])
  } else {
    scale = interpolate(progress, [0, 1], [1.0, 1.04])
  }

  return (
    <Img
      src={src}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
        transform: `scale(${scale}) translateX(${tx}%)`,
      }}
    />
  )
}

const SceneVisual: React.FC<{ scene: RemotionScene; durationFrames: number }> = ({ scene, durationFrames }) => {
  if (scene.videoUrl) {
    // 8s Veo clips at 30fps = 240 frames; Loop cleanly if a scene runs slightly longer.
    return (
      <Loop durationInFrames={240}>
        <OffthreadVideo
          src={scene.videoUrl}
          muted
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </Loop>
    )
  }
  return <KenBurnsImage src={scene.imageUrl} motion={scene.motion} durationFrames={durationFrames} />
}

const SceneCard: React.FC<{ scene: RemotionScene; index: number; total: number; durationFrames: number }> = ({
  scene,
  index,
  total,
  durationFrames,
}) => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 120 } })
  const fadeIn = interpolate(frame, [0, 10], [0, 1], { extrapolateRight: "clamp" })
  const fadeOut = interpolate(frame, [Math.max(1, durationFrames - 10), durationFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  })
  const opacity = fadeIn * fadeOut
  const slideY = interpolate(enter, [0, 1], [24, 0])
  const stepNum = String(index + 1).padStart(2, "0")
  const totalNum = String(total).padStart(2, "0")

  // Layout 1: Hero Stat / Timeline Step (split dark tech card + framed visual)
  if (scene.layout === "hero-stat" || scene.layout === "timeline-step") {
    const bigText = scene.statValue || `#${stepNum}`
    const subLabel = scene.statLabel || scene.kicker
    return (
      <AbsoluteFill style={{ opacity, padding: "92px 80px 150px", display: "flex", flexDirection: "row", gap: 48 }}>
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            transform: `translateY(${slideY}px)`,
          }}
        >
          <div
            style={{
              fontFamily: "Consolas, ui-monospace, monospace",
              fontSize: 18,
              letterSpacing: "0.14em",
              color: "#38bdf8",
              marginBottom: 14,
            }}
          >
            {stepNum} / {totalNum} · {scene.kicker}
          </div>
          <div
            style={{
              fontFamily: "Inter, Segoe UI, Arial, sans-serif",
              fontSize: scene.statValue ? 104 : 84,
              fontWeight: 800,
              lineHeight: 1.0,
              color: "#f59e0b",
              letterSpacing: "-0.03em",
              marginBottom: 16,
            }}
          >
            {bigText}
          </div>
          <div
            style={{
              fontFamily: "Inter, Segoe UI, Arial, sans-serif",
              fontSize: 40,
              fontWeight: 700,
              lineHeight: 1.18,
              color: "#f4f4f5",
              marginBottom: 14,
            }}
          >
            {scene.headline}
          </div>
          <div style={{ width: 72, height: 4, background: "#38bdf8", borderRadius: 2, marginBottom: 14 }} />
          <div style={{ fontFamily: "Consolas, ui-monospace, monospace", fontSize: 18, color: "#9ca3af" }}>
            {subLabel}
          </div>
        </div>

        <div
          style={{
            flex: 1.15,
            borderRadius: 16,
            overflow: "hidden",
            border: "1px solid rgba(255,255,255,0.12)",
            boxShadow: "0 24px 60px rgba(0,0,0,0.6)",
            position: "relative",
          }}
        >
          <SceneVisual scene={scene} durationFrames={durationFrames} />
        </div>
      </AbsoluteFill>
    )
  }

  // Layout 2: Quote / Key Takeaway Callout (darkened backdrop + glass card)
  if (scene.layout === "quote-callout") {
    return (
      <AbsoluteFill style={{ opacity }}>
        <AbsoluteFill style={{ opacity: 0.32 }}>
          <SceneVisual scene={scene} durationFrames={durationFrames} />
        </AbsoluteFill>
        <AbsoluteFill
          style={{
            background: "radial-gradient(circle at center, rgba(11,13,17,0.45) 0%, rgba(11,13,17,0.92) 85%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "80px 140px 150px",
          }}
        >
          <div
            style={{
              background: "rgba(17, 20, 27, 0.88)",
              border: "1px solid rgba(56, 189, 248, 0.35)",
              borderLeft: "6px solid #f59e0b",
              borderRadius: 16,
              padding: "44px 52px",
              maxWidth: 1200,
              transform: `translateY(${slideY}px)`,
              boxShadow: "0 24px 64px rgba(0,0,0,0.6)",
            }}
          >
            <div
              style={{
                fontFamily: "Consolas, ui-monospace, monospace",
                fontSize: 18,
                letterSpacing: "0.14em",
                color: "#f59e0b",
                marginBottom: 18,
              }}
            >
              {stepNum} / {totalNum} · {scene.kicker}
            </div>
            <div
              style={{
                fontFamily: "Inter, Segoe UI, Arial, sans-serif",
                fontSize: 54,
                fontWeight: 800,
                lineHeight: 1.18,
                color: "#f4f4f5",
              }}
            >
              {scene.headline}
            </div>
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
    )
  }

  // Layout 3 (default): Framed Editorial Visual + Dark Lower-Third Kicker
  return (
    <AbsoluteFill style={{ opacity, padding: "76px 80px 150px" }}>
      <div
        style={{
          width: "100%",
          height: "100%",
          borderRadius: 18,
          overflow: "hidden",
          border: "1px solid rgba(255,255,255,0.12)",
          position: "relative",
          boxShadow: "0 24px 64px rgba(0,0,0,0.6)",
        }}
      >
        <KenBurnsImage src={scene.imageUrl} motion={scene.motion} durationFrames={durationFrames} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(180deg, rgba(11,13,17,0.05) 45%, rgba(11,13,17,0.88) 100%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 40,
            bottom: 34,
            right: 40,
            transform: `translateY(${slideY}px)`,
          }}
        >
          <div
            style={{
              fontFamily: "Consolas, ui-monospace, monospace",
              fontSize: 17,
              letterSpacing: "0.14em",
              color: "#38bdf8",
              marginBottom: 8,
            }}
          >
            {stepNum} / {totalNum} · {scene.kicker}
          </div>
          <div
            style={{
              fontFamily: "Inter, Segoe UI, Arial, sans-serif",
              fontSize: 42,
              fontWeight: 800,
              color: "#f4f4f5",
              lineHeight: 1.15,
            }}
          >
            {scene.headline}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  )
}

export const EpisodeVideo: React.FC<EpisodeVideoProps> = ({ title, audioUrl, durationSec, scenes, words }) => {
  const frame = useCurrentFrame()
  const { fps, durationInFrames } = useVideoConfig()
  const progressPct = Math.min(100, (frame / Math.max(1, durationInFrames)) * 100)

  // Distribute exact frame counts across scenes to match total durationInFrames.
  const rawTotal = scenes.reduce((a, s) => a + Math.max(1, s.durationSec), 0) || 1
  let cursor = 0
  const slices = scenes.map((s, i) => {
    const start = cursor
    const len =
      i === scenes.length - 1
        ? Math.max(1, durationInFrames - cursor)
        : Math.max(fps, Math.round((Math.max(1, s.durationSec) / rawTotal) * durationInFrames))
    cursor += len
    return { scene: s, start, len }
  })

  return (
    <AbsoluteFill style={GRID_BG}>
      {/* Top progress bar */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 4, background: "rgba(255,255,255,0.08)", zIndex: 20 }}>
        <div style={{ width: `${progressPct}%`, height: "100%", background: "linear-gradient(90deg, #38bdf8, #f59e0b)" }} />
      </div>

      {/* Subtle top header */}
      <div
        style={{
          position: "absolute",
          top: 22,
          left: 80,
          right: 80,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontFamily: "Consolas, ui-monospace, monospace",
          fontSize: 15,
          color: "#9ca3af",
          zIndex: 15,
        }}
      >
        <span>{title}</span>
        <span>{Math.round(durationSec)}s</span>
      </div>

      {slices.map(({ scene, start, len }, i) => (
        <Sequence key={scene.id} from={start} durationInFrames={len}>
          <SceneCard scene={scene} index={i} total={scenes.length} durationFrames={len} />
        </Sequence>
      ))}

      <Captions words={words} wordsPerLine={7} fontSize={36} bottomOffset={34} />
      {audioUrl ? <Audio src={audioUrl} /> : null}
    </AbsoluteFill>
  )
}
