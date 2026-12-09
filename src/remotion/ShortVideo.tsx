import React from "react"
import { AbsoluteFill, Audio, Img, interpolate, useCurrentFrame, useVideoConfig } from "remotion"
import { Captions } from "./Captions.js"
import type { ShortVideoProps } from "./types.js"

export const ShortVideo: React.FC<ShortVideoProps> = ({ title, audioUrl, musicUrl, imageUrl, words }) => {
  const frame = useCurrentFrame()
  const { fps, durationInFrames } = useVideoConfig()
  const progress = Math.min(1, frame / Math.max(1, durationInFrames))
  const scale = interpolate(progress, [0, 1], [1.0, 1.12])

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#0b0d11",
        backgroundImage:
          "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
        backgroundSize: "44px 44px",
      }}
    >
      {/* Top progress bar */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 6, background: "rgba(255,255,255,0.1)", zIndex: 20 }}>
        <div style={{ width: `${progress * 100}%`, height: "100%", background: "linear-gradient(90deg, #38bdf8, #f59e0b)" }} />
      </div>

      {/* Top headline card */}
      <div style={{ position: "absolute", top: 96, left: 56, right: 56, zIndex: 10 }}>
        <div
          style={{
            fontFamily: "Consolas, ui-monospace, monospace",
            fontSize: 22,
            letterSpacing: "0.14em",
            color: "#38bdf8",
            marginBottom: 10,
          }}
        >
          ENGINEERING SHORT
        </div>
        <div
          style={{
            fontFamily: "Inter, Segoe UI, Arial, sans-serif",
            fontSize: 48,
            fontWeight: 800,
            lineHeight: 1.12,
            color: "#f4f4f5",
          }}
        >
          {title}
        </div>
      </div>

      {/* Framed vertical visual */}
      <div
        style={{
          position: "absolute",
          top: 320,
          left: 56,
          right: 56,
          height: 920,
          borderRadius: 22,
          overflow: "hidden",
          border: "1px solid rgba(255,255,255,0.14)",
          boxShadow: "0 24px 64px rgba(0,0,0,0.65)",
        }}
      >
        <Img
          src={imageUrl}
          style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${scale})` }}
        />
      </div>

      {/* Word-synced captions safely above YouTube Shorts bottom overlay */}
      <Captions words={words} wordsPerLine={4} fontSize={46} bottomOffset={340} />
      {audioUrl ? <Audio src={audioUrl} /> : null}
      {musicUrl ? (
        <Audio
          src={musicUrl}
          loop
          volume={(f) =>
            Math.min(
              interpolate(f, [0, fps], [0, 0.12], { extrapolateRight: "clamp" }),
              interpolate(f, [Math.max(1, durationInFrames - fps), durationInFrames], [0.12, 0], {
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
