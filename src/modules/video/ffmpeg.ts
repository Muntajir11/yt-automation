import { execFile } from "node:child_process"
import { promisify } from "node:util"
import { StageError } from "../../kernel/errors.js"

const execFileAsync = promisify(execFile)

export interface SlideInput {
  imagePath: string
  durationSec: number
}

export interface RenderVideoRequest {
  slides: SlideInput[]
  audioPath: string
  srtPath?: string
  outputPath: string
  workDir: string
  width: number
  height: number
  signal?: AbortSignal
}

export interface RenderThumbnailRequest {
  imagePath: string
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
    const detail = (e.stderr ?? e.message ?? String(err)).slice(-400).trim()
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

/**
 * Local CPU FFmpeg provider. Uses the concat demuxer + scale/pad to target resolution,
 * muxes narration audio, and outputs H.264/AAC MP4 ready for YouTube.
 */
export function createFfmpegProvider(opts: { ffmpegBin?: string; ffprobeBin?: string } = {}): MediaProvider {
  const ffmpeg = opts.ffmpegBin ?? (process.env.FFMPEG_BIN || "ffmpeg")
  const ffprobe = opts.ffprobeBin ?? (process.env.FFPROBE_BIN || "ffprobe")

  return {
    async renderSlideshow(req: RenderVideoRequest): Promise<{ durationSec: number }> {
      if (req.slides.length === 0) throw new StageError("renderSlideshow requires at least one slide", false)

      // Feed each slide as its own looped input and normalize via filter_complex so
      // mixed JPEG/PNG formats and varying resolutions never produce black frames.
      const args: string[] = ["-y"]
      const filters: string[] = []
      const concatInputs: string[] = []

      req.slides.forEach((s, i) => {
        const dur = Math.max(1, s.durationSec).toFixed(2)
        args.push("-loop", "1", "-t", dur, "-i", s.imagePath)
        filters.push(
          `[${i}:v]scale=${req.width}:${req.height}:force_original_aspect_ratio=increase,crop=${req.width}:${req.height},setsar=1,fps=30,format=yuv420p[v${i}]`,
        )
        concatInputs.push(`[v${i}]`)
      })

      const audioIndex = req.slides.length
      args.push("-i", req.audioPath)
      filters.push(`${concatInputs.join("")}concat=n=${req.slides.length}:v=1:a=0[vout]`)

      args.push(
        "-filter_complex",
        filters.join(";"),
        "-map",
        "[vout]",
        "-map",
        `${audioIndex}:a`,
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "22",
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
      const vf = "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720"
      await runBin(ffmpeg, ["-y", "-i", req.imagePath, "-vf", vf, "-q:v", "2", req.outputPath], req.signal)
    },
  }
}
