import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { completeLogin, envForInstagram, publishFacebookPhoto, instagramAccount, loginUrl, mapMetaError, publishFacebookReel, publishInstagramReel, renewInstagramToken, type MetaConfig, type MetaTransport } from "../src/modules/social/meta.js"

const TOKEN = "PAGE_TOKEN_SECRET_VALUE"
const IG_TOKEN = "IGAA" + "x".repeat(60)
const cfg: MetaConfig = { appId: "app1", appSecret: "APP_SECRET_VALUE", pageId: "page1", pageToken: TOKEN, igUserId: "ig1", pageName: "Curious", igUsername: "curious", redirectUri: "http://localhost:3000/api/meta/callback", igToken: IG_TOKEN, igTokenRenewedAt: "2026-12-01T00:00:00.000Z" }

interface Call {
  method: string
  url: string
  params: URLSearchParams
  headers: Record<string, string>
}

/** A scripted fake of the Graph API: routes are matched in order by "METHOD path-substring". */
function fake(routes: [string, (c: Call) => unknown, number?][]): { t: MetaTransport; calls: Call[] } {
  const calls: Call[] = []
  const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
    const u = new URL(String(url))
    const method = init?.method ?? "GET"
    const params =
      method === "GET" ? u.searchParams
      : init?.body instanceof URLSearchParams ? init.body
      : init?.body instanceof FormData ? new URLSearchParams([...init.body].map(([k, v]) => [k, typeof v === "string" ? v : `file:${v.type}:${v.size}`]))
      : new URLSearchParams()
    const headers = Object.fromEntries(Object.entries((init?.headers ?? {}) as Record<string, string>).map(([k, v]) => [k.toLowerCase(), v]))
    const call = { method, url: u.origin + u.pathname, params, headers }
    calls.push(call)
    for (const [key, fn, status] of routes) {
      const [m, frag] = key.split(" ")
      if (m === method && call.url.includes(frag!)) return new Response(JSON.stringify(fn(call)), { status: status ?? 200 })
    }
    return new Response(JSON.stringify({ error: { message: `no route for ${method} ${call.url}`, code: 1 } }), { status: 400 })
  }) as typeof fetch
  return { t: { fetchImpl, sleep: async () => undefined }, calls }
}

async function file(): Promise<{ dir: string; path: string }> {
  const dir = await mkdtemp(join(tmpdir(), "yf-meta-"))
  const path = join(dir, "short.mp4")
  await writeFile(path, Buffer.alloc(2048, 1))
  return { dir, path }
}

describe("Meta client", () => {
  test("Facebook login link asks for the Page permissions only, with the state", () => {
    const u = new URL(loginUrl("st8", cfg))
    assert.match(u.pathname, /\/v27\.0\/dialog\/oauth$/)
    assert.equal(u.searchParams.get("state"), "st8")
    assert.equal(u.searchParams.get("redirect_uri"), cfg.redirectUri)
    assert.doesNotMatch(u.searchParams.get("scope")!, /instagram/)
    assert.match(u.searchParams.get("scope")!, /pages_manage_posts/)
  })

  test("Facebook login: code -> long-lived token -> Pages", async () => {
    const { t, calls } = fake([
      ["GET oauth/access_token", (c) => ({ access_token: c.params.get("grant_type") ? "LONG" : "SHORT" })],
      ["GET /me/accounts", () => ({ data: [{ id: "p1", name: "Curious", tasks: ["CREATE_CONTENT"], access_token: "PT1", instagram_business_account: { id: "ig9", username: "curious" } }, { id: "p2", name: "Other", access_token: "PT2" }] })],
    ])
    const pages = await completeLogin("CODE", cfg, t)
    assert.deepEqual(pages.map((p) => [p.id, p.token, p.canPublish]), [["p1", "PT1", true], ["p2", "PT2", true]])
    assert.equal(calls[1]!.params.get("fb_exchange_token"), "SHORT")
    assert.equal(calls[2]!.params.get("access_token"), "LONG")
  })

  test("Instagram Reel: quota, container, binary upload, wait, publish, permalink", async () => {
    const { dir, path } = await file()
    let polls = 0
    const { t, calls } = fake([
      ["GET content_publishing_limit", () => ({ data: [{ quota_usage: 2, config: { quota_total: 50 } }] })],
      ["POST /ig1/media_publish", () => ({ id: "m77" })],
      ["POST /ig1/media", () => ({ id: "c55" })],
      ["POST rupload.facebook.com/ig-api-upload", () => ({ success: true })],
      ["GET /c55", () => ({ status_code: ++polls < 2 ? "IN_PROGRESS" : "FINISHED" })],
      ["GET /m77", () => ({ permalink: "https://www.instagram.com/reel/abc/" })],
    ])
    const containers: string[] = []
    try {
      const r = await publishInstagramReel({ filePath: path, caption: "Hello #space", shareToFeed: true, coverAtSec: 1.5, onContainer: (id) => void containers.push(id), onProgress: () => undefined }, cfg, t)
      assert.deepEqual(r, { mediaId: "m77", permalink: "https://www.instagram.com/reel/abc/" })
      assert.deepEqual(containers, ["c55"])
      const create = calls.find((c) => c.url.endsWith("/ig1/media"))!
      assert.equal(create.params.get("media_type"), "REELS")
      assert.equal(create.params.get("upload_type"), "resumable")
      assert.equal(create.params.get("thumb_offset"), "1500")
      // Instagram Login: its own host and token, never the Page token.
      assert.ok(create.url.startsWith("https://graph.instagram.com/v27.0/"))
      assert.equal(create.params.get("access_token"), IG_TOKEN)
      assert.ok(!create.params.get("appsecret_proof"))
      const up = calls.find((c) => c.url.includes("rupload"))!
      assert.equal(up.headers.authorization, `OAuth ${IG_TOKEN}`)
      assert.equal(up.headers.file_size, "2048")
      assert.equal(up.headers.offset, "0")
      assert.equal(calls.filter((c) => c.url.endsWith("media_publish")).length, 1)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  test("Instagram resume never publishes a container that is already published", async () => {
    const { dir, path } = await file()
    const { t, calls } = fake([
      ["GET /c55", () => ({ status_code: "PUBLISHED" })],
      ["GET /ig1/media", () => ({ data: [{ id: "m1", permalink: "https://www.instagram.com/reel/x/" }] })],
    ])
    try {
      const r = await publishInstagramReel({ filePath: path, caption: "x", shareToFeed: true, coverAtSec: 0, resumeContainerId: "c55", onContainer: () => undefined, onProgress: () => undefined }, cfg, t)
      assert.equal(r.mediaId, "m1")
      assert.equal(calls.filter((c) => c.method === "POST").length, 0)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  test("Instagram connect: the token's account, saved with the renewal time", async () => {
    const { t, calls } = fake([["GET graph.instagram.com/v27.0/me", () => ({ user_id: "1784", username: "curiousnotebook" })]])
    const acc = await instagramAccount(IG_TOKEN, t)
    assert.deepEqual(acc, { userId: "1784", username: "curiousnotebook" })
    assert.equal(calls[0]!.params.get("access_token"), IG_TOKEN)
    const env = envForInstagram(IG_TOKEN, acc, new Date("2026-12-11T00:00:00Z"))
    assert.deepEqual(env, { INSTAGRAM_TOKEN: IG_TOKEN, INSTAGRAM_USER_ID: "1784", INSTAGRAM_USERNAME: "curiousnotebook", INSTAGRAM_TOKEN_RENEWED_AT: "2026-12-11T00:00:00.000Z" })
  })

  test("Instagram token renews only when a week old, and a failed renewal keeps the old token", async () => {
    const NEW = "IGAB" + "y".repeat(60)
    const { t, calls } = fake([["GET refresh_access_token", (c) => (c.params.get("grant_type") === "ig_refresh_token" ? { access_token: NEW, expires_in: 5184000 } : {})]])
    const day = 24 * 3600_000
    const base = Date.parse(cfg.igTokenRenewedAt)
    assert.equal(await renewInstagramToken(cfg, t, base + 3 * day), null)
    assert.equal(calls.length, 0)
    assert.deepEqual(await renewInstagramToken(cfg, t, base + 8 * day), { INSTAGRAM_TOKEN: NEW, INSTAGRAM_TOKEN_RENEWED_AT: new Date(base + 8 * day).toISOString() })
    const broken = fake([["GET refresh_access_token", () => ({ error: { message: "expired", code: 190 } }), 400]])
    assert.equal(await renewInstagramToken(cfg, broken.t, base + 8 * day), null)
    assert.equal(await renewInstagramToken({ ...cfg, igToken: "" }, broken.t, base + 8 * day), null)
  })

  test("Facebook picture post: one multipart POST with the picture, text and Page token, then the link", async () => {
    const { t, calls } = fake([
      ["POST /page1/photos", () => ({ id: "ph1", post_id: "page1_99" })],
      ["GET /page1_99", () => ({ permalink_url: "https://www.facebook.com/curio/posts/99" })],
    ])
    const r = await publishFacebookPhoto({ image: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4, 5]), mime: "image/png", fileName: "post.png", message: "Hi, we're Curiosaurus" }, cfg, t)
    assert.deepEqual(r, { postId: "page1_99", permalink: "https://www.facebook.com/curio/posts/99" })
    const post = calls.find((c) => c.method === "POST")!
    assert.equal(post.params.get("message"), "Hi, we're Curiosaurus")
    assert.equal(post.params.get("published"), "true")
    assert.equal(post.params.get("access_token"), TOKEN)
    assert.equal(post.params.get("source"), "file:image/png:9")
    assert.equal(calls.filter((c) => c.method === "POST").length, 1)
    // A dropped connection is never retried and says the post may already be up.
    const down = { fetchImpl: (async () => { throw new Error("socket hang up") }) as typeof fetch, sleep: async () => undefined }
    await assert.rejects(publishFacebookPhoto({ image: new Uint8Array(9), mime: "image/png", fileName: "p.png", message: "x" }, cfg, down), /may already be up/)
  })

  test("Instagram refuses at the daily cap", async () => {
    const { dir, path } = await file()
    const { t, calls } = fake([["GET content_publishing_limit", () => ({ data: [{ quota_usage: 50, config: { quota_total: 50 } }] })]])
    try {
      await assert.rejects(publishInstagramReel({ filePath: path, caption: "x", shareToFeed: true, coverAtSec: 0, onContainer: () => undefined, onProgress: () => undefined }, cfg, t), /daily API posting limit/)
      assert.equal(calls.filter((c) => c.method === "POST").length, 0)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  test("Facebook Reel: start, upload, finish as PUBLISHED, wait, permalink", async () => {
    const { dir, path } = await file()
    let polls = 0
    const { t, calls } = fake([
      ["POST /page1/video_reels", (c) => (c.params.get("upload_phase") === "start" ? { video_id: "v9", upload_url: "https://rupload.facebook.com/video-upload/v27.0/v9" } : { success: true })],
      ["POST rupload.facebook.com/video-upload", () => ({ success: true })],
      ["GET /v9", (c) => (c.params.get("fields") === "status" ? { status: ++polls < 2 ? { video_status: "processing" } : { video_status: "ready", publishing_phase: { status: "complete" } } } : { permalink_url: "/reel/v9" })],
    ])
    try {
      const r = await publishFacebookReel({ filePath: path, description: "Hi", onVideo: () => undefined, onProgress: () => undefined }, cfg, t)
      assert.deepEqual(r, { videoId: "v9", permalink: "https://www.facebook.com/reel/v9", processing: false })
      const finish = calls.find((c) => c.params.get("upload_phase") === "finish")!
      assert.equal(finish.params.get("video_state"), "PUBLISHED")
      assert.equal(finish.params.get("description"), "Hi")
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  test("errors are mapped to plain advice and never contain the token", async () => {
    const old = process.env.META_PAGE_TOKEN
    process.env.META_PAGE_TOKEN = TOKEN
    try {
      assert.match(mapMetaError({ error: { code: 190, message: "expired" } }, 400).message, /Connect it again on the Connections page/)
      assert.match(mapMetaError({ error: { code: 200, message: "needs pages_manage_posts" } }, 403).message, /missing a permission/)
      assert.match(mapMetaError({ error: { code: 4, message: "x" } }, 400).message, /rate limit/)
      const e = mapMetaError({ error: { code: 1, message: `bad access_token=${TOKEN} here ${TOKEN}` } }, 400)
      assert.doesNotMatch(e.message, new RegExp(TOKEN))
    } finally {
      process.env.META_PAGE_TOKEN = old
    }
    const { dir, path } = await file()
    const { t } = fake([
      ["GET content_publishing_limit", () => ({ data: [] })],
      ["POST /ig1/media", () => ({ error: { code: 1, message: `boom ${IG_TOKEN}` } }), 400],
    ])
    try {
      await assert.rejects(publishInstagramReel({ filePath: path, caption: "x", shareToFeed: true, coverAtSec: 0, onContainer: () => undefined, onProgress: () => undefined }, cfg, t), (err: Error) => !err.message.includes(IG_TOKEN))
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
