import { execFile } from "node:child_process"
import { existsSync } from "node:fs"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { promisify } from "node:util"

const execFileAsync = promisify(execFile)

function ffmpegBin(): string {
  return (process.env.FFMPEG_BIN ?? "").trim() || "ffmpeg"
}

/**
 * Apply broadcast studio voice mastering (highpass, warmth EQ, gentle compression,
 * and YouTube -14 LUFS loudness normalization). Falls back safely if ffmpeg is absent.
 */
export async function masterVoiceAudio(
  raw: Buffer,
  workDir: string,
  tag: string,
  signal?: AbortSignal,
): Promise<{ audio: Buffer; contentType: string; mastered: boolean }> {
  const inPath = join(workDir, `${tag}-raw.audio`)
  const outPath = join(workDir, `${tag}-mastered.mp3`)
  await writeFile(inPath, raw)
  try {
    await execFileAsync(
      ffmpegBin(),
      [
        "-y",
        "-i",
        inPath,
        "-af",
        "highpass=f=75,equalizer=f=180:width_type=o:width=1.5:g=2.5,equalizer=f=3500:width_type=o:width=1.5:g=2,acompressor=threshold=-18dB:ratio=3:attack=10:release=120,loudnorm=I=-14:TP=-1.5:LRA=11",
        "-c:a",
        "libmp3lame",
        "-b:a",
        "192k",
        outPath,
      ],
      { signal, maxBuffer: 10 * 1024 * 1024 },
    )
    return { audio: await readFile(outPath), contentType: "audio/mpeg", mastered: true }
  } catch {
    return { audio: raw, contentType: "audio/mpeg", mastered: false }
  }
}

export interface ProceduralSfxPaths {
  whoosh?: string
  click?: string
  impact?: string
  chime?: string
}

/**
 * Generate 4 clean, copyright-free procedural WAV sound effects via FFmpeg into `destDir`:
 * - whoosh.wav : soft filtered noise sweep for scene transitions
 * - click.wav  : crisp mechanical/digital switch click
 * - impact.wav : deep sub-bass drop for alert/failure beats
 * - chime.wav  : subtle harmonic ping for stat reveals
 */
export async function ensureProceduralSfx(destDir: string, signal?: AbortSignal): Promise<ProceduralSfxPaths> {
  await mkdir(destDir, { recursive: true })
  const bin = ffmpegBin()
  const specs: { key: keyof ProceduralSfxPaths; file: string; filter: string }[] = [
    {
      key: "whoosh",
      file: "whoosh.wav",
      filter: "anoisesrc=d=0.45:c=pink:a=0.35,bandpass=f=420:width_type=h:w=360,afade=t=in:d=0.14,afade=t=out:st=0.18:d=0.27",
    },
    {
      key: "click",
      file: "click.wav",
      filter: "aevalsrc=(0.55*sin(2*PI*1400*t)+0.35*sin(2*PI*2800*t))*exp(-45*t):d=0.12",
    },
    {
      key: "impact",
      file: "impact.wav",
      filter: "aevalsrc=(0.8*sin(2*PI*(95-55*t)*t)+0.25*sin(2*PI*42*t))*exp(-4.2*t):d=0.9",
    },
    {
      key: "chime",
      file: "chime.wav",
      filter: "aevalsrc=(0.35*sin(2*PI*880*t)+0.2*sin(2*PI*1320*t))*exp(-5.5*t):d=0.55",
    },
  ]

  const out: ProceduralSfxPaths = {}
  for (const s of specs) {
    const dest = join(destDir, s.file)
    if (!existsSync(dest)) {
      try {
        await execFileAsync(bin, ["-y", "-f", "lavfi", "-i", s.filter, "-ar", "48000", "-ac", "2", dest], { signal })
      } catch {
        continue
      }
    }
    if (existsSync(dest)) out[s.key] = dest
  }
  return out
}

/**
 * Synthesize a subtle, seamless dark-tech ambient harmonic drone WAV when ./music/ is empty.
 */
export async function ensureAmbientDrone(destDir: string, durationSec = 24, signal?: AbortSignal): Promise<string | undefined> {
  await mkdir(destDir, { recursive: true })
  const dest = join(destDir, "ambient-drone.wav")
  if (existsSync(dest)) return dest
  try {
    const d = Math.max(10, Math.round(durationSec))
    await execFileAsync(
      ffmpegBin(),
      [
        "-y",
        "-f",
        "lavfi",
        "-i",
        `aevalsrc=0.22*sin(2*PI*55*t)+0.11*sin(2*PI*82.41*t)+0.06*sin(2*PI*110*t)*(0.7+0.3*sin(2*PI*0.12*t)):d=${d}`,
        "-ar",
        "48000",
        "-ac",
        "2",
        dest,
      ],
      { signal },
    )
    return dest
  } catch {
    return undefined
  }
}
