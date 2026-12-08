import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"
import type { ScriptDoc } from "../script/index.js"

export interface TtsRequest {
  text: string
  voice?: string
  speed?: number
  signal?: AbortSignal
}

export interface TtsResult {
  audio: Buffer
  contentType: string
  durationSec: number
}

export interface TtsProvider {
  synthesize(req: TtsRequest): Promise<TtsResult>
}

/** Parse PCM WAV duration from its RIFF header; returns null if not a standard WAV. */
export function wavDurationSec(buf: Buffer): number | null {
  if (buf.length < 44 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") {
    return null
  }
  const byteRate = buf.readUInt32LE(28)
  if (!byteRate) return null
  // Locate the "data" chunk.
  let offset = 12
  while (offset + 8 <= buf.length) {
    const id = buf.toString("ascii", offset, offset + 4)
    const size = buf.readUInt32LE(offset + 4)
    if (id === "data") return size / byteRate
    offset += 8 + size + (size % 2)
  }
  return (buf.length - 44) / byteRate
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

/** Build SRT captions proportionally distributed across script beats to match actual audio duration. */
export function buildSrt(script: ScriptDoc, totalDurationSec: number): string {
  const weights = script.beats.map((b) => Math.max(1, b.narration.trim().split(/\s+/).length))
  const totalWeight = weights.reduce((a, b) => a + b, 0)
  let cursor = 0
  const blocks: string[] = []

  script.beats.forEach((b, i) => {
    const share = (weights[i]! / totalWeight) * totalDurationSec
    const start = cursor
    const end = i === script.beats.length - 1 ? totalDurationSec : cursor + share
    cursor = end
    blocks.push(`${i + 1}\n${fmtSrtTime(start)} --> ${fmtSrtTime(end)}\n${b.narration.trim()}`)
  })
  return blocks.join("\n\n") + "\n"
}

export interface VoiceManifest {
  mainDurationSec: number
  shortDurationSec: number
  voice: string
}

export const voiceModule: FactoryModule = {
  name: "voice",
  providers: [{ capability: "tts", name: "kokoro", impl: createKokoroProvider() }],
  providerOrder: { tts: ["kokoro"] },
  stages: [
    {
      name: "voice",
      description: "Synthesizes main + Short narration WAVs and timed SRT captions via the configured TTS provider.",
      needs: ["script.json", "narration.txt"],
      produces: ["narration.wav", "narration.srt", "short-narration.wav", "voice.json"],
      defaults: { maxAttempts: 3, timeoutMs: 180_000 },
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

        const srt = buildSrt(script, main.durationSec)
        const manifest: VoiceManifest = {
          mainDurationSec: Number(main.durationSec.toFixed(2)),
          shortDurationSec: Number(short.durationSec.toFixed(2)),
          voice: voice ?? ((process.env.KOKORO_VOICE ?? "").trim() || "af_heart"),
        }

        ctx.log(`main=${manifest.mainDurationSec}s short=${manifest.shortDurationSec}s`)
        await ctx.write("narration.wav", main.audio, main.contentType)
        await ctx.write("narration.srt", srt, "application/x-subrip")
        await ctx.write("short-narration.wav", short.audio, short.contentType)
        await ctx.writeJson("voice.json", manifest)
      },
    },
  ],
}
