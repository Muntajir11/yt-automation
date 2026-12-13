import { execFile } from "node:child_process"
import type { StageContext } from "./kernel/types.js"
import { existsSync } from "node:fs"
import { copyFile, mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { basename, join } from "node:path"
import { promisify } from "node:util"
import { loadEpisodeHistory, mostSimilar, outputRoot } from "./modules/history/index.js"
import { assembleDescription, buildChapters, fitTags, renderUploadSheet, type YouTubeMeta } from "./modules/publish/index.js"
import { runQcChecks, type QcReport } from "./modules/qc/index.js"
import type { ResearchBrief } from "./modules/research/index.js"
import { countWords, findSlopPhrases, parseScriptDoc, type ScriptDoc } from "./modules/script/index.js"
import { checkScript, findRecordings, renderVoiceoverSheet, studioDir, studioRoot, voiceoverFileNames } from "./modules/studio/index.js"
import { DEFAULT_EPISODE_SEC, type TopicSpec } from "./modules/topics/index.js"
import { assembleRecordedVoice, buildSrtFromWords, voiceModule, type RecordedFile, type TtsProvider, type VoiceManifest } from "./modules/voice/index.js"
import { ffmpegBin } from "./modules/voice/audio.js"
import { uploadEpisodeFolder, type UploadProgress, type UploadRecord } from "./modules/youtube/uploader.js"

/**
 * The episode kit: the repetitive steps of making one video, as plain functions on one folder
 * (studio/episode-N/). Claude does the creative work (topic, research, script, film, thumbnails, titles); the kit
 * checks, makes the narration (the engine's voice, or the user's recordings), assembles the upload folder and uploads (private) when the user runs it.
 *
 * studio/episode-N/
 *   script.json        Claude: { title, style, structure, musicMood, targetDurationSec, beats: [{ heading, narration }],
 *                      shortScript: { title, narration, visualCue }, description, sources: [{ title, url }] }
 *                      A Short-only episode: "format": "short" and no beats; only shortScript is voiced, checked and
 *                      finished (final/short.mp4; voice/short.wav when recorded).
 *   VOICEOVER.md       kit voiceover (only when the user records): one numbered block per file to record
 *   voice/             the user's recordings, if any: section-01.wav ... section-NN.wav + short.wav
 *   audio/             kit voice: narration.mp3, short.mp3, narration.srt, short.srt, voice.json (word + section timings)
 *                      from the engine's default voice, or from voice/ with --recorded
 *   film/              Claude: the Lemo-Opuscar project(s)
 *   final/             Claude: video.mp4, short.mp4, thumbnail.jpg (+ thumbnail-b.jpg, thumbnail-c.jpg)
 *   youtube.json       Claude: { titles, opening, summary, tags, hashtags, pinnedComment, short: { title, description, hashtags },
 *                      thumbnails?: [{ file, text }], alteredOrSyntheticDisclosure?, madeWith? (the description's
 *                      "How this video was made" line, when it differs from the pipeline's usual one) }
 *   finish.json        kit finish: where the upload folder is
 * output/episode-N-<slug>/  kit finish: everything YouTube needs + UPLOAD.md + qc.json (what `kit upload` sends)
 */

const execFileAsync = promisify(execFile)

export class KitError extends Error {}

/** The script file Claude writes, plus what the kit needs beyond the pipeline's ScriptDoc. */
interface ScriptFile {
  /** "short" for a Short-only episode (no long video). */
  format?: string
  title?: string
  style?: string
  structure?: string
  musicMood?: string
  targetDurationSec?: number
  sources?: { title?: string; url?: string }[]
}

async function readJson<T>(path: string, what: string): Promise<T> {
  if (!existsSync(path)) throw new KitError(`${what} is missing: ${path}`)
  try {
    return JSON.parse(await readFile(path, "utf8")) as T
  } catch (err) {
    throw new KitError(`${what} is not valid JSON (${path}): ${err instanceof Error ? err.message : String(err)}`)
  }
}

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "episode"
}

/** The next free episode number across studio/ and output/. */
export async function nextEpisodeNumber(): Promise<number> {
  let max = 0
  for (const root of [studioRoot(), outputRoot({})]) {
    const names = existsSync(root) ? await readdir(root) : []
    for (const n of names) {
      const m = n.match(/^episode-(\d+)/)
      if (m) max = Math.max(max, Number(m[1]))
    }
  }
  return max + 1
}

export async function newEpisode(): Promise<{ id: number; dir: string }> {
  const id = await nextEpisodeNumber()
  const dir = studioDir(id)
  await mkdir(join(dir, "voice"), { recursive: true })
  await mkdir(join(dir, "final"), { recursive: true })
  return { id, dir }
}

/** Reads script.json into the pipeline's ScriptDoc (sources become the description's Sources block). */
export async function loadEpisodeScript(id: number): Promise<{ doc: ScriptDoc; topic: TopicSpec; raw: ScriptFile; shortOnly: boolean }> {
  const file = await readJson<ScriptFile & Record<string, unknown>>(join(studioDir(id), "script.json"), "script.json")
  const shortOnly = file.format === "short"
  // A Short-only episode has no long script: its one section is the Short, so the shared voice and QC code works unchanged.
  const short = (file.shortScript ?? {}) as { title?: unknown; narration?: unknown }
  const shortBeat = { heading: String(short.title ?? file.title ?? ""), narration: String(short.narration ?? "") }
  // The parser wants 3+ sections; a Short is parsed with its one section three times, then cut back to one.
  const raw = shortOnly ? { ...file, beats: [shortBeat, shortBeat, shortBeat] } : file
  const sources = (raw.sources ?? []).filter((s) => s.title && s.url).map((s) => ({ title: s.title!, url: s.url!, source: "claude" }))
  const topic = {
    title: String(raw.title ?? ""),
    subject: String(raw.title ?? ""),
    angle: "",
    structure: raw.structure ?? "story",
    visualStyle: raw.style ?? "",
    musicMood: raw.musicMood ?? "",
    targetDurationSec: Number(raw.targetDurationSec) || (shortOnly ? 30 : DEFAULT_EPISODE_SEC),
    shortAngle: "",
    whyUnique: "",
    searchQueries: [],
  } as unknown as TopicSpec
  const research = { sources, keyFacts: [] } as unknown as ResearchBrief
  try {
    const doc = parseScriptDoc(raw, topic, research)
    if (!shortOnly) return { doc, topic, raw, shortOnly }
    const beats = doc.beats.slice(0, 1)
    const wordCount = countWords(beats[0]!.narration)
    return { doc: { ...doc, beats, fullNarration: beats[0]!.narration, wordCount, estimatedDurationSec: Math.round(wordCount / 2.5) }, topic, raw, shortOnly }
  } catch (err) {
    throw new KitError(`script.json: ${err instanceof Error ? err.message : String(err)}`)
  }
}

/**
 * Habits that made earlier episodes read as one template, which the pipeline's own checks do not catch: a question
 * in every paragraph, sections and the film ending on a question, and marks the narrator reads badly.
 */
export function scriptHabits(doc: ScriptDoc, targetSec: number): string[] {
  const problems: string[] = []
  const endsOnQuestion = (t: string) => /\?["'\u201d\u2019]?$/.test(t.trim())
  const questions = (doc.fullNarration.match(/\?/g) ?? []).length
  const maxQuestions = Math.max(2, Math.floor(doc.wordCount / 120))
  if (questions > maxQuestions) problems.push(`${questions} questions in ${doc.wordCount} words (at most ${maxQuestions}): turn most into statements or events`)
  const asking = doc.beats.filter((b) => endsOnQuestion(b.narration)).length
  if (asking > Math.max(1, Math.floor(doc.beats.length / 4))) problems.push(`${asking} of ${doc.beats.length} sections end on a question: end most on an event or an image`)
  if (endsOnQuestion(doc.beats.at(-1)!.narration)) problems.push("the script ends on a question: end on the final image")
  const marks = [...new Set(`${doc.fullNarration}\n${doc.shortScript.narration}`.match(/[\u2014\u2013:;()[\]]| - /g) ?? [])]
  if (marks.length) problems.push(`marks the narrator reads badly or that break captions (${marks.map((m) => m.trim()).join(" ")}): use full stops and commas; pacing marks belong in narrate.py`)
  // Long films: one section per 30-60 s, so chapters, takes and the pilot's sections stay short.
  const minSections = Math.ceil(targetSec / 60)
  if (targetSec >= 300 && doc.beats.length < minSections) problems.push(`only ${doc.beats.length} sections for ${targetSec} s (need at least ${minSections}, one per 30-60 s)`)
  return problems
}

/** A Short-only script: about 20-40 s of narration (shorts.md Rule 5), no stock phrases, not a rerun of an earlier episode. */
export function checkShortScript(doc: ScriptDoc, history: { title: string; narration: string; folder: string }[]): string[] {
  const problems: string[] = []
  const words = countWords(doc.shortScript.narration)
  // A written reason (shorts.md Rule 5) widens the range: down to about 10 s, up to about 2 minutes (YouTube allows 3).
  const reason = Boolean(doc.shortScript.lengthReason?.trim())
  const [min, max] = reason ? [25, 300] : [50, 105]
  if (words < min || words > max)
    problems.push(`the Short is ${words} words (aim for 55-90, about 20-35 s; ${min}-${max}${reason ? "" : ", about 40 s at most, unless shortScript.lengthReason says why it needs another length"})`)
  const slop = findSlopPhrases(doc.shortScript.narration)
  if (slop.length) problems.push(`banned stock phrases: ${slop.join(", ")}`)
  const sim = mostSimilar(doc.shortScript.narration, history)
  if (sim.score > 0.12) problems.push(`${Math.round(sim.score * 100)}% similar to the earlier episode "${sim.title}"`)
  return problems
}

/** All script problems (empty = fine): the pipeline's length / stock phrase / repetition / originality rules, the habits above, plus sources. */
export async function checkEpisode(id: number): Promise<{ doc: ScriptDoc; problems: string[] }> {
  const { doc, topic, raw, shortOnly } = await loadEpisodeScript(id)
  const history = await loadEpisodeHistory(outputRoot({}), `episode-${id}-`)
  const rules = shortOnly ? checkShortScript(doc, history) : checkScript(doc, topic.targetDurationSec, history)
  const problems = [...rules, ...scriptHabits(doc, topic.targetDurationSec)]
  const sourceCount = (raw.sources ?? []).filter((s) => s.title && s.url).length
  if (sourceCount < 2) problems.push(`only ${sourceCount} source(s) in "sources" (need at least 2 real pages the facts came from)`)
  return { doc, problems }
}

export async function writeVoiceover(id: number): Promise<{ sheet: string; voiceDir: string; files: string[] }> {
  const { doc } = await loadEpisodeScript(id)
  const voiceDir = join(studioDir(id), "voice")
  await mkdir(voiceDir, { recursive: true })
  const sheet = join(studioDir(id), "VOICEOVER.md")
  await writeFile(sheet, renderVoiceoverSheet(id, voiceDir, doc), "utf8")
  const names = voiceoverFileNames(doc.beats.length)
  return { sheet, voiceDir, files: [...names.sections, names.short].map((n) => `${n}.wav`) }
}

/** Where the narration comes from: the engine's own voice (default) or the user's recordings. */
export type VoiceSource = { kind: "engine"; providers?: { name: string; impl: TtsProvider }[] } | { kind: "recorded" }

interface VoiceAudio {
  main: { audio: Buffer; contentType: string }
  short: { audio: Buffer; contentType: string }
  srt: string
  manifest: VoiceManifest
}

/** The engine's default voice: runs the pipeline's own `voice` stage (per-section TTS, pauses, mastering, timings). */
async function engineVoice(doc: ScriptDoc, id: number, workDir: string, log: (m: string) => void, providers?: { name: string; impl: TtsProvider }[]): Promise<VoiceAudio> {
  const stage = voiceModule.stages!.find((s) => s.name === "voice")!
  const order = voiceModule.providerOrder?.tts ?? []
  const list = providers ?? order.map((name) => ({ name, impl: voiceModule.providers!.find((p) => p.name === name)!.impl as TtsProvider }))
  const inputs: Record<string, string> = { "script.json": JSON.stringify(doc), "narration.txt": doc.fullNarration }
  const out = new Map<string, { data: Buffer; contentType?: string }>()
  const ctx: StageContext = {
    episode: { id, workspace: "kit", params: {} },
    run: { id: 0, attempt: 1 },
    workDir,
    signal: new AbortController().signal,
    log,
    read: async (n) => Buffer.from(inputs[n] ?? ""),
    readText: async (n) => inputs[n] ?? "",
    readJson: async (n) => JSON.parse(inputs[n] ?? "null"),
    download: async () => {
      throw new KitError("the voice stage does not download inputs")
    },
    write: async (n, data, contentType) => {
      out.set(n, { data: Buffer.isBuffer(data) ? data : Buffer.from(data), contentType })
      return {} as never
    },
    writeJson: async (n, v) => {
      out.set(n, { data: Buffer.from(JSON.stringify(v)), contentType: "application/json" })
      return {} as never
    },
    upload: async () => {
      throw new KitError("the voice stage does not upload files")
    },
    call: async (_cap, fn) => {
      let last: unknown
      for (const p of list) {
        try {
          return await fn(p.impl as never, p.name)
        } catch (err) {
          last = err
          log(`voice ${p.name} failed: ${err instanceof Error ? err.message.slice(0, 160) : String(err)}`)
        }
      }
      throw last ?? new KitError("no voice provider available")
    },
  }
  await stage.run(ctx)
  const get = (n: string) => out.get(n) ?? { data: Buffer.alloc(0) }
  return {
    main: { audio: get("narration.wav").data, contentType: get("narration.wav").contentType ?? "audio/wav" },
    short: { audio: get("short-narration.wav").data, contentType: get("short-narration.wav").contentType ?? "audio/wav" },
    srt: get("narration.srt").data.toString("utf8"),
    manifest: JSON.parse(get("voice.json").data.toString("utf8")) as VoiceManifest,
  }
}

async function recordedVoice(doc: ScriptDoc, id: number, workDir: string, log: (m: string) => void, shortOnly = false): Promise<VoiceAudio> {
  const voiceDir = join(studioDir(id), "voice")
  const names = voiceoverFileNames(doc.beats.length)
  const sectionNames = shortOnly ? [names.short] : names.sections
  const { found, missing } = await findRecordings(voiceDir, [...new Set([...sectionNames, names.short])])
  if (missing.length) throw new KitError(`missing recordings in ${voiceDir}: ${missing.map((n) => `${n}.wav`).join(", ")} (see VOICEOVER.md)`)
  const load = async (n: string): Promise<RecordedFile> => ({ file: basename(found.get(n)!), audio: await readFile(found.get(n)!) })
  return assembleRecordedVoice({ script: doc, sections: await Promise.all(sectionNames.map(load)), short: await load(names.short), workDir, log })
}

/**
 * The pilot's narration before the whole episode is voiced: only the given sections (1-based) from voice/, joined,
 * mastered and word-timed exactly as `voice --recorded` does, into studio/episode-N/film/pilot/audio/.
 */
export async function buildPilotVoice(id: number, sectionNumbers: number[], log: (m: string) => void = () => {}): Promise<{ dir: string; manifest: VoiceManifest }> {
  const { doc } = await loadEpisodeScript(id)
  const bad = sectionNumbers.filter((n) => !Number.isInteger(n) || n < 1 || n > doc.beats.length)
  if (!sectionNumbers.length || bad.length) throw new KitError(`pilot sections must be numbers 1-${doc.beats.length} (got ${bad.join(", ") || "none"})`)
  const voiceDir = join(studioDir(id), "voice")
  const all = voiceoverFileNames(doc.beats.length).sections
  const names = sectionNumbers.map((n) => all[n - 1]!)
  const { found, missing } = await findRecordings(voiceDir, names)
  if (missing.length) throw new KitError(`missing recordings in ${voiceDir}: ${missing.map((n) => `${n}.wav`).join(", ")}`)
  const sections = await Promise.all(names.map(async (n): Promise<RecordedFile> => ({ file: basename(found.get(n)!), audio: await readFile(found.get(n)!) })))
  const pilotDoc = { ...doc, beats: sectionNumbers.map((n) => doc.beats[n - 1]!) }
  const workDir = await mkdtemp(join(tmpdir(), "yf-kit-pilot-"))
  try {
    // shortcut: assembleRecordedVoice needs a Short take; the first pilot section stands in and its output is dropped.
    const r = await assembleRecordedVoice({ script: pilotDoc, sections, short: sections[0]!, workDir, log })
    const dir = join(studioDir(id), "film", "pilot", "audio")
    await mkdir(dir, { recursive: true })
    await writeFile(join(dir, r.main.contentType === "audio/mpeg" ? "narration.mp3" : "narration.wav"), r.main.audio)
    const manifest = { mainDurationSec: r.manifest.mainDurationSec, voice: r.manifest.voice, mainWords: r.manifest.mainWords, beatTimings: r.manifest.beatTimings, sections: sectionNumbers }
    await writeFile(join(dir, "voice.json"), JSON.stringify(manifest, null, 2), "utf8")
    return { dir, manifest: r.manifest }
  } finally {
    await rm(workDir, { recursive: true, force: true })
  }
}

/**
 * Makes the narration and writes studio/episode-N/audio/: narration + Short audio (-14 LUFS), captions, and
 * voice.json with every word's and every section's timing. Source: the engine's default voice, or the user's
 * recordings in voice/ (`{ kind: "recorded" }`).
 */
export async function buildVoice(
  id: number,
  source: VoiceSource = { kind: "engine" },
  log: (m: string) => void = () => {},
): Promise<{ dir: string; manifest: VoiceManifest; files: string[] }> {
  const { doc, shortOnly } = await loadEpisodeScript(id)
  const workDir = await mkdtemp(join(tmpdir(), "yf-kit-voice-"))
  try {
    const r = source.kind === "recorded" ? await recordedVoice(doc, id, workDir, log, shortOnly) : await engineVoice(doc, id, workDir, log, source.providers)
    const dir = join(studioDir(id), "audio")
    await rm(dir, { recursive: true, force: true })
    await mkdir(dir, { recursive: true })
    const ext = (t: string) => (t === "audio/mpeg" ? "mp3" : "wav")
    const files = [`narration.${ext(r.main.contentType)}`, `short.${ext(r.short.contentType)}`, "narration.srt", "short.srt", "voice.json"]
    await writeFile(join(dir, files[0]!), r.main.audio)
    await writeFile(join(dir, files[1]!), r.short.audio)
    await writeFile(join(dir, "narration.srt"), r.srt, "utf8")
    await writeFile(join(dir, "short.srt"), buildSrtFromWords(r.manifest.shortWords, 5), "utf8")
    const sections = doc.beats.map((b, i) => ({ heading: b.heading, narration: b.narration, ...r.manifest.beatTimings?.[i] }))
    await writeFile(join(dir, "voice.json"), JSON.stringify({ ...r.manifest, source: source.kind, sections }, null, 2), "utf8")
    return { dir, manifest: r.manifest, files }
  } finally {
    await rm(workDir, { recursive: true, force: true })
  }
}

/** Media length in seconds via ffprobe (next to ffmpeg). */
export async function mediaDurationSec(path: string): Promise<number> {
  const probe = ffmpegBin().replace(/ffmpeg(\.exe)?$/i, (_m, exe: string | undefined) => `ffprobe${exe ?? ""}`)
  try {
    const { stdout } = await execFileAsync(probe, ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path])
    const sec = Number(stdout.trim())
    if (!Number.isFinite(sec) || sec <= 0) throw new Error(`no duration in "${stdout.trim()}"`)
    return Number(sec.toFixed(2))
  } catch (err) {
    throw new KitError(`cannot read the length of ${path} (is ffprobe installed?): ${err instanceof Error ? err.message : String(err)}`)
  }
}

/** The YouTube fields Claude writes; the kit adds chapters, sources and fixed channel settings. */
interface YouTubeDraft {
  titles?: string[]
  opening?: string
  summary?: string
  tags?: string[]
  hashtags?: string[]
  pinnedComment?: string
  alteredOrSyntheticDisclosure?: string
  madeWith?: string
  short?: { title?: string; description?: string; hashtags?: string[] }
  thumbnails?: { file?: string; text?: string }[]
}

export function buildYouTubeMeta(draft: YouTubeDraft, doc: ScriptDoc, sources: { title: string; url: string }[], voice: VoiceManifest): YouTubeMeta {
  const titles = (draft.titles ?? []).map((t) => t.trim()).filter(Boolean)
  if (!titles.length) throw new KitError('youtube.json needs "titles" (1-3, the first is used)')
  const tooLong = titles.filter((t) => t.length > 100)
  if (tooLong.length) throw new KitError(`titles must be at most 100 characters: ${tooLong.join(" | ")}`)
  const clean = (tags: string[] | undefined) => (tags ?? []).map((h) => `#${h.replace(/^#+/, "").replace(/[^A-Za-z0-9]/g, "")}`).filter((h) => h.length > 1)
  const hashtags = clean(draft.hashtags).slice(0, 3)
  // shorts.md Rule 6: at most 2, both about the topic; they go in the Short's own description.
  const shortHashtags = clean(draft.short?.hashtags).slice(0, 2)
  const chapters = buildChapters(
    doc.beats.map((b, i) => ({ title: b.heading, start: voice.beatTimings?.[i]?.startSec ?? 0 })),
    voice.mainDurationSec,
  )
  const description = assembleDescription({
    opening: draft.opening ?? "",
    summary: draft.summary ?? doc.description.split("\n\nSources:")[0] ?? "",
    chapters,
    sources,
    credits: [],
    hashtags,
    madeWith: draft.madeWith,
  })
  return {
    titles,
    description,
    tags: fitTags(draft.tags ?? []),
    hashtags,
    chapters,
    categoryId: "27",
    categoryName: "Education",
    pinnedComment: draft.pinnedComment ?? "",
    madeForKids: false,
    language: "en",
    alteredOrSyntheticDisclosure:
      draft.alteredOrSyntheticDisclosure ??
      "Narrated by a designed synthetic voice (not a real person's); visuals are animated, not realistic footage. Check YouTube's altered-content rules if a scene could be mistaken for real footage.",
    short: {
      title: (draft.short?.title ?? doc.shortScript.title).slice(0, 100),
      description: assembleDescription({
        opening: draft.short?.description ?? doc.shortScript.narration.split(/(?<=[.!?])\s/)[0] ?? "",
        summary: "",
        chapters: [],
        sources,
        credits: [],
        hashtags: shortHashtags,
        madeWith: draft.madeWith,
      }),
      hashtags: shortHashtags,
    },
  }
}

export interface FinishResult {
  folder: string
  qc: QcReport
  files: string[]
}

/**
 * Checks the finished media (QC), builds the YouTube metadata and copies everything into output/episode-N-<slug>/,
 * the folder `kit upload` sends. Runs again safely after a fix.
 */
export async function finishEpisode(id: number): Promise<FinishResult> {
  const dir = studioDir(id)
  const final = join(dir, "final")
  const { doc, topic, raw, shortOnly } = await loadEpisodeScript(id)
  if (!topic.visualStyle) throw new KitError('script.json needs "style": the Lemo-Opuscar style the film was made in')
  const voice = await readJson<VoiceManifest>(join(dir, "audio", "voice.json"), "audio/voice.json (run: kit voice)")
  const draft = await readJson<YouTubeDraft>(join(dir, "youtube.json"), "youtube.json")
  if (shortOnly && !draft.titles?.length) draft.titles = [draft.short?.title ?? doc.shortScript.title]
  for (const f of shortOnly ? ["short.mp4"] : ["video.mp4", "short.mp4", "thumbnail.jpg"]) if (!existsSync(join(final, f))) throw new KitError(`final/${f} is missing`)
  const thumbFiles = ["thumbnail.jpg", "thumbnail-b.jpg", "thumbnail-c.jpg"].filter((f) => existsSync(join(final, f)))
  // the Short's own vertical cover; the uploader sets it as the Short's thumbnail (not one of the video's thumbnails)
  const coverFiles = existsSync(join(final, "cover.jpg")) ? ["cover.jpg"] : []

  const sources = (raw.sources ?? []).filter((s) => s.title && s.url).map((s) => ({ title: s.title!, url: s.url! }))
  const meta = buildYouTubeMeta(draft, doc, sources, voice)
  const size = async (f: string) => (await stat(join(final, f))).size
  const shortSec = await mediaDurationSec(join(final, "short.mp4"))
  const shortBytes = await size("short.mp4")
  const history = await loadEpisodeHistory(outputRoot({}), `episode-${id}-`)
  if (shortOnly) return finishShort({ id, dir, final, doc, topic, meta, shortSec, shortBytes, thumbFiles, coverFiles, pastSimilarity: mostSimilar(doc.fullNarration, history) })
  const videoSec = await mediaDurationSec(join(final, "video.mp4"))
  const [videoBytes, thumbBytes] = await Promise.all([size("video.mp4"), size("thumbnail.jpg")])
  const qc = runQcChecks({
    topic,
    script: doc,
    video: { width: 1920, height: 1080, durationSec: videoSec, sceneCount: 0 },
    short: { title: meta.short.title, width: 1080, height: 1920, durationSec: shortSec },
    videoBytes,
    shortBytes,
    thumbBytes,
    pastSimilarity: mostSimilar(doc.fullNarration, history),
  })

  const folder = join(outputRoot({}), `episode-${id}-${slugify(doc.title)}`)
  await mkdir(folder, { recursive: true })
  const thumbs = thumbFiles.map((file, i) => ({ file, text: draft.thumbnails?.find((t) => t.file === file)?.text ?? draft.thumbnails?.[i]?.text ?? "" }))
  await Promise.all([
    ...["video.mp4", "short.mp4", ...thumbFiles, ...coverFiles].map((f) => copyFile(join(final, f), join(folder, f))),
    copyFile(join(dir, "audio", "narration.srt"), join(folder, "narration.srt")),
    writeFile(join(folder, "youtube.json"), JSON.stringify(meta, null, 2), "utf8"),
    writeFile(join(folder, "description.txt"), meta.description, "utf8"),
    writeFile(join(folder, "tags.txt"), meta.tags.join(", "), "utf8"),
    writeFile(join(folder, "script.json"), JSON.stringify(doc, null, 2), "utf8"),
    writeFile(join(folder, "qc.json"), JSON.stringify(qc, null, 2), "utf8"),
    writeFile(join(folder, "UPLOAD.md"), renderUploadSheet(meta, { thumbnails: thumbs, shortDurationSec: shortSec, qcPassed: qc.passed }), "utf8"),
  ])
  const files = ["UPLOAD.md", "video.mp4", "short.mp4", ...thumbFiles, ...coverFiles, "description.txt", "tags.txt", "youtube.json", "narration.srt", "script.json", "qc.json"]
  await writeFile(join(dir, "finish.json"), JSON.stringify({ folder, qcPassed: qc.passed, finishedAt: new Date().toISOString() }, null, 2), "utf8")
  return { folder, qc, files }
}

/** finish for a Short-only episode: the Short's QC checks, and an upload folder with short.mp4 and its own sheet. */
async function finishShort(a: {
  id: number
  dir: string
  final: string
  doc: ScriptDoc
  topic: TopicSpec
  meta: YouTubeMeta
  shortSec: number
  shortBytes: number
  thumbFiles: string[]
  coverFiles: string[]
  pastSimilarity: { score: number; title?: string }
}): Promise<FinishResult> {
  const report = runQcChecks({
    topic: a.topic,
    script: a.doc,
    video: { width: 1080, height: 1920, durationSec: a.shortSec, sceneCount: 0 },
    short: { title: a.meta.short.title, width: 1080, height: 1920, durationSec: a.shortSec },
    videoBytes: a.shortBytes,
    shortBytes: a.shortBytes,
    thumbBytes: a.shortBytes,
    pastSimilarity: a.pastSimilarity,
  })
  const checks = [
    ...report.checks.filter((c) => c.name !== "main_video_duration" && c.name !== "non_empty_media"),
    { name: "non_empty_media", passed: a.shortBytes > 0, detail: `short=${a.shortBytes}B` },
  ]
  const qc: QcReport = { ...report, checks, passed: checks.every((c) => c.passed) }
  const folder = join(outputRoot({}), `episode-${a.id}-${slugify(a.meta.short.title || a.doc.title)}`)
  await mkdir(folder, { recursive: true })
  const sheet = [
    "# Upload sheet: Short",
    "",
    `Upload \`short.mp4\` (${Math.round(a.shortSec)} s) as a Short. Copy each field below into YouTube Studio.`,
    "",
    "## Title",
    a.meta.short.title,
    "",
    "## Description",
    "```",
    a.meta.short.description,
    "```",
    "",
    "## Settings",
    "- Audience: No, it's not made for kids. Comments on.",
    "- Cover: pick a frame with the subject clear in the middle third, not the first frame (shorts.md Rule 4).",
    `- Altered or synthetic content: ${a.meta.alteredOrSyntheticDisclosure}`,
    "",
    `QC: ${qc.passed ? "passed" : "FAILED (see qc.json)"}`,
    "",
  ].join("\n")
  await Promise.all([
    ...["short.mp4", ...a.thumbFiles, ...a.coverFiles].map((f) => copyFile(join(a.final, f), join(folder, f))),
    writeFile(join(folder, "youtube.json"), JSON.stringify(a.meta, null, 2), "utf8"),
    writeFile(join(folder, "description.txt"), a.meta.short.description, "utf8"),
    writeFile(join(folder, "script.json"), JSON.stringify(a.doc, null, 2), "utf8"),
    writeFile(join(folder, "qc.json"), JSON.stringify(qc, null, 2), "utf8"),
    writeFile(join(folder, "UPLOAD.md"), sheet, "utf8"),
  ])
  await writeFile(join(a.dir, "finish.json"), JSON.stringify({ folder, qcPassed: qc.passed, finishedAt: new Date().toISOString() }, null, 2), "utf8")
  return { folder, qc, files: ["UPLOAD.md", "short.mp4", ...a.thumbFiles, ...a.coverFiles, "description.txt", "youtube.json", "script.json", "qc.json"] }
}

/** Uploads the finished folder to YouTube as PRIVATE (the user runs this; Claude never does). Resumes if retried. */
export async function uploadEpisode(id: number, onProgress: (p: UploadProgress) => void): Promise<UploadRecord> {
  const done = await readJson<{ folder: string }>(join(studioDir(id), "finish.json"), "finish.json (run: kit finish)")
  const qc = await readJson<QcReport>(join(done.folder, "qc.json"), "qc.json")
  if (!qc.passed) throw new KitError(`QC failed for this episode (see ${join(done.folder, "qc.json")}); fix it and run kit finish again first`)
  // A Short-only episode has no video.mp4: upload just the Short.
  return uploadEpisodeFolder(done.folder, onProgress, existsSync(join(done.folder, "video.mp4")) ? {} : { only: "short" })
}

// ---------------------------------------------------------------------------------------------
// Nightly Shorts (docs/nightly-shorts.md): the night cuts the film to a guide voice and writes timing.json;
// the morning adds the narrator on the laptop and places each sentence where the picture wants it.
// ---------------------------------------------------------------------------------------------

export interface TimedWord { text: string; startSec: number; endSec: number }
export interface Timing { sentences: { text: string; start: number; anchor?: { word: string; at: number } }[] }
export interface Placement { text: string; from: number; to: number; at: number; wanted: number }

/** Sentences from timed words: a sentence ends on a word ending in . ! or ? */
export function sentencesOf(words: TimedWord[]): TimedWord[][] {
  const out: TimedWord[][] = []
  let cur: TimedWord[] = []
  for (const w of words) {
    cur.push(w)
    if (/[.!?]["')\]]*$/.test(w.text)) (out.push(cur), (cur = []))
  }
  if (cur.length) out.push(cur)
  return out
}

/** timing.json from the guide voice: where each sentence starts on the picture. */
export function timingFromWords(words: TimedWord[]): Timing {
  return { sentences: sentencesOf(words).map((s) => ({ text: s.map((w) => w.text).join(" "), start: s[0]!.startSec })) }
}

const letters = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "")

/**
 * Where to put each sentence of the narrator's take on the picture: at its `start`, or so its anchor word lands on
 * `at`; never before the previous sentence has ended plus `gap`. Each piece keeps a little air before and after.
 */
export function placeSentences(words: TimedWord[], timing: Timing, o: { gap?: number; before?: number; after?: number } = {}): Placement[] {
  const gap = o.gap ?? 0.08, before = o.before ?? 0.03, after = o.after ?? 0.12
  const spoken = sentencesOf(words)
  if (spoken.length !== timing.sentences.length) throw new KitError(`the take has ${spoken.length} sentences, timing.json has ${timing.sentences.length}`)
  const out: Placement[] = []
  let prevEnd = 0
  spoken.forEach((s, i) => {
    const t = timing.sentences[i]!
    const from = Math.max(0, s[0]!.startSec - before), to = s.at(-1)!.endSec + after
    let wanted = t.start
    if (t.anchor) {
      const w = s.find((x) => letters(x.text).startsWith(letters(t.anchor!.word)))
      if (!w) throw new KitError(`anchor word "${t.anchor.word}" is not in sentence ${i + 1}`)
      wanted = t.anchor.at - (w.startSec - from)
    }
    const at = Number(Math.max(wanted, i ? prevEnd + gap : 0).toFixed(3))
    out.push({ text: s.map((w) => w.text).join(" "), from: Number(from.toFixed(3)), to: Number(to.toFixed(3)), at, wanted: Number(wanted.toFixed(3)) })
    prevEnd = at + (to - from)
  })
  return out
}

/** `kit timing N`: write film/short/timing.json from audio/voice.json (run after the guide voice). */
export async function writeTiming(id: number): Promise<string> {
  const voice = await readJson<{ shortWords: TimedWord[] }>(join(studioDir(id), "audio", "voice.json"), "audio/voice.json (run kit voice first)")
  const path = join(studioDir(id), "film", "short", "timing.json")
  await mkdir(join(studioDir(id), "film", "short"), { recursive: true })
  await writeFile(path, JSON.stringify(timingFromWords(voice.shortWords), null, 2), "utf8")
  return path
}

/** Same words, ignoring case, spaces and punctuation ("lightbulb" = "light bulb"). */
export function sameWords(a: string, b: string): boolean {
  return letters(a) === letters(b)
}

const VOICESTUDIO = (process.env.VOICESTUDIO_URL ?? "http://127.0.0.1:3900").replace(/\/$/, "")

async function transcribe(path: string): Promise<string> {
  const form = new FormData()
  form.append("file", new Blob([new Uint8Array(await readFile(path))]), basename(path))
  const res = await fetch(`${VOICESTUDIO}/v1/audio/transcriptions`, { method: "POST", body: form, headers: { "X-OmniVoice-Client-Id": "claude-code" } })
  if (!res.ok) throw new KitError(`VoiceStudio could not transcribe ${basename(path)} (HTTP ${res.status})`)
  return ((await res.json()) as { text?: string }).text ?? ""
}

/** The Python that runs an episode's mix.py: the Opuscar library's (numpy, soundfile, scipy), else the system's. */
function mixPython(): string {
  const lib = process.env.LIB ?? join(process.env.USERPROFILE ?? process.env.HOME ?? "", "lemo-opuscar")
  for (const p of [join(lib, ".venv", "Scripts", "python.exe"), join(lib, ".venv", "bin", "python")]) if (existsSync(p)) return p
  return process.platform === "win32" ? "python" : "python3"
}

/** One night folder made ready on the laptop: narrator, placement, mix, mux, checks, finish. */
export async function mergeNarrator(id: number, log: (m: string) => void = () => {}): Promise<{ placements: Placement[]; late: Placement[]; finish: FinishResult }> {
  const dir = studioDir(id), short = join(dir, "film", "short"), out = join(short, "out")
  for (const f of [join(out, "video.mp4"), join(short, "timing.json"), join(short, "mix.py")]) if (!existsSync(f)) throw new KitError(`missing ${f}`)
  const { doc } = await loadEpisodeScript(id)
  const timing = await readJson<Timing>(join(short, "timing.json"), "timing.json")

  log(`episode ${id}: 3 takes from the locked narrator`)
  await mkdir(join(dir, "voice"), { recursive: true })
  await execFileAsync(process.platform === "win32" ? "python" : "python3", [join("scripts", "narrate-short.py"), String(id)], { env: { ...process.env, STUDIO_DIR: studioRoot() }, timeout: 30 * 60_000 })
  // of the takes whose words match the script, the one nearest the channel's pace (150-165 words a minute)
  const words = countWords(doc.shortScript.narration)
  const matching: { path: string; wpm: number }[] = []
  for (const take of ["take-1.wav", "take-2.wav", "take-3.wav"]) {
    const path = join(dir, "voice", take)
    if (!existsSync(path)) continue
    const heard = await transcribe(path)
    const wpm = Math.round(words / ((await mediaDurationSec(path)) / 60))
    log(`  ${take}: ${wpm} wpm, ${sameWords(heard, doc.shortScript.narration) ? "every word matches" : `heard "${heard}"`}`)
    if (sameWords(heard, doc.shortScript.narration)) matching.push({ path, wpm })
  }
  if (!matching.length) throw new KitError(`episode ${id}: no take matched the script word for word; listen to voice/take-*.wav`)
  const pick = matching.sort((a, b) => Math.abs(a.wpm - 157) - Math.abs(b.wpm - 157))[0]!
  log(`  using ${basename(pick.path)}`)
  await copyFile(pick.path, join(dir, "voice", "short.wav"))
  const voice = await buildVoice(id, { kind: "recorded" }, log)

  const placements = placeSentences(voice.manifest.shortWords, timing)
  const late = placements.filter((p) => p.at - p.wanted > 0.15)
  const src = join(dir, "audio", voice.files[1]!)
  const dur = await mediaDurationSec(join(out, "video.mp4"))
  const chains = placements.map((p, i) => `[0:a]atrim=start=${p.from}:end=${p.to},asetpts=PTS-STARTPTS,adelay=${Math.round(p.at * 1000)}:all=1[s${i}]`)
  const track = join(out, "voice_placed.wav"), mix = join(out, "mix_narrator.wav"), mixN = join(out, "mix_narrator_n.wav")
  await execFileAsync(ffmpegBin(), ["-v", "error", "-y", "-i", src, "-filter_complex", `${chains.join(";")};${placements.map((_, i) => `[s${i}]`).join("")}amix=inputs=${placements.length}:normalize=0,apad,atrim=0:${dur}[v]`, "-map", "[v]", "-ac", "1", "-ar", "48000", track])
  await execFileAsync(mixPython(), [join(short, "mix.py"), track, mix], { env: { ...process.env, LEAD: "0" } })
  await normalizeLoudness(mix, mixN)
  await mkdir(join(dir, "final"), { recursive: true })
  const final = join(dir, "final", "short.mp4")
  await execFileAsync(ffmpegBin(), ["-v", "error", "-y", "-i", join(out, "video.mp4"), "-i", mixN, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", final])
  const { filmCheck } = await import("./film-check.js")
  const check = await filmCheck(final, { vertical: true })
  if (check.problems.length) throw new KitError(`episode ${id}: film-check failed: ${check.problems.join("; ")}`)
  return { placements, late, finish: await finishEpisode(id) }
}

/** Measured integrated loudness (LUFS) of an audio file. */
async function loudnessOf(path: string): Promise<number> {
  const { stderr } = await execFileAsync(ffmpegBin(), ["-hide_banner", "-nostats", "-i", path, "-af", "loudnorm=print_format=json", "-f", "null", "-"])
  return Number(/"input_i"\s*:\s*"(-?[\d.]+)"/.exec(stderr)?.[1] ?? NaN)
}

/**
 * -14 LUFS with peaks under -1.5 dBTP. One loudnorm pass undershoots on narration with high peaks (measured -15.1),
 * so: a dynamic pass, then measure, then the remaining gain with a 4x oversampled limiter holding the peaks.
 */
async function normalizeLoudness(src: string, dst: string): Promise<void> {
  const first = `${dst}.pass1.wav`
  await execFileAsync(ffmpegBin(), ["-v", "error", "-y", "-i", src, "-af", "loudnorm=I=-14:TP=-1.5:LRA=7,aresample=48000", first])
  const gain = Math.max(-6, Math.min(6, -14 - (await loudnessOf(first))))
  await execFileAsync(ffmpegBin(), ["-v", "error", "-y", "-i", first, "-af", `volume=${gain.toFixed(2)}dB,aresample=192000,alimiter=limit=0.84:attack=5:release=80:level=disabled,aresample=48000`, dst])
  await rm(first, { force: true })
}

/** The night inbox: Google Drive's synced "YouTube Factory/night" folder (NIGHT_INBOX). */
export function nightInbox(): string {
  return (process.env.NIGHT_INBOX ?? "").trim()
}

/**
 * `kit morning`: import every new night folder as the next studio/episode-N/ (numbers are given here, so the cloud
 * and the laptop never clash), then merge the narrator into each. Folders with NIGHT-STUCK.md are listed, not merged.
 */
export async function morning(log: (m: string) => void = () => {}): Promise<{ ready: number[]; stuck: string[]; failed: string[] }> {
  const inbox = nightInbox()
  if (!inbox || !existsSync(inbox)) throw new KitError("NIGHT_INBOX is not set or not found: set it in .env to the Google Drive folder YouTube Factory/night")
  const registryPath = join(studioRoot(), "night-imports.json")
  const registry: Record<string, number> = existsSync(registryPath) ? JSON.parse(await readFile(registryPath, "utf8")) : {}
  const ready: number[] = [], stuck: string[] = [], failed: string[] = []
  for (const name of (await readdir(inbox)).sort()) {
    const from = join(inbox, name)
    if (registry[name] || !existsSync(join(from, "script.json"))) continue
    if (existsSync(join(from, "NIGHT-STUCK.md"))) { stuck.push(`${name}: ${(await readFile(join(from, "NIGHT-STUCK.md"), "utf8")).split("\n").find((l) => l.trim()) ?? ""}`); continue }
    const ep = await newEpisode()
    await copyDir(from, ep.dir)
    registry[name] = ep.id
    await writeFile(registryPath, JSON.stringify(registry, null, 2), "utf8")
    log(`imported ${name} as episode ${ep.id}`)
    try {
      const r = await mergeNarrator(ep.id, log)
      for (const p of r.late) log(`  late: "${p.text.slice(0, 30)}" lands at ${p.at}s (picture wanted ${p.wanted}s)`)
      log(`  ${r.finish.qc.passed ? "ready" : "QC FAILED"}: ${r.finish.folder}`)
      // the night's originality check reads past episodes from Drive: keep the small text files there
      const hist = join(inbox, "..", "history", basename(r.finish.folder))
      await mkdir(hist, { recursive: true })
      for (const f of ["script.json", "youtube.json"]) if (existsSync(join(r.finish.folder, f))) await copyFile(join(r.finish.folder, f), join(hist, f))
      if (r.finish.qc.passed) ready.push(ep.id)
      else failed.push(`episode ${ep.id}: QC failed`)
    } catch (err) {
      failed.push(`episode ${ep.id} (${name}): ${err instanceof Error ? err.message : String(err)}`)
    }
  }
  return { ready, stuck, failed }
}

async function copyDir(from: string, to: string): Promise<void> {
  await mkdir(to, { recursive: true })
  for (const e of await readdir(from, { withFileTypes: true })) {
    if (e.isDirectory()) await copyDir(join(from, e.name), join(to, e.name))
    else await copyFile(join(from, e.name), join(to, e.name))
  }
}
