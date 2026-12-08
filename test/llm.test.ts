import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { StageError } from "../src/kernel/errors.js"
import { completeJson, createGroqProvider, DEFAULT_GROQ_MODEL } from "../src/modules/llm/index.js"

describe("groq llm provider", () => {
  test("missing API key fails as non-retryable", async () => {
    const groq = createGroqProvider({ apiKey: () => "" })
    await assert.rejects(
      groq.complete({ messages: [{ role: "user", content: "hi" }] }),
      (err: unknown) => err instanceof StageError && err.retryable === false && /GROQ_API_KEY/.test(err.message),
    )
  })

  test("sends OpenAI-compatible chat request and parses response", async () => {
    let seenUrl = ""
    let seenBody: Record<string, unknown> = {}
    let seenAuth = ""
    const fetchImpl: typeof fetch = async (input, init) => {
      seenUrl = String(input)
      seenAuth = (init?.headers as Record<string, string>).authorization ?? ""
      seenBody = JSON.parse(String(init?.body)) as Record<string, unknown>
      return new Response(
        JSON.stringify({
          model: DEFAULT_GROQ_MODEL,
          choices: [{ message: { content: '```json\n{"ok":true}\n```' } }],
          usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      )
    }

    const groq = createGroqProvider({ apiKey: () => "gsk_test", fetchImpl })
    const { data, response } = await completeJson<{ ok: boolean }>(groq, {
      messages: [{ role: "user", content: "return json" }],
    })

    assert.equal(seenUrl, "https://api.groq.com/openai/v1/chat/completions")
    assert.equal(seenAuth, "Bearer gsk_test")
    assert.deepEqual(seenBody.response_format, { type: "json_object" })
    assert.deepEqual(data, { ok: true })
    assert.equal(response.usage?.totalTokens, 15)
  })

  test("classifies 401 as non-retryable and 429/503 as retryable", async () => {
    const mk = (status: number) =>
      createGroqProvider({
        apiKey: () => "gsk_test",
        fetchImpl: async () => new Response(JSON.stringify({ error: { message: "boom" } }), { status }),
      })

    await assert.rejects(
      mk(401).complete({ messages: [{ role: "user", content: "hi" }] }),
      (err: unknown) => err instanceof StageError && err.retryable === false && /HTTP 401/.test(err.message),
    )
    await assert.rejects(
      mk(429).complete({ messages: [{ role: "user", content: "hi" }] }),
      (err: unknown) => err instanceof StageError && err.retryable === true && /HTTP 429/.test(err.message),
    )
    await assert.rejects(
      mk(503).complete({ messages: [{ role: "user", content: "hi" }] }),
      (err: unknown) => err instanceof StageError && err.retryable === true && /HTTP 503/.test(err.message),
    )
  })
})
