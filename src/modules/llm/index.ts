import type { FactoryModule } from "../../kernel/types.js"
import { createGeminiProvider } from "./gemini.js"
import { createGroqProvider } from "./groq.js"

export type { LlmImagePart, LlmMessage, LlmProvider, LlmRequest, LlmResponse } from "./types.js"
export { completeJson } from "./types.js"
export { createGeminiProvider, DEFAULT_GEMINI_MODELS } from "./gemini.js"
export { createGroqProvider, DEFAULT_GROQ_MODEL, DEFAULT_GROQ_MODEL_POOL } from "./groq.js"

/**
 * Multi-provider LLM pool:
 * 1. `llm:gemini` — Google AI Studio free tier (high daily quota + multimodal PNG Vision QA).
 * 2. `llm:groq`   — Multi-model Groq pool (`gpt-oss-120b` -> `qwen3.8-27b` -> `gpt-oss-20b`).
 */
export const llmModule: FactoryModule = {
  name: "llm",
  providers: [
    { capability: "llm", name: "gemini", impl: createGeminiProvider() },
    { capability: "llm", name: "groq", impl: createGroqProvider() },
  ],
  providerOrder: { llm: ["gemini", "groq"] },
}
