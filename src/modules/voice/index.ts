import { KokoroTTS, TextSplitterStream } from "kokoro-js"
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts"
import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import type { ScriptDoc } from "../script/index.js"
import { masterVoiceAudio, stitchAudioBeatsWithFfmpeg } from "./audio.js"

export {
  ensureAmbientDrone,
  ensureProceduralSfx,
  fetchCc0AmbientTrack,
  masterVoiceAudio,
  resolveDocumentaryMusicTrack,
  type ProceduralSfxPaths,
} from "./audio.js"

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

export interface BeatTiming {
  id: number
  startSec: number
  endSec: number
  speechEndSec: number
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
  sampleRate: number
  channels: number
  bitsPerSample: number
}

/** Extract fmt + data chunks from a RIFF PCM WAV buffer. */
function parseWav(buf: Buffer): ParsedWav | null {
  if (buf.length < 44 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") {
    return null
  }
  let fmtChunk: Buffer | null = null
  let data: Buffer | null = null
  let byteRate = 0
  let sampleRate = 24000
  let channels = 1
  let bitsPerSample = 16
  let offset = 12
  while (offset + 8 <= buf.length) {
    const id = buf.toString("ascii", offset, offset + 4)
    const size = buf.readUInt32LE(offset + 4)
    const end = Math.min(buf.length, offset + 8 + size)
    if (id === "fmt ") {
      fmtChunk = buf.subarray(offset, end)
      if (offset + 24 <= buf.length) {
        channels = buf.readUInt16LE(offset + 10)
        sampleRate = buf.readUInt32LE(offset + 12)
        byteRate = buf.readUInt32LE(offset + 16)
        bitsPerSample = buf.readUInt16LE(offset + 22)
      }
    } else if (id === "data") {
      data = buf.subarray(offset + 8, end)
    }
    offset += 8 + size + (size % 2)
  }
  if (!fmtChunk || !data || !byteRate) return null
  return { fmtChunk, data, byteRate, sampleRate, channels, bitsPerSample }
}

/** Parse PCM WAV duration from its RIFF header; returns null if not a standard WAV. */
export function wavDurationSec(buf: Buffer): number | null {
  const parsed = parseWav(buf)
  return parsed ? parsed.data.length / parsed.byteRate : null
}

/** Build a silent 16-bit PCM WAV buffer matching the given fmt parameters (for natural breathing pauses). */
export function makeSilentWavMatching(seconds: number, sampleRate = 24000, channels = 1, bitsPerSample = 16): Buffer {
  const bytesPerSample = Math.max(1, Math.floor(bitsPerSample / 8)) * Math.max(1, channels)
  const frames = Math.max(1, Math.round(seconds * sampleRate))
  const dataLen = frames * bytesPerSample
  const buf = Buffer.alloc(44 + dataLen)
  buf.write("RIFF", 0, "ascii")
  buf.writeUInt32LE(36 + dataLen, 4)
  buf.write("WAVE", 8, "ascii")
  buf.write("fmt ", 12, "ascii")
  buf.writeUInt32LE(16, 16)
  buf.writeUInt16LE(1, 20)
  buf.writeUInt16LE(channels, 22)
  buf.writeUInt32LE(sampleRate, 24)
  buf.writeUInt32LE(sampleRate * bytesPerSample, 28)
  buf.writeUInt16LE(bytesPerSample, 32)
  buf.writeUInt16LE(bitsPerSample, 34)
  buf.write("data", 36, "ascii")
  buf.writeUInt32LE(dataLen, 40)
  return buf
}

/** Encode Float32Array [-1..1] audio samples directly to a standard 16-bit mono PCM RIFF WAV buffer. */
export function encodeFloat32ToWav16(samples: Float32Array, sampleRate = 24000): Buffer {
  const bytesPerSample = 2
  const dataLen = samples.length * bytesPerSample
  const buf = Buffer.alloc(44 + dataLen)
  buf.write("RIFF", 0, "ascii")
  buf.writeUInt32LE(36 + dataLen, 4)
  buf.write("WAVE", 8, "ascii")
  buf.write("fmt ", 12, "ascii")
  buf.writeUInt32LE(16, 16)
  buf.writeUInt16LE(1, 20)
  buf.writeUInt16LE(1, 22)
  buf.writeUInt32LE(sampleRate, 24)
  buf.writeUInt32LE(sampleRate * bytesPerSample, 28)
  buf.writeUInt16LE(bytesPerSample, 32)
  buf.writeUInt16LE(16, 34)
  buf.write("data", 36, "ascii")
  buf.writeUInt32LE(dataLen, 40)
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]!))
    const int16 = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff)
    buf.writeInt16LE(int16, 44 + i * 2)
  }
  return buf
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

/** Proportionally distribute words across a known `[startSec, endSec]` audio span (weighted by character length). */
export function distributeWordsInSpan(text: string, startSec: number, endSec: number): WordTiming[] {
  const tokens = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean)
  if (tokens.length === 0) return []
  const span = Math.max(0.2, endSec - startSec)
  const weights = tokens.map((w) => Math.max(2, w.length + (/[.,!?;:]$/.test(w) ? 2.5 : 0)))
  const totalW = weights.reduce((a, b) => a + b, 0)
  let cursor = startSec
  return tokens.map((word, idx) => {
    const dur = (weights[idx]! / totalW) * span
    const s = Number(cursor.toFixed(3))
    const e = Number((idx === tokens.length - 1 ? endSec : cursor + dur).toFixed(3))
    cursor += dur
    return { text: word, startSec: s, endSec: Math.max(s + 0.04, e) }
  })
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

const VALID_KOKORO_VOICES = new Set([
  "bm_george",
  "bm_daniel",
  "bm_fable",
  "bm_lewis",
  "am_michael",
  "am_adam",
  "am_fenrir",
  "am_onyx",
  "am_echo",
  "am_eric",
  "am_liam",
  "af_heart",
  "af_bella",
  "af_nicole",
  "af_sarah",
  "af_sky",
  "bf_emma",
  "bf_alice",
])

let kokoroSingleton: Promise<KokoroTTS> | null = null

function getKokoroInstance(): Promise<KokoroTTS> {
  if (!kokoroSingleton) {
    const modelId = (process.env.KOKORO_MODEL_ID ?? "").trim() || "onnx-community/Kokoro-82M-v1.0-ONNX"
    kokoroSingleton = KokoroTTS.from_pretrained(modelId, {
      dtype: "q8",
      device: "cpu",
    }).catch((err) => {
      kokoroSingleton = null
      throw err
    })
  }
  return kokoroSingleton
}

/**
 * Embedded Kokoro-82M ONNX CPU TTS provider (`kokoro-js`).
 * Runs 100% inside Node.js on CPU — zero Python, zero GPU, zero API limits.
 * Defaults to authoritative British documentary voice `bm_george`.
 */
export function createKokoroLocalProvider(opts: { defaultVoice?: string } = {}): TtsProvider {
  return {
    async synthesize(req: TtsRequest): Promise<TtsResult> {
      const clean = req.text.replace(/\s+/g, " ").trim()
      if (!clean) throw new StageError("TTS input text is empty", false)

      const requested = req.voice ?? opts.defaultVoice ?? ((process.env.KOKORO_VOICE ?? "").trim() || "bm_george")
      const voice = (VALID_KOKORO_VOICES.has(requested) ? requested : "bm_george") as "bm_george"
      const speed = req.speed ?? 0.96

      try {
        const tts = await getKokoroInstance()
        const floatChunks: Float32Array[] = []
        let sampleRate = 24000
        const words: WordTiming[] = []
        let cursorSec = 0

        // kokoro-js only emits the LAST sentence of a plain string once the splitter is closed; without close()
        // the stream waits forever for more text (the voice stage looked "stuck" on beat 1).
        const splitter = new TextSplitterStream()
        splitter.push(clean)
        splitter.close()
        for await (const part of tts.stream(splitter, { voice, speed })) {
          if (req.signal?.aborted) throw new StageError("Kokoro local TTS aborted", true)
          const samples = part.audio.audio
          sampleRate = part.audio.sampling_rate || 24000
          if (samples && samples.length > 0) {
            floatChunks.push(samples)
            const segDur = samples.length / sampleRate
            words.push(...distributeWordsInSpan(part.text, cursorSec, cursorSec + segDur))
            cursorSec += segDur
          }
        }

        const totalLen = floatChunks.reduce((acc, c) => acc + c.length, 0)
        if (totalLen === 0) throw new StageError("Kokoro local TTS produced 0 audio samples", true)

        const merged = new Float32Array(totalLen)
        let offset = 0
        for (const c of floatChunks) {
          merged.set(c, offset)
          offset += c.length
        }

        const audio = encodeFloat32ToWav16(merged, sampleRate)
        const durationSec = Number((totalLen / sampleRate).toFixed(3))
        return { audio, contentType: "audio/wav", durationSec, words }
      } catch (err) {
        if (err instanceof StageError) throw err
        throw new StageError(`Kokoro local TTS failed: ${err instanceof Error ? err.message : String(err)}`, true, {
          cause: err,
        })
      }
    },
  }
}

/**
 * Optional Groq Whisper (`whisper-large-v3-turbo`) word-level timestamp pass.
 * Runs 1 single HTTP call on a stitched audio file to refine exact millisecond word timings for Shorts/SRT.
 */
export async function transcribeWordsWithWhisper(
  audio: Buffer,
  filename: string,
  opts: { apiKey?: string; signal?: AbortSignal } = {},
): Promise<WordTiming[] | null> {
  const key = (opts.apiKey ?? process.env.GROQ_API_KEY ?? "").trim()
  if (!key || audio.length < 1000) return null

  try {
    const form = new FormData()
    const mime = filename.endsWith(".mp3") ? "audio/mpeg" : "audio/wav"
    form.append("file", new Blob([new Uint8Array(audio)], { type: mime }), filename)
    form.append("model", "whisper-large-v3-turbo")
    form.append("response_format", "verbose_json")
    form.append("timestamp_granularities[]", "word")
    form.append("language", "en")

    const timeoutSig = AbortSignal.timeout(35_000)
    const sig = opts.signal ? AbortSignal.any([opts.signal, timeoutSig]) : timeoutSig
    const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: { authorization: `Bearer ${key}` },
      body: form,
      signal: sig,
    })
    if (!res.ok) return null
    const data = (await res.json()) as { words?: { word?: string; start?: number; end?: number }[] }
    const words = (data.words ?? [])
      .filter((w) => typeof w.word === "string" && w.word.trim() && typeof w.start === "number" && typeof w.end === "number")
      .map((w) => ({
        text: w.word!.trim(),
        startSec: Number(w.start!.toFixed(3)),
        endSec: Number(Math.max(w.start! + 0.04, w.end!).toFixed(3)),
      }))
    return words.length >= 3 ? words : null
  } catch {
    return null
  }
}

/**
 * Free TTS via Groq's Orpheus model (`canopylabs/orpheus-v1-english`).
 * Paced smoothly across multi-minute budgets so 10 RPM limits don't abort runs.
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

      const requested = req.voice ?? opts.defaultVoice ?? ((process.env.GROQ_TTS_VOICE ?? "").trim() || "daniel")
      const validOrpheus = new Set(["autumn", "diana", "hannah", "austin", "daniel", "troy"])
      const voice = validOrpheus.has(requested) ? requested : "daniel"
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
            if (waitSec > 45) {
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
      return { audio, contentType: "audio/wav", durationSec, words: distributeWordsInSpan(req.text, 0, durationSec) }
    },
  }
}

/**
 * Kokoro HTTP TTS provider (OpenAI-compatible /v1/audio/speech endpoint).
 */
export function createKokoroProvider(opts: { baseUrl?: () => string; defaultVoice?: string; fetchImpl?: typeof fetch } = {}): TtsProvider {
  const getUrl = opts.baseUrl ?? (() => (process.env.KOKORO_URL ?? "http://127.0.0.1:8880").trim().replace(/\/+$/, ""))
  const fetchImpl = opts.fetchImpl ?? fetch

  return {
    async synthesize(req: TtsRequest): Promise<TtsResult> {
      const voice = req.voice ?? opts.defaultVoice ?? ((process.env.KOKORO_VOICE ?? "").trim() || "bm_george")
      const res = await fetchImpl(`${getUrl()}/v1/audio/speech`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model: "kokoro",
          input: req.text,
          voice,
          response_format: "wav",
          speed: req.speed ?? 0.96,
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
  /** Sample-exact per-beat timestamps from per-beat TTS synthesis + breathing pauses (zero scene drift). */
  beatTimings?: BeatTiming[]
}

/**
 * Microsoft Edge Neural TTS fallback (upgraded default voice `en-US-ChristopherNeural` documentary baritone).
 */
export function createEdgeTtsProvider(opts: { defaultVoice?: string } = {}): TtsProvider {
  return {
    async synthesize(req: TtsRequest): Promise<TtsResult> {
      const requested = req.voice ?? opts.defaultVoice ?? ((process.env.EDGE_TTS_VOICE ?? "").trim() || "en-US-ChristopherNeural")
      const voice = /Neural$/i.test(requested) ? requested : "en-US-ChristopherNeural"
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

const PAUSE_BETWEEN_BEATS_SEC = 0.45

export const voiceModule: FactoryModule = {
  name: "voice",
  providers: [
    { capability: "tts", name: "kokoro-local", impl: createKokoroLocalProvider() },
    { capability: "tts", name: "groq-orpheus", impl: createGroqOrpheusProvider() },
    { capability: "tts", name: "edge", impl: createEdgeTtsProvider() },
    { capability: "tts", name: "kokoro", impl: createKokoroProvider() },
  ],
  providerOrder: { tts: ["kokoro-local", "groq-orpheus", "edge"] },
  stages: [
    {
      name: "voice",
      description: "Synthesizes per-beat documentary narration with natural 0.45s breathing pauses, exact beat/word timings, and -14 LUFS mastering.",
      needs: ["script.json", "narration.txt"],
      produces: ["narration.wav", "narration.srt", "short-narration.wav", "voice.json"],
      defaults: { maxAttempts: 3, timeoutMs: 900_000 },
      async run(ctx) {
        const script = await ctx.readJson<ScriptDoc>("script.json")
        const narration = await ctx.readText("narration.txt")
        const voice = typeof ctx.episode.params.voice === "string" ? ctx.episode.params.voice : undefined

        let mainAudio: Buffer
        let mainContentType = "audio/wav"
        let mainDurationSec = 0
        let mainWords: WordTiming[] = []
        const beatTimings: BeatTiming[] = []

        if (script.beats.length > 0) {
          const beatResults: TtsResult[] = []
          for (let i = 0; i < script.beats.length; i++) {
            const b = script.beats[i]!
            ctx.log(`synthesizing beat ${i + 1}/${script.beats.length} [${b.heading}]`)
            const res = await ctx.call<TtsProvider, TtsResult>("tts", (p) =>
              p.synthesize({ text: b.narration, voice, signal: ctx.signal }),
            )
            beatResults.push(res)
          }

          const parsedWavs = beatResults.map((r) => parseWav(r.audio))
          const allSameWav =
            parsedWavs.every((p) => p !== null) &&
            parsedWavs.every(
              (p) =>
                p!.sampleRate === parsedWavs[0]!.sampleRate &&
                p!.channels === parsedWavs[0]!.channels &&
                p!.bitsPerSample === parsedWavs[0]!.bitsPerSample,
            )

          if (allSameWav && parsedWavs[0]) {
            const fmt = parsedWavs[0]!
            const gapWav = makeSilentWavMatching(PAUSE_BETWEEN_BEATS_SEC, fmt.sampleRate, fmt.channels, fmt.bitsPerSample)
            const parts: Buffer[] = []
            let cursor = 0

            for (let i = 0; i < beatResults.length; i++) {
              const res = beatResults[i]!
              const beatObj = script.beats[i]!
              const speechDur = wavDurationSec(res.audio) ?? res.durationSec
              const pause = i < beatResults.length - 1 ? PAUSE_BETWEEN_BEATS_SEC : 0
              const startSec = Number(cursor.toFixed(3))
              const speechEndSec = Number((cursor + speechDur).toFixed(3))
              const endSec = Number((cursor + speechDur + pause).toFixed(3))

              beatTimings.push({ id: beatObj.id, startSec, speechEndSec, endSec })
              const beatWords =
                res.words && res.words.length > 0
                  ? res.words.map((w) => ({
                      text: w.text,
                      startSec: Number((cursor + w.startSec).toFixed(3)),
                      endSec: Number((cursor + w.endSec).toFixed(3)),
                    }))
                  : distributeWordsInSpan(beatObj.narration, startSec, speechEndSec)
              mainWords.push(...beatWords)

              parts.push(res.audio)
              if (pause > 0) parts.push(gapWav)
              cursor += speechDur + pause
            }

            mainAudio = concatWavBuffers(parts)
            mainContentType = "audio/wav"
            mainDurationSec = wavDurationSec(mainAudio) ?? cursor
          } else {
            const stitched = await stitchAudioBeatsWithFfmpeg(
              beatResults.map((r) => r.audio),
              PAUSE_BETWEEN_BEATS_SEC,
              ctx.workDir,
              ctx.signal,
            )
            if (stitched) {
              mainAudio = stitched.audio
              mainContentType = "audio/wav"
              let cursor = 0
              for (let i = 0; i < beatResults.length; i++) {
                const res = beatResults[i]!
                const beatObj = script.beats[i]!
                const speechDur = stitched.beatDurationsSec[i] ?? res.durationSec
                const pause = i < beatResults.length - 1 ? PAUSE_BETWEEN_BEATS_SEC : 0
                const startSec = Number(cursor.toFixed(3))
                const speechEndSec = Number((cursor + speechDur).toFixed(3))
                const endSec = Number((cursor + speechDur + pause).toFixed(3))
                beatTimings.push({ id: beatObj.id, startSec, speechEndSec, endSec })
                const beatWords =
                  res.words && res.words.length > 0
                    ? res.words.map((w) => ({
                        text: w.text,
                        startSec: Number((cursor + w.startSec).toFixed(3)),
                        endSec: Number((cursor + w.endSec).toFixed(3)),
                      }))
                    : distributeWordsInSpan(beatObj.narration, startSec, speechEndSec)
                mainWords.push(...beatWords)
                cursor += speechDur + pause
              }
              mainDurationSec = wavDurationSec(mainAudio) ?? cursor
            } else {
              // Fallback: single-pass full narration if neither PCM WAV nor FFmpeg is available
              const full = await ctx.call<TtsProvider, TtsResult>("tts", (p) =>
                p.synthesize({ text: narration, voice, signal: ctx.signal }),
              )
              mainAudio = full.audio
              mainContentType = full.contentType
              mainDurationSec = full.durationSec
              mainWords = full.words ?? distributeWordsInSpan(narration, 0, full.durationSec)
            }
          }
        } else {
          const full = await ctx.call<TtsProvider, TtsResult>("tts", (p) =>
            p.synthesize({ text: narration, voice, signal: ctx.signal }),
          )
          mainAudio = full.audio
          mainContentType = full.contentType
          mainDurationSec = full.durationSec
          mainWords = full.words ?? distributeWordsInSpan(narration, 0, full.durationSec)
        }

        const short = await ctx.call<TtsProvider, TtsResult>("tts", (p) =>
          p.synthesize({ text: script.shortScript.narration, voice, signal: ctx.signal }),
        )

        const mainMaster = await masterVoiceAudio(mainAudio, ctx.workDir, "main", ctx.signal)
        const shortMaster = await masterVoiceAudio(short.audio, ctx.workDir, "short", ctx.signal)

        // Optional Whisper pass when running with real mastered audio (> 10 KB) to refine exact word-level sync
        let shortWords = short.words ?? distributeWordsInSpan(script.shortScript.narration, 0, short.durationSec)
        if (mainMaster.mastered && mainMaster.audio.length > 10_000) {
          const [whisperMain, whisperShort] = await Promise.all([
            transcribeWordsWithWhisper(mainMaster.audio, "main.mp3", { signal: ctx.signal }),
            shortMaster.mastered
              ? transcribeWordsWithWhisper(shortMaster.audio, "short.mp3", { signal: ctx.signal })
              : Promise.resolve(null),
          ])
          if (whisperMain && whisperMain.length >= Math.floor(script.wordCount * 0.6)) {
            mainWords = whisperMain
          }
          if (whisperShort && whisperShort.length >= 5) {
            shortWords = whisperShort
          }
        }

        const srt = buildSrt(script, mainDurationSec, mainWords)
        const manifest: VoiceManifest = {
          mainDurationSec: Number(mainDurationSec.toFixed(2)),
          shortDurationSec: Number(short.durationSec.toFixed(2)),
          voice: voice ?? ((process.env.KOKORO_VOICE ?? "").trim() || "bm_george"),
          mainWords,
          shortWords,
          beatTimings: beatTimings.length > 0 ? beatTimings : undefined,
        }

        ctx.log(
          `main=${manifest.mainDurationSec}s (${beatTimings.length} beats w/ ${PAUSE_BETWEEN_BEATS_SEC}s pauses, ${manifest.mainWords.length} words, mastered=${mainMaster.mastered}) short=${manifest.shortDurationSec}s`,
        )
        await ctx.write("narration.wav", mainMaster.audio, mainMaster.mastered ? mainMaster.contentType : mainContentType)
        await ctx.write("narration.srt", srt, "application/x-subrip")
        await ctx.write("short-narration.wav", shortMaster.audio, shortMaster.mastered ? shortMaster.contentType : short.contentType)
        await ctx.writeJson("voice.json", manifest)
      },
    },
  ],
}
