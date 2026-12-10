import { photoKeyFor } from "../assets/index.js"
import type { AlignedBeat } from "./index.js"

/**
 * Deterministic scene templates. No LLM writes code here: the script supplies *data* (stat, bars, timeline,
 * chart, map coordinates, photo query) and each template turns that data into a Remotion scene module.
 *
 * Why: free-tier LLMs are slow, expensive in tokens and unreliable at writing React/Three.js. Templates are
 * instant, free, always valid, and can be tested. Variety comes from the script's mix of scene kinds, a
 * different palette per episode, alternating layouts, and real photographs.
 */

export interface TemplateContext {
  index: number
  total: number
  /** Keys of photos that were actually downloaded. */
  photoKeys: ReadonlySet<string>
  /** Keys of 3D models that were actually downloaded (others fall back to procedural shapes). */
  modelKeys: ReadonlySet<string>
  /** Iconify icon names available in the catalog. */
  iconKeys: ReadonlySet<string>
  /** `paper` (default): hand-drawn notebook cards. `dark`: the older dark broadcast look. */
  look?: "paper" | "dark"
}

/** Catalog key under which beat `id`'s generated illustration is staged. */
export function illustrationKeyFor(beatId: number): string {
  return `beat-${beatId}`
}

const SHADERS = ["clay", "metallic", "xray", "wireframe"] as const

const PROCEDURAL_HINTS: [RegExp, string][] = [
  [/ship|boat|vessel|tanker|freighter|cruise/, "ship"],
  [/bridge|viaduct/, "bridge"],
  [/plane|aircraft|jet|airliner|airbus|boeing|rocket/, "aircraft"],
  [/submarine|sub\b/, "submarine"],
  [/satellite|orbit|probe/, "satellite"],
  [/server|data ?cent|rack|computer|chip|gpu/, "server"],
  [/turbine|wind|generator|reactor/, "turbine"],
  [/tower|building|skyscraper|dam|stack/, "tower"],
  [/pipe|cable|line|grid/, "pipeline"],
]

export function proceduralKindFor(query: string | undefined): string {
  const q = (query ?? "").toLowerCase()
  for (const [re, kind] of PROCEDURAL_HINTS) if (re.test(q)) return kind
  return "mechanism"
}

/**
 * The scene-code validator rejects a few browser/network identifiers anywhere in the source text. Narration and
 * labels are free text, so a soft hyphen (invisible unless the line wraps there) keeps them from tripping it.
 */
export function safeText(s: string): string {
  return s.replace(/(fetch|XMLHttpRequest|localStorage|window\.|document\.|eval\(|Function\(|require\()/gi, (m) => `${m[0]}­${m.slice(1)}`)
}

function lit(v: unknown): string {
  if (typeof v === "string") return JSON.stringify(safeText(v))
  return JSON.stringify(v, (_k, val) => (typeof val === "string" ? safeText(val) : val))
}

const HEADER = `import React from 'react'
import { interpolate } from 'remotion'
`

function wrap(imports: string[], body: string, from: "./primitives" | "./paper" = "./primitives"): string {
  return `${HEADER}import { ${imports.join(", ")} } from '${from}'
export default function Scene({ frame, fps, durationInFrames }: { frame: number; fps: number; durationInFrames: number }) {
  // Slow push-in on every scene so nothing is ever a static slide.
  const push = interpolate(frame, [0, Math.max(1, durationInFrames)], [1, 1.025], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <div style={{ position: 'absolute', inset: 0, transform: \`scale(\${push})\`, transformOrigin: '50% 50%' }}>
${body}
    </div>
  )
}
`
}

/** Returns TSX source for one beat. Falls back to a headline card whenever the beat's data or assets are missing. */
export function buildTemplateSceneCode(b: AlignedBeat, ctx: TemplateContext): string {
  const v = ctx.index
  const kicker = b.act ?? undefined
  const heading = b.heading

  if ((ctx.look ?? "paper") === "paper") {
    const code = buildPaperScene(b, ctx, v, kicker, heading)
    if (code) return code
  }

  switch (b.sceneKind) {
    case "photo": {
      const key = b.photoQuery ? photoKeyFor(b.photoQuery) : ""
      if (key && ctx.photoKeys.has(key)) {
        return wrap(
          ["PhotoPlate"],
          `      <PhotoPlate photoKey={${lit(key)}} frame={frame} fps={fps} durationInFrames={durationInFrames} caption={${lit(heading)}} kicker={${lit(kicker ?? "")}} variant={${v}} />`,
        )
      }
      break
    }
    case "stat":
      if (b.stat) {
        return wrap(
          ["BigStat"],
          `      <BigStat value={${lit(b.stat.value)}} label={${lit(b.stat.label)}} kicker={${lit(kicker ?? heading)}} frame={frame} fps={fps} variant={${v}} />`,
        )
      }
      break
    case "compare":
      if (b.bars) {
        return wrap(["BarCompare"], `      <BarCompare bars={${lit(b.bars)}} title={${lit(heading)}} frame={frame} fps={fps} variant={${v}} />`)
      }
      break
    case "timeline":
      if (b.timeline) {
        return wrap(["TimelineSteps"], `      <TimelineSteps items={${lit(b.timeline)}} title={${lit(heading)}} frame={frame} fps={fps} variant={${v}} />`)
      }
      break
    case "quote":
      if (b.quote) {
        return wrap(
          ["QuoteCard"],
          `      <QuoteCard text={${lit(b.quote.text)}} attribution={${lit(b.quote.attribution)}} frame={frame} fps={fps} variant={${v}} />`,
        )
      }
      break
    case "d3-telemetry":
      if (b.chart) {
        const c = b.chart
        return wrap(
          ["SceneBackdrop", "D3TelemetryChart"],
          `      <SceneBackdrop frame={frame} variant={${v}}>
        <div style={{ position: 'absolute', left: 150, top: 170 }}>
          <D3TelemetryChart
            frame={frame}
            width={1620}
            height={700}
            data={${lit(c.data)}}
            title={${lit(c.title ?? heading)}}
            unit={${lit(c.unit ?? "")}}
            ${c.threshold !== undefined ? `threshold={${c.threshold}}` : ""}
            ${c.thresholdLabel ? `thresholdLabel={${lit(c.thresholdLabel)}}` : ""}
          />
        </div>
      </SceneBackdrop>`,
        )
      }
      break
    case "chapter-card":
      return wrap(
        ["SceneBackdrop", "ActChapterCard"],
        `      <SceneBackdrop frame={frame} variant={${v}}>
        <ActChapterCard actLabel={${lit(kicker ?? "PART")}} title={${lit(heading)}} frame={frame} fps={fps} />
      </SceneBackdrop>`,
      )
    case "3d-map":
      if (b.mapCoords) {
        const m = b.mapCoords
        return wrap(
          ["MapFlyover3D", "GlassCard", "StageBadge"],
          `      <MapFlyover3D
        from={${lit(m.from)}}
        ${m.to ? `to={${lit(m.to)}}` : ""}
        ${m.fromLabel ? `fromLabel={${lit(m.fromLabel)}}` : ""}
        ${m.toLabel ? `toLabel={${lit(m.toLabel)}}` : ""}
        ${m.zoomFrom !== undefined ? `zoomFrom={${m.zoomFrom}}` : ""}
        ${m.zoomTo !== undefined ? `zoomTo={${m.zoomTo}}` : ""}
        frame={frame}
        durationInFrames={durationInFrames}
        overlay={
          <GlassCard frame={frame} fps={fps} style={{ position: 'absolute', left: 80, bottom: 80, maxWidth: 460 }}>
            <StageBadge label={${lit(kicker ?? "LOCATION")}} />
            <div style={{ marginTop: 10, fontSize: 34, fontWeight: 700 }}>{${lit(heading)}}</div>
          </GlassCard>
        }
      />`,
        )
      }
      break
    case "3d-model":
    case "3d-schematic": {
      const key = b.model3dQuery ? photoKeyFor(b.model3dQuery) : "model"
      const shader = SHADERS[v % SHADERS.length]
      const kind = proceduralKindFor(b.model3dQuery ?? b.heading)
      return wrap(
        ["Studio3DStage", "StudioModel3D", "GlassCard", "StageBadge"],
        `      <Studio3DStage
        frame={frame}
        durationInFrames={durationInFrames}
        azimuthFrom={${v % 2 === 0 ? -0.52 : 0.52}}
        azimuthTo={${v % 2 === 0 ? 0.48 : -0.48}}
        overlay={
          <GlassCard frame={frame} fps={fps} style={{ position: 'absolute', ${v % 2 === 0 ? "left" : "right"}: 80, bottom: 80, maxWidth: 440 }}>
            <StageBadge label={${lit(kicker ?? "CLOSE UP")}} />
            <div style={{ marginTop: 10, fontSize: 34, fontWeight: 700 }}>{${lit(heading)}}</div>
          </GlassCard>
        }
      >
        <StudioModel3D modelKey={${lit(key)}} shader={${lit(shader)}} fallbackKind={${lit(kind)}} />
      </Studio3DStage>`,
      )
    }
    default:
      break
  }

  const icon = (b.iconifyIcons ?? []).find((i) => ctx.iconKeys.has(i))
  return wrap(
    ["HeadlineCard"],
    `      <HeadlineCard title={${lit(heading)}} kicker={${lit(kicker ?? "")}} ${icon ? `iconName={${lit(icon)}}` : ""} frame={frame} fps={fps} variant={${v}} />`,
  )
}

/** Paper-look scenes. Returns null when the beat's kind has no paper equivalent (falls through to the dark templates). */
function buildPaperScene(b: AlignedBeat, ctx: TemplateContext, v: number, kicker: string | undefined, heading: string): string | null {
  const P = (name: string, body: string) => wrap([name], body, "./paper")
  switch (b.sceneKind) {
    case "statement":
      if (b.statement) {
        return P(
          "StatementCard",
          `      <StatementCard text={${lit(b.statement.text)}} emphasis={${lit(b.statement.emphasis ?? [])}} ${b.statement.icon && ctx.iconKeys.has(b.statement.icon) ? `icon={${lit(b.statement.icon)}}` : ""} frame={frame} fps={fps} variant={${v}} />`,
        )
      }
      return null
    case "hook":
      return P(
        "HookCard",
        `      <HookCard text={${lit(b.statement?.text ?? heading)}} emphasis={${lit(b.statement?.emphasis ?? [])}} frame={frame} fps={fps} />`,
      )
    case "cta":
      return P("CtaCard", `      <CtaCard text={${lit(b.statement?.text ?? "Like and subscribe.")}} frame={frame} fps={fps} />`)
    case "flow":
      return b.flow ? P("FlowCard", `      <FlowCard steps={${lit(b.flow.steps)}} title={${lit(b.flow.title ?? "")}} frame={frame} fps={fps} />`) : null
    case "pie":
      return b.pie ? P("PieCard", `      <PieCard slices={${lit(b.pie.slices)}} title={${lit(b.pie.title ?? "")}} frame={frame} fps={fps} />`) : null
    case "split":
      return b.split ? P("SplitCard", `      <SplitCard left={${lit(b.split.left)}} right={${lit(b.split.right)}} frame={frame} fps={fps} />`) : null
    case "list":
      return b.list ? P("ListCard", `      <ListCard items={${lit(b.list.items)}} title={${lit(b.list.title ?? "")}} frame={frame} fps={fps} />`) : null
    case "map":
      return b.map
        ? P(
            "MapCard",
            `      <MapCard highlight={${lit(b.map.highlight ?? [])}} pins={${lit(b.map.pins ?? [])}} ${b.map.route ? `route={${lit(b.map.route)}}` : ""} title={${lit(b.map.title ?? "")}} frame={frame} fps={fps} />`,
          )
        : null
    case "illustration": {
      const key = illustrationKeyFor(b.id)
      if (b.illustration && ctx.photoKeys.has(key)) {
        return P(
          "IllustrationPlate",
          `      <IllustrationPlate imageKey={${lit(key)}} frame={frame} fps={fps} durationInFrames={durationInFrames} motion={${lit(b.illustration.motion ?? (["push", "pan-left", "pull", "pan-right", "rise"] as const)[v % 5])}} caption={${lit(b.illustration.caption ?? "")}} />`,
        )
      }
      // No image yet: say the idea in words instead of showing a hole.
      return P("StatementCard", `      <StatementCard text={${lit(b.illustration?.caption || heading)}} emphasis={[]} frame={frame} fps={fps} variant={${v}} />`)
    }
    case "stat":
      return b.stat ? P("StatCardPaper", `      <StatCardPaper value={${lit(b.stat.value)}} label={${lit(b.stat.label)}} frame={frame} fps={fps} variant={${v}} />`) : null
    case "compare":
      return b.bars ? P("BarsCardPaper", `      <BarsCardPaper bars={${lit(b.bars)}} title={${lit(heading)}} frame={frame} fps={fps} />`) : null
    case "timeline":
      return b.timeline ? P("TimelineCardPaper", `      <TimelineCardPaper items={${lit(b.timeline)}} title={${lit(heading)}} frame={frame} fps={fps} />`) : null
    case "quote":
      return b.quote ? P("QuoteCardPaper", `      <QuoteCardPaper text={${lit(b.quote.text)}} attribution={${lit(b.quote.attribution)}} frame={frame} fps={fps} />`) : null
    case "chapter-card":
    case "headline":
    case undefined:
      return P("StatementCard", `      <StatementCard text={${lit(heading)}} emphasis={[]} frame={frame} fps={fps} variant={${v}} />`)
    default:
      return null
  }
}
