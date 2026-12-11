import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { clearEnvValues, saveEnvValues } from "../src/env-file.js"
import { episodeFields, fieldsHash, mergeFields, readPlatforms, suggestFields, summaryOf, validateFields, writePlatforms } from "../src/modules/social/fields.js"
import { checkFormat, decide, type Probe } from "../src/modules/social/format.js"
import { JobConflict, JobRegistry } from "../src/modules/social/jobs.js"
import { itemStatuses, listEpisodes, resolveEpisode } from "../src/modules/social/library.js"
import { readPosts, updatePost } from "../src/modules/social/posts.js"
import type { YouTubeMeta } from "../src/modules/publish/index.js"

const meta = (): YouTubeMeta => ({
  titles: ["Why Is It So Hard to Get to Mercury?", "Alt"],
  description:
    "Why is it so hard to get to Mercury? It's the closest planet. Yet it takes more energy than Pluto.\n\nThe problem is speed, see https://example.com/a for more.\n\nChapters\n0:00 Intro\n\nSources\n- ESA: https://www.esa.int/x\n\nHow this video was made: researched.\n\n#space #Mercury",
  tags: ["mercury", "space"],
  hashtags: ["#space", "#Mercury", "#BepiColombo"],
  chapters: [],
  categoryId: "27",
  categoryName: "Education",
  pinnedComment: "",
  madeForKids: false,
  language: "en",
  alteredOrSyntheticDisclosure: "",
  short: { title: "Mercury is harder than Pluto", description: "Mercury is harder to reach than Pluto. Here's why. https://youtu.be/x #shorts #space", hashtags: ["#shorts", "#space"] },
})

const tmp = () => mkdtemp(join(tmpdir(), "yf-social-"))

describe(".env writer", () => {
  test("replaces, appends, keeps other lines, rejects line breaks", async () => {
    const dir = await tmp()
    const env = join(dir, ".env")
    const old = { ...process.env }
    try {
      await writeFile(env, "# comment\nA=1\nMETA_PAGE_ID=\nB=2\n")
      await Promise.all([saveEnvValues({ META_PAGE_ID: "123" }, env), saveEnvValues({ META_PAGE_TOKEN: "tok$&1" }, env)])
      assert.equal(await readFile(env, "utf8"), "# comment\nA=1\nMETA_PAGE_ID=123\nB=2\nMETA_PAGE_TOKEN=tok$&1\n")
      assert.equal(process.env.META_PAGE_TOKEN, "tok$&1")
      await clearEnvValues(["META_PAGE_ID"], env)
      assert.match(await readFile(env, "utf8"), /^META_PAGE_ID=$/m)
      assert.throws(() => saveEnvValues({ X: "a\nB=evil" }, env), /line break/)
    } finally {
      process.env = old
      await rm(dir, { recursive: true, force: true })
    }
  })
})

describe("platform fields", () => {
  test("Instagram caption: hook first, no links, link in bio, at most 5 hashtags, no #shorts", () => {
    const f = suggestFields({ meta: meta() })
    const c = f.instagram_reel.caption
    assert.match(c.split("\n")[0]!, /^Mercury is harder to reach than Pluto/)
    assert.doesNotMatch(c, /https?:/)
    assert.match(c, /link in bio/)
    assert.doesNotMatch(c, /#shorts/i)
    assert.ok((c.match(/#\w+/g) ?? []).length <= 5)
    assert.deepEqual(validateFields("instagram_reel", f).filter((i) => i.level === "fail"), [])
  })

  test("summary stops before chapters and sources; Facebook video keeps the sources", () => {
    assert.doesNotMatch(summaryOf(meta().description), /Chapters|esa\.int|example\.com/)
    const f = suggestFields({ meta: meta() })
    assert.match(f.facebook_video.description, /esa\.int/)
    assert.equal(f.youtube.title, "Why Is It So Hard to Get to Mercury?")
  })

  test("limits produce fails and warnings", () => {
    const f = suggestFields({ meta: meta() })
    f.instagram_reel.caption = `${"x".repeat(2201)}`
    assert.ok(validateFields("instagram_reel", f).some((i) => i.level === "fail"))
    f.instagram_reel.caption = `hi https://a.b ${Array.from({ length: 8 }, (_, i) => `#t${i}`).join(" ")}`
    const issues = validateFields("instagram_reel", f)
    assert.ok(issues.some((i) => /clickable/.test(i.message)) && issues.some((i) => /3 to 5/.test(i.message)))
    f.youtube.tags = Array.from({ length: 60 }, (_, i) => `tag number ${i}`)
    assert.ok(validateFields("youtube_video", f).some((i) => i.field === "tags"))
    f.youtube.title = "a <b>"
    assert.ok(validateFields("youtube_video", f).some((i) => /< or >/.test(i.message)))
  })

  test("without youtube.json the script title and description.txt are used", () => {
    const f = suggestFields({ scriptTitle: "Old Episode", descriptionTxt: "A short story about bridges. It fell." })
    assert.equal(f.youtube.title, "Old Episode")
    assert.match(f.facebook_reel.description, /bridges/)
  })

  test("edits are saved, merged, reset, and change the hash", async () => {
    const dir = await tmp()
    try {
      await writeFile(join(dir, "youtube.json"), JSON.stringify(meta()))
      const before = await episodeFields(dir)
      await writePlatforms(dir, "instagram_reel", { caption: "  My own caption\r\n#space ", bogus: 1 })
      const raw = JSON.parse(await readFile(join(dir, "platforms.json"), "utf8"))
      assert.deepEqual(raw.instagram_reel, { caption: "My own caption\n#space" })
      const after = await episodeFields(dir)
      assert.equal(after.fields.instagram_reel.caption, "My own caption\n#space")
      assert.deepEqual(after.edited.instagram_reel, ["caption"])
      assert.notEqual(fieldsHash("instagram_reel", after.fields), fieldsHash("instagram_reel", before.fields))
      await writePlatforms(dir, "instagram_reel", { caption: null })
      assert.equal((await readPlatforms(dir)).instagram_reel, undefined)
      await assert.rejects(writePlatforms(dir, "youtube", { thumbnail: "../../etc.jpg" }), /thumbnail/)
      await assert.rejects(writePlatforms(dir, "youtube", { tags: "not a list" }), /wrong type/)
      const { fields } = mergeFields(before.suggested, { version: 1, youtube: { title: "" } })
      assert.equal(fields.youtube.title, before.suggested.youtube.title)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})

describe("format checks", () => {
  const short: Probe = { durationSec: 28.9, sizeBytes: 5_900_000, formatName: "mov,mp4,m4a,3gp,3g2,mj2", video: { codec: "h264", width: 1080, height: 1920, fps: 24, pixFmt: "yuvj420p", bitrate: 1_500_000 }, audio: { codec: "aac", sampleRate: 48000, channels: 2 } }

  test("a pipeline Short passes Instagram and Facebook Reels (yuvj420p is only a warning)", () => {
    for (const item of ["instagram_reel", "facebook_reel"] as const) {
      const checks = checkFormat(item, short)
      assert.equal(decide(checks), "none", item)
      assert.equal(checks.find((c) => c.id === "pixfmt")!.level, "warn")
    }
  })

  test("wrong shape is converted; too long for a Facebook Reel is blocked", () => {
    const wide = { ...short, video: { ...short.video!, width: 1920, height: 1080, fps: 20 }, audio: { codec: "mp3", sampleRate: 44100, channels: 1 } }
    assert.equal(decide(checkFormat("facebook_reel", wide)), "transcode")
    assert.equal(decide(checkFormat("facebook_reel", { ...short, durationSec: 95 })), "blocked")
    assert.equal(decide(checkFormat("instagram_reel", { ...short, durationSec: 95 })), "none")
    assert.equal(decide(checkFormat("instagram_reel", { ...short, sizeBytes: 320 * 1024 * 1024 })), "transcode")
    assert.equal(decide(checkFormat("facebook_video", { ...short, video: { ...short.video!, width: 1920, height: 1080 }, durationSec: 134 })), "none")
  })
})

describe("posts, jobs and library", () => {
  test("posts.json survives concurrent updates", async () => {
    const dir = await tmp()
    try {
      await Promise.all([updatePost(dir, "instagram_reel", { state: "uploading", remoteId: "c1" }), updatePost(dir, "facebook_reel", { state: "posted", permalink: "p" }), updatePost(dir, "instagram_reel", { attempts: 2 })])
      const doc = await readPosts(dir)
      assert.equal(doc.instagram_reel?.remoteId, "c1")
      assert.equal(doc.instagram_reel?.attempts, 2)
      assert.equal(doc.facebook_reel?.state, "posted")
      await writeFile(join(dir, "posts.json"), "{broken")
      assert.deepEqual(await readPosts(dir), { version: 1 })
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  test("job registry refuses a second run of the same item or lock group", async () => {
    const jobs = new JobRegistry()
    let release!: () => void
    const gate = new Promise<void>((r) => (release = r))
    const job = jobs.start("ep:youtube_video", "ep:youtube", async (report) => {
      report({ phase: "x", percent: 50, message: "half" })
      await gate
    })
    assert.equal(job.status, "running")
    assert.throws(() => jobs.start("ep:youtube_video", "ep:youtube", async () => undefined), JobConflict)
    assert.throws(() => jobs.start("ep:youtube_short", "ep:youtube", async () => undefined), JobConflict)
    release()
    await new Promise((r) => setTimeout(r, 10))
    assert.equal(jobs.get("ep:youtube_video")?.status, "done")
    const failed = jobs.start("ep:instagram_reel", "ep:instagram_reel", async () => {
      throw new Error("boom")
    })
    await new Promise((r) => setTimeout(r, 10))
    assert.equal(failed.status, "error")
    assert.equal(failed.error, "boom")
  })

  test("library lists episode folders newest first, ignores everything else, and refuses unsafe names", async () => {
    const root = await tmp()
    try {
      await mkdir(join(root, "episode-9-old-one"))
      await mkdir(join(root, "episode-14-mercury"))
      await mkdir(join(root, "not-an-episode"))
      await writeFile(join(root, "vfx.mp4"), "x")
      await writeFile(join(root, "episode-14-mercury", "short.mp4"), "x")
      await writeFile(join(root, "episode-14-mercury", "youtube.json"), JSON.stringify(meta()))
      await writeFile(join(root, "episode-14-mercury", "upload.json"), JSON.stringify({ short: { id: "s", url: "https://studio.youtube.com/video/s/edit", uploadedAt: "2026-12-11" } }))
      const list = await listEpisodes(undefined, root)
      assert.deepEqual(list.map((e) => e.folder), ["episode-14-mercury", "episode-9-old-one"])
      assert.equal(list[0]!.title, "Why Is It So Hard to Get to Mercury?")
      const by = Object.fromEntries(list[0]!.items.map((i) => [i.item, i]))
      assert.equal(by.youtube_short!.state, "posted")
      assert.equal(by.youtube_video!.state, "unavailable")
      assert.equal(by.instagram_reel!.state, "idle")
      assert.equal(by.facebook_video!.state, "unavailable")
      assert.equal(await resolveEpisode("episode-14-mercury", root), join(root, "episode-14-mercury"))
      for (const bad of ["..", "episode-1-x/..", "episode-14-mercury/../x", "not-an-episode", "episode-99-missing"]) assert.equal(await resolveEpisode(bad, root), null, bad)
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  test("an interrupted Meta post shows Resume instead of a fresh post", () => {
    const files = { video: true, short: true, thumbnails: [], youtubeJson: true, srt: false }
    const s = itemStatuses("ep", files, {}, { version: 1, instagram_reel: { state: "uploading", remoteId: "c", attempts: 1, error: { message: "net", at: "" } } })
    assert.equal(s.find((i) => i.item === "instagram_reel")!.state, "interrupted")
  })
})
