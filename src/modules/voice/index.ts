import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts"
import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import type { ScriptDoc } from "../script/index.js"
import { masterVoiceAudio } from "./audio.js"

export { ensureAmbientDrone, ensureProceduralSfx, masterVoiceAudio, type ProceduralSfxPaths } from "./audio.js"

export interface TtsRequest {
  text: string
  voice?: string
  speed?: number
  signal?: AbortSignal
}

export interface WordTiming {
  text: string
  startSec: number
  endSec: number
}

export interface TtsResult {
  audio: Buffer
  contentType: string
  durationSec: number
  words?: WordTiming[]
}

export interface TtsProvider {
  synthesize(req: TtsRequest): Promise<TtsResult>
}

interface ParsedWav {
  fmtChunk: Buffer
  data: Buffer
  byteRate: number
}

/** Extract fmt + data chunks from a RIFF PCM WAV buffer. */
function parseWav(buf: Buffer): ParsedWav | null {
  if (buf.length < 44 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") {
    return null
  }
  let fmtChunk: Buffer | null = null
  let data: Buffer | null = null
  let byteRate = 0
  let offset = 12
  while (offset + 8 <= buf.length) {
    const id = buf.toString("ascii", offset, offset + 4)
    const size = buf.readUInt32LE(offset + 4)
    const end = Math.min(buf.length, offset + 8 + size)
    if (id === "fmt ") {
      fmtChunk = buf.subarray(offset, end)
      if (offset + 20 <= buf.length) byteRate = buf.readUInt32LE(offset + 16)
    } else if (id === "data") {
      data = buf.subarray(offset + 8, end)
    }
    offset += 8 + size + (size % 2)
  }
  if (!fmtChunk || !data || !byteRate) return null
  return { fmtChunk, data, byteRate }
}

/** Parse PCM WAV duration from its RIFF header; returns null if not a standard WAV. */
export function wavDurationSec(buf: Buffer): number | null {
  const parsed = parseWav(buf)
  return parsed ? parsed.data.length / parsed.byteRate : null
}

/** Concatenate multiple identically formatted PCM WAV buffers into one valid WAV. */
export function concatWavBuffers(buffers: Buffer[]): Buffer {
  if (buffers.length === 0) throw new Error("cannot concatenate zero WAV buffers")
  if (buffers.length === 1) return buffers[0]!
  const parsed = buffers.map((b) => {
    const p = parseWav(b)
    if (!p) throw new Error("invalid WAV chunk during concatenation")
    return p
  })
  const first = parsed[0]!
  const combinedData = Buffer.concat(parsed.map((p) => p.data))
  const dataHeader = Buffer.alloc(8)
  dataHeader.write("data", 0, "ascii")
  dataHeader.writeUInt32LE(combinedData.length, 4)

  const bodyLen = 4 + first.fmtChunk.length + dataHeader.length + combinedData.length
  const riffHeader = Buffer.alloc(12)
  riffHeader.write("RIFF", 0, "ascii")
  riffHeader.writeUInt32LE(bodyLen, 4)
  riffHeader.write("WAVE", 8, "ascii")

  return Buffer.concat([riffHeader, first.fmtChunk, dataHeader, combinedData])
}

/** Split narration into natural sentence/clause chunks <= maxLen chars (Groq Orpheus limit is 200). */
export function chunkTextForTts(text: string, maxLen = 180): string[] {
  const clean = text.replace(/\s+/g, " ").trim()
  if (!clean) return []
  const sentences = clean.split(/(?<=[.!?])\s+/)
  const chunks: string[] = []
  let current = ""

  const pushCurrent = () => {
    if (current.trim()) chunks.push(current.trim())
    current = ""
  }

  for (const s of sentences) {
    if (s.length <= maxLen) {
      if ((current ? `${current} ${s}` : s).length <= maxLen) {
        current = current ? `${current} ${s}` : s
      } else {
        pushCurrent()
        current = s
      }
      continue
    }
    // Split an oversized sentence on word boundaries.
    pushCurrent()
    for (const word of s.split(" ")) {
      if ((current ? `${current} ${word}` : word).length <= maxLen) {
        current = current ? `${current} ${word}` : word
      } else {
        pushCurrent()
        current = word.slice(0, maxLen)
      }
    }
    pushCurrent()
  }
  pushCurrent()
  return chunks
}

/** Sleep for ms while respecting an AbortSignal. */
function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason ?? new Error("aborted"))
    const t = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      clearTimeout(t)
      reject(signal?.reason ?? new Error("aborted"))
    }
    signal?.addEventListener("abort", onAbort, { once: true })
  })
}

/**
 * Free TTS via Groq's Orpheus model (`canopylabs/orpheus-v1-english`).
 * Uses your existing GROQ_API_KEY, chunks long scripts under the 200-char limit,
 * and smoothly waits on HTTP 429 (free tier is 10 RPM) instead of failing the stage.
 */
export function createGroqOrpheusProvider(
  opts: { apiKey?: () => string; defaultVoice?: string; fetchImpl?: typeof fetch } = {},
): TtsProvider {
  const getKey = opts.apiKey ?? (() => (process.env.GROQ_API_KEY ?? "").trim())
  const fetchImpl = opts.fetchImpl ?? fetch

  return {
    async synthesize(req: TtsRequest): Promise<TtsResult> {
      const apiKey = getKey()
      if (!apiKey) throw new StageError("GROQ_API_KEY is not set", false)

      const voice = req.voice ?? opts.defaultVoice ?? ((process.env.GROQ_TTS_VOICE ?? "").trim() || "autumn")
      const chunks = chunkTextForTts(req.text, 195)
      if (chunks.length === 0) throw new StageError("TTS input text is empty", false)

      const wavParts: Buffer[] = []
      for (const chunk of chunks) {
        let buf: Buffer | null = null
        for (let tries = 0; tries < 5; tries++) {
          const res = await fetchImpl("https://api.groq.com/openai/v1/audio/speech", {
            method: "POST",
            headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
            body: JSON.stringify({
              model: "canopylabs/orpheus-v1-english",
              voice,
              input: chunk,
              response_format: "wav",
            }),
            signal: req.signal,
          })
          if (res.ok) {
            buf = Buffer.from(await res.arrayBuffer())
            break
          }
          const msg = (await res.text()).slice(0, 300) || res.statusText
          if (res.status === 429 && tries < 4) {
            const headerSec = Number(res.headers.get("retry-after"))
            const msgMatch = msg.match(/try again in (\d+(?:\.\d+)?)s/i)
            const waitSec = Number.isFinite(headerSec) && headerSec > 0 ? headerSec : msgMatch ? Number(msgMatch[1]) : 7
            if (waitSec > 30) {
              throw new StageError(`Groq Orpheus rate limit cooldown too long (${waitSec}s): ${msg}`, true)
            }
            await sleep(Math.ceil((waitSec + 1) * 1000), req.signal)
            continue
          }
          const retryable = res.status === 429 || res.status >= 500
          throw new StageError(`Groq Orpheus HTTP ${res.status}: ${msg}`, retryable)
        }
        if (!buf) throw new StageError("Groq Orpheus failed after rate-limit retries", true)
        wavParts.push(buf)
      }

      const audio = concatWavBuffers(wavParts)
      const est = Math.max(1, Math.round((req.text.trim().split(/\s+/).length || 1) / 2.5))
      const durationSec = wavDurationSec(audio) ?? est
      return { audio, contentType: "audio/wav", durationSec }
    },
  }
}

/**
 * Kokoro TTS provider (OpenAI-compatible /v1/audio/speech endpoint, e.g. Kokoro-FastAPI on CPU).
 */
export function createKokoroProvider(opts: { baseUrl?: () => string; defaultVoice?: string; fetchImpl?: typeof fetch } = {}): TtsProvider {
  const getUrl = opts.baseUrl ?? (() => (process.env.KOKORO_URL ?? "http://127.0.0.1:8880").trim().replace(/\/+$/, ""))
  const fetchImpl = opts.fetchImpl ?? fetch

  return {
    async synthesize(req: TtsRequest): Promise<TtsResult> {
      const voice = req.voice ?? opts.defaultVoice ?? ((process.env.KOKORO_VOICE ?? "").trim() || "af_heart")
      const res = await fetchImpl(`${getUrl()}/v1/audio/speech`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model: "kokoro",
          input: req.text,
          voice,
          response_format: "wav",
          speed: req.speed ?? 1.0,
        }),
        signal: req.signal,
      })

      if (!res.ok) {
        const msg = (await res.text()).slice(0, 200) || res.statusText
        throw new StageError(`Kokoro HTTP ${res.status}: ${msg}`, res.status === 429 || res.status >= 500)
      }

      const audio = Buffer.from(await res.arrayBuffer())
      if (audio.length < 44) throw new StageError("Kokoro returned empty audio", true)
      const est = Math.max(1, Math.round((req.text.trim().split(/\s+/).length || 1) / 2.5))
      const durationSec = wavDurationSec(audio) ?? est
      return { audio, contentType: "audio/wav", durationSec }
    },
  }
}

function fmtSrtTime(sec: number): string {
  const ms = Math.max(0, Math.round(sec * 1000))
  const h = Math.floor(ms / 3_600_000)
  const m = Math.floor((ms % 3_600_000) / 60_000)
  const s = Math.floor((ms % 60_000) / 1000)
  const rem = ms % 1000
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(rem).padStart(3, "0")}`
}

/**
 * Build crisp SRT captions by splitting narration into short ~6-9 word lines
 * proportionally timed across the actual audio duration.
 */
export function buildSrtFromText(text: string, totalDurationSec: number, wordsPerCue = 8): string {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean)
  if (words.length === 0) return ""
  const cues: string[] = []
  for (let i = 0; i < words.length; i += wordsPerCue) {
    cues.push(words.slice(i, i + wordsPerCue).join(" "))
  }
  const weights = cues.map((c) => c.split(" ").length)
  const totalWeight = weights.reduce((a, b) => a + b, 0)
  let cursor = 0
  const blocks: string[] = []

  cues.forEach((cue, i) => {
    const share = (weights[i]! / totalWeight) * totalDurationSec
    const start = cursor
    const end = i === cues.length - 1 ? totalDurationSec : cursor + share
    cursor = end
    blocks.push(`${i + 1}\n${fmtSrtTime(start)} --> ${fmtSrtTime(end)}\n${cue}`)
  })
  return blocks.join("\n\n") + "\n"
}

/** Build SRT captions directly from exact word-level timings (zero audio drift). */
export function buildSrtFromWords(words: WordTiming[], wordsPerCue = 7): string {
  if (words.length === 0) return ""
  const blocks: string[] = []
  let idx = 1
  for (let i = 0; i < words.length; i += wordsPerCue) {
    const group = words.slice(i, i + wordsPerCue)
    const start = group[0]!.startSec
    const end = Math.max(start + 0.25, group.at(-1)!.endSec)
    blocks.push(`${idx++}\n${fmtSrtTime(start)} --> ${fmtSrtTime(end)}\n${group.map((w) => w.text).join(" ")}`)
  }
  return blocks.join("\n\n") + "\n"
}

/** Build SRT captions proportionally distributed across script narration to match actual audio duration. */
export function buildSrt(script: ScriptDoc, totalDurationSec: number, words?: WordTiming[]): string {
  if (words && words.length > 0) return buildSrtFromWords(words, 7)
  return buildSrtFromText(script.fullNarration, totalDurationSec, 8)
}

export interface VoiceManifest {
  mainDurationSec: number
  shortDurationSec: number
  voice: string
  mainWords: WordTiming[]
  shortWords: WordTiming[]
}

/**
 * Free, fast Microsoft Edge Neural TTS (no API key, no rate limits, no 200-char chunking).
 * Great for local testing and zero-cost runs; swap to ElevenLabs or Kokoro anytime in Settings.
 */
export function createEdgeTtsProvider(opts: { defaultVoice?: string } = {}): TtsProvider {
  return {
    async synthesize(req: TtsRequest): Promise<TtsResult> {
      const voice = req.voice ?? opts.defaultVoice ?? ((process.env.EDGE_TTS_VOICE ?? "").trim() || "en-US-AndrewNeural")
      const clean = req.text.replace(/\s+/g, " ").trim()
      if (!clean) throw new StageError("TTS input text is empty", false)

      const tts = new MsEdgeTTS()
      try {
        await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3, { wordBoundaryEnabled: true })
        const { audioStream, metadataStream } = tts.toStream(clean)
        const chunks: Buffer[] = []
        const words: WordTiming[] = []
        metadataStream?.on("data", (raw: Buffer | string) => {
          try {
            const parsed = JSON.parse(raw.toString()) as {
              Metadata?: { Type?: string; Data?: { Offset?: number; Duration?: number; text?: { Text?: string } } }[]
            }
            for (const item of parsed.Metadata ?? []) {
              if (item.Type !== "WordBoundary") continue
              const offset = item.Data?.Offset
              const dur = item.Data?.Duration
              const word = item.Data?.text?.Text?.trim()
              if (typeof offset === "number" && typeof dur === "number" && word) {
                const startSec = Number((offset / 10_000_000).toFixed(3))
                const endSec = Number(((offset + dur) / 10_000_000).toFixed(3))
                words.push({ text: word, startSec, endSec })
              }
            }
          } catch {
            // ignore malformed metadata frames
          }
        })
        metadataStream?.on("error", () => {})

        for await (const chunk of audioStream) {
          if (req.signal?.aborted) throw new StageError("Edge TTS aborted", true)
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as Uint8Array))
        }
        const audio = Buffer.concat(chunks)
        if (audio.length < 100) throw new StageError("Edge TTS returned empty audio", true)
        const lastEnd = words.at(-1)?.endSec ?? 0
        // 48 kbps CBR = 6,000 bytes/sec; prefer exact last word end + 0.35s tail when available.
        const byteDur = Number((audio.length / 6000).toFixed(2))
        const durationSec = Math.max(byteDur, Number((lastEnd + 0.35).toFixed(2)))
        return { audio, contentType: "audio/mpeg", durationSec, words }
      } catch (err) {
        if (err instanceof StageError) throw err
        throw new StageError(`Edge TTS failed: ${err instanceof Error ? err.message : String(err)}`, true, { cause: err })
      } finally {
        tts.close()
      }
    },
  }
}

export const voiceModule: FactoryModule = {
  name: "voice",
  providers: [
    { capability: "tts", name: "edge", impl: createEdgeTtsProvider() },
    { capability: "tts", name: "groq-orpheus", impl: createGroqOrpheusProvider() },
    { capability: "tts", name: "kokoro", impl: createKokoroProvider() },
  ],
  providerOrder: { tts: ["edge", "groq-orpheus", "kokoro"] },
  stages: [
    {
      name: "voice",
      description: "Synthesizes main + Short narration WAVs and timed SRT captions via the configured TTS provider.",
      needs: ["script.json", "narration.txt"],
      produces: ["narration.wav", "narration.srt", "short-narration.wav", "voice.json"],
      defaults: { maxAttempts: 3, timeoutMs: 360_000 },
      async run(ctx) {
        const script = await ctx.readJson<ScriptDoc>("script.json")
        const narration = await ctx.readText("narration.txt")
        const voice = typeof ctx.episode.params.voice === "string" ? ctx.episode.params.voice : undefined

        const main = await ctx.call<TtsProvider, TtsResult>("tts", (p) =>
          p.synthesize({ text: narration, voice, signal: ctx.signal }),
        )
        const short = await ctx.call<TtsProvider, TtsResult>("tts", (p) =>
          p.synthesize({ text: script.shortScript.narration, voice, signal: ctx.signal }),
        )

        const mainMaster = await masterVoiceAudio(main.audio, ctx.workDir, "main", ctx.signal)
        const shortMaster = await masterVoiceAudio(short.audio, ctx.workDir, "short", ctx.signal)

        const srt = buildSrt(script, main.durationSec, main.words)
        const manifest: VoiceManifest = {
          mainDurationSec: Number(main.durationSec.toFixed(2)),
          shortDurationSec: Number(short.durationSec.toFixed(2)),
          voice: voice ?? ((process.env.EDGE_TTS_VOICE ?? "").trim() || "en-US-AndrewNeural"),
          mainWords: main.words ?? [],
          shortWords: short.words ?? [],
        }

        ctx.log(
          `main=${manifest.mainDurationSec}s (${manifest.mainWords.length} word timings, mastered=${mainMaster.mastered}) short=${manifest.shortDurationSec}s`,
        )
        await ctx.write("narration.wav", mainMaster.audio, mainMaster.mastered ? mainMaster.contentType : main.contentType)
        await ctx.write("narration.srt", srt, "application/x-subrip")
        await ctx.write("short-narration.wav", shortMaster.audio, shortMaster.mastered ? shortMaster.contentType : short.contentType)
        await ctx.writeJson("voice.json", manifest)
      },
    },
  ],
}
