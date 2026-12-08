import { StageError } from "../../kernel/errors.js"
import type { FactoryModule } from "../../kernel/types.js"

/**
 * Demo module: proves the kernel end to end without any paid API.
 * Real modules (topics, research, script, ...) follow exactly this shape.
 *
 * Params you can pass when creating a "demo" episode:
 *   text: string     -> what the seed stage writes (default "hello factory")
 *   fail: true       -> the transform stage fails (not retryable), to see pinpointing
 */

/** The "text" capability: anything that can transform a string. */
export interface TextProvider {
  transform(input: string): Promise<string>
}

const upper: TextProvider = { transform: async (s) => s.toUpperCase() }
const reverse: TextProvider = { transform: async (s) => [...s].reverse().join("") }

export const demoModule: FactoryModule = {
  name: "demo",
  stages: [
    {
      name: "demo.seed",
      description: "Writes the starting text.",
      needs: [],
      produces: ["seed.txt"],
      async run(ctx) {
        const text = typeof ctx.episode.params.text === "string" ? ctx.episode.params.text : "hello factory"
        await ctx.write("seed.txt", text)
      },
    },
    {
      name: "demo.transform",
      description: "Transforms the seed text with the configured text provider.",
      needs: ["seed.txt"],
      produces: ["result.txt"],
      defaults: { maxAttempts: 2, timeoutMs: 30_000 },
      async run(ctx) {
        if (ctx.episode.params.fail === true) throw new StageError("demo failure requested (params.fail = true)", false)
        const seed = await ctx.readText("seed.txt")
        const out = await ctx.call<TextProvider, string>("text", (p) => p.transform(seed))
        await ctx.write("result.txt", out)
      },
    },
  ],
  providers: [
    { capability: "text", name: "upper", impl: upper },
    { capability: "text", name: "reverse", impl: reverse },
  ],
  providerOrder: { text: ["upper", "reverse"] },
  pipelines: [
    {
      name: "demo",
      description: "Two stages with a review gate in between.",
      steps: [{ stage: "demo.seed" }, { gate: "demo.review" }, { stage: "demo.transform" }],
    },
  ],
}
