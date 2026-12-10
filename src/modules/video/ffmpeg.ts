import { execFile } from "node:child_process"
import { promisify } from "node:util"
import { StageError } from "../../kernel/errors.js"
import type { VfxScene } from "../../remotion/vfx/types.js"
import type { GeneratedScene } from "../animate/index.js"
import type { MotionKind, SceneLayout } from "../storyboard/index.js"
import type { ProceduralSfxPaths, WordTiming } from "../voice/index.js"

const execFileAsync = promisify(execFile)

export interface SlideInput {
  imagePath: string
  videoPath?: string
  durationSec: number
  motion?: MotionKind
  layout?: SceneLayout
  kicker?: string
  headline?: string
  statValue?: string
  statLabel?: string
}

export interface RenderVideoRequest {
  episodeId?: number
  title?: string
  kicker?: string
  statValue?: string
  slides: SlideInput[]
  vfxScenes?: VfxScene[]
  generatedScenes?: GeneratedScene[]
  extraSceneFiles?: Record<string, string>
  modelPaths?: Record<string, string>
  /** `photoKey` -> cached Wikimedia photo on disk. */
  photoPaths?: Record<string, string>
  /** `paper` renders scenes on their own paper background (no dark particles/header/vignette overlay). */
  look?: "paper" | "dark"
  beatTimings?: { id: number; startSec: number; speechEndSec: number; endSec: number }[]
  sfxPaths?: ProceduralSfxPaths
  audioPath: string
  musicPath?: string
  srtPath?: string
  words?: WordTiming[]
  durationSec?: number
  outputPath: string
  workDir: string
  width: number
  height: number
  signal?: AbortSignal
  /** Called as frames render, so the stage can log visible progress. */
  onProgress?: (info: { renderedFrames: number; totalFrames: number; encodedFrames: number }) => void
}

export interface RenderThumbnailRequest {
  title?: string
  kicker?: string
  statValue?: string
  statLabel?: string
  imagePath?: string
  /** Paper-look thumbnail: a scene module (TSX) rendered as a still, with its own asset catalog and pictures. */
  sceneCode?: string
  extraSceneFiles?: Record<string, string>
  photoPaths?: Record<string, string>
  workDir?: string
  outputPath: string
  signal?: AbortSignal
}

export interface MediaProvider {
  renderSlideshow(req: RenderVideoRequest): Promise<{ durationSec: number }>
  renderThumbnail(req: RenderThumbnailRequest): Promise<void>
}

async function runBin(bin: string, args: string[], signal?: AbortSignal): Promise<string> {
  try {
    const { stdout } = await execFileAsync(bin, args, { signal, maxBuffer: 10 * 1024 * 1024 })
    return stdout
  } catch (err) {
    const e = err as NodeJS.ErrnoException & { stderr?: string }
    if (e.code === "ENOENT") {
      throw new StageError(`"${bin}" is not installed or not on PATH`, false, { cause: err })
    }
    const detail = (e.stderr ?? e.message ?? String(err)).slice(-500).trim()
    throw new StageError(`${bin} failed: ${detail}`, true, { cause: err })
  }
}

async function probeDuration(ffprobeBin: string, filePath: string, signal?: AbortSignal): Promise<number> {
  const out = await runBin(
    ffprobeBin,
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", filePath],
    signal,
  )
  const sec = Number(out.trim())
  return Number.isFinite(sec) && sec > 0 ? Number(sec.toFixed(2)) : 0
}

/** Escape a file path for FFmpeg's libass `subtitles` filter (handles Windows drive colons). */
function escapeFilterPath(p: string): string {
  return p.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'")
}

/** Build a smooth Ken Burns zoompan filter for one still image. */
function buildMotionFilter(index: number, width: number, height: number, durationSec: number, motion: MotionKind): string {
  const fps = 30
  const frames = Math.max(fps, Math.round(durationSec * fps))
  // Upscale once to 1.5x so zoompan stays sharp without being overly slow on CPU.
  const preW = Math.round(width * 1.5)
  const preH = Math.round(height * 1.5)
  const size = `${width}x${height}`

  let zp: string
  switch (motion) {
    case "zoom-out":
      zp = `zoompan=z='max(1.0,1.14-0.14*on/${frames})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${size}:fps=${fps}`
      break
    case "pan-left":
      zp = `zoompan=z='1.12':x='(iw-iw/zoom)*(1-on/${frames})':y='ih/2-(ih/zoom/2)':d=${frames}:s=${size}:fps=${fps}`
      break
    case "pan-right":
      zp = `zoompan=z='1.12':x='(iw-iw/zoom)*(on/${frames})':y='ih/2-(ih/zoom/2)':d=${frames}:s=${size}:fps=${fps}`
      break
    case "static":
      zp = `zoompan=z='1.0+0.04*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${size}:fps=${fps}`
      break
    case "zoom-in":
    default:
      zp = `zoompan=z='min(1.14,1.0+0.14*on/${frames})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${size}:fps=${fps}`
      break
  }

  return `[${index}:v]scale=${preW}:${preH}:force_original_aspect_ratio=increase,crop=${preW}:${preH},setsar=1,${zp},format=yuv420p,settb=AVTB,fps=${fps}[v${index}]`
}

/**
 * Local CPU FFmpeg provider.
 * Applies smooth Ken Burns motion per slide, 0.6s crossfades between slides,
 * optional burned-in subtitles, and outputs H.264/AAC MP4 ready for review.
 */
export function createFfmpegProvider(opts: { ffmpegBin?: string; ffprobeBin?: string } = {}): MediaProvider {
  const ffmpeg = opts.ffmpegBin ?? (process.env.FFMPEG_BIN || "ffmpeg")
  const ffprobe = opts.ffprobeBin ?? (process.env.FFPROBE_BIN || "ffprobe")

  return {
    async renderSlideshow(req: RenderVideoRequest): Promise<{ durationSec: number }> {
      if (req.slides.length === 0) throw new StageError("renderSlideshow requires at least one slide", false)

      const fadeSec = req.slides.length > 1 ? 0.6 : 0
      const args: string[] = ["-y"]
      const filters: string[] = []
      const durations: number[] = []

      req.slides.forEach((s, i) => {
        // Add fade overlap to every slide except the last so total length matches audio.
        const isLast = i === req.slides.length - 1
        const dur = Math.max(2, s.durationSec) + (isLast ? 0 : fadeSec)
        durations.push(dur)
        args.push("-i", s.imagePath)
        filters.push(buildMotionFilter(i, req.width, req.height, dur, s.motion ?? "zoom-in"))
      })

      const audioIndex = req.slides.length
      args.push("-i", req.audioPath)

      // Chain xfade transitions between slides.
      let currentLabel = "[v0]"
      let timeline = durations[0]!
      for (let i = 1; i < req.slides.length; i++) {
        const offset = Math.max(0, timeline - fadeSec)
        const nextLabel = i === req.slides.length - 1 ? "[vseq]" : `[vx${i}]`
        filters.push(
          `${currentLabel}[v${i}]xfade=transition=fade:duration=${fadeSec.toFixed(2)}:offset=${offset.toFixed(2)}${nextLabel}`,
        )
        currentLabel = nextLabel
        timeline = offset + durations[i]!
      }
      if (req.slides.length === 1) {
        filters.push(`[v0]copy[vseq]`)
      }

      let finalLabel = "[vseq]"
      if (req.srtPath) {
        const isVertical = req.height > req.width
        const fontSize = isVertical ? 16 : 20
        const marginV = isVertical ? 65 : 34
        const style = `FontName=Arial,FontSize=${fontSize},Bold=1,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BackColour=&H64000000,BorderStyle=1,Outline=2,Shadow=1,Alignment=2,MarginV=${marginV}`
        filters.push(`[vseq]subtitles='${escapeFilterPath(req.srtPath)}':force_style='${style}'[vout]`)
        finalLabel = "[vout]"
      }

      args.push(
        "-filter_complex",
        filters.join(";"),
        "-map",
        finalLabel,
        "-map",
        `${audioIndex}:a`,
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "21",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-shortest",
        "-movflags",
        "+faststart",
        req.outputPath,
      )

      await runBin(ffmpeg, args, req.signal)
      const durationSec = await probeDuration(ffprobe, req.outputPath, req.signal)
      return { durationSec }
    },

    async renderThumbnail(req: RenderThumbnailRequest): Promise<void> {
      if (!req.imagePath) throw new StageError("FFmpeg renderThumbnail requires imagePath (use media:remotion for code thumbnails)", false)
      const vf = "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720"
      await runBin(ffmpeg, ["-y", "-i", req.imagePath, "-vf", vf, "-q:v", "2", req.outputPath], req.signal)
    },
  }
}
