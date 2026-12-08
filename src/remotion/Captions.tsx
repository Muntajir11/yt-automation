import React from "react"
import { useCurrentFrame, useVideoConfig } from "remotion"
import type { WordTiming } from "../modules/voice/index.js"

interface CaptionsProps {
  words: WordTiming[]
  wordsPerLine?: number
  fontSize?: number
  bottomOffset?: number
}

/**
 * Exact word-synced captions: highlights the exact word currently being spoken
 * using Edge TTS WordBoundary timestamps (zero audio drift).
 */
export const Captions: React.FC<CaptionsProps> = ({
  words,
  wordsPerLine = 6,
  fontSize = 38,
  bottomOffset = 58,
}) => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const now = frame / fps

  if (!words.length) return null

  // Group into fixed-size lines and find the active line for `now`.
  const lines: WordTiming[][] = []
  for (let i = 0; i < words.length; i += wordsPerLine) {
    lines.push(words.slice(i, i + wordsPerLine))
  }

  const activeLine = lines.find((line, idx) => {
    const start = line[0]!.startSec
    const nextStart = lines[idx + 1]?.[0]?.startSec ?? line.at(-1)!.endSec + 0.6
    return now >= start - 0.05 && now < nextStart
  })

  if (!activeLine) return null

  return (
    <div
      style={{
        position: "absolute",
        left: 60,
        right: 60,
        bottom: bottomOffset,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          background: "rgba(9, 11, 16, 0.84)",
          border: "1px solid rgba(255, 255, 255, 0.12)",
          borderRadius: 12,
          padding: "12px 24px",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "0 10px",
          maxWidth: "92%",
          boxShadow: "0 12px 32px rgba(0,0,0,0.45)",
        }}
      >
        {activeLine.map((w, i) => {
          const isActive = now >= w.startSec - 0.03 && now <= w.endSec + 0.08
          const isPast = now > w.endSec + 0.08
          return (
            <span
              key={`${w.startSec}-${i}`}
              style={{
                fontFamily: "Inter, Segoe UI, Arial, sans-serif",
                fontSize,
                fontWeight: 700,
                lineHeight: 1.25,
                letterSpacing: "-0.01em",
                color: isActive ? "#f59e0b" : isPast ? "#f4f4f5" : "#9ca3af",
                transform: isActive ? "scale(1.04)" : "scale(1)",
                display: "inline-block",
              }}
            >
              {w.text}
            </span>
          )
        })}
      </div>
    </div>
  )
}
