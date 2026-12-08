/**
 * Capability contract for `llm`. Any LLM provider (Groq today, another later)
 * implements this interface so stages stay vendor-agnostic.
 */

export interface LlmMessage {
  role: "system" | "user" | "assistant"
  content: string
}

export interface LlmRequest {
  messages: LlmMessage[]
  /** Optional model override; otherwise the provider uses its configured default. */
  model?: string
  temperature?: number
  maxTokens?: number
  /** Request strict JSON object output from the model. */
  json?: boolean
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
  complete(req: LlmRequest): Promise<LlmResponse>
}

/**
 * Ask an LLM for a JSON object and parse it safely (stripping accidental ```json fences).
 */
export async function completeJson<T = unknown>(provider: LlmProvider, req: Omit<LlmRequest, "json">): Promise<{ data: T; response: LlmResponse }> {
  const response = await provider.complete({ ...req, json: true })
  const cleaned = response.text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim()
  try {
    return { data: JSON.parse(cleaned) as T, response }
  } catch (err) {
    throw new Error(`LLM returned invalid JSON: ${err instanceof Error ? err.message : String(err)}`)
  }
}
