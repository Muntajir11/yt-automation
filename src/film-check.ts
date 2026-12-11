// Automatic checks on a rendered film or pilot: format, still stretches, black frames, loudness, and a contact sheet
// to look at. Used by /make-video (npm run kit -- film-check <video>); the creative review is the film-critic agent.
import { execFile } from "node:child_process"
import { mkdir } from "node:fs/promises"
import { basename, dirname, join } from "node:path"
import { promisify } from "node:util"
import { ffmpegBin } from "./modules/voice/audio.js"

const run = promisify(execFile)
const probeBin = () => ffmpegBin().replace(/ffmpeg(\.exe)?$/i, (_m, exe: string | undefined) => `ffprobe${exe ?? ""}`)

export interface Span { start: number; end: number }
export interface FilmCheck {
  file: string
  durationSec: number
  width: number
  height: number
  fps: number
  videoCodec: string
  audioCodec: string
  freezes: Span[]
  blacks: Span[]
  loudnessLufs: number | null
  truePeakDb: number | null
  sheet: string
  problems: string[]
}

/** freezedetect / blackdetect spans from ffmpeg's log. */
export function parseSpans(log: string, kind: "freeze" | "black"): Span[] {
  const spans: Span[] = []
  if (kind === "black") {
    for (const m of log.matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)/g)) spans.push({ start: Number(m[1]), end: Number(m[2]) })
    return spans
  }
  let start: number | null = null
  for (const line of log.split(/\r?\n/)) {
    const s = line.match(/freeze_start: ([\d.]+)/)
    if (s) start = Number(s[1])
    const e = line.match(/freeze_end: ([\d.]+)/)
    if (e && start !== null) {
      spans.push({ start, end: Number(e[1]) })
      start = null
    }
  }
  if (start !== null) spans.push({ start, end: Number.POSITIVE_INFINITY }) // still until the end of the file
  return spans
}

/** Integrated loudness and true peak from the ebur128 summary at the end of ffmpeg's log. */
export function parseLoudness(log: string): { lufs: number | null; peak: number | null } {
  const summary = log.slice(log.lastIndexOf("Summary:"))
  const i = summary.match(/I:\s+(-?[\d.]+) LUFS/)
  const p = summary.match(/Peak:\s+(-?[\d.]+|-inf) dBFS/)
  return { lufs: i ? Number(i[1]) : null, peak: p && p[1] !== "-inf" ? Number(p[1]) : null }
}

/** The rules a film must pass. A still or black stretch is allowed only in the last `endHoldSec` (the closing hold). */
export function judge(c: Omit<FilmCheck, "problems" | "sheet" | "file">, opts: { vertical?: boolean; endHoldSec?: number } = {}): string[] {
  const problems: string[] = []
  const [w, h] = opts.vertical ? [1080, 1920] : [1920, 1080]
  if (c.width !== w || c.height !== h) problems.push(`size ${c.width}x${c.height}, expected ${w}x${h}`)
  if (Math.abs(c.fps - 30) > 0.5 && Math.abs(c.fps - 24) > 0.5 && Math.abs(c.fps - 60) > 0.5) problems.push(`frame rate ${c.fps}`)
  if (c.videoCodec !== "h264") problems.push(`video codec ${c.videoCodec || "none"}, expected h264`)
  if (c.audioCodec !== "aac") problems.push(`audio codec ${c.audioCodec || "none"}, expected aac`)
  const holdFrom = c.durationSec - (opts.endHoldSec ?? 6)
  for (const f of c.freezes) {
    if (f.start < holdFrom) problems.push(`still picture ${f.start.toFixed(1)}-${Math.min(f.end, c.durationSec).toFixed(1)}s (nothing moves for over 1.5 s)`)
  }
  for (const b of c.blacks) {
    if (b.start > 0.5 && b.end < holdFrom) problems.push(`black frames ${b.start.toFixed(1)}-${b.end.toFixed(1)}s`)
  }
  if (c.loudnessLufs === null) problems.push("no audio loudness measured (silent or no audio track)")
  else if (Math.abs(c.loudnessLufs + 14) > 1) problems.push(`loudness ${c.loudnessLufs} LUFS, expected -14 (±1)`)
  if (c.truePeakDb !== null && c.truePeakDb > -1) problems.push(`true peak ${c.truePeakDb} dBFS, expected -1.5 or lower`)
  return problems
}

export async function filmCheck(file: string, opts: { every?: number; vertical?: boolean; outDir?: string } = {}): Promise<FilmCheck> {
  const { stdout } = await run(probeBin(), ["-v", "error", "-show_entries", "format=duration:stream=codec_type,codec_name,width,height,r_frame_rate", "-of", "json", file])
  const info = JSON.parse(stdout) as { format: { duration: string }; streams: { codec_type: string; codec_name: string; width?: number; height?: number; r_frame_rate?: string }[] }
  const v = info.streams.find((s) => s.codec_type === "video")
  const a = info.streams.find((s) => s.codec_type === "audio")
  const [num = 0, den = 1] = (v?.r_frame_rate ?? "0/1").split("/").map(Number)
  const durationSec = Number(Number(info.format.duration).toFixed(2))

  // One decoding pass for still, black and loudness checks.
  const graph = a ? "[0:v]freezedetect=n=0.002:d=1.5,blackdetect=d=0.4:pix_th=0.06[v];[0:a]ebur128=peak=true[a]" : "[0:v]freezedetect=n=0.002:d=1.5,blackdetect=d=0.4:pix_th=0.06[v]"
  const maps = a ? ["-map", "[v]", "-map", "[a]"] : ["-map", "[v]"]
  const r = await run(ffmpegBin(), ["-hide_banner", "-nostats", "-i", file, "-filter_complex", graph, ...maps, "-f", "null", "-"], { maxBuffer: 256 * 1024 * 1024 }).catch((e: { stderr?: string }) => ({ stderr: e.stderr ?? "" }))
  const log = r.stderr
  const loud = parseLoudness(log)

  const every = opts.every ?? (durationSec > 90 ? 10 : 2)
  const outDir = opts.outDir ?? dirname(file)
  await mkdir(outDir, { recursive: true })
  const sheet = join(outDir, `${basename(file).replace(/\.[^.]+$/, "")}-sheet.jpg`)
  const frames = Math.max(1, Math.ceil(durationSec / every))
  const cols = 6
  await run(ffmpegBin(), ["-y", "-v", "error", "-i", file, "-vf", `fps=1/${every},scale=480:-2,drawtext=text='%{pts\\:hms}':x=8:y=8:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.6,tile=${cols}x${Math.ceil(frames / cols)}`, "-frames:v", "1", "-q:v", "3", sheet])

  const base = {
    durationSec,
    width: v?.width ?? 0,
    height: v?.height ?? 0,
    fps: den ? Number((num / den).toFixed(2)) : 0,
    videoCodec: v?.codec_name ?? "",
    audioCodec: a?.codec_name ?? "",
    freezes: parseSpans(log, "freeze"),
    blacks: parseSpans(log, "black"),
    loudnessLufs: loud.lufs,
    truePeakDb: loud.peak,
  }
  return { file, ...base, sheet, problems: judge(base, { vertical: opts.vertical }) }
}
