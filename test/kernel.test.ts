import { test, describe } from "node:test"
import assert from "node:assert/strict"
import { StageError } from "../src/kernel/errors.js"
import type { FactoryModule } from "../src/kernel/types.js"
import { demoModule } from "../src/modules/demo/index.js"
import { testKernel } from "./helpers.js"

const read = async (k: Awaited<ReturnType<typeof testKernel>>["kernel"], episodeId: number, name: string) => {
  const a = await k.store.latestArtifact(episodeId, name)
  assert.ok(a, `artifact ${name} exists`)
  return (await k.storage.get(a.storageKey)).toString("utf8")
}

describe("kernel", () => {
  test("demo pipeline runs end to end, pausing at the review gate", async () => {
    const { kernel, cleanup } = await testKernel([demoModule])
    try {
      const ep = await kernel.createEpisode({ pipeline: "demo", params: { text: "hello" } })
      await kernel.drain()

      let d = await kernel.detail(ep.id)
      assert.equal(d.episode.status, "waiting")
      assert.equal(d.episode.currentStage, "demo.review")

      await kernel.approve(ep.id)
      await kernel.drain()

      d = await kernel.detail(ep.id)
      assert.equal(d.episode.status, "done")
      assert.equal(await read(kernel, ep.id, "result.txt"), "HELLO")
      assert.deepEqual(
        d.runs.map((r) => [r.stage, r.status]),
        [
          ["demo.seed", "succeeded"],
          ["demo.review", "succeeded"],
          ["demo.transform", "succeeded"],
        ],
      )
      assert.equal(d.runs[1]!.worker, "human")
      assert.equal(d.runs[2]!.provider, "text:upper")
      assert.equal(d.artifacts.length, 2)
    } finally {
      await cleanup()
    }
  })

  test("a failure is pinpointed to the stage, with the reason", async () => {
    const { kernel, cleanup } = await testKernel([demoModule])
    try {
      const ep = await kernel.createEpisode({ pipeline: "demo", params: { fail: true } })
      await kernel.drain()
      await kernel.approve(ep.id)
      await kernel.drain()

      const d = await kernel.detail(ep.id)
      assert.equal(d.episode.status, "failed")
      assert.equal(d.episode.currentStage, "demo.transform")
      assert.match(d.episode.error ?? "", /demo\.transform failed \(not retryable\): demo failure requested/)
      const last = d.runs.at(-1)!
      assert.equal(last.status, "failed")
      assert.equal(last.attempt, 1, "non-retryable errors do not retry")
      assert.match(last.log, /demo failure requested/)
    } finally {
      await cleanup()
    }
  })

  test("retryable errors retry, then succeed", async () => {
    let calls = 0
    const mod: FactoryModule = {
      name: "flaky",
      stages: [
        {
          name: "flaky",
          needs: [],
          produces: ["out.txt"],
          async run(ctx) {
            calls++
            if (calls < 3) throw new Error(`network blip ${calls}`)
            await ctx.write("out.txt", "ok")
          },
        },
      ],
      pipelines: [{ name: "p", steps: [{ stage: "flaky", maxAttempts: 3 }] }],
    }
    const { kernel, cleanup } = await testKernel([mod])
    try {
      const ep = await kernel.createEpisode({ pipeline: "p" })
      await kernel.drain()
      const d = await kernel.detail(ep.id)
      assert.equal(d.episode.status, "done")
      assert.deepEqual(d.runs.map((r) => `${r.attempt}:${r.status}`), ["1:failed", "2:failed", "3:succeeded"])
      assert.equal(d.runs[0]!.error, "network blip 1")
    } finally {
      await cleanup()
    }
  })

  test("rerun from a later step reuses earlier outputs (redirect)", async () => {
    const { kernel, cleanup } = await testKernel([demoModule])
    try {
      const ep = await kernel.createEpisode({ pipeline: "demo", params: { text: "abc" } })
      await kernel.drain()
      await kernel.approve(ep.id)
      await kernel.drain()

      await kernel.store.setSetting(await kernel.workspaceId(), "providers.text", ["reverse"])
      await kernel.rerunFrom(ep.id, "demo.transform")
      await kernel.drain()

      const d = await kernel.detail(ep.id)
      assert.equal(d.episode.status, "done")
      assert.equal(d.runs.filter((r) => r.stage === "demo.seed").length, 1, "seed did not run again")
      assert.equal(d.runs.filter((r) => r.stage === "demo.transform").length, 2)
      assert.equal(await read(kernel, ep.id, "result.txt"), "cba")
    } finally {
      await cleanup()
    }
  })

  test("rerun from a gate pauses again for approval", async () => {
    const { kernel, cleanup } = await testKernel([demoModule])
    try {
      const ep = await kernel.createEpisode({ pipeline: "demo" })
      await kernel.drain()
      await kernel.approve(ep.id)
      await kernel.drain()
      const e = await kernel.rerunFrom(ep.id, "demo.review")
      assert.equal(e.status, "waiting")
    } finally {
      await cleanup()
    }
  })

  test("switching providers is a setting, and fallback works", async () => {
    const broken = { transform: async () => Promise.reject(new Error("503 from provider")) }
    const extra: FactoryModule = { name: "extra", providers: [{ capability: "text", name: "broken", impl: broken }] }
    const { kernel, cleanup } = await testKernel([demoModule, extra])
    try {
      await kernel.store.setSetting(await kernel.workspaceId(), "providers.text", ["broken", "reverse"])
      const ep = await kernel.createEpisode({ pipeline: "demo", params: { text: "abc" } })
      await kernel.drain()
      await kernel.approve(ep.id)
      await kernel.drain()

      const d = await kernel.detail(ep.id)
      assert.equal(d.episode.status, "done")
      assert.equal(await read(kernel, ep.id, "result.txt"), "cba")
      assert.equal(d.runs.at(-1)!.provider, "text:broken(failed), text:reverse")
      assert.match(d.runs.at(-1)!.log, /503 from provider/)
    } finally {
      await cleanup()
    }
  })

  test("unknown provider in settings fails clearly, not silently", async () => {
    const { kernel, cleanup } = await testKernel([demoModule])
    try {
      await kernel.store.setSetting(await kernel.workspaceId(), "providers.text", ["nope"])
      const ep = await kernel.createEpisode({ pipeline: "demo" })
      await kernel.drain()
      await kernel.approve(ep.id)
      await kernel.drain()
      const d = await kernel.detail(ep.id)
      assert.equal(d.episode.status, "failed")
      assert.match(d.episode.error ?? "", /unknown provider\(s\) for "text": nope/)
    } finally {
      await cleanup()
    }
  })

  test("a pipeline override in settings changes the route without code", async () => {
    const { kernel, cleanup } = await testKernel([demoModule])
    try {
      // Drop the review gate for this workspace.
      await kernel.store.setSetting(await kernel.workspaceId(), "pipeline.demo", [{ stage: "demo.seed" }, { stage: "demo.transform" }])
      const ep = await kernel.createEpisode({ pipeline: "demo" })
      await kernel.drain()
      assert.equal((await kernel.detail(ep.id)).episode.status, "done")
    } finally {
      await cleanup()
    }
  })

  test("invalid pipelines are rejected before any work starts", async () => {
    const { kernel, cleanup } = await testKernel([demoModule])
    try {
      await kernel.store.setSetting(await kernel.workspaceId(), "pipeline.demo", [{ stage: "demo.transform" }])
      await assert.rejects(kernel.createEpisode({ pipeline: "demo" }), /needs "seed.txt", which no earlier step produces/)
      assert.deepEqual(kernel.validate([{ stage: "missing" }]), ['step 1: unknown stage "missing"'])
    } finally {
      await cleanup()
    }
  })

  test("a stage that forgets an output fails at that stage", async () => {
    const mod: FactoryModule = {
      name: "lazy",
      stages: [{ name: "lazy", needs: [], produces: ["a.txt", "b.txt"], run: async (ctx) => void (await ctx.write("a.txt", "x")) }],
      pipelines: [{ name: "p", steps: [{ stage: "lazy" }] }],
    }
    const { kernel, cleanup } = await testKernel([mod])
    try {
      const ep = await kernel.createEpisode({ pipeline: "p" })
      await kernel.drain()
      const d = await kernel.detail(ep.id)
      assert.equal(d.episode.status, "failed")
      assert.match(d.episode.error ?? "", /finished without writing: b\.txt/)
      assert.equal(d.runs.length, 1, "contract violations are not retried")
    } finally {
      await cleanup()
    }
  })

  test("stages cannot read or write outside their declared contract", async () => {
    const mod: FactoryModule = {
      name: "sneaky",
      stages: [{ name: "sneaky", needs: [], produces: ["a.txt"], run: async (ctx) => void (await ctx.write("other.txt", "x")) }],
      pipelines: [{ name: "p", steps: [{ stage: "sneaky" }] }],
    }
    const { kernel, cleanup } = await testKernel([mod])
    try {
      const ep = await kernel.createEpisode({ pipeline: "p" })
      await kernel.drain()
      assert.match((await kernel.detail(ep.id)).episode.error ?? "", /wrote "other.txt" but does not list it in produces/)
    } finally {
      await cleanup()
    }
  })

  test("timeouts abort the attempt and count as retryable", async () => {
    const mod: FactoryModule = {
      name: "slow",
      stages: [
        {
          name: "slow",
          needs: [],
          produces: ["a.txt"],
          run: (ctx) =>
            new Promise((_, reject) => {
              ctx.signal.addEventListener("abort", () => reject(new StageError("aborted")))
            }),
        },
      ],
      pipelines: [{ name: "p", steps: [{ stage: "slow", timeoutMs: 50, maxAttempts: 2 }] }],
    }
    const { kernel, cleanup } = await testKernel([mod])
    try {
      const ep = await kernel.createEpisode({ pipeline: "p" })
      await kernel.drain()
      const d = await kernel.detail(ep.id)
      assert.equal(d.episode.status, "failed")
      assert.deepEqual(d.runs.map((r) => r.error), ["timed out after 50 ms", "timed out after 50 ms"])
    } finally {
      await cleanup()
    }
  })

  test("work from a crashed worker is recovered via lease expiry", async () => {
    const { kernel, cleanup } = await testKernel([demoModule], { leaseMs: 1 })
    try {
      const ep = await kernel.createEpisode({ pipeline: "demo" })
      // Simulate a worker that claimed the run and then died.
      const claimed = await kernel.store.claimRun("dead-worker", 1)
      assert.ok(claimed)
      await new Promise((r) => setTimeout(r, 20))
      await kernel.drain()
      const d = await kernel.detail(ep.id)
      assert.equal(d.runs[0]!.status, "failed")
      assert.match(d.runs[0]!.error ?? "", /lease expired/)
      assert.equal(d.runs[1]!.status, "succeeded")
      assert.equal(d.episode.status, "waiting")
    } finally {
      await cleanup()
    }
  })

  test("debug: run one stage alone without moving the episode", async () => {
    const { kernel, cleanup } = await testKernel([demoModule])
    try {
      const ep = await kernel.createEpisode({ pipeline: "demo", params: { text: "xy" } })
      await kernel.drain() // seed done, waiting at gate
      const run = await kernel.runStageNow(ep.id, "demo.transform")
      assert.equal(run.status, "succeeded")
      assert.equal(await read(kernel, ep.id, "result.txt"), "XY")
      assert.equal((await kernel.detail(ep.id)).episode.status, "waiting", "episode state untouched")
    } finally {
      await cleanup()
    }
  })

  test("cancel stops further work", async () => {
    const { kernel, cleanup } = await testKernel([demoModule])
    try {
      const ep = await kernel.createEpisode({ pipeline: "demo" })
      await kernel.cancel(ep.id)
      assert.equal(await kernel.drain(), 0)
      const d = await kernel.detail(ep.id)
      assert.equal(d.episode.status, "cancelled")
      assert.equal(d.runs[0]!.status, "cancelled")
    } finally {
      await cleanup()
    }
  })
})
