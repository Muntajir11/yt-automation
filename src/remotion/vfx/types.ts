import type { WordTiming } from "../../modules/voice/index.js"

export const VFX_COMPONENTS = [
  "kinetic-hook",
  "trajectory-hud",
  "circuit-flow",
  "radial-stat",
  "bar-compare",
  "timeline-track",
] as const

export type VfxComponentKind = (typeof VFX_COMPONENTS)[number]

export interface VfxBarItem {
  label: string
  value: number
  displayValue: string
  highlight?: boolean
}

export interface VfxTimelineItem {
  time: string
  label: string
}

export interface VfxScene {
  id: number
  durationSec: number
  component: VfxComponentKind
  kicker: string
  headline: string
  subtext?: string
  /** Primary metric for radial-stat / trajectory-hud (e.g. "36.5s", "$375M", "99.9%"). */
  statValue?: string
  statLabel?: string
  /** Optional percentage 0-100 for radial gauge. */
  gaugePct?: number
  /** Alert / dramatic turn halfway through the scene (triggers camera shake + crimson flash + impact SFX). */
  alertEvent?: {
    triggerPct?: number
    alertTitle: string
    alertDetail: string
  }
  /** Nodes for circuit-flow (left -> center switch -> right). */
  circuit?: {
    leftLabel: string
    switchLabel: string
    stateBefore: string
    stateAfter: string
    rightLabel: string
  }
  /** 2-4 comparison bars for bar-compare. */
  bars?: VfxBarItem[]
  /** 3-4 chronological steps for timeline-track. */
  milestones?: VfxTimelineItem[]
  /** Optional local video clip override (if manually dropped). */
  videoUrl?: string
}

export interface SfxUrls {
  whoosh?: string
  click?: string
  impact?: string
  chime?: string
}

export interface VfxEpisodeProps {
  title: string
  audioUrl: string
  musicUrl?: string
  sfx?: SfxUrls
  durationSec: number
  scenes: VfxScene[]
  words: WordTiming[]
}

export interface VfxShortProps {
  title: string
  kicker: string
  statValue?: string
  audioUrl: string
  musicUrl?: string
  sfx?: SfxUrls
  durationSec: number
  words: WordTiming[]
}

export interface VfxThumbnailProps {
  title: string
  kicker: string
  statValue?: string
  statLabel?: string
}
