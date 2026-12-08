import type { FactoryModule } from "../../kernel/types.js"
import { createGroqProvider } from "./groq.js"

export type { LlmMessage, LlmProvider, LlmRequest, LlmResponse } from "./types.js"
export { completeJson } from "./types.js"
export { createGroqProvider, DEFAULT_GROQ_MODEL } from "./groq.js"

/**
 * LLM module. Currently Groq-only (no fallback provider).
 * Add another provider later and update `providers.llm` in settings to switch.
 */
export const llmModule: FactoryModule = {
  name: "llm",
  providers: [{ capability: "llm", name: "groq", impl: createGroqProvider() }],
  providerOrder: { llm: ["groq"] },
}
