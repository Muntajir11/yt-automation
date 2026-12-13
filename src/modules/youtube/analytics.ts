import { existsSync } from "node:fs"
import { readdir, readFile } from "node:fs/promises"
import { join } from "node:path"
import { googleAccessToken, type UploadRecord } from "./uploader.js"

/**
 * Read-only daily numbers for the channel's own videos (docs/long-form-pipeline.md 3.8).
 *
 * Current numbers (views, likes, comments, title, tags, duration) come from the Data API v3, which is live. The
 * Analytics API v2 lags 2-3 days, so it is used only for what it alone has: the retention curve, average view %,
 * engaged views and subscribers gained; a video it has no rows for yet is marked "not in yet", never shown as zeros.
 * Each video is matched to its episode folder (output/<ep>/upload.json) so the steepest retention drop can be tied
 * to the words and the shot on screen at that second.
 *
 * Not available from these APIs (YouTube Studio only): Shorts "viewed vs swiped away" and "shown in feed".
 * Thumbnail impressions and their click-through rate exist only in the bulk Reporting API (channel_reach_basic_a1,
 * a daily report job), not here. `engagedViews / views` is the closest proxy for Shorts.
 */

export class AnalyticsScopeMissing extends Error {
  constructor() {
    super("YouTube is connected without the analytics permission: press Connect YouTube on the dashboard once more and allow it.")
  }
}

export const LAG_NOTE = "analytics not in yet (2-3 day lag)"

/** Live counters from the Data API. */
export interface Live { views: number; likes: number; comments: number }

/** What only the Analytics API has (lifetime, lags 2-3 days). */
export interface Analytics {
  engagedViews: number
  estimatedMinutesWatched: number
  averageViewDuration: number
  averageViewPercentage: number
  subscribersGained: number
}

const METRICS = ["engagedViews", "estimatedMinutesWatched", "averageViewDuration", "averageViewPercentage", "subscribersGained"] as const

/** One point of the retention curve: share of the video watched (0-1) and the share of starting viewers still there. */
export interface RetentionPoint { ratio: number; watch: number; relative: number }

export interface Drop { atSec: number; fromWatch: number; toWatch: number }

export interface Moment { section?: string; line?: string; shot?: string }

export interface LocalVideo { episode: number; folder: string; kind: "video" | "short"; uploadedAt: string }

/** Views per day since the previous snapshot (when there is one) and since publish. */
export interface Velocity { sinceLast?: number; lastDate?: string; sincePublish: number }

export interface VideoReport {
  id: string
  title: string
  kind: "video" | "short"
  episode?: number
  publishedAt: string
  privacy?: string
  durationSec: number
  tags: string[]
  live: Live
  /** Undefined while the Analytics API has no data for the video yet. */
  analytics?: Analytics
  retention: RetentionPoint[]
  drop?: Drop
  moment?: Moment
  velocity?: Velocity
}

/** One line of reports/daily/stats.json. */
export interface Snapshot { date: string; id: string; views: number; likes: number; comments: number }

const ANALYTICS = "https://youtubeanalytics.googleapis.com/v2/reports"
const DATA = "https://www.googleapis.com/youtube/v3"

async function getJson(url: string, token: string, fetchImpl: typeof fetch): Promise<any> {
  const res = await fetchImpl(url, { headers: { authorization: `Bearer ${token}` } })
  if (res.status === 403) {
    const text = await res.text()
    if (/insufficient|scope/i.test(text)) throw new AnalyticsScopeMissing()
    throw new Error(`YouTube refused the request (HTTP 403): ${text.slice(0, 200)}`)
  }
  if (!res.ok) throw new Error(`YouTube request failed (HTTP ${res.status}): ${(await res.text()).slice(0, 200)}`)
  return res.json()
}

const day = (d: Date) => d.toISOString().slice(0, 10)

/** "PT8M3S" -> 483 */
export function isoSeconds(iso: string): number {
  const m = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?/.exec(iso)
  if (!m) return 0
  return (Number(m[1] ?? 0) * 86400) + (Number(m[2] ?? 0) * 3600) + (Number(m[3] ?? 0) * 60) + Number(m[4] ?? 0)
}

async function analytics(id: string, start: string, end: string, token: string, fetchImpl: typeof fetch): Promise<Analytics | undefined> {
  const q = new URLSearchParams({ ids: "channel==MINE", startDate: start, endDate: end, metrics: METRICS.join(","), filters: `video==${id}` })
  const row: number[] | undefined = (await getJson(`${ANALYTICS}?${q}`, token, fetchImpl)).rows?.[0]
  // No rows, or a row of zeros, means the lagging Analytics API has not caught up with this video yet.
  if (!row || row.every((v) => !Number(v))) return undefined
  return Object.fromEntries(METRICS.map((m, i) => [m, Number(row[i] ?? 0)])) as unknown as Analytics
}

async function retention(id: string, start: string, end: string, token: string, fetchImpl: typeof fetch): Promise<RetentionPoint[]> {
  const q = new URLSearchParams({
    ids: "channel==MINE", startDate: start, endDate: end, dimensions: "elapsedVideoTimeRatio",
    metrics: "audienceWatchRatio,relativeRetentionPerformance", filters: `video==${id}`, sort: "elapsedVideoTimeRatio",
  })
  const body = await getJson(`${ANALYTICS}?${q}`, token, fetchImpl)
  return ((body.rows ?? []) as number[][]).map(([ratio, watch, relative]) => ({ ratio: ratio!, watch: watch!, relative: relative! }))
}

/** The biggest fall between two neighbouring points, skipping the first point (it is inflated by replays). */
export function steepestDrop(curve: RetentionPoint[], durationSec: number): Drop | undefined {
  let best: Drop | undefined
  for (let i = 2; i < curve.length; i++) {
    const fall = curve[i - 1]!.watch - curve[i]!.watch
    if (fall > 0 && (!best || fall > best.fromWatch - best.toWatch))
      best = { atSec: Math.round(curve[i]!.ratio * durationSec * 10) / 10, fromWatch: curve[i - 1]!.watch, toWatch: curve[i]!.watch }
  }
  return best
}

/** videoId -> its episode folder, from every output/episode-N-* /upload.json. */
export async function localVideos(outputDir = "output"): Promise<Map<string, LocalVideo>> {
  const found = new Map<string, LocalVideo>()
  if (!existsSync(outputDir)) return found
  for (const folder of await readdir(outputDir)) {
    const m = /^episode-(\d+)-/.exec(folder)
    const path = join(outputDir, folder, "upload.json")
    if (!m || !existsSync(path)) continue
    const rec = JSON.parse(await readFile(path, "utf8")) as UploadRecord
    for (const kind of ["video", "short"] as const) {
      const v = rec[kind]
      if (v?.id) found.set(v.id, { episode: Number(m[1]), folder: join(outputDir, folder), kind, uploadedAt: v.uploadedAt })
    }
  }
  return found
}

const readJsonIf = async <T>(path: string): Promise<T | undefined> => (existsSync(path) ? (JSON.parse(await readFile(path, "utf8")) as T) : undefined)

/** What was said and shown around `sec` in studio/episode-N (audio/voice.json word timings, film/storyboard/shots.json). */
export async function momentAt(studioEpisodeDir: string, kind: "video" | "short", sec: number): Promise<Moment> {
  type Word = { text: string; startSec: number; endSec: number }
  const voice = await readJsonIf<{ mainWords?: Word[]; shortWords?: Word[]; sections?: { heading: string; startSec?: number; endSec?: number }[] }>(join(studioEpisodeDir, "audio", "voice.json"))
  const moment: Moment = {}
  const words = (kind === "short" ? voice?.shortWords : voice?.mainWords) ?? []
  const near = words.filter((w) => w.endSec >= sec - 3 && w.startSec <= sec + 3)
  if (near.length) moment.line = near.map((w) => w.text).join(" ")
  if (kind === "video") {
    const section = voice?.sections?.find((s) => (s.startSec ?? Infinity) <= sec && sec < (s.endSec ?? -Infinity))
    if (section) moment.section = section.heading
    const shots = await readJsonIf<{ n: number; line: string; seconds: number; notes?: string }[]>(join(studioEpisodeDir, "film", "storyboard", "shots.json"))
    let t = 0
    for (const s of shots ?? []) {
      if (sec < t + s.seconds) { moment.shot = `shot ${s.n}${s.notes ? `: ${s.notes}` : ""}`; break }
      t += s.seconds
    }
  }
  return moment
}

/** Every video uploaded from output/: live counters, plus the lagging analytics and retention curve when they exist. */
export async function collectReports(opts: { fetchImpl?: typeof fetch; outputDir?: string; studioDir?: string; today?: Date } = {}): Promise<VideoReport[]> {
  const fetchImpl = opts.fetchImpl ?? fetch
  const local = await localVideos(opts.outputDir)
  if (!local.size) return []
  const token = await googleAccessToken(fetchImpl)
  const ids = [...local.keys()]
  const meta = new Map<string, any>()
  for (let i = 0; i < ids.length; i += 50) {
    const q = new URLSearchParams({ part: "statistics,snippet,contentDetails,status", id: ids.slice(i, i + 50).join(",") })
    for (const item of (await getJson(`${DATA}/videos?${q}`, token, fetchImpl)).items ?? []) meta.set(item.id, item)
  }
  const end = day(opts.today ?? new Date())
  const reports: VideoReport[] = []
  for (const [id, lv] of local) {
    const m = meta.get(id)
    if (!m) continue // deleted on YouTube
    const publishedAt: string = m.snippet?.publishedAt ?? lv.uploadedAt
    const durationSec = isoSeconds(m.contentDetails?.duration ?? "")
    const start = publishedAt.slice(0, 10)
    const curve = await retention(id, start, end, token, fetchImpl)
    const drop = steepestDrop(curve, durationSec)
    const studio = join(opts.studioDir ?? "studio", `episode-${lv.episode}`)
    reports.push({
      id, title: m.snippet?.title ?? id, kind: lv.kind, episode: lv.episode, publishedAt, privacy: m.status?.privacyStatus, durationSec,
      tags: m.snippet?.tags ?? [],
      live: { views: Number(m.statistics?.viewCount ?? 0), likes: Number(m.statistics?.likeCount ?? 0), comments: Number(m.statistics?.commentCount ?? 0) },
      analytics: await analytics(id, start, end, token, fetchImpl),
      retention: curve, drop,
      moment: drop && existsSync(studio) ? await momentAt(studio, lv.kind, drop.atSec) : undefined,
    })
  }
  return reports
}

/**
 * Fills each report's velocity from the snapshot history and returns the history with today's snapshot
 * (one per video per day; a second run on the same day replaces that day's entry).
 */
export function applyHistory(history: Snapshot[], reports: VideoReport[], date: string): Snapshot[] {
  const days = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86400_000
  for (const r of reports) {
    const prev = history.filter((s) => s.id === r.id && s.date < date).sort((a, b) => a.date.localeCompare(b.date)).at(-1)
    const sincePublish = r.live.views / Math.max(days(r.publishedAt, `${date}T23:59:59Z`), 1)
    r.velocity = { sincePublish: Math.round(sincePublish) }
    if (prev) Object.assign(r.velocity, { sinceLast: Math.round((r.live.views - prev.views) / days(prev.date, date)), lastDate: prev.date })
  }
  const today = new Set(reports.map((r) => r.id))
  return [
    ...history.filter((s) => !(s.date === date && today.has(s.id))),
    ...reports.map((r) => ({ date, id: r.id, ...r.live })),
  ]
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`
const pct = (x: number) => `${Math.round(x * 100)}%`
const perDay = (r: VideoReport) => r.velocity?.sinceLast ?? r.velocity?.sincePublish ?? 0

/** The day's short markdown: a table ranked by views per day, then the steepest retention drops. */
export function reportMarkdown(date: string, reports: VideoReport[]): { markdown: string; summary: string[] } {
  const ranked = [...reports].sort((a, b) => perDay(b) - perDay(a))
  const name = (r: VideoReport) => `${r.kind === "short" ? "Short" : "Film"}${r.episode ? ` ${r.episode}` : ""}: ${r.title}`
  const totalViews = reports.reduce((a, r) => a + r.live.views, 0)
  const lagging = reports.filter((r) => !r.analytics).length
  const summary = [
    `${reports.length} videos, ${totalViews} views in all.${lagging ? ` ${lagging} with ${LAG_NOTE}.` : ""}`,
    ...ranked.slice(0, 5).map((r) => `- ${name(r)}: ${perDay(r)} views/day, ${r.live.views} views`),
  ]
  const rows = ranked.map((r, i) => {
    const likes1k = r.live.views ? ((r.live.likes / r.live.views) * 1000).toFixed(0) : "-"
    const avg = r.analytics ? `${Math.round(r.analytics.averageViewPercentage)}%` : r.live.views ? LAG_NOTE : `no views yet (${r.privacy ?? "?"})`
    const vpd = `${perDay(r)}${r.velocity?.sinceLast === undefined ? " (since publish)" : ""}`
    return `| ${i + 1} | ${name(r)} | ${vpd} | ${r.live.views} | ${likes1k} | ${avg} |`
  })
  const drops = ranked.filter((r) => r.drop).map((r) => {
    const m = r.moment, d = r.drop!
    const where = [m?.section && `section "${m.section}"`, m?.shot].filter(Boolean).join(", ")
    return `- ${name(r)}: at ${mmss(d.atSec)}, ${pct(d.fromWatch)} -> ${pct(d.toWatch)} of viewers${where ? ` (${where})` : ""}${m?.line ? `; narrator: "${m.line}"` : ""}`
  })
  const markdown = [
    `# Daily report, ${date}`,
    "",
    ...summary.slice(0, 1),
    "",
    "| # | Video | Views/day | Views | Likes per 1k views | Avg % watched |",
    "|---|---|---|---|---|---|",
    ...rows,
    "",
    "## Steepest retention drop",
    "",
    ...(drops.length ? drops : [`None yet: ${LAG_NOTE}.`]),
    "",
    "Not in the API (see YouTube Studio): thumbnail impressions and click-through rate, Shorts viewed vs swiped away.",
    "",
  ].join("\n")
  return { markdown, summary }
}
