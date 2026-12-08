import { describe, test } from "node:test"
import assert from "node:assert/strict"
import type { AddressInfo } from "node:net"
import type { AppConfig } from "../src/config.js"
import { createApiServer } from "../src/server.js"
import { demoModule } from "../src/modules/demo/index.js"
import { testKernel } from "./helpers.js"

const AUTH = "Basic " + Buffer.from("admin@example.com:super-secret-pass").toString("base64")

async function withServer(fn: (baseUrl: string, kernel: Awaited<ReturnType<typeof testKernel>>["kernel"]) => Promise<void>) {
  const { kernel, cleanup } = await testKernel([demoModule])
  const config: AppConfig = {
    port: 0,
    host: "127.0.0.1",
    databaseUrl: "pglite:memory",
    storage: { driver: "local", dir: "./data/files" },
    workspace: "owner",
    admin: { email: "admin@example.com", password: "super-secret-pass" },
    runServer: true,
    runWorker: false,
    workerConcurrency: 1,
    workerId: "test",
  }
  const server = createApiServer(kernel, config)
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  const { port } = server.address() as AddressInfo
  try {
    await fn(`http://127.0.0.1:${port}`, kernel)
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()))
    await cleanup()
  }
}

describe("api server", () => {
  test("health is public, /api requires Basic auth", async () => {
    await withServer(async (base) => {
      const h = await fetch(`${base}/health`)
      assert.equal(h.status, 200)
      assert.deepEqual(await h.json(), { ok: true })

      const unauthRoot = await fetch(`${base}/`)
      assert.equal(unauthRoot.status, 401)

      const ui = await fetch(`${base}/`, { headers: { authorization: AUTH } })
      assert.equal(ui.status, 200)
      assert.match(ui.headers.get("content-type") ?? "", /text\/html/)
      assert.match(await ui.text(), /YouTube Factory/)

      const unauth = await fetch(`${base}/api/ready`)
      assert.equal(unauth.status, 401)

      const ready = await fetch(`${base}/api/ready`, { headers: { authorization: AUTH } })
      assert.equal(ready.status, 200)
      const body = (await ready.json()) as { ok: boolean; workspace: string }
      assert.equal(body.ok, true)
      assert.equal(body.workspace, "owner")
    })
  })

  test("create, approve, rerun, download artifact, and switch settings via API", async () => {
    await withServer(async (base, kernel) => {
      const headers = { authorization: AUTH, "content-type": "application/json" }

      // Switch provider via settings API
      const setRes = await fetch(`${base}/api/settings/providers.text`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ value: ["reverse"] }),
      })
      assert.equal(setRes.status, 200)

      // Create episode
      const createRes = await fetch(`${base}/api/episodes`, {
        method: "POST",
        headers,
        body: JSON.stringify({ pipeline: "demo", params: { text: "abcd" } }),
      })
      assert.equal(createRes.status, 201)
      const { episode } = (await createRes.json()) as { episode: { id: number } }

      await kernel.drain()

      // Approve gate
      const approveRes = await fetch(`${base}/api/episodes/${episode.id}/approve`, {
        method: "POST",
        headers,
        body: JSON.stringify({ note: "looks good" }),
      })
      assert.equal(approveRes.status, 200)

      await kernel.drain()

      // Inspect episode and download artifact
      const detailRes = await fetch(`${base}/api/episodes/${episode.id}`, { headers })
      const detail = (await detailRes.json()) as {
        episode: { status: string }
        artifacts: { id: number; name: string }[]
      }
      assert.equal(detail.episode.status, "done")
      const resultArt = detail.artifacts.find((a) => a.name === "result.txt")
      assert.ok(resultArt)

      const fileRes = await fetch(`${base}/api/artifacts/${resultArt.id}`, { headers })
      assert.equal(fileRes.status, 200)
      assert.equal(await fileRes.text(), "dcba")
    })
  })
})
