import { StageError } from "../../kernel/errors.js"
import type { LlmProvider, LlmRequest, LlmResponse } from "./types.js"

export interface GeminiOptions {
  apiKey?: () => string
  baseUrl?: string
  models?: string[]
  fetchImpl?: typeof fetch
}

interface GeminiApiResponse {
  candidates?: {
    content?: {
      parts?: { text?: string; thought?: boolean }[]
    }
    finishReason?: string
  }[]
  usageMetadata?: {
    promptTokenCount?: number
    candidatesTokenCount?: number
    totalTokenCount?: number
  }
  error?: {
    code?: number
    message?: string
    status?: string
  }
}

export const DEFAULT_GEMINI_MODELS = [
  "gemini-3.5-flash",
  "gemini-flash-lite-latest",
  "gemini-3.5-flash-lite",
  "gemini-3.6-flash",
  "gemini-3.7-flash",
] as const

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

function parseGeminiRetryMs(res: Response, msg: string): number | null {
  const header = Number(res.headers.get("retry-after"))
  if (Number.isFinite(header) && header > 0) return Math.ceil(header * 1000)
  const secMatch = msg.match(/retry in\s+(\d+(?:\.\d+)?)\s*s/i)
  if (secMatch) return Math.ceil(Number(secMatch[1]) * 1000)
  return null
}

/**
 * Google AI Studio Gemini provider (supports both text/code generation and multimodal PNG Vision QA).
 * Automatically rotates across free-tier Gemini Flash models on 429/404/503 before falling back to Groq.
 */
export function createGeminiProvider(opts: GeminiOptions = {}): LlmProvider {
  const getKey = opts.apiKey ?? (() => (process.env.GEMINI_API_KEY ?? "").trim())
  const baseUrl = (opts.baseUrl ?? "https://generativelanguage.googleapis.com/v1beta").replace(/\/+$/, "")
  const fetchImpl = opts.fetchImpl ?? fetch

  return {
    supportsVision: true,
    async complete(req: LlmRequest): Promise<LlmResponse> {
      const apiKey = getKey()
      if (!apiKey) throw new StageError("GEMINI_API_KEY is not set", false)

      const envModel = (process.env.GEMINI_MODEL ?? "").trim()
      const pool = req.model
        ? [req.model]
        : opts.models && opts.models.length > 0
          ? opts.models
          : envModel
            ? [envModel, ...DEFAULT_GEMINI_MODELS.filter((m) => m !== envModel)]
            : [...DEFAULT_GEMINI_MODELS]

      const systemTexts = req.messages.filter((m) => m.role === "system").map((m) => m.content.trim()).filter(Boolean)
      const nonSystem = req.messages.filter((m) => m.role !== "system")
      const contents = (nonSystem.length > 0 ? nonSystem : [{ role: "user" as const, content: "Proceed." }]).map((m) => {
        const parts: Record<string, unknown>[] = []
        if (m.content) parts.push({ text: m.content })
        for (const img of m.images ?? []) {
          parts.push({
            inlineData: {
              mimeType: img.mimeType,
              data: img.dataBase64,
            },
          })
        }
        return {
          role: m.role === "assistant" ? "model" : "user",
          parts: parts.length > 0 ? parts : [{ text: "" }],
        }
      })

      const generationConfig: Record<string, unknown> = {
        temperature: req.temperature ?? 0.7,
      }
      if (req.maxTokens !== undefined) generationConfig.maxOutputTokens = Math.max(req.maxTokens, 4096)
      if (req.json) generationConfig.responseMimeType = "application/json"

      const payload: Record<string, unknown> = {
        contents,
        generationConfig,
      }
      if (systemTexts.length > 0) {
        payload.systemInstruction = {
          parts: [{ text: systemTexts.join("\n\n") }],
        }
      }

      let lastErr: StageError | null = null

      for (const model of pool) {
        for (let tries = 0; tries < 3; tries++) {
          const url = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`
          const res = await fetchImpl(url, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(payload),
            signal: req.signal,
          })

          const raw = await res.text()
          let parsed: GeminiApiResponse | null = null
          try {
            parsed = JSON.parse(raw) as GeminiApiResponse
          } catch {
            // handled below
          }

          if (!res.ok) {
            const msg = parsed?.error?.message ?? (raw.slice(0, 240) || res.statusText)
            if (res.status === 401 || res.status === 403 || (res.status === 400 && /API key not valid/i.test(msg))) {
              throw new StageError(`Gemini HTTP ${res.status}: ${msg}`, false)
            }
            if (res.status === 429 && tries < 2) {
              const waitMs = parseGeminiRetryMs(res, msg)
              if (waitMs !== null && waitMs <= 20_000) {
                await sleep(waitMs + 400, req.signal)
                continue
              }
            }
            const retryable = res.status === 429 || res.status >= 500
            lastErr = new StageError(`Gemini (${model}) HTTP ${res.status}: ${msg}`, retryable)
            // Rotate to next model in pool on 404, 429, or 5xx
            break
          }

          const parts = parsed?.candidates?.[0]?.content?.parts ?? []
          const text = parts
            .filter((p) => !p.thought && typeof p.text === "string")
            .map((p) => p.text!)
            .join("")
            .trim()

          if (!text) {
            lastErr = new StageError(`Gemini (${model}) returned an empty completion`, true)
            break
          }

          return {
            text,
            model,
            usage: parsed?.usageMetadata
              ? {
                  promptTokens: parsed.usageMetadata.promptTokenCount,
                  completionTokens: parsed.usageMetadata.candidatesTokenCount,
                  totalTokens: parsed.usageMetadata.totalTokenCount,
                }
              : undefined,
          }
        }
      }

      throw lastErr ?? new StageError("Gemini failed across all configured models", true)
    },
  }
}
