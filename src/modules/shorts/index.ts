import { writeFile } from "node:fs/promises"
import { join } from "node:path"
import type { FactoryModule } from "../../kernel/types.js"
import { validateSceneCode, type AlignedBeat, type AnimatedScenesDoc, type GeneratedScene } from "../animate/index.js"
import { buildTemplateSceneCode, illustrationKeyFor } from "../animate/templates.js"
import { buildAssetCatalogModuleTs, fetchIconifyIcons } from "../assets/index.js"
import { askDirector, buildDirectedBeats, type DirectedBeat } from "../director/index.js"
import type { ScriptDoc } from "../script/index.js"
import { pickMusicTrack, type MediaProvider } from "../video/index.js"
import { buildSrtFromText, ensureProceduralSfx, type VoiceManifest } from "../voice/index.js"

export interface ShortManifest {
  title: string
  width: number
  height: number
  durationSec: number
}

function tokens(s: string): string[] {
  return s.toLowerCase().match(/[a-z0-9]{4,}/g) ?? []
}

/**
 * Pick, for each Short beat that wants a picture, the main episode illustration whose narration shares the most
 * words with it (each picture used once while possible). Returns short-beat-key -> image path.
 */
export function matchShortIllustrations(
  shortBeats: Pick<DirectedBeat, "id" | "narration" | "sceneKind">[],
  mainBeats: Pick<AlignedBeat, "id" | "narration">[],
  photoPaths: Record<string, string>,
): Record<string, string> {
  const available = mainBeats
    .map((b) => ({ key: illustrationKeyFor(b.id), words: new Set(tokens(b.narration)) }))
    .filter((b) => photoPaths[b.key])
  const used = new Set<string>()
  const out: Record<string, string> = {}
  for (const sb of shortBeats) {
    if (sb.sceneKind !== "illustration" || available.length === 0) continue
    const want = tokens(sb.narration)
    let best = available[0]!
    let bestScore = -1
    for (const cand of available) {
      const overlap = want.filter((w) => cand.words.has(w)).length - (used.has(cand.key) ? 100 : 0)
      if (overlap > bestScore) {
        best = cand
        bestScore = overlap
      }
    }
    used.add(best.key)
    out[illustrationKeyFor(sb.id)] = photoPaths[best.key]!
  }
  return out
}

export const shortsModule: FactoryModule = {
  name: "shorts",
  stages: [
    {
      name: "shorts",
      description:
        "Renders the standalone vertical Short (1080x1920) in the same notebook look: hook card, 2-second beats reusing the episode's illustrations, a title band and big captions.",
      needs: ["script.json", "scenes.json", "voice.json", "short-narration.wav"],
      produces: ["short.mp4", "short.json"],
      defaults: { maxAttempts: 2, timeoutMs: 900_000 },
      async run(ctx) {
        const script = await ctx.readJson<ScriptDoc>("script.json")
        const scenesDoc = await ctx.readJson<AnimatedScenesDoc>("scenes.json")
        const voice = await ctx.readJson<VoiceManifest>("voice.json")

        const audioPath = await ctx.download("short-narration.wav")
        const shortSrtPath = join(ctx.workDir, "short.srt")
        await writeFile(shortSrtPath, buildSrtFromText(script.shortScript.narration, voice.shortDurationSec, 5), "utf8")
        const outputPath = join(ctx.workDir, "short.mp4")

        // Cut the Short's own narration into beats exactly like the main video (hook first, ~2 s each).
        const dur = Math.max(5, voice.shortDurationSec)
        const shortScript = { title: script.shortScript.title, beats: [{ id: 1, heading: script.shortScript.title, narration: script.shortScript.narration, visualCue: "", estimatedSec: dur }] } as unknown as ScriptDoc
        const shortVoice = {
          mainDurationSec: dur,
          mainWords: voice.shortWords ?? [],
          beatTimings: [{ id: 1, startSec: 0, speechEndSec: dur, endSec: dur }],
        } as unknown as VoiceManifest
        const realRun = (await ctx.read("short-narration.wav")).length > 50_000
        // Same director as the main video (hook card, icons, varied cards); falls back to the splitter without a model.
        const plan = realRun ? await askDirector(ctx, shortScript, 99) : { raw: undefined, cast: [] }
        const { beats } = buildDirectedBeats({ script: shortScript, voice: shortVoice, raw: plan.raw, maxIllustrations: 99 })
        const wantIcons = beats.flatMap((b) => [b.statement?.icon, ...(b.flow?.steps.map((st) => st.icon) ?? [])]).filter((x): x is string => Boolean(x))
        const icons = realRun && wantIcons.length ? await fetchIconifyIcons(wantIcons, { signal: ctx.signal }).catch(() => ({})) : {}

        // Reuse the episode's illustrations (no new image cost); beats without one become statement cards.
        const shortPhotoPaths = matchShortIllustrations(beats, scenesDoc.scenes.map((s) => ({ id: s.id, narration: s.narration })), scenesDoc.photoPaths ?? {})
        const photos = Object.entries(shortPhotoPaths).map(([key, localPath]) => ({
          key,
          query: key,
          title: key,
          credit: "",
          sourceUrl: "",
          ext: (localPath.toLowerCase().endsWith(".png") ? "png" : "jpg") as "png" | "jpg",
          localPath,
          width: 1920,
          height: 1080,
        }))
        const catalog = buildAssetCatalogModuleTs({ models: [], icons, photos })
        const photoKeys = new Set(Object.keys(shortPhotoPaths))

        const scenes: GeneratedScene[] = beats.map((b, i) => {
          const tctx = { index: i, total: beats.length, photoKeys, modelKeys: new Set<string>(), iconKeys: new Set(Object.keys(icons)), look: "paper" as const }
          let code = buildTemplateSceneCode(b, tctx)
          if (validateSceneCode(code)) code = buildTemplateSceneCode({ ...b, sceneKind: "headline" }, tctx)
          return {
            id: b.id,
            sceneKind: b.sceneKind,
            foley: b.sceneKind === "illustration" ? undefined : "click",
            heading: b.heading,
            narration: b.narration,
            startSec: b.startSec,
            endSec: b.endSec,
            durationSec: Number((b.endSec - b.startSec).toFixed(2)),
            code,
          }
        })

        const allowNetwork = realRun
        const [sfxPaths, musicPath] = await Promise.all([
          ensureProceduralSfx(join(ctx.workDir, "sfx"), ctx.signal),
          pickMusicTrack(ctx.episode.id + 1, join(ctx.workDir, "music"), ctx.signal, allowNetwork),
        ])

        const { durationSec } = await ctx.call<MediaProvider, { durationSec: number }>("media", (m) =>
          m.renderSlideshow({
            episodeId: ctx.episode.id,
            title: script.shortScript.title,
            slides: [],
            generatedScenes: scenes,
            extraSceneFiles: { "asset-catalog.ts": catalog },
            photoPaths: shortPhotoPaths,
            look: "paper",
            sfxPaths,
            audioPath,
            musicPath,
            srtPath: shortSrtPath,
            words: voice.shortWords ?? [],
            durationSec: dur,
            outputPath,
            workDir: ctx.workDir,
            width: 1080,
            height: 1920,
            signal: ctx.signal,
          }),
        )

        const manifest: ShortManifest = {
          title: script.shortScript.title,
          width: 1080,
          height: 1920,
          durationSec: durationSec || dur,
        }
        ctx.log(`short beats: ${beats.map((b) => `${b.sceneKind}@${b.startSec.toFixed(1)}`).join(" ")}`)
        ctx.log(`rendered 1080x1920 Short (${manifest.durationSec}s, ${scenes.length} beats, ${photos.length} reused illustrations)`)
        await ctx.upload("short.mp4", outputPath, "video/mp4")
        await ctx.writeJson("short.json", manifest)
      },
    },
  ],
}
