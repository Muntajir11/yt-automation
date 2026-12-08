import React from "react"
import { Composition, Still } from "remotion"
import { EpisodeVideo } from "./EpisodeVideo.js"
import { ShortVideo } from "./ShortVideo.js"
import { ThumbnailCard } from "./ThumbnailCard.js"
import type { EpisodeVideoProps, ShortVideoProps, ThumbnailProps } from "./types.js"

const FPS = 30

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="EpisodeVideo"
        component={EpisodeVideo as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={300}
        fps={FPS}
        width={1920}
        height={1080}
        defaultProps={
          {
            title: "Engineering Story",
            audioUrl: "",
            durationSec: 10,
            scenes: [],
            words: [],
          } satisfies EpisodeVideoProps
        }
        calculateMetadata={({ props }) => {
          const p = props as unknown as EpisodeVideoProps
          return { durationInFrames: Math.max(FPS, Math.ceil((p.durationSec || 10) * FPS)) }
        }}
      />
      <Composition
        id="ShortVideo"
        component={ShortVideo as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={300}
        fps={FPS}
        width={1080}
        height={1920}
        defaultProps={
          {
            title: "Engineering Short",
            audioUrl: "",
            imageUrl: "",
            durationSec: 10,
            words: [],
          } satisfies ShortVideoProps
        }
        calculateMetadata={({ props }) => {
          const p = props as unknown as ShortVideoProps
          return { durationInFrames: Math.max(FPS, Math.ceil((p.durationSec || 10) * FPS)) }
        }}
      />
      <Still
        id="ThumbnailCard"
        component={ThumbnailCard as unknown as React.FC<Record<string, unknown>>}
        width={1280}
        height={720}
        defaultProps={{ title: "Engineering Story", kicker: "CASE STUDY", imageUrl: "" } satisfies ThumbnailProps}
      />
    </>
  )
}
