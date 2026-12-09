import type { MotionKind, SceneLayout } from "../modules/storyboard/index.js"
import type { WordTiming } from "../modules/voice/index.js"

export interface RemotionScene {
  id: number
  imageUrl: string
  videoUrl?: string
  durationSec: number
  layout: SceneLayout
  kicker: string
  headline: string
  statValue?: string
  statLabel?: string
  motion: MotionKind
}

export interface EpisodeVideoProps {
  title: string
  audioUrl: string
  musicUrl?: string
  durationSec: number
  scenes: RemotionScene[]
  words: WordTiming[]
}

export interface ShortVideoProps {
  title: string
  audioUrl: string
  musicUrl?: string
  imageUrl: string
  durationSec: number
  words: WordTiming[]
}

export interface ThumbnailProps {
  title: string
  kicker: string
  imageUrl: string
}
