import { execFile } from "node:child_process"
import { existsSync } from "node:fs"
import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises"
import { join, resolve } from "node:path"
import { promisify } from "node:util"

const execFileAsync = promisify(execFile)

export function ffmpegBin(): string {
  return (process.env.FFMPEG_BIN ?? "").trim() || "ffmpeg"
}

/**
 * Apply broadcast studio voice mastering (highpass, warmth EQ, presence lift, gentle compression,
 * and YouTube -14 LUFS loudness normalization). Falls back safely if ffmpeg is absent. `loudnessOnly` keeps just the
 * rumble filter and the loudness normalization, for narration that was recorded and processed elsewhere.
 */
export async function masterVoiceAudio(
  raw: Buffer,
  workDir: string,
  tag: string,
  signal?: AbortSignal,
  opts: { loudnessOnly?: boolean } = {},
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
        // A recorded voice is already shaped by its studio: only remove rumble and match YouTube loudness.
        opts.loudnessOnly
          ? "highpass=f=60,loudnorm=I=-14:TP=-1.5:LRA=11"
          : "highpass=f=75,equalizer=f=165:width_type=o:width=1.4:g=2.4,equalizer=f=3400:width_type=o:width=1.5:g=1.8,acompressor=threshold=-18dB:ratio=2.8:attack=12:release=140,loudnorm=I=-14:TP=-1.5:LRA=11",
        "-c:a",
        "libmp3lame",
        "-b:a",
        "192k",
        outPath,
      ],
      { signal, maxBuffer: 15 * 1024 * 1024 },
    )
    return { audio: await readFile(outPath), contentType: "audio/mpeg", mastered: true }
  } catch {
    return { audio: raw, contentType: "audio/mpeg", mastered: false }
  }
}

/** The pauses in a narration ([start, end] in seconds; at least 0.2 s under -35 dB), or [] when ffmpeg is missing. */
export async function detectPauses(audio: Buffer, workDir: string, tag: string, signal?: AbortSignal): Promise<[number, number][]> {
  const inPath = join(workDir, `${tag}-pauses.audio`)
  await writeFile(inPath, audio)
  try {
    const { stderr } = await execFileAsync(ffmpegBin(), ["-hide_banner", "-nostats", "-i", inPath, "-af", "silencedetect=n=-35dB:d=0.2", "-f", "null", "-"], { signal, maxBuffer: 15 * 1024 * 1024 })
    return [...stderr.matchAll(/silence_start: (-?[\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)].map((m) => [Math.max(0, Number(m[1])), Number(m[2])])
  } catch {
    return []
  }
}

/**
 * Concatenate non-WAV (e.g. MP3 from Edge TTS) per-beat audio buffers with exact `pauseSec` silent gaps via FFmpeg.
 */
export async function stitchAudioBeatsWithFfmpeg(
  beats: Buffer[],
  pauseSec: number,
  workDir: string,
  signal?: AbortSignal,
): Promise<{ audio: Buffer; beatDurationsSec: number[] } | null> {
  if (beats.length === 0) return null
  const dir = join(workDir, "beat-stitch")
  await mkdir(dir, { recursive: true })
  const bin = ffmpegBin()
  const wavPaths: string[] = []
  const durations: number[] = []

  try {
    for (let i = 0; i < beats.length; i++) {
      const inP = join(dir, `b-${i}.in`)
      const outP = join(dir, `b-${i}.wav`)
      await writeFile(inP, beats[i]!)
      await execFileAsync(bin, ["-y", "-i", inP, "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", outP], { signal })
      const wavBuf = await readFile(outP)
      // 24000 Hz * 2 bytes/sample = 48000 bytes/sec after 44-byte RIFF header
      durations.push(Math.max(0.4, (wavBuf.length - 44) / 48000))
      wavPaths.push(outP)
    }

    const gapPath = join(dir, "gap.wav")
    await execFileAsync(
      bin,
      ["-y", "-f", "lavfi", "-i", `anullsrc=r=24000:cl=mono:d=${pauseSec.toFixed(3)}`, "-c:a", "pcm_s16le", gapPath],
      { signal },
    )

    const listLines: string[] = []
    wavPaths.forEach((p, idx) => {
      listLines.push(`file '${p.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`)
      if (idx < wavPaths.length - 1) {
        listLines.push(`file '${gapPath.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`)
      }
    })
    const listFile = join(dir, "concat.txt")
    const stitchedPath = join(dir, "stitched.wav")
    await writeFile(listFile, listLines.join("\n"), "utf8")
    await execFileAsync(bin, ["-y", "-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", stitchedPath], { signal })
    return { audio: await readFile(stitchedPath), beatDurationsSec: durations }
  } catch {
    return null
  }
}

export interface ProceduralSfxPaths {
  whoosh?: string
  click?: string
  impact?: string
  chime?: string
  riser?: string
  mapPing?: string
}

/**
 * Generate 6 clean, broadcast-grade procedural spatial foley WAVs via FFmpeg into `destDir`:
 * - whoosh.wav  : soft filtered air sweep for scene transitions
 * - click.wav   : crisp mechanical telemetry tick for data callouts
 * - impact.wav  : deep sub-bass drop for dramatic turns / failures
 * - chime.wav   : warm harmonic ping for key metric reveals
 * - riser.wav   : 1.3s subtle tension swell into chapter dividers
 * - map-ping.wav: sonar/coordinate lock tone for 3D MapLibre flyovers
 */
export async function ensureProceduralSfx(destDir: string, signal?: AbortSignal): Promise<ProceduralSfxPaths> {
  await mkdir(destDir, { recursive: true })
  const bin = ffmpegBin()
  const specs: { key: keyof ProceduralSfxPaths; file: string; filter: string }[] = [
    {
      key: "whoosh",
      file: "whoosh.wav",
      filter: "anoisesrc=d=0.42:c=pink:a=0.28,bandpass=f=380:width_type=h:w=320,afade=t=in:d=0.14,afade=t=out:st=0.17:d=0.25",
    },
    {
      key: "click",
      file: "click.wav",
      filter: "aevalsrc=(0.45*sin(2*PI*1350*t)+0.28*sin(2*PI*2700*t))*exp(-52*t):d=0.09",
    },
    {
      key: "impact",
      file: "impact.wav",
      filter: "aevalsrc=(0.78*sin(2*PI*(92-54*t)*t)+0.28*sin(2*PI*40*t))*exp(-3.8*t):d=1.05",
    },
    {
      key: "chime",
      file: "chime.wav",
      filter: "aevalsrc=(0.30*sin(2*PI*660*t)+0.18*sin(2*PI*990*t))*exp(-4.8*t):d=0.65",
    },
    {
      key: "riser",
      file: "riser.wav",
      filter: "anoisesrc=d=1.25:c=pink:a=0.24,bandpass=f=620:width_type=h:w=480,afade=t=in:d=1.05:curve=exp,afade=t=out:st=1.08:d=0.17",
    },
    {
      key: "mapPing",
      file: "map-ping.wav",
      filter: "aevalsrc=(0.32*sin(2*PI*1046.5*t)+0.14*sin(2*PI*1567.98*t))*exp(-6.2*t):d=0.55",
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

interface ArchiveSearchResponse {
  response?: {
    docs?: { identifier?: string; title?: string }[]
  }
}

interface ArchiveMetadataResponse {
  files?: {
    name?: string
    format?: string
    size?: string | number
    length?: string | number
  }[]
}

/**
 * Fetch and cache real CC0 / Public Domain dark-ambient & documentary instrumental music
 * from the Internet Archive open CC0 audio catalog into `./music/cc0-cache/`.
 * Never blocks or fails a render if offline — falls back gracefully.
 */
export async function fetchCc0AmbientTrack(
  episodeId: number,
  cacheDir: string,
  signal?: AbortSignal,
): Promise<string | null> {
  await mkdir(cacheDir, { recursive: true })
  const existing = (await readdir(cacheDir).catch(() => []))
    .filter((f) => /\.(mp3|wav|m4a)$/i.test(f))
    .sort()

  // Keep up to 6 diverse CC0 ambient tracks cached locally so episodes rotate cleanly without waiting on downloads.
  if (existing.length >= 4) {
    return join(cacheDir, existing[(episodeId - 1) % existing.length]!)
  }

  const timeoutSig = AbortSignal.timeout(22_000)
  const combinedSignal = signal ? AbortSignal.any([signal, timeoutSig]) : timeoutSig

  try {
    const searchUrl = new URL("https://archive.org/advancedsearch.php")
    searchUrl.searchParams.set(
      "q",
      'mediatype:(audio) AND (licenseurl:*zero* OR licenseurl:*publicdomain*) AND (ambient OR drone OR dark OR electronic OR instrumental) AND NOT (podcast OR sermon OR speech OR vocal OR audiobook)',
    )
    searchUrl.searchParams.append("fl[]", "identifier")
    searchUrl.searchParams.append("fl[]", "title")
    searchUrl.searchParams.set("sort[]", "downloads desc")
    searchUrl.searchParams.set("rows", "15")
    searchUrl.searchParams.set("page", "1")
    searchUrl.searchParams.set("output", "json")

    const res = await fetch(searchUrl, {
      headers: { "user-agent": "YouTubeFactory/1.0 (+https://github.com/Muntajir11/yt-automation)" },
      signal: combinedSignal,
    })
    if (!res.ok) return existing.length > 0 ? join(cacheDir, existing[(episodeId - 1) % existing.length]!) : null
    const data = (await res.json()) as ArchiveSearchResponse
    const docs = data.response?.docs ?? []
    if (docs.length === 0) return existing.length > 0 ? join(cacheDir, existing[(episodeId - 1) % existing.length]!) : null

    // Pick candidate deterministically offset by episodeId so successive runs build a varied cache.
    for (let offset = 0; offset < Math.min(5, docs.length); offset++) {
      const doc = docs[(episodeId - 1 + offset) % docs.length]
      const id = doc?.identifier?.trim()
      if (!id) continue
      const safeId = id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40)
      const existingMatch = existing.find((f) => f.startsWith(`cc0-${safeId}`))
      if (existingMatch) return join(cacheDir, existingMatch)

      const metaRes = await fetch(`https://archive.org/metadata/${encodeURIComponent(id)}`, { signal: combinedSignal })
      if (!metaRes.ok) continue
      const meta = (await metaRes.json()) as ArchiveMetadataResponse
      const candidate = (meta.files ?? []).find((f) => {
        const name = f.name ?? ""
        if (!/\.mp3$/i.test(name)) return false
        const size = Number(f.size ?? 0)
        const len = Number(f.length ?? 0)
        const sizeOk = !size || (size >= 350_000 && size <= 18_000_000)
        const lenOk = !len || (len >= 40 && len <= 600)
        return sizeOk && lenOk
      })
      if (!candidate?.name) continue

      const dlUrl = `https://archive.org/download/${encodeURIComponent(id)}/${ candidate.name.split("/").map(encodeURIComponent).join("/") }`
      const audioRes = await fetch(dlUrl, { signal: combinedSignal })
      if (!audioRes.ok) continue
      const buf = Buffer.from(await audioRes.arrayBuffer())
      if (buf.length < 100_000) continue

      const outName = `cc0-${safeId}.mp3`
      const outPath = join(cacheDir, outName)
      await writeFile(outPath, buf)
      return outPath
    }
  } catch {
    // Offline or timed out — use cached track if available
  }

  return existing.length > 0 ? join(cacheDir, existing[(episodeId - 1) % existing.length]!) : null
}

/**
 * Resolve background documentary score:
 * 1. User-curated tracks in `./music/` (top priority; only files directly in that folder)
 * 2. Evolving ambient score synthesized via FFmpeg (always safe)
 *
 * Online Archive.org "public domain" downloads are OFF by default: their licence tags are unreliable. In practice
 * they returned a radio-commercials recording (a second voice talking under the narration) and a famous film
 * theme (a Content ID claim waiting to happen). Set MUSIC_ONLINE=on only if you will check every track by ear.
 */
export async function resolveDocumentaryMusicTrack(
  episodeId: number,
  destDir: string,
  opts: { allowNetwork?: boolean; signal?: AbortSignal } = {},
): Promise<string | undefined> {
  await mkdir(destDir, { recursive: true })
  const musicRoot = resolve((process.env.MUSIC_DIR ?? "").trim() || "./music")
  if (existsSync(musicRoot)) {
    const userFiles = (await readdir(musicRoot).catch(() => []))
      .filter((f) => /\.(mp3|wav|m4a)$/i.test(f))
      .sort()
    if (userFiles.length > 0) {
      const chosen = userFiles[(episodeId - 1) % userFiles.length]!
      const dest = join(destDir, chosen)
      await copyFile(join(musicRoot, chosen), dest)
      return dest
    }
  }

  if (opts.allowNetwork !== false && (process.env.MUSIC_ONLINE ?? "").trim().toLowerCase() === "on") {
    const cacheDir = join(musicRoot, "cc0-cache")
    const cc0Path = await fetchCc0AmbientTrack(episodeId, cacheDir, opts.signal)
    if (cc0Path && existsSync(cc0Path)) {
      const dest = join(destDir, `score-${episodeId}.mp3`)
      await copyFile(cc0Path, dest)
      return dest
    }
  }

  return ensureAmbientDrone(destDir, 36, opts.signal)
}

/**
 * Offline fallback: evolving dark documentary harmonic pulse + atmospheric pad WAV.
 */
export async function ensureAmbientDrone(destDir: string, durationSec = 36, signal?: AbortSignal): Promise<string | undefined> {
  await mkdir(destDir, { recursive: true })
  const dest = join(destDir, "ambient-drone.wav")
  if (existsSync(dest)) return dest
  try {
    const d = Math.max(12, Math.round(durationSec))
    const expr = [
      "0.20*sin(2*PI*55*t)*(0.75+0.25*sin(2*PI*0.08*t))",
      "0.11*sin(2*PI*82.41*t)*(0.7+0.3*sin(2*PI*0.05*t+1.1))",
      "0.07*sin(2*PI*110*t)*(0.6+0.4*sin(2*PI*0.11*t))",
      "0.04*sin(2*PI*164.81*t)*exp(-2.2*mod(t,2.0))",
    ].join("+")
    await execFileAsync(
      ffmpegBin(),
      [
        "-y",
        "-f",
        "lavfi",
        "-i",
        `aevalsrc=${expr}:d=${d},lowpass=f=900,afade=t=in:d=1.5,afade=t=out:st=${d - 1.8}:d=1.8`,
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
