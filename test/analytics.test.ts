import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { AnalyticsScopeMissing, collectReports, isoSeconds, notesFor, reportMarkdown, steepestDrop } from "../src/modules/youtube/analytics.js"

async function workspace(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "yf-an-"))
  const out = join(dir, "output", "episode-7-test-film")
  await mkdir(out, { recursive: true })
  await writeFile(join(out, "upload.json"), JSON.stringify({
    video: { id: "VID", url: "u", uploadedAt: "2026-12-01T10:00:00Z" },
    short: { id: "SHO", url: "u", uploadedAt: "2026-12-01T10:01:00Z" },
  }))
  const studio = join(dir, "studio", "episode-7")
  await mkdir(join(studio, "audio"), { recursive: true })
  await mkdir(join(studio, "film", "storyboard"), { recursive: true })
  await writeFile(join(studio, "audio", "voice.json"), JSON.stringify({
    mainWords: [
      { text: "The", startSec: 58, endSec: 58.3 }, { text: "boring", startSec: 58.3, endSec: 59 }, { text: "part.", startSec: 59, endSec: 60 },
      { text: "Far", startSec: 90, endSec: 91 },
    ],
    shortWords: [{ text: "Look!", startSec: 2, endSec: 3 }],
    sections: [{ heading: "Opening", startSec: 0, endSec: 50 }, { heading: "The Middle", startSec: 50, endSec: 100 }],
  }))
  await writeFile(join(studio, "film", "storyboard", "shots.json"), JSON.stringify([
    { n: 1, still: "a.png", line: "x", seconds: 55 }, { n: 2, still: "b.png", line: "y", seconds: 45, notes: "robot at the desk" },
  ]))
  return dir
}

function fakeYouTube(opts: { analytics403?: string } = {}) {
  const calls: string[] = []
  const fetchImpl = (async (url: string | URL | Request) => {
    const u = String(url)
    calls.push(u)
    if (u.includes("oauth2.googleapis.com/token")) return new Response(JSON.stringify({ access_token: "AT" }), { status: 200 })
    if (u.includes("/youtube/v3/videos?")) return new Response(JSON.stringify({ items: [
      { id: "VID", snippet: { title: "The Film", publishedAt: "2026-12-01T10:00:00Z" }, contentDetails: { duration: "PT2M" }, status: { privacyStatus: "public" } },
      { id: "SHO", snippet: { title: "The Short", publishedAt: "2026-12-01T10:01:00Z" }, contentDetails: { duration: "PT30S" }, status: { privacyStatus: "public" } },
    ] }), { status: 200 })
    if (u.startsWith("https://youtubeanalytics.googleapis.com/v2/reports")) {
      if (opts.analytics403) return new Response(opts.analytics403, { status: 403 })
      const q = new URL(u).searchParams
      const short = q.get("filters") === "video==SHO"
      if (q.get("dimensions") === "elapsedVideoTimeRatio")
        return new Response(JSON.stringify({ rows: [[0, 1.2, 0.5], [0.25, 0.8, 0.5], [0.45, 0.7, 0.5], [0.5, 0.3, 0.4], [0.75, 0.25, 0.5]] }), { status: 200 })
      // views, engagedViews, minutes, avgDuration, avg%, subs, likes, comments
      return new Response(JSON.stringify({ rows: [short ? [1000, 300, 200, 12, 40, 2, 30, 1] : [500, 450, 600, 70, 25, 5, 40, 6]] }), { status: 200 })
    }
    return new Response("nope", { status: 404 })
  }) as typeof fetch
  return { calls, fetchImpl }
}

const env = { GOOGLE_CLIENT_ID: "cid", GOOGLE_CLIENT_SECRET: "sec", YOUTUBE_REFRESH_TOKEN: "rt" }

describe("youtube analytics", () => {
  test("isoSeconds and steepestDrop", () => {
    assert.equal(isoSeconds("PT8M3S"), 483)
    assert.equal(isoSeconds("PT1H"), 3600)
    const drop = steepestDrop([{ ratio: 0, watch: 1.5, relative: 0 }, { ratio: 0.1, watch: 0.9, relative: 0 }, { ratio: 0.2, watch: 0.8, relative: 0 }, { ratio: 0.3, watch: 0.4, relative: 0 }], 100)
    assert.deepEqual(drop, { atSec: 30, fromWatch: 0.8, toWatch: 0.4 })
    assert.equal(steepestDrop([], 100), undefined)
  })

  test("matches uploads to episodes, ties the drop to the words and shot, writes plain notes", async () => {
    const old = { ...process.env }
    Object.assign(process.env, env)
    const dir = await workspace()
    try {
      const yt = fakeYouTube()
      const reports = await collectReports({ fetchImpl: yt.fetchImpl, outputDir: join(dir, "output"), studioDir: join(dir, "studio"), today: new Date("2026-12-13T08:00:00Z") })
      assert.equal(reports.length, 2)
      const film = reports.find((r) => r.kind === "video")!
      assert.equal(film.episode, 7)
      assert.equal(film.durationSec, 120)
      assert.equal(film.lifetime.views, 500)
      assert.deepEqual(film.drop, { atSec: 60, fromWatch: 0.7, toWatch: 0.3 })
      assert.equal(film.moment?.section, "The Middle")
      assert.equal(film.moment?.line, "The boring part.")
      assert.match(film.moment?.shot ?? "", /shot 2: robot at the desk/)
      const short = reports.find((r) => r.kind === "short")!
      assert.equal(short.moment?.line, undefined) // drop at 15 s, no short words near it

      // read-only: every analytics call is a GET for this channel, with dates
      const an = yt.calls.filter((u) => u.includes("youtubeanalytics"))
      assert.ok(an.every((u) => new URL(u).searchParams.get("ids") === "channel==MINE"))
      assert.ok(an.some((u) => new URL(u).searchParams.get("startDate") === "2026-12-01"))

      const notes = notesFor(film).join("\n")
      assert.match(notes, /watch 25% on average/)
      assert.match(notes, /Steepest drop at 1:00: 70% -> 30%.*section "The Middle".*"The boring part\."/)
      assert.match(notesFor(short).join("\n"), /30% of plays became engaged views/)

      const { markdown, summary } = reportMarkdown("2026-12-13", reports)
      assert.match(markdown, /# Daily report, 2026-12-13/)
      assert.match(markdown, /click-through rate/)
      assert.match(summary[0]!, /1500 views/)
    } finally {
      process.env = old
      await rm(dir, { recursive: true, force: true })
    }
  })

  test("a token without the analytics scope says to reconnect YouTube", async () => {
    const old = { ...process.env }
    Object.assign(process.env, env)
    const dir = await workspace()
    try {
      const yt = fakeYouTube({ analytics403: JSON.stringify({ error: { status: "PERMISSION_DENIED", message: "Request had insufficient authentication scopes." } }) })
      await assert.rejects(collectReports({ fetchImpl: yt.fetchImpl, outputDir: join(dir, "output"), studioDir: join(dir, "studio") }), (e) => e instanceof AnalyticsScopeMissing && /Connect YouTube/.test(e.message))
    } finally {
      process.env = old
      await rm(dir, { recursive: true, force: true })
    }
  })

  test("no views on a private video says so", () => {
    const zero = { views: 0, engagedViews: 0, estimatedMinutesWatched: 0, averageViewDuration: 0, averageViewPercentage: 0, subscribersGained: 0, likes: 0, comments: 0 }
    const notes = notesFor({ id: "x", title: "t", kind: "video", privacy: "private", durationSec: 60, last28: zero, lifetime: zero, retention: [] })
    assert.match(notes[0]!, /private/)
  })
})
