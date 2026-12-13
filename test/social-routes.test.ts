import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import type { AddressInfo } from "node:net"
import type { AppConfig } from "../src/config.js"
import { createApiServer } from "../src/server.js"
import { demoModule } from "../src/modules/demo/index.js"
import type { PublishDeps } from "../src/modules/social/publish.js"
import { testKernel } from "./helpers.js"

const AUTH = "Basic " + Buffer.from("admin@example.com:super-secret-pass").toString("base64")
const EP = "episode-14-mercury"

async function withLibrary(fn: (base: string, root: string, calls: string[]) => Promise<void>) {
  const root = await mkdtemp(join(tmpdir(), "yf-lib-"))
  const env = join(root, ".env")
  await writeFile(env, "")
  const ep = join(root, EP)
  await mkdir(ep)
  await writeFile(join(ep, "video.mp4"), Buffer.alloc(5000, 1))
  await writeFile(join(ep, "short.mp4"), Buffer.alloc(3000, 2))
  await writeFile(join(ep, "thumbnail.jpg"), "jpg")
  await writeFile(
    join(ep, "youtube.json"),
    JSON.stringify({ titles: ["Mercury"], description: "About Mercury. It is hard.\n\n#space", tags: ["a"], hashtags: ["#space"], chapters: [], categoryId: "27", short: { title: "Short", description: "Why Mercury?", hashtags: [] } }),
  )
  await mkdir(join(root, "episode-3-older"))

  const calls: string[] = []
  const deps: PublishDeps = {
    youtube: async (folder, onProgress, opts) => {
      calls.push(`youtube:${opts?.only}`)
      onProgress({ phase: "video", percent: 50, message: "half" })
      const rec = { video: { id: "v1", url: "https://studio.youtube.com/video/v1/edit", uploadedAt: "now" } }
      await writeFile(join(folder, "upload.json"), JSON.stringify(rec))
      return rec
    },
    instagram: async () => {
      calls.push("instagram")
      return { mediaId: "m1", permalink: "https://www.instagram.com/reel/x/" }
    },
    facebookReel: async () => ({ videoId: "v", permalink: "p", processing: false }),
    facebookVideo: async () => ({ videoId: "v", permalink: "p", processing: false }),
    facebookPhoto: async (a) => {
      calls.push(`photo:${a.mime}:${a.message}`)
      return { postId: "p_1", permalink: "https://www.facebook.com/p_1" }
    },
    // Fake Instagram Graph: only the account lookup the connect route makes.
    transport: {
      sleep: async () => undefined,
      fetchImpl: (async (url: string | URL | Request) => {
        const u = new URL(String(url))
        calls.push(`fetch:${u.hostname}${u.pathname}`)
        if (u.pathname.endsWith("/me") && u.searchParams.get("access_token")?.startsWith("IGAA")) return new Response(JSON.stringify({ user_id: "1784", username: "curiousnotebook" }))
        return new Response(JSON.stringify({ error: { message: "Invalid OAuth access token", code: 190 } }), { status: 400 })
      }) as typeof fetch,
    },
    config: () => ({ appId: "a", appSecret: "s", pageId: "p", pageToken: "SECRET_PAGE_TOKEN", igUserId: "ig", pageName: "Curious", igUsername: "curious", redirectUri: "", igToken: "IG_TOKEN_SECRET", igTokenRenewedAt: new Date().toISOString() }),
  }

  const old = { ...process.env }
  Object.assign(process.env, { OUTPUT_DIR: root, YOUTUBE_REFRESH_TOKEN: "yt", META_PAGE_TOKEN: "SECRET_PAGE_TOKEN", META_PAGE_ID: "p" })
  const { kernel, cleanup } = await testKernel([demoModule])
  const config: AppConfig = {
    port: 0, host: "127.0.0.1", databaseUrl: "pglite:memory", storage: { driver: "local", dir: "./data/files" }, workspace: "owner",
    admin: { email: "admin@example.com", password: "super-secret-pass" }, runServer: true, runWorker: false, workerConcurrency: 1, workerId: "test",
  }
  const server = createApiServer(kernel, config, { deps, envPath: env })
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r))
  const { port } = server.address() as AddressInfo
  try {
    await fn(`http://127.0.0.1:${port}`, root, calls)
  } finally {
    await new Promise<void>((r) => server.close(() => r()))
    await cleanup()
    process.env = old
    await rm(root, { recursive: true, force: true })
  }
}

const get = (url: string, headers: Record<string, string> = {}) => fetch(url, { headers: { authorization: AUTH, ...headers } })
const send = (url: string, method: string, body: unknown, headers: Record<string, string> = {}) =>
  fetch(url, { method, headers: { authorization: AUTH, "content-type": "application/json", ...headers }, body: JSON.stringify(body) })
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

describe("library and publishing API", () => {
  test("lists episodes, streams media with ranges, refuses unsafe paths and missing auth", async () => {
    await withLibrary(async (base) => {
      assert.equal((await fetch(`${base}/api/library`)).status, 401)
      const list = (await (await get(`${base}/api/library`)).json()) as { episodes: { folder: string }[] }
      assert.deepEqual(list.episodes.map((e) => e.folder), [EP, "episode-3-older"])

      const part = await get(`${base}/api/library/${EP}/media/short.mp4`, { range: "bytes=10-19" })
      assert.equal(part.status, 206)
      assert.equal(part.headers.get("content-range"), "bytes 10-19/3000")
      assert.equal((await part.arrayBuffer()).byteLength, 10)
      assert.equal((await get(`${base}/api/library/${EP}/media/short.mp4`, { range: "bytes=9000-" })).status, 416)
      assert.equal((await get(`${base}/api/library/${EP}/media/youtube.json`)).status, 404)
      for (const bad of ["..", "%2E%2E", `${EP}%2F..`, "episode-99-nope"]) assert.equal((await get(`${base}/api/library/${bad}`)).status, 404, bad)
    })
  })

  test("detail never exposes the Meta token; edits save to platforms.json", async () => {
    await withLibrary(async (base, root) => {
      const detail = await (await get(`${base}/api/library/${EP}`)).text()
      assert.doesNotMatch(detail, /SECRET_PAGE_TOKEN/)
      assert.doesNotMatch(await (await get(`${base}/api/meta/status`)).text(), /SECRET_PAGE_TOKEN/)
      const res = await send(`${base}/api/library/${EP}/fields`, "PUT", { group: "instagram_reel", fields: { caption: "Mine #space" } })
      assert.equal(res.status, 200)
      const body = (await res.json()) as { fields: { instagram_reel: { caption: string } } }
      assert.equal(body.fields.instagram_reel.caption, "Mine #space")
      assert.match(await readFile(join(root, EP, "platforms.json"), "utf8"), /Mine #space/)
      assert.equal((await send(`${base}/api/library/${EP}/fields`, "PUT", { group: "nope", fields: {} })).status, 400)
      assert.equal((await send(`${base}/api/library/${EP}/fields`, "PUT", { group: "youtube", fields: { title: "x" } }, { origin: "https://evil.example" })).status, 403)
    })
  })

  test("Instagram connects with a pasted token, never shows it, and disconnects on its own", async () => {
    await withLibrary(async (base, root, calls) => {
      const token = "IGAA" + "t".repeat(60)
      assert.equal((await send(`${base}/api/meta/instagram`, "POST", { token: "short" })).status, 400)
      const bad = await send(`${base}/api/meta/instagram`, "POST", { token: "IGBB" + "t".repeat(60) })
      assert.equal(bad.status, 400)
      assert.doesNotMatch(await bad.text(), /IGBBtttt/)
      const ok = await send(`${base}/api/meta/instagram`, "POST", { token })
      assert.equal(ok.status, 200)
      const status = await ok.text()
      assert.doesNotMatch(status, new RegExp(token))
      assert.match(status, /"instagramConnected":\s*true/)
      assert.match(status, /curiousnotebook/)
      assert.ok(calls.includes("fetch:graph.instagram.com/v27.0/me"))
      const env = await readFile(join(root, ".env"), "utf8")
      assert.match(env, new RegExp(`INSTAGRAM_TOKEN=${token}`))
      assert.match(env, /INSTAGRAM_USER_ID=1784/)
      assert.match(env, /INSTAGRAM_TOKEN_RENEWED_AT=20/)
      // Disconnecting Instagram leaves the Facebook Page connected.
      const after = (await (await send(`${base}/api/meta/disconnect`, "POST", { platform: "instagram" })).json()) as { instagramConnected: boolean; connected: boolean }
      assert.deepEqual([after.instagramConnected, after.connected], [false, true])
      assert.doesNotMatch(await readFile(join(root, ".env"), "utf8"), /INSTAGRAM_TOKEN=IGAA/)
      assert.equal((await send(`${base}/api/meta/disconnect`, "POST", {})).status, 400)
    })
  })

  test("Facebook picture post needs confirmation and a real image, records it, and refuses the same post twice", async () => {
    await withLibrary(async (base, root, calls) => {
      const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 7)]).toString("base64")
      const url = `${base}/api/meta/photo`
      assert.equal((await send(url, "POST", { image: png, message: "Hi" })).status, 400)
      assert.equal((await send(url, "POST", { image: Buffer.from("not an image at all").toString("base64"), message: "Hi", confirm: true })).status, 400)
      assert.equal((await send(url, "POST", { image: png, message: "Hi", confirm: true }, { origin: "https://evil.example" })).status, 403)
      const ok = await send(url, "POST", { image: png, message: "Hi, we're Curiosaurus", confirm: true })
      assert.equal(ok.status, 200)
      assert.deepEqual(await ok.json(), { postId: "p_1", permalink: "https://www.facebook.com/p_1" })
      assert.deepEqual(calls, ["photo:image/png:Hi, we're Curiosaurus"])
      assert.equal((await send(url, "POST", { image: png, message: "Hi, we're Curiosaurus", confirm: true })).status, 409)
      assert.equal(calls.length, 1)
      const list = await (await get(`${base}/api/meta/photos`)).text()
      assert.match(list, /p_1/)
      assert.doesNotMatch(list, /SECRET_PAGE_TOKEN|"hash"/)
      assert.match(await readFile(join(root, "page-posts.json"), "utf8"), /Curiosaurus/)
    })
  })

  test("Instagram needs confirmation and the exact text; YouTube runs as a job and is not repeated", async () => {
    await withLibrary(async (base, _root, calls) => {
      const d = (await (await get(`${base}/api/library/${EP}`)).json()) as { hashes: Record<string, string> }
      assert.equal((await send(`${base}/api/library/${EP}/post/instagram_reel`, "POST", {})).status, 400)
      assert.equal((await send(`${base}/api/library/${EP}/post/instagram_reel`, "POST", { confirm: true, fieldsHash: "stale" })).status, 409)
      assert.equal((await send(`${base}/api/library/${EP}/post/instagram_reel`, "POST", { confirm: true, fieldsHash: "x" }, { "sec-fetch-site": "cross-site" })).status, 403)
      assert.equal((await send(`${base}/api/library/${EP}/post/bogus`, "POST", {})).status, 400)

      const yt = await send(`${base}/api/library/${EP}/post/youtube_video`, "POST", {})
      assert.equal(yt.status, 202)
      await wait(50)
      const status = (await (await get(`${base}/api/library/${EP}/status`)).json()) as { items: { item: string; state: string }[] }
      assert.equal(status.items.find((i) => i.item === "youtube_video")!.state, "posted")
      assert.deepEqual(calls, ["youtube:video"])
      assert.equal((await send(`${base}/api/library/${EP}/post/youtube_video`, "POST", {})).status, 409)
      assert.equal(d.hashes.instagram_reel!.length, 16)
    })
  })

  test("Re-upload forgets one YouTube upload after confirmation, keeps its history, and lets the upload run again", async () => {
    await withLibrary(async (base, root, calls) => {
      assert.equal((await send(`${base}/api/library/${EP}/reupload/youtube_video`, "POST", { confirm: true })).status, 409)
      assert.equal((await send(`${base}/api/library/${EP}/post/youtube_video`, "POST", {})).status, 202)
      await wait(50)
      assert.equal((await send(`${base}/api/library/${EP}/reupload/youtube_video`, "POST", {})).status, 400)
      assert.equal((await send(`${base}/api/library/${EP}/reupload/youtube_video`, "POST", { confirm: true }, { "sec-fetch-site": "cross-site" })).status, 403)
      assert.equal((await send(`${base}/api/library/${EP}/reupload/youtube_video`, "POST", { confirm: true })).status, 200)
      assert.deepEqual(JSON.parse(await readFile(join(root, EP, "upload.json"), "utf8")), {})
      const history = JSON.parse(await readFile(join(root, EP, "upload-history.json"), "utf8")) as { item: string; record: { video: { id: string } } }[]
      assert.equal(history[0]!.item, "youtube_video")
      assert.equal(history[0]!.record.video.id, "v1")
      const status = (await (await get(`${base}/api/library/${EP}/status`)).json()) as { items: { item: string; state: string }[] }
      assert.equal(status.items.find((i) => i.item === "youtube_video")!.state, "idle")
      assert.equal((await send(`${base}/api/library/${EP}/post/youtube_video`, "POST", {})).status, 202)
      await wait(50)
      assert.deepEqual(calls, ["youtube:video", "youtube:video"])
    })
  })
})
