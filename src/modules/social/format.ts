import { execFile } from "node:child_process"
import { existsSync } from "node:fs"
import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { promisify } from "node:util"
import { ffmpegBin } from "../voice/audio.js"
import type { MetaItem } from "./posts.js"

/**
 * Checks a video against each platform's published upload specs (ffprobe) and, when it does not fit, makes a
 * compliant copy with ffmpeg in output/<episode>/platform/<item>.mp4, cached until the source changes.
 * Specs: Instagram IG User Media reference and Facebook Reels publishing guide (Graph API v27, checked 2026-12).
 */

const run = promisify(execFile)

export interface Probe {
  durationSec: number
  sizeBytes: number
  formatName: string
  video?: { codec: string; width: number; height: number; fps: number; pixFmt: string; bitrate: number }
  audio?: { codec: string; sampleRate: number; channels: number }
}

export interface Check {
  id: string
  level: "pass" | "warn" | "fail"
  label: string
  detail: string
  /** A fail that a transcode fixes (as opposed to e.g. a video that is too long). */
  fixable: boolean
}

const probeBin = () => ffmpegBin().replace(/ffmpeg(\.exe)?$/i, (_m, exe: string | undefined) => `ffprobe${exe ?? ""}`)
const cache = new Map<string, Probe>()

function fps(rate: string | undefined): number {
  const [n, d] = String(rate ?? "0/1").split("/").map(Number)
  return d ? Number(((n ?? 0) / d).toFixed(2)) : (n ?? 0)
}

export async function probeMedia(path: string): Promise<Probe> {
  const st = await stat(path)
  const key = `${path}|${st.size}|${st.mtimeMs}`
  const hit = cache.get(key)
  if (hit) return hit
  const { stdout } = await run(probeBin(), ["-v", "error", "-show_format", "-show_streams", "-of", "json", path], { maxBuffer: 4 * 1024 * 1024 })
  const j = JSON.parse(stdout) as {
    format?: { duration?: string; format_name?: string }
    streams?: { codec_type?: string; codec_name?: string; width?: number; height?: number; avg_frame_rate?: string; r_frame_rate?: string; pix_fmt?: string; bit_rate?: string; sample_rate?: string; channels?: number }[]
  }
  const v = j.streams?.find((s) => s.codec_type === "video")
  const a = j.streams?.find((s) => s.codec_type === "audio")
  const probe: Probe = {
    durationSec: Number(Number(j.format?.duration ?? 0).toFixed(2)),
    sizeBytes: st.size,
    formatName: j.format?.format_name ?? "",
    video: v && { codec: v.codec_name ?? "", width: v.width ?? 0, height: v.height ?? 0, fps: fps(v.avg_frame_rate !== "0/0" ? v.avg_frame_rate : v.r_frame_rate), pixFmt: v.pix_fmt ?? "", bitrate: Number(v.bit_rate ?? 0) },
    audio: a && { codec: a.codec_name ?? "", sampleRate: Number(a.sample_rate ?? 0), channels: a.channels ?? 0 },
  }
  cache.set(key, probe)
  return probe
}

const MB = 1024 * 1024

export function checkFormat(item: MetaItem, p: Probe): Check[] {
  const out: Check[] = []
  const add = (id: string, level: Check["level"], label: string, detail: string, fixable = true) => out.push({ id, level, label, detail, fixable })
  const v = p.video
  const a = p.audio
  const reel = item !== "facebook_video"

  add("container", /mp4|mov/.test(p.formatName) ? "pass" : "fail", "Container", p.formatName || "unknown")
  if (!v) {
    add("video", "fail", "Video stream", "no video stream found", false)
    return out
  }
  add("codec", v.codec === "h264" || (reel && v.codec === "hevc") ? "pass" : "fail", "Video codec", v.codec)
  add("pixfmt", v.pixFmt === "yuv420p" ? "pass" : v.pixFmt === "yuvj420p" ? "warn" : "fail", "Colour format", v.pixFmt === "yuvj420p" ? "yuvj420p (full range; usually accepted)" : v.pixFmt)

  const ratio = v.width / Math.max(1, v.height)
  if (reel) {
    const vertical = Math.abs(ratio - 9 / 16) < 0.02
    if (item === "facebook_reel") add("aspect", vertical ? "pass" : "fail", "Aspect ratio", `${v.width}x${v.height}${vertical ? " (9:16)" : "; Facebook Reels must be 9:16"}`)
    else add("aspect", vertical ? "pass" : "warn", "Aspect ratio", `${v.width}x${v.height}${vertical ? " (9:16)" : "; 9:16 looks best on Reels"}`)
    if (item === "facebook_reel") add("size", v.width >= 540 && v.height >= 960 ? "pass" : "fail", "Resolution", `${v.width}x${v.height} (minimum 540x960)`)
    else add("size", v.width <= 1920 ? "pass" : "fail", "Resolution", `${v.width}x${v.height} (width up to 1920)`)
    const [lo, hi] = item === "facebook_reel" ? [24, 60] : [23, 60]
    add("fps", v.fps >= lo && v.fps <= hi ? "pass" : "fail", "Frame rate", `${v.fps} fps (${lo}-${hi})`)
  } else {
    add("aspect", Math.abs(ratio - 16 / 9) < 0.02 ? "pass" : "warn", "Aspect ratio", `${v.width}x${v.height}`)
    add("fps", v.fps <= 60 ? "pass" : "fail", "Frame rate", `${v.fps} fps`)
  }

  if (!a) add("audio", "warn", "Audio", "no audio track", false)
  else {
    add("acodec", a.codec === "aac" ? "pass" : "fail", "Audio codec", a.codec)
    add("arate", a.sampleRate <= 48000 && a.sampleRate >= 32000 ? "pass" : "fail", "Audio sample rate", `${a.sampleRate} Hz`)
    add("achannels", a.channels >= 1 && a.channels <= 2 ? "pass" : "fail", "Audio channels", String(a.channels))
  }

  const d = p.durationSec
  if (item === "instagram_reel") add("duration", d >= 3 && d <= 900 ? "pass" : "fail", "Length", `${d}s (3s to 15 min)`, false)
  else if (item === "facebook_reel") add("duration", d >= 3 && d <= 90 ? "pass" : "fail", "Length", d > 90 ? `${d}s: too long for a Facebook Reel (3-90s); post it as a Facebook video` : `${d}s (3-90s)`, false)
  else add("duration", d >= 1 ? "pass" : "fail", "Length", `${d}s`, false)

  if (item === "instagram_reel") {
    add("filesize", p.sizeBytes <= 300 * MB ? "pass" : "fail", "File size", `${(p.sizeBytes / MB).toFixed(1)} MB (up to 300 MB)`)
    if (v.bitrate > 25_000_000) add("bitrate", "fail", "Video bitrate", `${Math.round(v.bitrate / 1e6)} Mbps (up to 25)`)
  } else {
    add("filesize", p.sizeBytes <= 1024 * MB ? "pass" : "warn", "File size", `${(p.sizeBytes / MB).toFixed(1)} MB`)
  }
  return out
}

/** "blocked" = something a transcode cannot fix (e.g. too long). */
export function decide(checks: Check[]): "none" | "transcode" | "blocked" {
  if (checks.some((c) => c.level === "fail" && !c.fixable)) return "blocked"
  return checks.some((c) => c.level === "fail") ? "transcode" : "none"
}

const SPEC_VERSION = 1
export const sourceName = (item: MetaItem) => (item === "facebook_video" ? "video.mp4" : "short.mp4")

/** Returns a file that meets the item's specs: the original, or a cached converted copy. */
export async function ensureCompliant(folder: string, item: MetaItem, onProgress: (message: string) => void = () => undefined, force = false): Promise<{ path: string; file: string; converted: boolean }> {
  const src = join(folder, sourceName(item))
  if (!existsSync(src)) throw new Error(`${sourceName(item)} is missing from the episode folder`)
  const checks = checkFormat(item, await probeMedia(src))
  const verdict = decide(checks)
  if (verdict === "blocked") throw new Error(checks.filter((c) => c.level === "fail" && !c.fixable).map((c) => `${c.label}: ${c.detail}`).join("; "))
  if (verdict === "none" && !force) return { path: src, file: sourceName(item), converted: false }

  const dir = join(folder, "platform")
  const out = join(dir, `${item}.mp4`)
  const sidecar = join(dir, `${item}.json`)
  const st = await stat(src)
  const want = { srcSize: st.size, srcMtimeMs: st.mtimeMs, specVersion: SPEC_VERSION }
  if (existsSync(out) && existsSync(sidecar)) {
    try {
      const have = JSON.parse(await readFile(sidecar, "utf8")) as typeof want
      if (have.srcSize === want.srcSize && have.srcMtimeMs === want.srcMtimeMs && have.specVersion === SPEC_VERSION) return { path: out, file: `platform/${item}.mp4`, converted: true }
    } catch {
      /* remake */
    }
  }
  await mkdir(dir, { recursive: true })
  onProgress("Converting the video to the platform's format")
  const p = await probeMedia(src)
  const vf =
    item === "facebook_video"
      ? "format=yuv420p"
      : "scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p"
  const fpsArgs = p.video && (p.video.fps < 24 || p.video.fps > 60) ? ["-r", "30"] : []
  const part = `${out}.part.mp4`
  await run(ffmpegBin(), ["-y", "-v", "error", "-i", src, "-vf", vf, ...fpsArgs, "-c:v", "libx264", "-profile:v", "high", "-crf", "20", "-maxrate", "8M", "-bufsize", "16M", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-movflags", "+faststart", part], { maxBuffer: 16 * 1024 * 1024 })
  await rm(out, { force: true })
  await rename(part, out)
  await writeFile(sidecar, JSON.stringify(want), "utf8")
  const after = decide(checkFormat(item, await probeMedia(out)))
  if (after !== "none") throw new Error("the converted copy still does not meet the platform's specs")
  return { path: out, file: `platform/${item}.mp4`, converted: true }
}
