import React from "react"
import { AbsoluteFill, Audio, Img, Loop, OffthreadVideo, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion"
import type { MotionKind } from "../modules/storyboard/index.js"
import { Captions } from "./Captions.js"
import type { EpisodeVideoProps, RemotionScene } from "./types.js"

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

/** Animate numeric metrics counting up smoothly (e.g. "1912" or "3,000 TONS"). */
function animatedStatText(raw: string, progress: number): string {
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

const SceneCard: React.FC<{ scene: RemotionScene; index: number; total: number; durationFrames: number }> = ({
  scene,
  index,
  total,
  durationFrames,
}) => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 130 } })
  const fadeIn = interpolate(frame, [0, 8], [0, 1], { extrapolateRight: "clamp" })
  const fadeOut = interpolate(frame, [Math.max(1, durationFrames - 8), durationFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  })
  const opacity = fadeIn * fadeOut
  const slideY = interpolate(enter, [0, 1], [28, 0])
  const stepNum = String(index + 1).padStart(2, "0")
  const totalNum = String(total).padStart(2, "0")

  // Layout 0: Full-bleed edge-to-edge cinematic video (used automatically for Veo/HD video clips)
  if (scene.layout === "full-video" || scene.videoUrl) {
    return (
      <AbsoluteFill style={{ opacity }}>
        <SceneVisual scene={scene} durationFrames={durationFrames} />
        <AbsoluteFill
          style={{
            background:
              "linear-gradient(180deg, rgba(11,13,17,0.55) 0%, rgba(11,13,17,0.05) 28%, rgba(11,13,17,0.12) 65%, rgba(11,13,17,0.88) 100%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 80,
            bottom: 148,
            maxWidth: "70%",
            transform: `translateY(${slideY}px)`,
          }}
        >
          <div
            style={{
              display: "inline-block",
              background: "rgba(11,13,17,0.75)",
              borderLeft: "4px solid #f59e0b",
              padding: "6px 14px",
              fontFamily: "Consolas, ui-monospace, monospace",
              fontSize: 16,
              letterSpacing: "0.14em",
              color: "#38bdf8",
              marginBottom: 10,
            }}
          >
            {stepNum} / {totalNum} · {scene.kicker}
          </div>
          <div
            style={{
              fontFamily: "Inter, Segoe UI, Arial, sans-serif",
              fontSize: 44,
              fontWeight: 800,
              color: "#ffffff",
              lineHeight: 1.12,
              textShadow: "0 4px 20px rgba(0,0,0,0.75)",
            }}
          >
            {scene.headline}
          </div>
        </div>
      </AbsoluteFill>
    )
  }

  // Layout 1: Kinetic Hook (punchy opening dark-tech typography)
  if (scene.layout === "kinetic-hook") {
    const barW = interpolate(enter, [0, 1], [0, 140])
    return (
      <AbsoluteFill style={{ opacity }}>
        <AbsoluteFill style={{ opacity: 0.22 }}>
          <SceneVisual scene={scene} durationFrames={durationFrames} />
        </AbsoluteFill>
        <AbsoluteFill
          style={{
            background: "radial-gradient(circle at 30% 45%, rgba(56,189,248,0.12) 0%, rgba(11,13,17,0.92) 72%)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "80px 140px 150px",
          }}
        >
          <div
            style={{
              fontFamily: "Consolas, ui-monospace, monospace",
              fontSize: 20,
              letterSpacing: "0.18em",
              color: "#38bdf8",
              marginBottom: 20,
              transform: `translateY(${slideY}px)`,
            }}
          >
            // {scene.kicker}
          </div>
          <div
            style={{
              fontFamily: "Inter, Segoe UI, Arial, sans-serif",
              fontSize: 82,
              fontWeight: 900,
              lineHeight: 1.06,
              letterSpacing: "-0.03em",
              color: "#ffffff",
              maxWidth: 1400,
              transform: `translateY(${slideY}px)`,
            }}
          >
            {scene.headline}
          </div>
          <div style={{ width: barW, height: 6, background: "#f59e0b", borderRadius: 3, marginTop: 28 }} />
        </AbsoluteFill>
      </AbsoluteFill>
    )
  }

  // Layout 2: Hero Stat (animated counting-up metric + glowing bar + side visual)
  if (scene.layout === "hero-stat") {
    const countProgress = interpolate(frame, [4, 28], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    const bigText = animatedStatText(scene.statValue || `#${stepNum}`, countProgress)
    const meterW = interpolate(countProgress, [0, 1], [0, 100])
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
              fontSize: scene.statValue ? 108 : 84,
              fontWeight: 900,
              lineHeight: 1.0,
              color: "#f59e0b",
              letterSpacing: "-0.03em",
              marginBottom: 18,
            }}
          >
            {bigText}
          </div>
          <div style={{ width: "80%", height: 5, background: "rgba(255,255,255,0.1)", borderRadius: 3, marginBottom: 20 }}>
            <div style={{ width: `${meterW}%`, height: "100%", background: "#38bdf8", borderRadius: 3 }} />
          </div>
          <div
            style={{
              fontFamily: "Inter, Segoe UI, Arial, sans-serif",
              fontSize: 38,
              fontWeight: 700,
              lineHeight: 1.18,
              color: "#f4f4f5",
              marginBottom: 10,
            }}
          >
            {scene.headline}
          </div>
          <div style={{ fontFamily: "Consolas, ui-monospace, monospace", fontSize: 18, color: "#9ca3af" }}>
            {scene.statLabel || scene.kicker}
          </div>
        </div>

        <div
          style={{
            flex: 1.1,
            borderRadius: 16,
            overflow: "hidden",
            border: "1px solid rgba(255,255,255,0.12)",
            boxShadow: "0 24px 60px rgba(0,0,0,0.6)",
          }}
        >
          <SceneVisual scene={scene} durationFrames={durationFrames} />
        </div>
      </AbsoluteFill>
    )
  }

  // Layout 3: Animated Engineering Timeline Step
  if (scene.layout === "timeline-step") {
    const visibleSteps = Math.min(total, 6)
    const activeNode = index % visibleSteps
    return (
      <AbsoluteFill style={{ opacity, padding: "92px 80px 150px", display: "flex", flexDirection: "row", gap: 52 }}>
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "row",
            gap: 28,
            alignItems: "center",
            transform: `translateY(${slideY}px)`,
          }}
        >
          {/* Vertical step indicator */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            {Array.from({ length: visibleSteps }, (_, n) => {
              const active = n === activeNode
              const past = n < activeNode
              return (
                <div
                  key={n}
                  style={{
                    width: active ? 20 : 12,
                    height: active ? 20 : 12,
                    borderRadius: "50%",
                    background: active ? "#f59e0b" : past ? "#38bdf8" : "rgba(255,255,255,0.18)",
                    boxShadow: active ? "0 0 18px rgba(245,158,11,0.8)" : "none",
                  }}
                />
              )
            })}
          </div>
          <div>
            <div
              style={{
                fontFamily: "Consolas, ui-monospace, monospace",
                fontSize: 18,
                letterSpacing: "0.14em",
                color: "#38bdf8",
                marginBottom: 12,
              }}
            >
              STAGE {stepNum} OF {totalNum} · {scene.kicker}
            </div>
            <div
              style={{
                fontFamily: "Inter, Segoe UI, Arial, sans-serif",
                fontSize: 48,
                fontWeight: 800,
                lineHeight: 1.14,
                color: "#ffffff",
              }}
            >
              {scene.headline}
            </div>
          </div>
        </div>

        <div
          style={{
            flex: 1.1,
            borderRadius: 16,
            overflow: "hidden",
            border: "1px solid rgba(56,189,248,0.22)",
            boxShadow: "0 24px 60px rgba(0,0,0,0.6)",
          }}
        >
          <SceneVisual scene={scene} durationFrames={durationFrames} />
        </div>
      </AbsoluteFill>
    )
  }

  // Layout 4: Quote / Key Takeaway Callout
  if (scene.layout === "quote-callout") {
    return (
      <AbsoluteFill style={{ opacity }}>
        <AbsoluteFill style={{ opacity: 0.28 }}>
          <SceneVisual scene={scene} durationFrames={durationFrames} />
        </AbsoluteFill>
        <AbsoluteFill
          style={{
            background: "radial-gradient(circle at center, rgba(11,13,17,0.45) 0%, rgba(11,13,17,0.94) 85%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "80px 140px 150px",
          }}
        >
          <div
            style={{
              background: "rgba(17, 20, 27, 0.9)",
              border: "1px solid rgba(56, 189, 248, 0.35)",
              borderLeft: "6px solid #f59e0b",
              borderRadius: 16,
              padding: "44px 52px",
              maxWidth: 1240,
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

  // Layout 5 (fallback): Framed Editorial Visual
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
        <SceneVisual scene={scene} durationFrames={durationFrames} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(180deg, rgba(11,13,17,0.05) 45%, rgba(11,13,17,0.88) 100%)",
          }}
        />
        <div style={{ position: "absolute", left: 40, bottom: 34, right: 40, transform: `translateY(${slideY}px)` }}>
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

export const EpisodeVideo: React.FC<EpisodeVideoProps> = ({ title, audioUrl, musicUrl, durationSec, scenes, words }) => {
  const frame = useCurrentFrame()
  const { fps, durationInFrames } = useVideoConfig()
  const progressPct = Math.min(100, (frame / Math.max(1, durationInFrames)) * 100)
  const gridShift = (frame * 0.35) % 48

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
    <AbsoluteFill
      style={{
        backgroundColor: "#0b0d11",
        backgroundImage:
          "linear-gradient(rgba(255,255,255,0.032) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.032) 1px, transparent 1px)",
        backgroundSize: "48px 48px",
        backgroundPosition: `${gridShift}px ${gridShift}px`,
      }}
    >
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
          color: "rgba(244,244,245,0.72)",
          textShadow: "0 2px 8px rgba(0,0,0,0.8)",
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
      {musicUrl ? (
        <Audio
          src={musicUrl}
          loop
          volume={(f) => {
            const fadeIn = interpolate(f, [0, fps], [0, 0.13], { extrapolateRight: "clamp" })
            const fadeOut = interpolate(f, [Math.max(1, durationInFrames - fps * 1.5), durationInFrames], [0.13, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })
            return Math.min(fadeIn, fadeOut)
          }}
        />
      ) : null}
    </AbsoluteFill>
  )
}
