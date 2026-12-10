import { existsSync } from "node:fs"
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"
import type { FactoryModule } from "../../kernel/types.js"
import type { AnimatedScenesDoc } from "../animate/index.js"
import { buildAssetCatalogModuleTs } from "../assets/index.js"
import type { BeatsDoc } from "../director/index.js"
import { createCloudflareProvider, episodeSeed, referencedScenePrompt, type IllustrationProvider } from "../illustrate/index.js"
import { completeJson, type LlmProvider } from "../llm/index.js"
import type { ScriptDoc } from "../script/index.js"
import type { TopicSpec } from "../topics/index.js"
import type { MediaProvider } from "../video/index.js"

/**
 * Three thumbnail variants for YouTube's "Test & Compare". Each pairs 1-4 huge words that ADD a curiosity gap to the
 * title (never repeat it), a picture with one clear subject and a strong emotion, and one curiosity mark.
 */

export interface ThumbnailConcept {
  text: string
  emphasis: string[]
  mark: "arrow" | "circle" | "question" | "none"
  /** What the picture shows (no style words). */
  scene: string
}

export interface ThumbnailsDoc {
  files: string[]
  concepts: ThumbnailConcept[]
  imageSource: "generated" | "episode" | "none"
}

const MARKS = ["arrow", "circle", "question"] as const

export function parseThumbnailConcepts(raw: unknown): ThumbnailConcept[] {
  const list = Array.isArray((raw as { variants?: unknown })?.variants) ? (raw as { variants: unknown[] }).variants : []
  return list
    .filter((v): v is Record<string, unknown> => typeof v === "object" && v !== null)
    .map((v, i) => {
      const text = typeof v.text === "string" ? v.text.replace(/[#"]/g, "").trim().split(/\s+/).slice(0, 4).join(" ") : ""
      const emphasis = Array.isArray(v.emphasis) ? v.emphasis.filter((e): e is string => typeof e === "string").slice(0, 2) : []
      const mark = MARKS.includes(v.mark as (typeof MARKS)[number]) || v.mark === "none" ? (v.mark as ThumbnailConcept["mark"]) : MARKS[i % 3]!
      const scene = typeof v.scene === "string" ? v.scene.trim().slice(0, 400) : ""
      return { text, emphasis, mark, scene }
    })
    .filter((c) => c.text !== "")
    .slice(0, 3)
}

/** Used when no model is available: short phrases from the hook, never the full title. */
export function fallbackThumbnailConcepts(topic: Pick<TopicSpec, "hook" | "title">, cast: string[]): ThumbnailConcept[] {
  const src = (topic.hook ?? topic.title).replace(/[^\w\s'%$.-]/g, " ")
  const words = src.split(/\s+/).filter((w) => w.length > 2)
  const num = words.find((w) => /\d/.test(w))
  const strong = [...words].sort((a, b) => b.length - a.length)
  const who = cast[0]?.split(":")[0]?.trim()
  return [
    { text: num ? `${num} ${strong[0] ?? ""}`.trim() : `${strong[0] ?? "Wait"}?`, emphasis: [num ?? strong[0] ?? ""], mark: "arrow", scene: `${who ?? "A person"} staring in shock at ${strong[0] ?? "the evidence"}, close-up, simple background.` },
    { text: "Nobody noticed", emphasis: ["noticed"], mark: "circle", scene: `A single important object related to ${topic.title}, large in the centre, simple background.` },
    { text: `The ${strong[1] ?? "real"} problem`, emphasis: [strong[1] ?? "real"], mark: "question", scene: `${who ?? "A person"} looking worried with a question on their face, close-up, simple background.` },
  ]
}

/** TSX for one thumbnail (validated scene module that imports the ThumbnailPlate from ./paper). */
export function thumbnailSceneCode(c: ThumbnailConcept, imageKey: string | undefined, side: "left" | "right"): string {
  return `import React from 'react'
import { interpolate } from 'remotion'
import { ThumbnailPlate } from './paper'
export default function Scene({ frame, durationInFrames }: { frame: number; fps: number; durationInFrames: number }) {
  const settle = interpolate(frame, [0, durationInFrames], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return <ThumbnailPlate ${imageKey ? `imageKey={${JSON.stringify(imageKey)}}` : ""} text={${JSON.stringify(c.text)}} emphasis={${JSON.stringify(c.emphasis)}} mark={${JSON.stringify(c.mark)}} side={${JSON.stringify(side)}} frame={Math.round(settle * 3)} />
}
`
}

export function createThumbnailModule(imageProvider: IllustrationProvider = createCloudflareProvider()): FactoryModule {
  return {
    name: "thumbnail",
    stages: [
      {
        name: "thumbnail",
        description:
          "Makes 3 click-worthy thumbnail variants for YouTube Test & Compare: curiosity text that complements the title, one emotional subject (generated in the episode's style when Cloudflare is set up), one curiosity mark.",
        needs: ["scenes.json", "script.json", "topic.json", "beats.json"],
        produces: ["thumbnail.jpg", "thumbnail-b.jpg", "thumbnail-c.jpg", "thumbnails.json"],
        defaults: { maxAttempts: 2, timeoutMs: 600_000 },
        async run(ctx) {
          const [scenesDoc, script, topic, beats] = await Promise.all([
            ctx.readJson<AnimatedScenesDoc>("scenes.json"),
            ctx.readJson<ScriptDoc>("script.json"),
            ctx.readJson<TopicSpec>("topic.json"),
            ctx.readJson<BeatsDoc>("beats.json"),
          ])
          const cast = beats.cast ?? []

          let concepts: ThumbnailConcept[] = []
          try {
            const { data } = await ctx.call<LlmProvider, { data: unknown; response: { model: string } }>("llm", (llm) =>
              completeJson(llm, {
                messages: [
                  {
                    role: "system",
                    content: [
                      "You design YouTube thumbnails that make people click out of curiosity, honestly (the video must deliver what the thumbnail promises).",
                      "Return ONLY JSON.",
                      "Rules for `text`: 1-4 words (shorter is better), readable at phone size, and it must ADD a curiosity gap to the title, never repeat the title. Good patterns: a shocking number, a contradiction, a short question, an unfinished claim, stakes ('IT WAS LEGAL?', '1 RULE CHANGED THIS', 'NOBODY CHECKED').",
                      "`emphasis`: the one word to put on a coloured plate.",
                      "`scene`: one clear subject, big in frame, with a strong emotion (shock, fear, awe, suspicion) reacting to the key object of the story; simple background; no text, signs, maps or screens with writing in the picture. Use the recurring characters by name when one fits.",
                      "Make the three variants genuinely different: (1) a face with emotion, (2) the mysterious object or place, (3) a contrast or before/after.",
                    ].join("\n"),
                  },
                  {
                    role: "user",
                    content: [
                      `Video title: ${script.title}`,
                      topic.hook ? `Hook: ${topic.hook}` : "",
                      `Story: ${script.fullNarration.slice(0, 1200)}`,
                      cast.length ? `Recurring characters: ${cast.join("; ")}` : "",
                      'Return: { "variants": [ { "text": "…", "emphasis": ["…"], "mark": "arrow|circle|question|none", "scene": "…" } ] } with exactly 3 variants.',
                    ]
                      .filter(Boolean)
                      .join("\n"),
                  },
                ],
                temperature: 0.9,
                maxTokens: 1200,
                signal: ctx.signal,
              }),
            )
            concepts = parseThumbnailConcepts(data)
          } catch (err) {
            if (ctx.signal.aborted) throw err
            ctx.log(`thumbnail model unavailable (${err instanceof Error ? err.message.slice(0, 120) : String(err)}); using fallback text`)
          }
          const fallback = fallbackThumbnailConcepts(topic, cast)
          while (concepts.length < 3) concepts.push(fallback[concepts.length]!)

          // Pictures: generate in the episode's style (anchor attached) when possible, else reuse episode illustrations.
          const dir = join(ctx.workDir, "thumbs")
          await mkdir(dir, { recursive: true })
          const photoPaths: Record<string, string> = {}
          let imageSource: ThumbnailsDoc["imageSource"] = "none"
          const realRun = Boolean(beats.imagesDir) && ctx.episode.params.skipAssets !== true
          if (realRun && imageProvider.available()) {
            let anchor: { data: Buffer; mime: string } | undefined
            if (beats.imagesDir && existsSync(beats.imagesDir)) {
              const a = (await readdir(beats.imagesDir)).find((f) => f.startsWith("_style-anchor"))
              if (a) anchor = { data: await readFile(join(beats.imagesDir, a)), mime: a.endsWith(".png") ? "image/png" : "image/jpeg" }
            }
            for (let i = 0; i < 3; i++) {
              try {
                const res = await imageProvider.generate({
                  prompt: anchor
                    ? referencedScenePrompt(beats.imageStyle, cast, `${concepts[i]!.scene} Thumbnail composition: subject large on the ${i % 2 ? "left" : "right"} two-thirds, high contrast, bold colours, clean background on the other side.`)
                    : `${beats.imageStyle} ${concepts[i]!.scene}`,
                  referenceImages: anchor ? [anchor] : [],
                  seed: episodeSeed(ctx.episode.id) + 900 + i,
                  width: 1600,
                  height: 900,
                  signal: ctx.signal,
                })
                const f = join(dir, `thumb-${i}.jpg`)
                await writeFile(f, res.data)
                photoPaths[`thumb-${i}`] = f
                imageSource = "generated"
              } catch (err) {
                ctx.log(`thumbnail picture ${i + 1} not generated (${err instanceof Error ? err.message.slice(0, 100) : String(err)})`)
              }
            }
          }
          // Fill any gap with the episode's own illustrations (different one per variant).
          const episodePics = Object.values(scenesDoc.photoPaths ?? {})
          for (let i = 0; i < 3; i++) {
            if (!photoPaths[`thumb-${i}`] && episodePics.length) {
              photoPaths[`thumb-${i}`] = episodePics[(i * 3) % episodePics.length]!
              if (imageSource === "none") imageSource = "episode"
            }
          }

          const photos = Object.entries(photoPaths).map(([key, localPath]) => ({
            key, query: key, title: key, credit: "", sourceUrl: "", localPath, width: 1600, height: 900,
            ext: (localPath.toLowerCase().endsWith(".png") ? "png" : "jpg") as "png" | "jpg",
          }))
          const catalog = buildAssetCatalogModuleTs({ models: [], icons: {}, photos })
          const names = ["thumbnail.jpg", "thumbnail-b.jpg", "thumbnail-c.jpg"]
          for (let i = 0; i < 3; i++) {
            const out = join(ctx.workDir, names[i]!)
            const key = photoPaths[`thumb-${i}`] ? `thumb-${i}` : undefined
            await ctx.call<MediaProvider, void>("media", (m) =>
              m.renderThumbnail({
                title: script.title,
                sceneCode: thumbnailSceneCode(concepts[i]!, key, i % 2 ? "right" : "left"),
                extraSceneFiles: { "asset-catalog.ts": catalog },
                photoPaths,
                workDir: ctx.workDir,
                outputPath: out,
                signal: ctx.signal,
              }),
            )
            await ctx.upload(names[i]!, out, "image/jpeg")
          }
          ctx.log(`3 thumbnails: ${concepts.map((c) => `"${c.text}"`).join(", ")} (pictures: ${imageSource})`)
          const doc: ThumbnailsDoc = { files: names, concepts, imageSource }
          await ctx.writeJson("thumbnails.json", doc)
        },
      },
    ],
  }
}

export const thumbnailModule: FactoryModule = createThumbnailModule()
