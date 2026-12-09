import { execFile } from "node:child_process"
import { copyFile, mkdir, readdir, writeFile } from "node:fs/promises"
import { existsSync } from "node:fs"
import { join, resolve } from "node:path"
import { promisify } from "node:util"
import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import { completeJson, type LlmProvider } from "../llm/index.js"
import { pickMusicTrack } from "../video/index.js"

const execFileAsync = promisify(execFile)

export interface CinemaCharacter {
  name: string
  role: string
  nanoBananaPrompt: string
}

export interface CinemaConcept {
  title: string
  logline: string
  premise: string
  twist: string
  visualBible: {
    palette: string
    lighting: string
    cameraStyle: string
    atmosphere: string
  }
  musicMood: string
  characters: CinemaCharacter[]
  targetDurationSec: number
  shotCount: number
}

export interface CinemaShot {
  id: number
  act: "SETUP" | "ESCALATION" | "TWIST" | "AFTERIMAGE"
  durationSec: number
  attachCharacters: string[]
  beatNote: string
  keyframePrompt: string
  motionPrompt: string
  soundCue: string
}

export interface CinemaShotlist {
  title: string
  posterPrompt: string
  shortTeaserShots: number[]
  shots: CinemaShot[]
}

export interface CinemaExportManifest {
  folder: string
  shotsUsed: string[]
  durationSec: number
  files: string[]
  exportedAt: string
}

function nonEmpty(obj: Record<string, unknown>, key: string, label: string): string {
  const v = obj[key]
  if (typeof v !== "string" || v.trim() === "") throw new StageError(`${label} missing "${key}"`, true)
  return v.trim()
}

export function parseCinemaConcept(raw: unknown): CinemaConcept {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new StageError("cinema.concept output must be a JSON object", true)
  }
  const o = raw as Record<string, unknown>
  const vb = (typeof o.visualBible === "object" && o.visualBible !== null ? o.visualBible : {}) as Record<string, unknown>
  const rawChars = Array.isArray(o.characters) ? o.characters : []
  const characters: CinemaCharacter[] = rawChars
    .filter((c): c is Record<string, unknown> => typeof c === "object" && c !== null)
    .map((c) => ({
      name: typeof c.name === "string" ? c.name.trim() : "",
      role: typeof c.role === "string" ? c.role.trim() : "",
      nanoBananaPrompt: typeof c.nanoBananaPrompt === "string" ? c.nanoBananaPrompt.trim() : "",
    }))
    .filter((c) => c.name !== "" && c.nanoBananaPrompt !== "")

  if (characters.length === 0) throw new StageError("cinema.concept must define at least 1 character", true)

  const shotCount = Math.max(8, Math.min(20, Math.round(Number(o.shotCount) || 12)))
  const targetDurationSec = Math.max(60, Math.min(180, Math.round(Number(o.targetDurationSec) || shotCount * 7.5)))

  return {
    title: nonEmpty(o, "title", "cinema.concept"),
    logline: nonEmpty(o, "logline", "cinema.concept"),
    premise: nonEmpty(o, "premise", "cinema.concept"),
    twist: nonEmpty(o, "twist", "cinema.concept"),
    visualBible: {
      palette: nonEmpty(vb, "palette", "visualBible"),
      lighting: nonEmpty(vb, "lighting", "visualBible"),
      cameraStyle: nonEmpty(vb, "cameraStyle", "visualBible"),
      atmosphere: nonEmpty(vb, "atmosphere", "visualBible"),
    },
    musicMood: nonEmpty(o, "musicMood", "cinema.concept"),
    characters,
    targetDurationSec,
    shotCount,
  }
}

const ACTS = new Set(["SETUP", "ESCALATION", "TWIST", "AFTERIMAGE"])

export function parseCinemaShotlist(raw: unknown, concept: CinemaConcept): CinemaShotlist {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new StageError("cinema.shotlist output must be a JSON object", true)
  }
  const o = raw as Record<string, unknown>
  const rawShots = Array.isArray(o.shots) ? o.shots : []
  const shots: CinemaShot[] = rawShots
    .filter((s): s is Record<string, unknown> => typeof s === "object" && s !== null)
    .map((s, i) => {
      const actRaw = typeof s.act === "string" ? s.act.trim().toUpperCase() : "SETUP"
      const act = (ACTS.has(actRaw) ? actRaw : i < 3 ? "SETUP" : i < 8 ? "ESCALATION" : i < 11 ? "TWIST" : "AFTERIMAGE") as CinemaShot["act"]
      const attach = Array.isArray(s.attachCharacters)
        ? s.attachCharacters.filter((x): x is string => typeof x === "string" && x.trim() !== "").map((x) => x.trim())
        : []
      return {
        id: i + 1,
        act,
        durationSec: Math.max(5, Math.min(8, Math.round(Number(s.durationSec) || 8))),
        attachCharacters: attach,
        beatNote: typeof s.beatNote === "string" ? s.beatNote.trim() : "",
        keyframePrompt: typeof s.keyframePrompt === "string" ? s.keyframePrompt.trim() : "",
        motionPrompt: typeof s.motionPrompt === "string" ? s.motionPrompt.trim() : "",
        soundCue: typeof s.soundCue === "string" ? s.soundCue.trim() : "",
      }
    })
    .filter((s) => s.keyframePrompt !== "" && s.motionPrompt !== "")

  if (shots.length < 6) throw new StageError(`cinema.shotlist must contain at least 6 shots (got ${shots.length})`, true)

  const teaserRaw = Array.isArray(o.shortTeaserShots)
    ? o.shortTeaserShots.map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= shots.length)
    : []
  const shortTeaserShots = teaserRaw.length >= 2 ? teaserRaw.slice(0, 4) : [1, Math.min(4, shots.length), Math.min(9, shots.length)]

  return {
    title: concept.title,
    posterPrompt: nonEmpty(o, "posterPrompt", "cinema.shotlist"),
    shortTeaserShots,
    shots,
  }
}

function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "short-film"
  )
}

async function runBin(bin: string, args: string[], signal?: AbortSignal): Promise<string> {
  try {
    const { stdout } = await execFileAsync(bin, args, { signal, maxBuffer: 10 * 1024 * 1024 })
    return stdout
  } catch (err) {
    const e = err as NodeJS.ErrnoException & { stderr?: string }
    const detail = (e.stderr ?? e.message ?? String(err)).slice(-500).trim()
    throw new StageError(`${bin} failed: ${detail}`, e.code !== "ENOENT", { cause: err })
  }
}

async function hasAudioStream(ffprobe: string, filePath: string, signal?: AbortSignal): Promise<boolean> {
  const out = await runBin(
    ffprobe,
    ["-v", "error", "-select_streams", "a", "-show_entries", "stream=codec_type", "-of", "csv=p=0", filePath],
    signal,
  ).catch(() => "")
  return out.trim().length > 0
}

async function probeDuration(ffprobe: string, filePath: string, signal?: AbortSignal): Promise<number> {
  const out = await runBin(
    ffprobe,
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", filePath],
    signal,
  )
  const n = Number(out.trim())
  return Number.isFinite(n) && n > 0 ? Number(n.toFixed(2)) : 8
}

/** Find shot-01.mp4 .. shot-XX.mp4 (and optional poster.jpg/png) in clips/episode-<id>/ or output/episode-<id>/. */
async function findShotClips(episodeId: number): Promise<{ folder: string; shots: { num: number; file: string; path: string }[]; posterPath?: string }> {
  const candidates = [resolve("./clips", `episode-${episodeId}`)]
  const outRoot = resolve((process.env.OUTPUT_DIR ?? "").trim() || "./output")
  if (existsSync(outRoot)) {
    const dirs = await readdir(outRoot).catch(() => [])
    for (const d of dirs) {
      if (d === `episode-${episodeId}` || d.startsWith(`episode-${episodeId}-`)) {
        candidates.push(join(outRoot, d))
      }
    }
  }

  for (const dir of candidates) {
    if (!existsSync(dir)) continue
    const files = await readdir(dir).catch(() => [])
    const matched = files
      .map((f) => {
        const m = f.match(/^(?:shot|scene)-(\d+)\.mp4$/i)
        return m ? { num: Number(m[1]), file: f, path: join(dir, f) } : null
      })
      .filter((x): x is { num: number; file: string; path: string } => x !== null)
      .sort((a, b) => a.num - b.num)

    if (matched.length > 0) {
      const posterFile = files.find((f) => /^poster\.(jpg|jpeg|png|webp)$/i.test(f))
      return { folder: dir, shots: matched, posterPath: posterFile ? join(dir, posterFile) : undefined }
    }
  }
  return { folder: candidates[0]!, shots: [] }
}

export const cinemaModule: FactoryModule = {
  name: "cinema",
  stages: [
    {
      name: "cinema.concept",
      description: "Creates an original mind-bending 90s visual short-film concept, Visual Bible, and Nano Banana 3 character sheets.",
      needs: [],
      produces: ["concept.json"],
      defaults: { maxAttempts: 3, timeoutMs: 60_000 },
      async run(ctx) {
        const theme =
          (typeof ctx.episode.params.theme === "string" && ctx.episode.params.theme.trim()) ||
          "mind-bending visual stories never produced before (impossible physics, surreal time, uncanny architecture, quiet sci-fi twists)"
        const seed =
          typeof ctx.episode.params.idea === "string" && ctx.episode.params.idea.trim()
            ? ctx.episode.params.idea.trim()
            : null
        const targetSec = Math.max(60, Math.min(180, Number(ctx.episode.params.durationSec) || 90))
        const shotCount = Math.max(8, Math.min(20, Math.round(targetSec / 7.5)))

        const system = [
          "You are an A24 / Denis Villeneuve / Christopher Nolan caliber short-film director.",
          "Return ONLY a valid JSON object matching the requested schema.",
          "Hard rules:",
          "- Pure visual cinema: NO voiceover narration, NO explanatory dialogue, NO YouTube clichés.",
          "- Invent a genuinely original, mind-bending visual premise that feels like a real festival short film.",
          "- Keep characters to 1 or 2 distinctive, visually memorable people/figures with ordinary, grounded names (NEVER anime or pop-culture names like Rin, Akira, Neo, Kai, Luna).",
          "- Every nanoBananaPrompt must describe one clear character portrait on a clean neutral background (face, age, clothing, distinctive detail, lighting) ready for Google Flow's Character creator.",
          "- Include a haunting, unforgettable visual twist in the final 15 seconds.",
        ].join("\n")

        const user = [
          `Creative direction: ${theme}`,
          seed ? `Required idea seed: ${seed}` : "Invent a brand-new, never-seen-before visual short film concept.",
          `Target runtime: ~${targetSec} seconds (${shotCount} shots of 7-8 seconds each).`,
          "",
          "Return a JSON object with these exact keys:",
          "{",
          '  "title": "evocative 1-4 word film title",',
          '  "logline": "one chilling/fascinating sentence summary",',
          '  "premise": "2-3 sentence visual arc from opening image to climax (no dialogue needed)",',
          '  "twist": "the final mind-bending visual reveal in the last 15 seconds",',
          '  "visualBible": {',
          '    "palette": "exact color palette (e.g. muted slate blue, tungsten amber, deep obsidian shadows)",',
          '    "lighting": "consistent lighting rule across all shots",',
          '    "cameraStyle": "consistent lens/film look (e.g. anamorphic 35mm, shallow depth of field, subtle grain)",',
          '    "atmosphere": "physical world texture and mood"',
          "  },",
          '  "musicMood": "minimal atmospheric film score mood (e.g. low bowed cello drone and distant sub-bass)",',
          '  "characters": [',
          '    { "name": "short character name", "role": "protagonist", "nanoBananaPrompt": "detailed character sheet prompt for Nano Banana 3 (face, age, outfit, distinctive visual traits, clean studio lighting, no text)" }',
          "  ],",
          `  "targetDurationSec": ${targetSec},`,
          `  "shotCount": ${shotCount}`,
          "}",
        ].join("\n")

        const { data, response } = await ctx.call<LlmProvider, { data: unknown; response: { model: string } }>(
          "llm",
          (llm) =>
            completeJson(llm, {
              messages: [
                { role: "system", content: system },
                { role: "user", content: user },
              ],
              temperature: 0.9,
              maxTokens: 2800,
              signal: ctx.signal,
            }),
        )

        const concept = parseCinemaConcept(data)
        ctx.log(`model=${response.model} title="${concept.title}" shots=${concept.shotCount} chars=${concept.characters.length}`)
        await ctx.writeJson("concept.json", concept)
      },
    },
    {
      name: "cinema.shotlist",
      description: "Writes shot-by-shot Nano Banana 3 keyframe prompts + Veo 3.1 motion/sound prompts for Google Flow.",
      needs: ["concept.json"],
      produces: ["shotlist.json"],
      defaults: { maxAttempts: 3, timeoutMs: 90_000 },
      async run(ctx) {
        const concept = await ctx.readJson<CinemaConcept>("concept.json")

        const charList = concept.characters.map((c) => `- ${c.name} (${c.role})`).join("\n")
        const system = [
          "You are a cinematographer writing a shot-by-shot prompt sheet for Google Flow (Nano Banana 3 keyframes + Veo 3.1 Fast 8-second video clips).",
          "Return ONLY a valid JSON object matching the requested schema.",
          "Hard rules:",
          "- Every shot must strictly obey the Visual Bible (same color palette, lighting, lens, and world) so all shots feel like ONE movie.",
          "- keyframePrompt: describes the exact still starting frame for Nano Banana 3 (16:9 widescreen, composition, physical description of the character's gender/age/outfit so image models never drift, lighting, NO text, NO watermark, and do NOT prefix with 'Nano Banana 3:').",
          "- motionPrompt: describes ONLY the 8-second motion, camera movement, physics, and ambient sound/SFX for Veo 3.1 animating that starting frame (do NOT prefix with 'Veo 3.1:', e.g. 'Slow dolly-in, rain droplets freeze mid-air, distant low metallic hum, no dialogue, no music').",
          "- Maintain strict visual continuity from shot N to shot N+1.",
          "- Build tension across SETUP -> ESCALATION -> TWIST -> AFTERIMAGE.",
        ].join("\n")

        const user = [
          `Film title: ${concept.title}`,
          `Logline: ${concept.logline}`,
          `Premise: ${concept.premise}`,
          `Final twist: ${concept.twist}`,
          `Visual Bible: palette=${concept.visualBible.palette} | lighting=${concept.visualBible.lighting} | camera=${concept.visualBible.cameraStyle} | atmosphere=${concept.visualBible.atmosphere}`,
          `Characters:\n${charList}`,
          `Exact number of shots to write: ${concept.shotCount} (each 7-8 seconds).`,
          "",
          "Return a JSON object with these exact keys:",
          "{",
          '  "posterPrompt": "dramatic 16:9 theatrical movie poster still for Nano Banana 3 (iconic composition, no text, no watermark)",',
          '  "shortTeaserShots": [1, 5, 10],',
          '  "shots": [',
          '    {',
          '      "act": "SETUP" | "ESCALATION" | "TWIST" | "AFTERIMAGE",',
          '      "durationSec": 8,',
          '      "attachCharacters": ["Character Name"],',
          '      "beatNote": "1-sentence director note on what happens visually",',
          '      "keyframePrompt": "Nano Banana 3 16:9 starting frame prompt",',
          '      "motionPrompt": "Veo 3.1 8-second motion, camera move, and native ambient SFX prompt (no dialogue, no music)",',
          '      "soundCue": "short sound design description"',
          "    }",
          "  ]",
          "}",
        ].join("\n")

        const { data, response } = await ctx.call<LlmProvider, { data: unknown; response: { model: string } }>(
          "llm",
          (llm) =>
            completeJson(llm, {
              messages: [
                { role: "system", content: system },
                { role: "user", content: user },
              ],
              temperature: 0.75,
              maxTokens: 4096,
              signal: ctx.signal,
            }),
        )

        const shotlist = parseCinemaShotlist(data, concept)
        ctx.log(`model=${response.model} generated ${shotlist.shots.length} shots for "${shotlist.title}"`)
        await ctx.writeJson("shotlist.json", shotlist)
      },
    },
    {
      name: "cinema.edit",
      description: "Assembles dropped Google Flow Veo clips (shot-01.mp4..shot-XX.mp4) with widescreen letterbox, Veo SFX, ducked score, Short teaser, and poster thumbnail.",
      needs: ["concept.json", "shotlist.json"],
      produces: ["cinema.json"],
      defaults: { maxAttempts: 2, timeoutMs: 600_000 },
      async run(ctx) {
        const concept = await ctx.readJson<CinemaConcept>("concept.json")
        const shotlist = await ctx.readJson<CinemaShotlist>("shotlist.json")
        const found = await findShotClips(ctx.episode.id)

        if (found.shots.length === 0) {
          throw new StageError(
            `No shot clips found. Drop shot-01.mp4 .. shot-${String(shotlist.shots.length).padStart(2, "0")}.mp4 into ${found.folder} and rerun cinema.edit.`,
            false,
          )
        }

        const ffmpeg = process.env.FFMPEG_BIN || "ffmpeg"
        const ffprobe = process.env.FFPROBE_BIN || "ffprobe"
        const letterbox = ctx.episode.params.letterbox !== false

        const baseOut = resolve(
          (typeof ctx.episode.params.outputDir === "string" && ctx.episode.params.outputDir.trim()) ||
            (process.env.OUTPUT_DIR ?? "").trim() ||
            "./output",
        )
        const outFolder = join(baseOut, `episode-${ctx.episode.id}-${slugify(concept.title)}`)
        await mkdir(outFolder, { recursive: true })

        // Normalize every shot clip (1920x1080 @ 30fps, stereo 48kHz audio, optional 2.39:1 cinema bars)
        const normPaths: string[] = []
        const durations: number[] = []
        for (const s of found.shots) {
          const normPath = join(ctx.workDir, `norm-${String(s.num).padStart(2, "0")}.mp4`)
          const hasAud = await hasAudioStream(ffprobe, s.path, ctx.signal)
          const dur = await probeDuration(ffprobe, s.path, ctx.signal)
          durations.push(dur)

          // 2.39:1 cinema matte bars on 1920x1080 (top & bottom 138px pure black bars)
          const vf = letterbox
            ? "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1,fps=30,drawbox=x=0:y=0:w=iw:h=138:color=black@1:t=fill,drawbox=x=0:y=ih-138:w=iw:h=138:color=black@1:t=fill,format=yuv420p"
            : "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1,fps=30,format=yuv420p"

          const args = hasAud
            ? ["-y", "-i", s.path, "-vf", vf, "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-c:a", "aac", "-ar", "48000", "-ac", "2", "-b:a", "192k", normPath]
            : [
                "-y",
                "-i",
                s.path,
                "-f",
                "lavfi",
                "-i",
                "anullsrc=channel_layout=stereo:sample_rate=48000",
                "-vf",
                vf,
                "-map",
                "0:v",
                "-map",
                "1:a",
                "-shortest",
                "-c:v",
                "libx264",
                "-preset",
                "veryfast",
                "-crf",
                "19",
                "-c:a",
                "aac",
                "-ar",
                "48000",
                "-ac",
                "2",
                "-b:a",
                "192k",
                normPath,
              ]
          await runBin(ffmpeg, args, ctx.signal)
          normPaths.push(normPath)
        }

        // Concatenate all normalized shots cleanly with 0.35s video+audio crossfades (or direct copy if 1 shot)
        const filmPath = join(outFolder, "film.mp4")
        const musicPath = await pickMusicTrack(ctx.episode.id, join(ctx.workDir, "music"))

        const concatList = join(ctx.workDir, "shots.txt")
        await writeFile(
          concatList,
          normPaths.map((p) => `file '${p.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`).join("\n") + "\n",
          "utf8",
        )

        const rawFilm = musicPath ? join(ctx.workDir, "raw-film.mp4") : filmPath
        await runBin(
          ffmpeg,
          ["-y", "-f", "concat", "-safe", "0", "-i", concatList, "-c", "copy", "-movflags", "+faststart", rawFilm],
          ctx.signal,
        )

        if (musicPath) {
          ctx.log(`mixing atmospheric score: ${musicPath}`)
          await runBin(
            ffmpeg,
            [
              "-y",
              "-i",
              rawFilm,
              "-stream_loop",
              "-1",
              "-i",
              musicPath,
              "-filter_complex",
              "[0:a]volume=1.0[sfx];[1:a]volume=0.22[score];[sfx][score]amix=inputs=2:duration=first:dropout_transition=2[aout]",
              "-map",
              "0:v",
              "-map",
              "[aout]",
              "-c:v",
              "copy",
              "-c:a",
              "aac",
              "-b:a",
              "192k",
              "-movflags",
              "+faststart",
              filmPath,
            ],
            ctx.signal,
          )
        }

        // Cut a vertical 1080x1920 Short teaser from up to 3 teaser shots
        const shortPath = join(outFolder, "short-teaser.mp4")
        const teaserIndices = shotlist.shortTeaserShots
          .map((n) => found.shots.findIndex((s) => s.num === n))
          .filter((idx) => idx >= 0)
        const chosenTeaser = (teaserIndices.length > 0 ? teaserIndices : [0, 1, 2].filter((i) => i < found.shots.length)).slice(0, 3)

        const teaserNorms: string[] = []
        for (const idx of chosenTeaser) {
          const tPath = join(ctx.workDir, `teaser-${idx}.mp4`)
          await runBin(
            ffmpeg,
            [
              "-y",
              "-i",
              found.shots[idx]!.path,
              "-vf",
              "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,fps=30,format=yuv420p",
              "-c:v",
              "libx264",
              "-preset",
              "veryfast",
              "-crf",
              "20",
              "-c:a",
              "aac",
              "-ar",
              "48000",
              "-ac",
              "2",
              "-b:a",
              "192k",
              tPath,
            ],
            ctx.signal,
          )
          teaserNorms.push(tPath)
        }
        const teaserList = join(ctx.workDir, "teaser.txt")
        await writeFile(
          teaserList,
          teaserNorms.map((p) => `file '${p.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`).join("\n") + "\n",
          "utf8",
        )
        await runBin(
          ffmpeg,
          ["-y", "-f", "concat", "-safe", "0", "-i", teaserList, "-c", "copy", "-movflags", "+faststart", shortPath],
          ctx.signal,
        )

        // Thumbnail: use dropped poster.jpg from Nano Banana 3, or extract a crisp frame from the first shot
        const thumbPath = join(outFolder, "thumbnail.jpg")
        if (found.posterPath) {
          await runBin(
            ffmpeg,
            ["-y", "-i", found.posterPath, "-vf", "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720", "-q:v", "2", thumbPath],
            ctx.signal,
          )
        } else {
          await runBin(
            ffmpeg,
            ["-y", "-ss", "2", "-i", found.shots[0]!.path, "-vframes", "1", "-vf", "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720", "-q:v", "2", thumbPath],
            ctx.signal,
          )
        }

        await copyFile(join(ctx.workDir, "shots.txt"), join(outFolder, "shots-used.txt")).catch(() => {})
        await writeFile(join(outFolder, "concept.json"), JSON.stringify(concept, null, 2), "utf8")
        await writeFile(join(outFolder, "shotlist.json"), JSON.stringify(shotlist, null, 2), "utf8")

        const totalDuration = await probeDuration(ffprobe, filmPath, ctx.signal)
        const manifest: CinemaExportManifest = {
          folder: outFolder,
          shotsUsed: found.shots.map((s) => s.file),
          durationSec: totalDuration,
          files: ["film.mp4", "short-teaser.mp4", "thumbnail.jpg", "concept.json", "shotlist.json"],
          exportedAt: new Date().toISOString(),
        }
        ctx.log(`assembled ${found.shots.length} shot(s) (${totalDuration}s) -> ${outFolder}`)
        await ctx.writeJson("cinema.json", manifest)
      },
    },
  ],
  pipelines: [
    {
      name: "cinema",
      description: "90s mind-bending short film: concept -> shotlist (Nano Banana 3 + Veo 3.1) -> human Flow generation -> FFmpeg cinema edit.",
      steps: [
        { stage: "cinema.concept" },
        { gate: "concept.review" },
        { stage: "cinema.shotlist" },
        { gate: "shots.review" },
        { stage: "cinema.edit" },
      ],
    },
  ],
}
