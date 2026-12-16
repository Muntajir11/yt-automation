import { KokoroTTS, TextSplitterStream } from "kokoro-js"
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts"
import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import type { ScriptDoc } from "../script/index.js"
import { detectPauses, masterVoiceAudio, stitchAudioBeatsWithFfmpeg } from "./audio.js"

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
  /** Acting direction; only ElevenLabs v3 uses it (as a leading audio tag). */
  delivery?: string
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


/** Splits narration into spoken sentences (keeps the punctuation). */
export function splitSpokenSentences(text: string): string[] {
  const out = text.replace(/\s+/g, " ").trim().match(/[^.!?]+(?:[.!?]+["')\]]?|$)/g) ?? []
  return out.map((s) => s.trim()).filter(Boolean)
}

/** Pause after a sentence, in seconds: longer after questions and exclamations, a breath after statements. */
export function breathAfter(sentence: string): number {
  if (/[?!]["')\]]?$/.test(sentence)) return 0.4
  if (sentence.split(/\s+/).length <= 5) return 0.34
  return 0.26
}

const SPEAKABLE_ACRONYMS = new Set(["NASA", "NATO", "OPEC", "FIFA", "UEFA", "UNESCO", "UNICEF", "NASDAQ", "LASER", "RADAR", "SCUBA", "COVID", "AIDS", "NAFTA", "OSHA", "FEMA", "ASEAN", "GIF", "JPEG", "SWAT", "NAND", "RAM", "ROM", "SIM", "PIN", "WIFI", "ISIS"])
const SCALE: Record<string, string> = { k: "thousand", m: "million", b: "billion", bn: "billion", t: "trillion" }

/**
 * Rewrites text so a TTS voice says it the way a person would: IP-style numbers with "dot", acronyms spelled
 * out, currency and units expanded. Only used for what is SPOKEN; captions keep the original text.
 */
export function normalizeForSpeech(text: string): string {
  return text
    .replace(/\b\d+(?:\.\d+){2,}\b/g, (m) => m.split(".").join(" dot "))
    .replace(/\$(\d+(?:\.\d+)?)\s?(bn|[kmbt])\b/gi, (_m, n: string, u: string) => `${n} ${SCALE[u.toLowerCase()]} dollars`)
    .replace(/(\d)\s?%/g, "$1 percent")
    .replace(/\s&\s/g, " and ")
    .replace(/\bvs\.?\s/gi, "versus ")
    .replace(/\be\.g\.,?/gi, "for example")
    .replace(/\bi\.e\.,?/gi, "that is")
    .replace(/(\d)\s?km\b/g, "$1 kilometers")
    .replace(/(\d)\s?kg\b/g, "$1 kilograms")
    .replace(/(\d)\s?°C\b/g, "$1 degrees Celsius")
    .replace(/\b([A-Z]{2,5})(s?)\b/g, (m, letters: string, plural: string) =>
      SPEAKABLE_ACRONYMS.has(letters) ? m : `${letters.split("").join(" ")}${plural ? "s" : ""}`,
    )
}

/**
 * Timings for the ORIGINAL words of a passage. When the voice returned the same number of words, times map one
 * to one; otherwise (numbers and acronyms were expanded) the original words are spread over the spoken span by
 * length. Captions and beat alignment then show and count what the script actually says.
 */
export function alignOriginalWords(original: string, spoken: WordTiming[] | undefined, start: number, end: number): WordTiming[] {
  const tokens = original.split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return []
  const spread = (ts: string[], s0: number, s1: number): WordTiming[] => {
    const weights = ts.map((t) => t.length + 2)
    const total = weights.reduce((a, b) => a + b, 0)
    let cursor = s0
    return ts.map((t, i) => {
      const dur = ((s1 - s0) * weights[i]!) / total
      const w = { text: t, startSec: Number(cursor.toFixed(3)), endSec: Number((cursor + dur).toFixed(3)) }
      cursor += dur
      return w
    })
  }
  if (!spoken || spoken.length === 0) return spread(tokens, start, end)

  // Whisper's words rarely match the script one to one ("nineteen ninety-three" comes back as "1993", "colour" as
  // "color"), so anchor on the words that do match (longest common subsequence) and spread only the unmatched
  // script words over the time their spoken counterparts took. A uniform spread would ignore every pause and drift.
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']+/g, "")
  const a = tokens.map(norm), b = spoken.map((w) => norm(w.text))
  const n = a.length, m = b.length
  const L = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i]![j] = a[i] && a[i] === b[j] ? L[i + 1]![j + 1]! + 1 : Math.max(L[i + 1]![j]!, L[i]![j + 1]!)
  const anchors: [number, number][] = []
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (a[i] && a[i] === b[j]) anchors.push([i++, j++])
    else if (L[i + 1]![j]! >= L[i]![j + 1]!) i++
    else j++
  }
  anchors.push([n, m]) // sentinel after the last word

  const out: WordTiming[] = []
  let pi = -1, pj = -1
  for (const [i, j] of anchors) {
    const gap = tokens.slice(pi + 1, i)
    const s0 = pj + 1 < j ? spoken[pj + 1]!.startSec : pj >= 0 ? spoken[pj]!.endSec : spoken[0]!.startSec
    const s1 = pj + 1 < j ? spoken[j - 1]!.endSec : j < m ? spoken[j]!.startSec : spoken[m - 1]!.endSec
    if (gap.length) out.push(...spread(gap, s0, Math.max(s0, s1)))
    else if (pj + 1 < j && out.length) out[out.length - 1]!.endSec = spoken[j - 1]!.endSec // "93%" heard as "93 percent"
    if (i < n) out.push({ text: tokens[i]!, startSec: spoken[j]!.startSec, endSec: spoken[j]!.endSec })
    pi = i; pj = j
  }
  return out
}

/**
 * Whisper's word times run end to end, so the word after a pause starts inside the silence and captions and cuts come
 * early. Moves each word off the measured pauses (from `detectPauses`): a word starting in a pause starts where it
 * ends, a word ending in one ends where it begins. A whole pause inside one word's span is taken to come before the
 * word (Whisper glues it to the next word's start), unless that word ends a phrase ("ice," then a pause).
 */
export function snapWordsToPauses(words: WordTiming[], pauses: [number, number][]): WordTiming[] {
  const out = words.map((w) => ({ ...w }))
  const endsPhrase = (t: string) => /[.,;:!?…"”)]$/.test(t)
  out.forEach((w, i) => {
    const prev = out[i - 1]
    for (const [s, e] of pauses) {
      if (w.endSec <= s || w.startSec >= e) continue
      if (w.startSec >= s - 0.02 && w.endSec > e) w.startSec = e
      else if (w.startSec < s && w.endSec > e) {
        const pauseFirst = !prev || endsPhrase(prev.text) || !endsPhrase(w.text)
        if (pauseFirst) { w.startSec = e; if (prev) prev.endSec = Math.max(prev.endSec, s) } else w.endSec = s
      } else if (w.startSec < s && w.endSec <= e + 0.02) w.endSec = s
    }
  })
  return out.map((w) => ({ ...w, startSec: Number(w.startSec.toFixed(3)), endSec: Number(w.endSec.toFixed(3)) }))
}

/** Groups ElevenLabs character alignment into word timings. Pure and unit-tested. */
export function wordsFromCharAlignment(chars: string[], starts: number[], ends: number[]): WordTiming[] {
  const words: WordTiming[] = []
  let cur = ""
  let s = 0
  let e = 0
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i]!
    if (/\s/.test(c)) {
      if (cur) words.push({ text: cur, startSec: s, endSec: e })
      cur = ""
      continue
    }
    if (!cur) s = starts[i] ?? e
    cur += c
    e = ends[i] ?? e
  }
  if (cur) words.push({ text: cur, startSec: s, endSec: e })
  return words
}

/**
 * ElevenLabs TTS (paid, the most human-sounding option). Used only when ELEVENLABS_API_KEY and
 * ELEVENLABS_VOICE_ID are set; returns MP3 plus word timings from the character alignment.
 */
export function createElevenLabsProvider(opts: { fetchImpl?: typeof fetch } = {}): TtsProvider {
  const fetchImpl = opts.fetchImpl ?? fetch
  return {
    async synthesize(req: TtsRequest): Promise<TtsResult> {
      const key = (process.env.ELEVENLABS_API_KEY ?? "").trim()
      const voiceId = (req.voice && !/^[a-z]{2}_/.test(req.voice) ? req.voice : "") || (process.env.ELEVENLABS_VOICE_ID ?? "").trim()
      if (!key || !voiceId) throw new StageError("ELEVENLABS_API_KEY / ELEVENLABS_VOICE_ID not set", false)
      const model = (process.env.ELEVENLABS_MODEL ?? "").trim() || "eleven_multilingual_v2"
      const v3 = model.startsWith("eleven_v3")
      const tag = v3 && req.delivery?.trim() ? `[${req.delivery.trim()}] ` : ""
      const res = await fetchImpl(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}/with-timestamps?output_format=mp3_44100_128`, {
        method: "POST",
        headers: { "xi-api-key": key, "content-type": "application/json", accept: "application/json" },
        // Eleven v3 accepts only 0 (creative), 0.5 (natural) or 1 (robust); creative won the user's listening test (2026-12-13)
        body: JSON.stringify({ text: tag + req.text, model_id: model, voice_settings: { stability: v3 ? 0 : 0.4, similarity_boost: 0.75, style: 0.3, use_speaker_boost: true } }),
        signal: req.signal,
      })
      if (!res.ok) {
        const body = (await res.text().catch(() => "")).slice(0, 200)
        throw new StageError(`ElevenLabs HTTP ${res.status}: ${body}`, res.status === 429 || res.status >= 500)
      }
      const data = (await res.json()) as {
        audio_base64?: string
        alignment?: { characters?: string[]; character_start_times_seconds?: number[]; character_end_times_seconds?: number[] }
      }
      if (!data.audio_base64) throw new StageError("ElevenLabs returned no audio", true)
      const audio = Buffer.from(data.audio_base64, "base64")
      const a = data.alignment
      const aligned = a?.characters ? wordsFromCharAlignment(a.characters, a.character_start_times_seconds ?? [], a.character_end_times_seconds ?? []) : []
      // the audio tag is not spoken: drop its words so captions and timings hold only the line
      const tagEnd = tag && aligned[0]?.text.startsWith("[") ? aligned.findIndex((w) => w.text.includes("]")) : -1
      const words = tagEnd >= 0 ? aligned.slice(tagEnd + 1) : aligned
      const durationSec = Number(((words.at(-1)?.endSec ?? audio.length / 16_000) + 0.05).toFixed(3))
      return { audio, contentType: "audio/mpeg", durationSec, words }
    },
  }
}

/**
 * Embedded Kokoro-82M ONNX CPU TTS provider (`kokoro-js`).
 * Runs 100% inside Node.js on CPU — zero Python, zero GPU, zero API limits.
 * Defaults to `af_heart`, the highest-graded Kokoro voice.
 */
export function createKokoroLocalProvider(opts: { defaultVoice?: string } = {}): TtsProvider {
  return {
    async synthesize(req: TtsRequest): Promise<TtsResult> {
      const clean = req.text.replace(/\s+/g, " ").trim()
      if (!clean) throw new StageError("TTS input text is empty", false)

      const requested = req.voice ?? opts.defaultVoice ?? ((process.env.KOKORO_VOICE ?? "").trim() || "af_heart")
      const voice = (VALID_KOKORO_VOICES.has(requested) ? requested : "af_heart") as "bm_george"
      const speed = req.speed ?? 1.0

      try {
        const tts = await getKokoroInstance()
        const floatChunks: Float32Array[] = []
        let sampleRate = 24000
        const words: WordTiming[] = []
        let cursorSec = 0

        // Sentence-by-sentence synthesis with human-like pacing: short punchy lines slightly slower, questions a touch
        // slower, real breaths between sentences (a run-on single pass is what made the narration sound robotic).
        const sentences = splitSpokenSentences(clean)
        for (let si = 0; si < sentences.length; si++) {
          const sentence = sentences[si]!
          const nWords = sentence.split(/\s+/).length
          const sentenceSpeed = Number((speed * (nWords <= 5 ? 0.93 : sentence.endsWith("?") ? 0.97 : nWords >= 22 ? 1.03 : 1)).toFixed(3))
          // kokoro-js only emits the LAST sentence once the splitter is closed; without close() the stream waits forever.
          const splitter = new TextSplitterStream()
          splitter.push(sentence)
          splitter.close()
          for await (const part of tts.stream(splitter, { voice, speed: sentenceSpeed })) {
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
          if (si < sentences.length - 1) {
            const pause = breathAfter(sentence)
            floatChunks.push(new Float32Array(Math.round(pause * sampleRate)))
            cursorSec += pause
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
      const voice = req.voice ?? opts.defaultVoice ?? ((process.env.KOKORO_VOICE ?? "").trim() || "af_heart")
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

export const PAUSE_BETWEEN_BEATS_SEC = 0.3

/** One recorded audio file as the user saved it (any format ffmpeg reads; WAV works without ffmpeg). */
export interface RecordedFile {
  file: string
  audio: Buffer
}

/** Joins audio parts with `pauseSec` of silence; returns the WAV and each part's length. ffmpeg first, plain WAV as fallback. */
async function joinRecorded(parts: RecordedFile[], pauseSec: number, workDir: string, signal?: AbortSignal): Promise<{ audio: Buffer; durations: number[] }> {
  const stitched = await stitchAudioBeatsWithFfmpeg(parts.map((p) => p.audio), pauseSec, workDir, signal)
  if (stitched) return { audio: stitched.audio, durations: stitched.beatDurationsSec }
  const wavs = parts.map((p) => parseWav(p.audio))
  const first = wavs[0]
  const same = first && wavs.every((w) => w && w.sampleRate === first.sampleRate && w.channels === first.channels && w.bitsPerSample === first.bitsPerSample)
  if (!first || !same) {
    throw new StageError(`could not read ${parts.map((p) => p.file).join(", ")}: install ffmpeg, or save every file as WAV with the same sample rate`, false)
  }
  const gap = makeSilentWavMatching(pauseSec, first.sampleRate, first.channels, first.bitsPerSample)
  const chunks = parts.flatMap((p, i) => (i < parts.length - 1 && pauseSec > 0 ? [p.audio, gap] : [p.audio]))
  return { audio: concatWavBuffers(chunks), durations: parts.map((p) => wavDurationSec(p.audio) ?? 0) }
}

/**
 * Builds the voice artifacts from narration the user recorded themselves (one file per script section plus one for
 * the Short): the same narration.wav / short-narration.wav / narration.srt / voice.json the TTS voice stage makes.
 * Word timings come from Groq Whisper when GROQ_API_KEY is set, else are spread over each section by word length;
 * either way captions keep the script's own words. Loudness is normalized to YouTube's -14 LUFS.
 */
export async function assembleRecordedVoice(args: {
  script: ScriptDoc
  sections: RecordedFile[]
  short: RecordedFile
  workDir: string
  signal?: AbortSignal
  log?: (msg: string) => void
}): Promise<{ main: TtsResult; short: TtsResult; srt: string; manifest: VoiceManifest }> {
  const { script, sections, workDir, signal } = args
  if (sections.length !== script.beats.length) throw new StageError(`${sections.length} recorded sections for ${script.beats.length} script sections`, false)

  const joined = await joinRecorded(sections, PAUSE_BETWEEN_BEATS_SEC, workDir, signal)
  const shortJoined = await joinRecorded([args.short], 0, workDir, signal)
  const shortDurationSec = shortJoined.durations[0] ?? wavDurationSec(shortJoined.audio) ?? 0

  const beatTimings: BeatTiming[] = []
  const mainWords: WordTiming[] = []
  let heard = 0
  let cursor = 0
  for (let i = 0; i < sections.length; i++) {
    const beat = script.beats[i]!
    const dur = joined.durations[i] ?? 0
    const pause = i < sections.length - 1 ? PAUSE_BETWEEN_BEATS_SEC : 0
    const startSec = Number(cursor.toFixed(3))
    const speechEndSec = Number((cursor + dur).toFixed(3))
    beatTimings.push({ id: beat.id, startSec, speechEndSec, endSec: Number((cursor + dur + pause).toFixed(3)) })
    const whisper = await transcribeWordsWithWhisper(sections[i]!.audio, sections[i]!.file, { signal })
    if (whisper) heard++
    const spoken = whisper?.map((w) => ({ text: w.text, startSec: cursor + w.startSec, endSec: cursor + w.endSec }))
    mainWords.push(...alignOriginalWords(beat.narration, spoken, startSec, speechEndSec))
    cursor += dur + pause
  }
  const mainDurationSec = wavDurationSec(joined.audio) ?? cursor
  const shortWhisper = await transcribeWordsWithWhisper(args.short.audio, args.short.file, { signal })
  const shortWords = alignOriginalWords(script.shortScript.narration, shortWhisper ?? undefined, 0, shortDurationSec)

  const mainMaster = await masterVoiceAudio(joined.audio, workDir, "recorded-main", signal, { loudnessOnly: true })
  const shortMaster = await masterVoiceAudio(shortJoined.audio, workDir, "recorded-short", signal, { loudnessOnly: true })
  const mainTimed = snapWordsToPauses(mainWords, await detectPauses(mainMaster.audio, workDir, "recorded-main", signal))
  const shortTimed = snapWordsToPauses(shortWords, await detectPauses(shortMaster.audio, workDir, "recorded-short", signal))
  args.log?.(
    `recorded voice: main=${mainDurationSec.toFixed(1)}s in ${sections.length} sections, short=${shortDurationSec.toFixed(1)}s; word timings from ${heard ? `Whisper (${heard}/${sections.length} sections)` : "word length (no GROQ_API_KEY or Whisper unavailable)"}; loudness ${mainMaster.mastered ? "normalized to -14 LUFS" : "NOT normalized (ffmpeg missing)"}`,
  )

  const manifest: VoiceManifest = {
    mainDurationSec: Number(mainDurationSec.toFixed(2)),
    shortDurationSec: Number(shortDurationSec.toFixed(2)),
    voice: "recorded",
    mainWords: mainTimed,
    shortWords: shortTimed,
    beatTimings,
  }
  return {
    main: { audio: mainMaster.audio, contentType: mainMaster.mastered ? mainMaster.contentType : "audio/wav", durationSec: mainDurationSec },
    short: { audio: shortMaster.audio, contentType: shortMaster.mastered ? shortMaster.contentType : "audio/wav", durationSec: shortDurationSec },
    srt: buildSrt(script, mainDurationSec, mainTimed),
    manifest,
  }
}

export const voiceModule: FactoryModule = {
  name: "voice",
  providers: [
    { capability: "tts", name: "elevenlabs", impl: createElevenLabsProvider() },
    { capability: "tts", name: "kokoro-local", impl: createKokoroLocalProvider() },
    { capability: "tts", name: "groq-orpheus", impl: createGroqOrpheusProvider() },
    { capability: "tts", name: "edge", impl: createEdgeTtsProvider() },
    { capability: "tts", name: "kokoro", impl: createKokoroProvider() },
  ],
  // With ElevenLabs configured it is the only engine: a failed section stops the run instead of mixing in another
  // voice (the channel keeps one narrator). Free runs use the local engines.
  providerOrder: {
    tts: (process.env.ELEVENLABS_API_KEY ?? "").trim() ? ["elevenlabs"] : ["kokoro-local", "groq-orpheus", "edge"],
  },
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
              p.synthesize({ text: normalizeForSpeech(b.narration), voice: (b.speaker && script.voices?.[b.speaker]) || voice, delivery: b.delivery, signal: ctx.signal }),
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
              const spoken = res.words?.map((w) => ({ text: w.text, startSec: cursor + w.startSec, endSec: cursor + w.endSec }))
              mainWords.push(...alignOriginalWords(beatObj.narration, spoken, startSec, speechEndSec))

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
                const spoken = res.words?.map((w) => ({ text: w.text, startSec: cursor + w.startSec, endSec: cursor + w.endSec }))
                mainWords.push(...alignOriginalWords(beatObj.narration, spoken, startSec, speechEndSec))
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
          p.synthesize({ text: normalizeForSpeech(script.shortScript.narration), voice: (script.shortScript.speaker && script.voices?.[script.shortScript.speaker]) || voice, signal: ctx.signal }),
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
          // Whisper hears expanded numbers/acronyms, so only borrow its (more exact) timings when it heard exactly
          // as many words as the script has; captions always keep the script's own words.
          const scriptTokens = script.beats.flatMap((b) => b.narration.split(/\s+/).filter(Boolean))
          if (whisperMain && whisperMain.length === scriptTokens.length) {
            mainWords = scriptTokens.map((t, i) => ({ text: t, startSec: whisperMain[i]!.startSec, endSec: whisperMain[i]!.endSec }))
          }
          if (whisperShort && whisperShort.length >= 5) {
            shortWords = whisperShort
          }
        }

        const srt = buildSrt(script, mainDurationSec, mainWords)
        const manifest: VoiceManifest = {
          mainDurationSec: Number(mainDurationSec.toFixed(2)),
          shortDurationSec: Number(short.durationSec.toFixed(2)),
          // with ElevenLabs set it is the only engine (see the tts order below), so name it rather than the Kokoro default
          voice: voice ?? ((process.env.ELEVENLABS_API_KEY ?? "").trim() ? "elevenlabs" : (process.env.KOKORO_VOICE ?? "").trim() || "af_heart"),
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
