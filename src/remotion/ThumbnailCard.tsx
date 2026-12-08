import React from "react"
import { AbsoluteFill, Img } from "remotion"
import type { ThumbnailProps } from "./types.js"

export const ThumbnailCard: React.FC<ThumbnailProps> = ({ title, kicker, imageUrl }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b0d11" }}>
      <Img src={imageUrl} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      <AbsoluteFill
        style={{
          background: "linear-gradient(90deg, rgba(9,11,16,0.95) 0%, rgba(9,11,16,0.78) 52%, rgba(9,11,16,0.15) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 64,
          left: 64,
          bottom: 64,
          width: "66%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            display: "inline-block",
            alignSelf: "flex-start",
            background: "#f59e0b",
            color: "#0b0d11",
            fontFamily: "Consolas, ui-monospace, monospace",
            fontSize: 24,
            fontWeight: 800,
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
            fontSize: 74,
            fontWeight: 900,
            lineHeight: 1.06,
            color: "#ffffff",
            letterSpacing: "-0.025em",
            textShadow: "0 6px 24px rgba(0,0,0,0.65)",
          }}
        >
          {title}
        </div>
      </div>
    </AbsoluteFill>
  )
}
