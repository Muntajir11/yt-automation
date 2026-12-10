/**
 * Capability contract for `llm`. Any LLM provider (Gemini, Groq, etc.)
 * implements this interface so stages stay vendor-agnostic.
 */

export interface LlmImagePart {
  mimeType: "image/png" | "image/jpeg" | "image/webp"
  /** Raw base64 payload (no `data:image/...;base64,` prefix). */
  dataBase64: string
}

export interface LlmMessage {
  role: "system" | "user" | "assistant"
  content: string
  /** Optional inline images for multimodal visual QA (supported by vision-capable providers like Gemini). */
  images?: LlmImagePart[]
}

export interface LlmRequest {
  messages: LlmMessage[]
  /** Optional model override; otherwise the provider uses its configured default / rotation pool. */
  model?: string
  temperature?: number
  maxTokens?: number
  /** Request strict JSON object output from the model. */
  json?: boolean
  /** Require a multimodal vision-capable provider (non-vision providers throw non-retryable StageError so kernel falls over). */
  requireVision?: boolean
  /** Abort signal from StageContext so timeouts cancel in-flight requests. */
  signal?: AbortSignal
}

export interface LlmResponse {
  text: string
  model: string
  usage?: {
    promptTokens?: number
    completionTokens?: number
    totalTokens?: number
  }
}

export interface LlmProvider {
  readonly supportsVision?: boolean
  complete(req: LlmRequest): Promise<LlmResponse>
}

/**
 * Ask an LLM for a JSON object and parse it safely (stripping accidental ```json fences
 * or leading/trailing prose around the outermost JSON object).
 */
export async function completeJson<T = unknown>(
  provider: LlmProvider,
  req: Omit<LlmRequest, "json">,
): Promise<{ data: T; response: LlmResponse }> {
  const response = await provider.complete({ ...req, json: true })
  const cleaned = response.text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim()
  try {
    return { data: JSON.parse(cleaned) as T, response }
  } catch (err) {
    const firstBrace = cleaned.indexOf("{")
    const lastBrace = cleaned.lastIndexOf("}")
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      try {
        return { data: JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T, response }
      } catch {
        // fall through
      }
    }
    // Model wrote a complete JSON object and then more text (a second object, notes): keep the first one.
    const first = firstJsonValue(cleaned)
    if (first) {
      try {
        return { data: JSON.parse(first) as T, response }
      } catch {
        // fall through to original error
      }
    }
    throw new Error(`LLM returned invalid JSON: ${err instanceof Error ? err.message : String(err)}`)
  }
}

/** The first complete top-level JSON object or array in `text` (string- and escape-aware), or null. */
export function firstJsonValue(text: string): string | null {
  const start = text.search(/[[{]/)
  if (start < 0) return null
  let depth = 0
  let inString = false
  let escaped = false
  for (let i = start; i < text.length; i++) {
    const c = text[i]!
    if (inString) {
      if (escaped) escaped = false
      else if (c === "\\") escaped = true
      else if (c === '"') inString = false
      continue
    }
    if (c === '"') inString = true
    else if (c === "{" || c === "[") depth++
    else if (c === "}" || c === "]") {
      depth--
      if (depth === 0) return text.slice(start, i + 1)
    }
  }
  return null
}
