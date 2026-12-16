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
 * output/episode-N-<slug>/  kit finish: everything YouTube needs + UPLOAD.md + UPLOAD.txt (all text to paste) + qc.json (what `kit upload` sends)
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
  /** An imagined story told as one (the fable Shorts): it has no facts, so no sources are required. */
  fiction?: boolean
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
  const full = s.toLowerCase().replace(/['\u2019]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
  // whole words only, so a folder name never ends mid-word ("...on-ear"); fits the Library's 100-character name rule
  const cut = full.length <= 80 ? full : full.slice(0, 80).replace(/-[^-]*$/, "")
  return cut || "episode"
}

/** An upload folder's name says what is in it: episode-N-film-..., episode-N-film-and-short-... or episode-N-short-... */
export function uploadFolderName(id: number, kind: "film" | "film-and-short" | "short", title: string): string {
  return `episode-${id}-${kind}-${slugify(title)}`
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
  const short = (file.shortScript ?? {}) as { title?: unknown; narration?: unknown; speaker?: unknown }
  const shortBeat = { heading: String(short.title ?? file.title ?? ""), narration: String(short.narration ?? ""),
    ...(short.speaker ? { speaker: String(short.speaker) } : {}) }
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
  // A written reason (shorts.md Rule 5, the fable format) widens the range: down to about 10 s, up to YouTube's 3-minute
  // Shorts limit at the fable narrator's 3.5 words a second.
  const reason = Boolean(doc.shortScript.lengthReason?.trim())
  const [min, max] = reason ? [25, 630] : [50, 105]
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
  if (!raw.fiction && sourceCount < 2) problems.push(`only ${sourceCount} source(s) in "sources" (need at least 2 real pages the facts came from)`)
  const speakers = [...doc.beats.map((b) => b.speaker), doc.shortScript.speaker]
  for (const s of new Set(speakers.filter((s): s is string => !!s)))
    if (!doc.voices?.[s]) problems.push(`speaker "${s}" has no voice: add it to "voices" in script.json (name -> ElevenLabs voice id)`)
  // No narrator voice yet (every line is a character's): each section and the Short must say who speaks.
  if ((process.env.ELEVENLABS_API_KEY ?? "").trim() && !(process.env.ELEVENLABS_VOICE_ID ?? "").trim()) {
    const silent = doc.beats.filter((b) => !b.speaker).map((b) => `"${b.heading}"`)
    if (silent.length) problems.push(`no narrator voice (ELEVENLABS_VOICE_ID is empty), so every section needs a "speaker": missing in ${silent.join(", ")}`)
    if (!doc.shortScript.speaker) problems.push(`no narrator voice, so "shortScript" needs a "speaker" (a name in "voices")`)
  }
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

/** Everything the user pastes into YouTube Studio, in one plain text file (they upload by hand). */
export function uploadText(m: { titles: string[]; description: string; tags: string[]; hashtags: string[]; pinnedComment: string; thumbnails?: string[] }): string {
  const block = (head: string, body: string) => [`===== ${head} =====`, body.trim() || "(none)", ""]
  return [
    ...block(m.titles.length > 1 ? "TITLES (the first is the main one; the others are for Test & Compare)" : "TITLE", m.titles.join("\n")),
    ...block("DESCRIPTION (paste the whole block)", m.description),
    ...block("TAGS (Show more > Tags: paste this line, then Enter)", m.tags.join(", ")),
    ...block("HASHTAGS (already at the end of the description)", m.hashtags.join(" ")),
    ...block("PINNED COMMENT (post it, then pin it)", m.pinnedComment),
    ...(m.thumbnails?.length ? block("THUMBNAILS (in this folder)", m.thumbnails.join("\n")) : []),
  ].join("\r\n")
}

/** The whole narration as plain text for reading: a "[m:ss] Heading" line where the chapter changes, then its lines. */
export function transcriptText(title: string, lines: { heading: string; narration: string; startSec?: number }[]): string {
  const ts = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`
  const out = [title, ""]
  let last: string | undefined
  for (const l of lines) {
    if (l.heading !== last) {
      if (last !== undefined) out.push("")
      out.push(l.startSec === undefined ? l.heading : `[${ts(l.startSec)}] ${l.heading}`, "")
      last = l.heading
    }
    out.push(l.narration)
  }
  return out.join("\r\n") + "\r\n"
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
    await writeFile(join(studioDir(id), "TRANSCRIPT.txt"), transcriptText(doc.title, sections), "utf8")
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
  for (const f of shortOnly ? ["short.mp4"] : ["video.mp4", "thumbnail.jpg"]) if (!existsSync(join(final, f))) throw new KitError(`final/${f} is missing`)
  // a long episode may go up before its Shorts are made (the user's decision for episode 22): then no Short is checked or copied
  const hasShort = existsSync(join(final, "short.mp4"))
  const thumbFiles = ["thumbnail.jpg", "thumbnail-b.jpg", "thumbnail-c.jpg"].filter((f) => existsSync(join(final, f)))
  // the Short's own vertical cover; the uploader sets it as the Short's thumbnail (not one of the video's thumbnails)
  const coverFiles = existsSync(join(final, "cover.jpg")) ? ["cover.jpg"] : []

  const sources = (raw.sources ?? []).filter((s) => s.title && s.url).map((s) => ({ title: s.title!, url: s.url! }))
  const meta = buildYouTubeMeta(draft, doc, sources, voice)
  const size = async (f: string) => (await stat(join(final, f))).size
  const shortSec = hasShort ? await mediaDurationSec(join(final, "short.mp4")) : 0
  const shortBytes = hasShort ? await size("short.mp4") : 0
  const history = await loadEpisodeHistory(outputRoot({}), `episode-${id}-`)
  if (shortOnly) return finishShort({ id, dir, final, doc, topic, meta, shortSec, shortBytes, thumbFiles, coverFiles, pastSimilarity: mostSimilar(doc.fullNarration, history), fiction: Boolean(raw.fiction) })
  const videoSec = await mediaDurationSec(join(final, "video.mp4"))
  const [videoBytes, thumbBytes] = await Promise.all([size("video.mp4"), size("thumbnail.jpg")])
  const qc = runQcChecks({
    topic,
    script: doc,
    video: { width: 1920, height: 1080, durationSec: videoSec, sceneCount: 0 },
    ...(hasShort ? { short: { title: meta.short.title, width: 1080, height: 1920, durationSec: shortSec }, shortBytes } : {}),
    videoBytes,
    thumbBytes,
    pastSimilarity: mostSimilar(doc.fullNarration, history),
  })

  const folder = join(outputRoot({}), uploadFolderName(id, hasShort ? "film-and-short" : "film", meta.titles[0] || doc.title))
  await mkdir(folder, { recursive: true })
  const thumbs = thumbFiles.map((file, i) => ({ file, text: draft.thumbnails?.find((t) => t.file === file)?.text ?? draft.thumbnails?.[i]?.text ?? "" }))
  await Promise.all([
    ...["video.mp4", ...(hasShort ? ["short.mp4"] : []), ...thumbFiles, ...coverFiles].map((f) => copyFile(join(final, f), join(folder, f))),
    copyFile(join(dir, "audio", "narration.srt"), join(folder, "narration.srt")),
    writeFile(join(folder, "youtube.json"), JSON.stringify(meta, null, 2), "utf8"),
    writeFile(join(folder, "description.txt"), meta.description, "utf8"),
    writeFile(join(folder, "tags.txt"), meta.tags.join(", "), "utf8"),
    writeFile(join(folder, "script.json"), JSON.stringify(doc, null, 2), "utf8"),
    writeFile(join(folder, "qc.json"), JSON.stringify(qc, null, 2), "utf8"),
    writeFile(join(folder, "UPLOAD.md"), renderUploadSheet(meta, { thumbnails: thumbs, shortDurationSec: shortSec, noShort: !hasShort, qcPassed: qc.passed }), "utf8"),
    writeFile(join(folder, "UPLOAD.txt"), uploadText({ ...meta, thumbnails: thumbFiles }), "utf8"),
  ])
  const files = ["UPLOAD.md", "UPLOAD.txt", "video.mp4", ...(hasShort ? ["short.mp4"] : []), ...thumbFiles, ...coverFiles, "description.txt", "tags.txt", "youtube.json", "narration.srt", "script.json", "qc.json"]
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
  fiction: boolean
}): Promise<FinishResult> {
  const report = runQcChecks({
    fiction: a.fiction,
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
  const folder = join(outputRoot({}), uploadFolderName(a.id, "short", a.meta.short.title || a.doc.title))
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
    writeFile(join(folder, "UPLOAD.txt"), uploadText({ titles: [a.meta.short.title], description: a.meta.short.description, tags: a.meta.tags, hashtags: a.meta.short.hashtags, pinnedComment: a.meta.pinnedComment }), "utf8"),
  ])
  await writeFile(join(a.dir, "finish.json"), JSON.stringify({ folder, qcPassed: qc.passed, finishedAt: new Date().toISOString() }, null, 2), "utf8")
  return { folder, qc, files: ["UPLOAD.md", "UPLOAD.txt", "short.mp4", ...a.thumbFiles, ...a.coverFiles, "description.txt", "youtube.json", "script.json", "qc.json"] }
}

/** Uploads the finished folder to YouTube as PRIVATE (the user runs this; Claude never does). Resumes if retried. */
export async function uploadEpisode(id: number, onProgress: (p: UploadProgress) => void): Promise<UploadRecord> {
  const done = await readJson<{ folder: string }>(join(studioDir(id), "finish.json"), "finish.json (run: kit finish)")
  const qc = await readJson<QcReport>(join(done.folder, "qc.json"), "qc.json")
  if (!qc.passed) throw new KitError(`QC failed for this episode (see ${join(done.folder, "qc.json")}); fix it and run kit finish again first`)
  // A Short-only episode has no video.mp4: upload just the Short; a long episode whose Shorts come later has no short.mp4.
  const hasVideo = existsSync(join(done.folder, "video.mp4"))
  const hasShort = existsSync(join(done.folder, "short.mp4"))
  return uploadEpisodeFolder(done.folder, onProgress, !hasVideo ? { only: "short" } : !hasShort ? { only: "video" } : {})
}

// ---------------------------------------------------------------------------------------------
// Storyboard (docs/long-form-pipeline.md 3.4): one still per shot, reviewed by the user before any motion render.
// ---------------------------------------------------------------------------------------------

export interface StoryboardShot { n: number; still: string; line: string; seconds: number; chapter?: string; notes?: string }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)

/** The storyboard page: every shot's still with its number, length, chapter, narration line and notes. */
export function storyboardHtml(title: string, shots: StoryboardShot[]): string {
  const total = shots.reduce((s, x) => s + x.seconds, 0)
  const cards = shots.map((s) => `<article><img src="${esc(s.still)}" alt="Shot ${s.n}" loading="lazy"><div class="meta"><b>Shot ${String(s.n).padStart(2, "0")}</b><span>${s.seconds.toFixed(1)} s${s.chapter ? ` · ${esc(s.chapter)}` : ""}</span></div><p class="line">${esc(s.line)}</p>${s.notes ? `<p class="notes">${esc(s.notes)}</p>` : ""}</article>`).join("\n")
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}: storyboard</title>
<style>
body{margin:0;background:#111;color:#e8e6e1;font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
header{padding:24px 20px 8px;max-width:1200px;margin:0 auto}h1{font-size:22px;margin:0 0 4px}header p{margin:0;color:#a9a6a0}
main{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:20px;padding:20px;max-width:1200px;margin:0 auto}
article{background:#1b1b1b;border-radius:10px;overflow:hidden}img{width:100%;display:block;aspect-ratio:16/9;object-fit:cover;background:#000}
.meta{display:flex;justify-content:space-between;padding:10px 14px 0;color:#a9a6a0}.meta b{color:#e8e6e1}
.line{margin:6px 14px 0}.notes{margin:6px 14px 0;color:#a9a6a0;font-size:13px}article p:last-child{padding-bottom:14px}
</style></head><body>
<header><h1>${esc(title)}</h1><p>${shots.length} shots · ${Math.floor(total / 60)} min ${Math.round(total % 60)} s. Comment on a shot to change it; approve when every scene is right.</p></header>
<main>
${cards}
</main></body></html>
`
}

/** `kit storyboard N`: check film/storyboard/shots.json (every still exists) and write film/storyboard/index.html. */
export async function writeStoryboard(id: number): Promise<{ page: string; shots: number; missing: string[] }> {
  const dir = join(studioDir(id), "film", "storyboard")
  const shots = await readJson<StoryboardShot[]>(join(dir, "shots.json"), "film/storyboard/shots.json (the director's shot list)")
  if (!Array.isArray(shots) || !shots.length) throw new KitError("shots.json must be a non-empty list of { n, still, line, seconds, chapter?, notes? }")
  const missing = shots.filter((s) => !s.still || !existsSync(join(dir, s.still))).map((s) => `shot ${s.n}: ${s.still || "(no still)"}`)
  const { doc } = await loadEpisodeScript(id)
  const page = join(dir, "index.html")
  await writeFile(page, storyboardHtml(doc.title, shots), "utf8")
  return { page, shots: shots.length, missing }
}
