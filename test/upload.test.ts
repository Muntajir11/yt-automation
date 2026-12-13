import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { consentUrl, saveRefreshToken, uploadEpisodeFolder, type UploadProgress } from "../src/modules/youtube/uploader.js"

async function episodeFolder(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "yf-up-"))
  await writeFile(join(dir, "video.mp4"), Buffer.alloc(9 * 1024 * 1024, 1)) // > one 8 MB chunk
  await writeFile(join(dir, "short.mp4"), Buffer.alloc(1000, 2))
  await writeFile(join(dir, "thumbnail.jpg"), Buffer.from("jpg"))
  await writeFile(join(dir, "narration.srt"), "1\n00:00:00,000 --> 00:00:01,000\nHi\n")
  await writeFile(join(dir, "youtube.json"), JSON.stringify({
    titles: ["Main title"], description: "Desc", tags: ["a", "b"], categoryId: "27",
    short: { title: "Short title", description: "Short desc #shorts", hashtags: ["#shorts"] },
  }))
  return dir
}

/** `processing` is what videos.list reports on successive checks (the last value repeats). */
function fakeYouTube(processing: string[] = ["succeeded"]) {
  let checks = 0
  const calls: { url: string; method: string; body?: string; headers: Record<string, string> }[] = []
  let ids = 0
  const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url)
    const headers = Object.fromEntries(Object.entries((init?.headers ?? {}) as Record<string, string>).map(([k, v]) => [k.toLowerCase(), v]))
    const body = typeof init?.body === "string" ? init.body : undefined
    calls.push({ url: u, method: init?.method ?? "GET", body, headers })
    if (u.includes("oauth2.googleapis.com/token")) return new Response(JSON.stringify({ access_token: "AT" }), { status: 200 })
    if (u.includes("uploadType=resumable")) return new Response("", { status: 200, headers: { location: `https://upload.test/session${++ids}` } })
    if (u.startsWith("https://upload.test/session")) {
      const [, range] = /bytes (\d+-\d+)\/(\d+)/.exec(headers["content-range"]!)!
      const [, end] = range!.split("-").map(Number)
      const total = Number(/\/(\d+)$/.exec(headers["content-range"]!)![1])
      if (end! + 1 < total) return new Response("", { status: 308, headers: { range: `bytes=0-${end}` } })
      return new Response(JSON.stringify({ id: `vid${u.slice(-1)}` }), { status: 200 })
    }
    if (u.includes("/youtube/v3/videos?")) {
      const status = processing[Math.min(checks++, processing.length - 1)]
      return new Response(JSON.stringify({ items: [{ processingDetails: { processingStatus: status }, status: { uploadStatus: status === "succeeded" ? "processed" : "uploaded" } }] }), { status: 200 })
    }
    if (u.includes("thumbnails/set")) return new Response("{}", { status: 200 })
    if (u.includes("/captions")) return new Response(JSON.stringify({ id: "cap1" }), { status: 200 })
    return new Response("nope", { status: 404 })
  }) as typeof fetch
  return { calls, fetchImpl }
}

describe("youtube upload", () => {
  test("uploads video in chunks with all fields, then thumbnail, captions and Short, all private; a second run uploads nothing", async () => {
    const old = { ...process.env }
    Object.assign(process.env, { GOOGLE_CLIENT_ID: "cid", GOOGLE_CLIENT_SECRET: "sec", YOUTUBE_REFRESH_TOKEN: "rt" })
    const dir = await episodeFolder()
    try {
      const yt = fakeYouTube()
      const progress: UploadProgress[] = []
      const rec = await uploadEpisodeFolder(dir, (p) => progress.push(p), { fetchImpl: yt.fetchImpl })
      assert.equal(rec.video?.id, "vid1")
      assert.equal(rec.short?.id, "vid2")
      assert.deepEqual(rec.captions, { id: "cap1" })
      assert.ok(rec.thumbnail && "setAt" in rec.thumbnail)

      const inits = yt.calls.filter((c) => c.url.includes("uploadType=resumable"))
      const main = JSON.parse(inits[0]!.body!)
      assert.equal(main.snippet.title, "Main title")
      assert.deepEqual(main.snippet.tags, ["a", "b"])
      assert.equal(main.snippet.categoryId, "27")
      assert.equal(main.status.privacyStatus, "private")
      assert.equal(main.status.selfDeclaredMadeForKids, false)
      assert.equal(JSON.parse(inits[1]!.body!).snippet.title, "Short title")
      assert.equal(JSON.parse(inits[1]!.body!).status.privacyStatus, "private")
      assert.equal(yt.calls.filter((c) => c.url === "https://upload.test/session1").length, 2) // 9 MB in two chunks
      assert.ok(progress.some((p) => p.phase === "video" && p.percent > 2 && p.percent < 72))
      assert.equal(progress.at(-1)!.percent, 100)
      assert.equal(JSON.parse(await readFile(join(dir, "upload.json"), "utf8")).video.id, "vid1")

      const again = fakeYouTube()
      await uploadEpisodeFolder(dir, () => {}, { fetchImpl: again.fetchImpl })
      assert.equal(again.calls.filter((c) => c.url.includes("uploadType=resumable")).length, 0)
    } finally {
      process.env = old
      await rm(dir, { recursive: true, force: true })
    }
  })

  test("a Short gets its vertical cover only after YouTube has processed it; a timeout is recorded and retried", async () => {
    const old = { ...process.env }
    Object.assign(process.env, { GOOGLE_CLIENT_ID: "cid", GOOGLE_CLIENT_SECRET: "sec", YOUTUBE_REFRESH_TOKEN: "rt" })
    const dir = await mkdtemp(join(tmpdir(), "yf-short-"))
    await writeFile(join(dir, "short.mp4"), Buffer.alloc(1000, 2))
    await writeFile(join(dir, "cover.jpg"), Buffer.from("vertical"))
    await writeFile(join(dir, "youtube.json"), JSON.stringify({ titles: ["T"], description: "D", tags: ["a"], categoryId: "27", short: { title: "S", description: "SD", hashtags: [] } }))
    try {
      // the first run gives up while YouTube is still processing: the error is kept, nothing is set
      const slow = fakeYouTube(["processing", "processing", "processing"])
      const first = await uploadEpisodeFolder(dir, () => {}, { fetchImpl: slow.fetchImpl, only: "short", pollMs: 1, processingTimeoutMs: 0 })
      assert.equal(first.short?.id, "vid1")
      assert.ok(first.shortThumbnail && "error" in first.shortThumbnail && /still processing/.test(first.shortThumbnail.error))
      assert.equal(slow.calls.filter((c) => c.url.includes("thumbnails/set")).length, 0)

      // the next run does not upload the Short again; it waits for "succeeded", then sets cover.jpg on the Short
      const yt = fakeYouTube(["processing", "succeeded"])
      const rec = await uploadEpisodeFolder(dir, () => {}, { fetchImpl: yt.fetchImpl, only: "short", pollMs: 1 })
      assert.equal(yt.calls.filter((c) => c.url.includes("uploadType=resumable")).length, 0)
      const order = yt.calls.map((c) => (c.url.includes("/videos?") ? "check" : c.url.includes("thumbnails/set") ? "set" : "")).filter(Boolean)
      assert.deepEqual(order, ["check", "check", "set"])
      assert.ok(yt.calls.find((c) => c.url.includes("thumbnails/set"))!.url.includes("videoId=vid1"))
      assert.ok(rec.shortThumbnail && "setAt" in rec.shortThumbnail && rec.shortThumbnail.file === "cover.jpg")

      const again = fakeYouTube(["succeeded"])
      await uploadEpisodeFolder(dir, () => {}, { fetchImpl: again.fetchImpl, only: "short", pollMs: 1 })
      assert.equal(again.calls.filter((c) => c.url.includes("thumbnails/set")).length, 0)
    } finally {
      process.env = old
      await rm(dir, { recursive: true, force: true })
    }
  })

  test("without a refresh token it asks to connect YouTube first", async () => {
    const old = { ...process.env }
    Object.assign(process.env, { GOOGLE_CLIENT_ID: "cid", GOOGLE_CLIENT_SECRET: "sec" })
    delete process.env.YOUTUBE_REFRESH_TOKEN
    const dir = await episodeFolder()
    try {
      await assert.rejects(() => uploadEpisodeFolder(dir, () => {}, { fetchImpl: fakeYouTube().fetchImpl }), /Connect YouTube/)
    } finally {
      process.env = old
      await rm(dir, { recursive: true, force: true })
    }
  })

  test("consent link asks for offline upload access; the token is saved into .env", async () => {
    const old = { ...process.env }
    Object.assign(process.env, { GOOGLE_CLIENT_ID: "cid", YOUTUBE_REDIRECT_URI: "http://127.0.0.1:3000/api/youtube/callback" })
    const dir = await mkdtemp(join(tmpdir(), "yf-env-"))
    try {
      const u = new URL(consentUrl("st"))
      assert.equal(u.searchParams.get("access_type"), "offline")
      assert.equal(u.searchParams.get("state"), "st")
      assert.match(u.searchParams.get("scope")!, /youtube\.upload/)
      const env = join(dir, ".env")
      await writeFile(env, "A=1\nYOUTUBE_REFRESH_TOKEN=\nB=2\n")
      await saveRefreshToken("newtok", env)
      assert.equal(await readFile(env, "utf8"), "A=1\nYOUTUBE_REFRESH_TOKEN=newtok\nB=2\n")
    } finally {
      process.env = old
      await rm(dir, { recursive: true, force: true })
    }
  })
})
