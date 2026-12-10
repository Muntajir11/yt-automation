import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { StageError } from "../src/kernel/errors.js"
import { completeJson, createGeminiProvider, createGroqProvider, DEFAULT_GROQ_MODEL } from "../src/modules/llm/index.js"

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

  test("rotates to secondary Groq model when primary hits daily TPD 429 cap", async () => {
    const modelsTried: string[] = []
    const groq = createGroqProvider({
      apiKey: () => "gsk_test",
      fetchImpl: async (_url, init) => {
        const b = JSON.parse(String(init?.body)) as { model: string }
        modelsTried.push(b.model)
        if (b.model === DEFAULT_GROQ_MODEL) {
          return new Response(
            JSON.stringify({ error: { message: "Rate limit reached on tokens per day (TPD). Please try again in 10m12s." } }),
            { status: 429 },
          )
        }
        return new Response(
          JSON.stringify({ model: b.model, choices: [{ message: { content: "<think>ok</think>Rotated!" } }] }),
          { status: 200 },
        )
      },
    })

    const res = await groq.complete({ messages: [{ role: "user", content: "hi" }] })
    assert.equal(res.text, "Rotated!")
    assert.equal(modelsTried.length, 2)
    assert.notEqual(modelsTried[0], modelsTried[1])
  })

  test("gemini provider supports multimodal PNG inlineData and model rotation", async () => {
    const seenUrls: string[] = []
    let seenPayload: Record<string, unknown> = {}
    const gemini = createGeminiProvider({
      apiKey: () => "AIza_test",
      models: ["gemini-3.5-flash", "gemini-flash-lite-latest"],
      fetchImpl: async (url, init) => {
        seenUrls.push(String(url))
        seenPayload = JSON.parse(String(init?.body)) as Record<string, unknown>
        if (seenUrls.length === 1) {
          return new Response(JSON.stringify({ error: { message: "Model experiencing high demand" } }), { status: 503 })
        }
        return new Response(
          JSON.stringify({
            candidates: [{ content: { parts: [{ text: '{"score":9,"passed":true}' }] } }],
            usageMetadata: { totalTokenCount: 42 },
          }),
          { status: 200 },
        )
      },
    })

    const { data, response } = await completeJson<{ score: number; passed: boolean }>(gemini, {
      requireVision: true,
      messages: [
        {
          role: "user",
          content: "Critique frame",
          images: [{ mimeType: "image/png", dataBase64: "iVBORw0KGgo=" }],
        },
      ],
    })

    assert.equal(seenUrls.length, 2)
    assert.equal(data.score, 9)
    assert.equal(response.model, "gemini-flash-lite-latest")
    assert.ok(JSON.stringify(seenPayload).includes("inlineData"))
  })
})

import { firstJsonValue } from "../src/modules/llm/types.js"
test("firstJsonValue keeps the first complete object when the model adds text after it", () => {
  assert.equal(firstJsonValue('{"a":"x}y","b":[1,{"c":2}]}\n{"extra":true}'), '{"a":"x}y","b":[1,{"c":2}]}')
  assert.equal(firstJsonValue('note: [1,2] then'), "[1,2]")
  assert.equal(firstJsonValue("no json"), null)
})
