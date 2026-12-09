import { StageError } from "../../kernel/errors.js"
import type { LlmProvider, LlmRequest, LlmResponse } from "./types.js"

export interface GroqOptions {
  apiKey?: () => string
  baseUrl?: string
  defaultModel?: string
  fetchImpl?: typeof fetch
}

interface OpenAiChatResponse {
  model?: string
  choices?: { message?: { content?: string | null } }[]
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number }
  error?: { message?: string }
}

export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b"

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
  const secMatch = msg.match(/try again in\s+(\d+(?:\.\d+)?)\s*s\b/i)
  if (secMatch) return Math.ceil(Number(secMatch[1]) * 1000)
  return null
}

/**
 * Groq provider using its OpenAI-compatible chat completions endpoint.
 * Reads GROQ_API_KEY and optional GROQ_MODEL lazily at call time so the kernel
 * can still boot and run non-LLM stages without a key.
 */
export function createGroqProvider(opts: GroqOptions = {}): LlmProvider {
  const getKey = opts.apiKey ?? (() => (process.env.GROQ_API_KEY ?? "").trim())
  const baseUrl = (opts.baseUrl ?? "https://api.groq.com/openai/v1").replace(/\/+$/, "")
  const fetchImpl = opts.fetchImpl ?? fetch

  return {
    async complete(req: LlmRequest): Promise<LlmResponse> {
      const apiKey = getKey()
      if (!apiKey) throw new StageError("GROQ_API_KEY is not set", false)

      const model = req.model ?? opts.defaultModel ?? ((process.env.GROQ_MODEL ?? "").trim() || DEFAULT_GROQ_MODEL)
      const body: Record<string, unknown> = {
        model,
        messages: req.messages,
        temperature: req.temperature ?? 0.7,
      }
      if (req.maxTokens !== undefined) body.max_tokens = req.maxTokens
      if (req.json) body.response_format = { type: "json_object" }

      for (let tries = 0; tries < 5; tries++) {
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
          const msg = parsed?.error?.message ?? (raw.slice(0, 200) || res.statusText)
          if (res.status === 429 && tries < 4) {
            const waitMs = parseRetryDelayMs(res, msg)
            if (waitMs !== null && waitMs <= 45_000) {
              await sleep(waitMs + 500, req.signal)
              continue
            }
          }
          // 429 and 5xx are retryable; 400/401/403/404 are config/request bugs.
          const retryable = res.status === 429 || res.status >= 500
          throw new StageError(`Groq HTTP ${res.status}: ${msg}`, retryable)
        }

        const content = parsed?.choices?.[0]?.message?.content
        if (typeof content !== "string" || content.trim() === "") {
          throw new StageError("Groq returned an empty completion", true)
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
      throw new StageError("Groq rate limit retries exhausted", true)
    },
  }
}
