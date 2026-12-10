import { execFile } from "node:child_process"
import { existsSync } from "node:fs"
import { copyFile, mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { basename, join } from "node:path"
import { promisify } from "node:util"
import { loadEpisodeHistory, mostSimilar, outputRoot } from "./modules/history/index.js"
import { assembleDescription, buildChapters, fitTags, renderUploadSheet, type YouTubeMeta } from "./modules/publish/index.js"
import { runQcChecks, type QcReport } from "./modules/qc/index.js"
import type { ResearchBrief } from "./modules/research/index.js"
import { parseScriptDoc, type ScriptDoc } from "./modules/script/index.js"
import { checkScript, findRecordings, renderVoiceoverSheet, studioDir, studioRoot, voiceoverFileNames } from "./modules/studio/index.js"
import { DEFAULT_EPISODE_SEC, type TopicSpec } from "./modules/topics/index.js"
import { assembleRecordedVoice, buildSrtFromWords, type RecordedFile, type VoiceManifest } from "./modules/voice/index.js"
import { ffmpegBin } from "./modules/voice/audio.js"
import { uploadEpisodeFolder, type UploadProgress, type UploadRecord } from "./modules/youtube/uploader.js"

/**
 * The episode kit: the repetitive steps of making one video, as plain functions on one folder
 * (studio/episode-N/). Claude does the creative work (topic, research, script, film, thumbnails, titles); the kit
 * checks, joins the recorded voice, assembles the upload folder and uploads (private) when the user runs it.
 *
 * studio/episode-N/
 *   script.json        Claude: { title, style, structure, musicMood, targetDurationSec, beats: [{ heading, narration }],
 *                      shortScript: { title, narration, visualCue }, description, sources: [{ title, url }] }
 *   VOICEOVER.md       kit voiceover: one numbered block per file to record
 *   voice/             the user: section-01.wav ... section-NN.wav + short.wav
 *   audio/             kit voice: narration.mp3, short.mp3, narration.srt, short.srt, voice.json (word + section timings)
 *   film/              Claude: the Lemo-Opuscar project(s)
 *   final/             Claude: video.mp4, short.mp4, thumbnail.jpg (+ thumbnail-b.jpg, thumbnail-c.jpg)
 *   youtube.json       Claude: { titles, opening, summary, tags, hashtags, pinnedComment, short: { title, description, hashtags },
 *                      thumbnails?: [{ file, text }], alteredOrSyntheticDisclosure? }
 *   finish.json        kit finish: where the upload folder is
 * output/episode-N-<slug>/  kit finish: everything YouTube needs + UPLOAD.md + qc.json (what `kit upload` sends)
 */

const execFileAsync = promisify(execFile)

export class KitError extends Error {}

/** The script file Claude writes, plus what the kit needs beyond the pipeline's ScriptDoc. */
interface ScriptFile {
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
export async function loadEpisodeScript(id: number): Promise<{ doc: ScriptDoc; topic: TopicSpec; raw: ScriptFile }> {
  const raw = await readJson<ScriptFile & Record<string, unknown>>(join(studioDir(id), "script.json"), "script.json")
  const sources = (raw.sources ?? []).filter((s) => s.title && s.url).map((s) => ({ title: s.title!, url: s.url!, source: "claude" }))
  const topic = {
    title: String(raw.title ?? ""),
    subject: String(raw.title ?? ""),
    angle: "",
    structure: raw.structure ?? "story",
    visualStyle: raw.style ?? "",
    musicMood: raw.musicMood ?? "",
    targetDurationSec: Number(raw.targetDurationSec) || DEFAULT_EPISODE_SEC,
    shortAngle: "",
    whyUnique: "",
    searchQueries: [],
  } as unknown as TopicSpec
  const research = { sources, keyFacts: [] } as unknown as ResearchBrief
  try {
    return { doc: parseScriptDoc(raw, topic, research), topic, raw }
  } catch (err) {
    throw new KitError(`script.json: ${err instanceof Error ? err.message : String(err)}`)
  }
}

/** All script problems (empty = fine): the pipeline's length / stock phrase / repetition / originality rules, plus sources. */
export async function checkEpisode(id: number): Promise<{ doc: ScriptDoc; problems: string[] }> {
  const { doc, topic, raw } = await loadEpisodeScript(id)
  const history = await loadEpisodeHistory(outputRoot({}), `episode-${id}-`)
  const problems = checkScript(doc, topic.targetDurationSec, history)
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

/** Joins the user's recordings, normalizes loudness, times every word and writes studio/episode-N/audio/. */
export async function buildVoice(id: number, log: (m: string) => void = () => {}): Promise<{ dir: string; manifest: VoiceManifest; files: string[] }> {
  const { doc } = await loadEpisodeScript(id)
  const voiceDir = join(studioDir(id), "voice")
  const names = voiceoverFileNames(doc.beats.length)
  const { found, missing } = await findRecordings(voiceDir, [...names.sections, names.short])
  if (missing.length) throw new KitError(`missing recordings in ${voiceDir}: ${missing.map((n) => `${n}.wav`).join(", ")} (see VOICEOVER.md)`)
  const load = async (n: string): Promise<RecordedFile> => ({ file: basename(found.get(n)!), audio: await readFile(found.get(n)!) })
  const workDir = await mkdtemp(join(tmpdir(), "yf-kit-voice-"))
  try {
    const r = await assembleRecordedVoice({ script: doc, sections: await Promise.all(names.sections.map(load)), short: await load(names.short), workDir, log })
    const dir = join(studioDir(id), "audio")
    await mkdir(dir, { recursive: true })
    const ext = (t: string) => (t === "audio/mpeg" ? "mp3" : "wav")
    const files = [`narration.${ext(r.main.contentType)}`, `short.${ext(r.short.contentType)}`, "narration.srt", "short.srt", "voice.json"]
    await writeFile(join(dir, files[0]!), r.main.audio)
    await writeFile(join(dir, files[1]!), r.short.audio)
    await writeFile(join(dir, "narration.srt"), r.srt, "utf8")
    await writeFile(join(dir, "short.srt"), buildSrtFromWords(r.manifest.shortWords, 5), "utf8")
    const sections = doc.beats.map((b, i) => ({ heading: b.heading, narration: b.narration, ...r.manifest.beatTimings![i]! }))
    await writeFile(join(dir, "voice.json"), JSON.stringify({ ...r.manifest, sections }, null, 2), "utf8")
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
  short?: { title?: string; description?: string; hashtags?: string[] }
  thumbnails?: { file?: string; text?: string }[]
}

export function buildYouTubeMeta(draft: YouTubeDraft, doc: ScriptDoc, sources: { title: string; url: string }[], voice: VoiceManifest): YouTubeMeta {
  const titles = (draft.titles ?? []).map((t) => t.trim()).filter(Boolean)
  if (!titles.length) throw new KitError('youtube.json needs "titles" (1-3, the first is used)')
  const tooLong = titles.filter((t) => t.length > 100)
  if (tooLong.length) throw new KitError(`titles must be at most 100 characters: ${tooLong.join(" | ")}`)
  const hashtags = (draft.hashtags ?? []).map((h) => `#${h.replace(/^#+/, "").replace(/[^A-Za-z0-9]/g, "")}`).filter((h) => h.length > 1).slice(0, 3)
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
      "Narrated with the creator's own cloned voice; visuals are animated, not realistic footage. Check YouTube's altered-content rules if a scene could be mistaken for real footage.",
    short: {
      title: (draft.short?.title ?? doc.shortScript.title).slice(0, 100),
      description: draft.short?.description ?? doc.shortScript.narration.split(/(?<=[.!?])\s/)[0] ?? "",
      hashtags: draft.short?.hashtags ?? ["#shorts"],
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
  const { doc, topic, raw } = await loadEpisodeScript(id)
  if (!topic.visualStyle) throw new KitError('script.json needs "style": the Lemo-Opuscar style the film was made in')
  const voice = await readJson<VoiceManifest>(join(dir, "audio", "voice.json"), "audio/voice.json (run: kit voice)")
  const draft = await readJson<YouTubeDraft>(join(dir, "youtube.json"), "youtube.json")
  for (const f of ["video.mp4", "short.mp4", "thumbnail.jpg"]) if (!existsSync(join(final, f))) throw new KitError(`final/${f} is missing`)
  const thumbFiles = ["thumbnail.jpg", "thumbnail-b.jpg", "thumbnail-c.jpg"].filter((f) => existsSync(join(final, f)))

  const sources = (raw.sources ?? []).filter((s) => s.title && s.url).map((s) => ({ title: s.title!, url: s.url! }))
  const meta = buildYouTubeMeta(draft, doc, sources, voice)
  const [videoSec, shortSec] = await Promise.all([mediaDurationSec(join(final, "video.mp4")), mediaDurationSec(join(final, "short.mp4"))])
  const size = async (f: string) => (await stat(join(final, f))).size
  const [videoBytes, shortBytes, thumbBytes] = await Promise.all([size("video.mp4"), size("short.mp4"), size("thumbnail.jpg")])
  const history = await loadEpisodeHistory(outputRoot({}), `episode-${id}-`)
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
    ...["video.mp4", "short.mp4", ...thumbFiles].map((f) => copyFile(join(final, f), join(folder, f))),
    copyFile(join(dir, "audio", "narration.srt"), join(folder, "narration.srt")),
    writeFile(join(folder, "youtube.json"), JSON.stringify(meta, null, 2), "utf8"),
    writeFile(join(folder, "description.txt"), meta.description, "utf8"),
    writeFile(join(folder, "tags.txt"), meta.tags.join(", "), "utf8"),
    writeFile(join(folder, "script.json"), JSON.stringify(doc, null, 2), "utf8"),
    writeFile(join(folder, "qc.json"), JSON.stringify(qc, null, 2), "utf8"),
    writeFile(join(folder, "UPLOAD.md"), renderUploadSheet(meta, { thumbnails: thumbs, shortDurationSec: shortSec, qcPassed: qc.passed }), "utf8"),
  ])
  const files = ["UPLOAD.md", "video.mp4", "short.mp4", ...thumbFiles, "description.txt", "tags.txt", "youtube.json", "narration.srt", "script.json", "qc.json"]
  await writeFile(join(dir, "finish.json"), JSON.stringify({ folder, qcPassed: qc.passed, finishedAt: new Date().toISOString() }, null, 2), "utf8")
  return { folder, qc, files }
}

/** Uploads the finished folder to YouTube as PRIVATE (the user runs this; Claude never does). Resumes if retried. */
export async function uploadEpisode(id: number, onProgress: (p: UploadProgress) => void): Promise<UploadRecord> {
  const done = await readJson<{ folder: string }>(join(studioDir(id), "finish.json"), "finish.json (run: kit finish)")
  const qc = await readJson<QcReport>(join(done.folder, "qc.json"), "qc.json")
  if (!qc.passed) throw new KitError(`QC failed for this episode (see ${join(done.folder, "qc.json")}); fix it and run kit finish again first`)
  return uploadEpisodeFolder(done.folder, onProgress)
}
