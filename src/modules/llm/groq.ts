import { StageError } from "../../kernel/errors.js"
import type { LlmProvider, LlmRequest, LlmResponse } from "./types.js"

export interface GroqOptions {
  apiKey?: () => string
  baseUrl?: string
  defaultModel?: string
  models?: string[]
  fetchImpl?: typeof fetch
}

interface OpenAiChatResponse {
  model?: string
  choices?: { message?: { content?: string | null } }[]
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number }
  error?: { message?: string }
}

export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b"

/**
 * Separate Groq models have independent daily token quotas (TPD).
 * Rotating across them prevents a 200k TPD cap on one model from killing a long episode.
 */
export const DEFAULT_GROQ_MODEL_POOL = [
  "openai/gpt-oss-120b",
  "qwen/qwen3.8-27b",
  "openai/gpt-oss-20b",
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

function parseRetryDelayMs(res: Response, msg: string): number | null {
  const header = Number(res.headers.get("retry-after"))
  if (Number.isFinite(header) && header > 0) return Math.ceil(header * 1000)
  const msMatch = msg.match(/try again in\s+(\d+(?:\.\d+)?)\s*ms/i)
  if (msMatch) return Math.ceil(Number(msMatch[1]))
  // Only match pure seconds (not `4m16.6s` TPD cooldowns — for multi-minute TPD caps we rotate immediately!)
  if (!/try again in\s+\d+m/i.test(msg)) {
    const secMatch = msg.match(/try again in\s+(\d+(?:\.\d+)?)\s*s\b/i)
    if (secMatch) return Math.ceil(Number(secMatch[1]) * 1000)
  }
  return null
}

/**
 * Strip `<think>...</think>` blocks emitted by reasoning models like Qwen3 when generating raw code or JSON.
 */
function stripThinkingTags(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim()
}

/**
 * Groq provider using its OpenAI-compatible chat completions endpoint.
 * Automatically paces short TPM 429s and rotates across independent Groq model TPD pools.
 */
export function createGroqProvider(opts: GroqOptions = {}): LlmProvider {
  const getKey = opts.apiKey ?? (() => (process.env.GROQ_API_KEY ?? "").trim())
  const baseUrl = (opts.baseUrl ?? "https://api.groq.com/openai/v1").replace(/\/+$/, "")
  const fetchImpl = opts.fetchImpl ?? fetch

  return {
    supportsVision: false,
    async complete(req: LlmRequest): Promise<LlmResponse> {
      if (req.requireVision || req.messages.some((m) => (m.images?.length ?? 0) > 0)) {
        throw new StageError("Groq text pool does not support image vision inputs (use llm:gemini)", false)
      }
      const apiKey = getKey()
      if (!apiKey) throw new StageError("GROQ_API_KEY is not set", false)

      const primary = req.model ?? opts.defaultModel ?? ((process.env.GROQ_MODEL ?? "").trim() || DEFAULT_GROQ_MODEL)
      const pool = req.model
        ? [req.model]
        : opts.models && opts.models.length > 0
          ? opts.models
          : [primary, ...DEFAULT_GROQ_MODEL_POOL.filter((m) => m !== primary)]

      let lastErr: StageError | null = null

      for (const model of pool) {
        const body: Record<string, unknown> = {
          model,
          messages: req.messages.map((m) => ({ role: m.role, content: m.content })),
          temperature: req.temperature ?? 0.7,
        }
        if (req.maxTokens !== undefined) body.max_tokens = req.maxTokens
        if (req.json) body.response_format = { type: "json_object" }

        for (let tries = 0; tries < 4; tries++) {
          const res = await fetchImpl(`${baseUrl}/chat/completions`, {
            method: "POST",
            headers: {
              "content-type": "application/json",
              authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify(body),
            signal: req.signal,
          })

          const raw = await res.text()
          let parsed: OpenAiChatResponse | null = null
          try {
            parsed = JSON.parse(raw) as OpenAiChatResponse
          } catch {
            // leave null; handled below
          }

          if (!res.ok) {
            const msg = parsed?.error?.message ?? (raw.slice(0, 220) || res.statusText)
            if (res.status === 401 || res.status === 403) {
              throw new StageError(`Groq HTTP ${res.status}: ${msg}`, false)
            }
            const isTpd = /tokens per day|\bTPD\b|try again in\s+\d+m/i.test(msg)
            if (res.status === 429 && !isTpd && tries < 3) {
              const waitMs = parseRetryDelayMs(res, msg)
              if (waitMs !== null && waitMs <= 35_000) {
                await sleep(waitMs + 500, req.signal)
                continue
              }
            }
            const retryable = res.status === 429 || res.status >= 500
            lastErr = new StageError(`Groq HTTP ${res.status}: ${msg}`, retryable)
            // Rotate to the next model in the Groq pool on 429 (TPD/RPM), 404, 5xx, or 400 failed_generation
            if (res.status === 429 || res.status === 404 || res.status >= 500 || /Failed to generate JSON/i.test(msg)) {
              break
            }
            throw lastErr
          }

          const rawContent = parsed?.choices?.[0]?.message?.content
          const content = typeof rawContent === "string" ? stripThinkingTags(rawContent) : ""
          if (!content) {
            lastErr = new StageError("Groq returned an empty completion", true)
            break
          }

          return {
            text: content,
            model: parsed?.model ?? model,
            usage: parsed?.usage
              ? {
                  promptTokens: parsed.usage.prompt_tokens,
                  completionTokens: parsed.usage.completion_tokens,
                  totalTokens: parsed.usage.total_tokens,
                }
              : undefined,
          }
        }
      }

      throw lastErr ?? new StageError("Groq rate limit retries exhausted", true)
    },
  }
}
