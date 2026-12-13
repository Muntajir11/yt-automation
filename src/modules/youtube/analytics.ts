import { existsSync } from "node:fs"
import { readdir, readFile } from "node:fs/promises"
import { join } from "node:path"
import { googleAccessToken, type UploadRecord } from "./uploader.js"

/**
 * Read-only daily numbers for the channel's own videos (docs/long-form-pipeline.md 3.8), from the YouTube Analytics
 * API v2 and Data API v3. Each video is matched to its episode folder (output/<ep>/upload.json) so the steepest drop
 * in the retention curve can be tied to the words and the shot on screen at that second.
 *
 * Not available from these APIs (YouTube Studio only): Shorts "viewed vs swiped away" and "shown in feed".
 * Thumbnail impressions and their click-through rate exist only in the bulk Reporting API (channel_reach_basic_a1,
 * a daily report job), not here. `engagedViews / views` is the closest proxy for Shorts: `views` counts every start
 * and replay, `engagedViews` only views past the first seconds (the old counting).
 */

export class AnalyticsScopeMissing extends Error {
  constructor() {
    super("YouTube is connected without the analytics permission: press Connect YouTube on the dashboard once more and allow it.")
  }
}

export interface Stats {
  views: number
  engagedViews: number
  estimatedMinutesWatched: number
  averageViewDuration: number
  averageViewPercentage: number
  subscribersGained: number
  likes: number
  comments: number
}

const METRICS = ["views", "engagedViews", "estimatedMinutesWatched", "averageViewDuration", "averageViewPercentage", "subscribersGained", "likes", "comments"] as const

/** One point of the retention curve: share of the video watched (0-1) and the share of starting viewers still there. */
export interface RetentionPoint { ratio: number; watch: number; relative: number }

export interface Drop { atSec: number; fromWatch: number; toWatch: number }

export interface Moment { section?: string; line?: string; shot?: string }

export interface LocalVideo { episode: number; folder: string; kind: "video" | "short"; uploadedAt: string }

export interface VideoReport {
  id: string
  title: string
  kind: "video" | "short"
  episode?: number
  publishedAt?: string
  privacy?: string
  durationSec: number
  last28: Stats
  lifetime: Stats
  retention: RetentionPoint[]
  drop?: Drop
  moment?: Moment
}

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

async function stats(id: string, start: string, end: string, token: string, fetchImpl: typeof fetch): Promise<Stats> {
  const q = new URLSearchParams({ ids: "channel==MINE", startDate: start, endDate: end, metrics: METRICS.join(","), filters: `video==${id}` })
  const body = await getJson(`${ANALYTICS}?${q}`, token, fetchImpl)
  const row: number[] = body.rows?.[0] ?? []
  return Object.fromEntries(METRICS.map((m, i) => [m, Number(row[i] ?? 0)])) as unknown as Stats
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

/** Fetches every video uploaded from output/ (last 28 days and lifetime), its retention curve and steepest drop. */
export async function collectReports(opts: { fetchImpl?: typeof fetch; outputDir?: string; studioDir?: string; today?: Date } = {}): Promise<VideoReport[]> {
  const fetchImpl = opts.fetchImpl ?? fetch
  const today = opts.today ?? new Date()
  const local = await localVideos(opts.outputDir)
  if (!local.size) return []
  const token = await googleAccessToken(fetchImpl)
  const ids = [...local.keys()]
  const meta = new Map<string, any>()
  for (let i = 0; i < ids.length; i += 50) {
    const q = new URLSearchParams({ part: "snippet,contentDetails,status", id: ids.slice(i, i + 50).join(",") })
    for (const item of (await getJson(`${DATA}/videos?${q}`, token, fetchImpl)).items ?? []) meta.set(item.id, item)
  }
  const end = day(today)
  const start28 = day(new Date(today.getTime() - 27 * 86400_000))
  const reports: VideoReport[] = []
  for (const [id, lv] of local) {
    const m = meta.get(id)
    if (!m) continue // deleted on YouTube
    const publishedAt: string = m.snippet?.publishedAt ?? lv.uploadedAt
    const durationSec = isoSeconds(m.contentDetails?.duration ?? "")
    const startLife = publishedAt.slice(0, 10)
    const curve = await retention(id, startLife, end, token, fetchImpl)
    const drop = steepestDrop(curve, durationSec)
    const studio = join(opts.studioDir ?? "studio", `episode-${lv.episode}`)
    reports.push({
      id, title: m.snippet?.title ?? id, kind: lv.kind, episode: lv.episode, publishedAt, privacy: m.status?.privacyStatus, durationSec,
      last28: await stats(id, start28 < startLife ? startLife : start28, end, token, fetchImpl),
      lifetime: await stats(id, startLife, end, token, fetchImpl),
      retention: curve, drop,
      moment: drop && existsSync(studio) ? await momentAt(studio, lv.kind, drop.atSec) : undefined,
    })
  }
  return reports.sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""))
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`
const pct = (x: number) => `${Math.round(x * 100)}%`

/** Plain-language notes: what happened, the likely why, what to change. Heuristics on the channel's own numbers. */
export function notesFor(r: VideoReport): string[] {
  const s = r.lifetime, notes: string[] = []
  if (!s.views) {
    notes.push(r.privacy && r.privacy !== "public" ? `No views yet: the video is ${r.privacy}. Publish it in YouTube Studio to get numbers.` : "No views yet.")
    return notes
  }
  if (r.kind === "short") {
    const kept = s.engagedViews / s.views
    notes.push(`${pct(kept)} of plays became engaged views (a proxy for not swiping away; Studio shows the real figure).`)
    if (kept < 0.5) notes.push("Likely why: the first second does not stop the thumb. Change: open on the most surprising image or line, no lead-in.")
  } else {
    if (s.averageViewPercentage < 30) notes.push(`Viewers watch ${Math.round(s.averageViewPercentage)}% on average: most leave early. Change: start mid-action and promise the payoff in the first 15 s.`)
    const at30 = r.retention.find((p) => p.ratio * r.durationSec >= 30)
    if (at30 && at30.watch < 0.6) notes.push(`Only ${pct(at30.watch)} are still watching at 0:30: the opening loses people. Change: cut the setup, show the question as an event.`)
  }
  if (r.drop) {
    const m = r.moment
    const where = [m?.section && `section "${m.section}"`, m?.shot].filter(Boolean).join(", ")
    notes.push(`Steepest drop at ${mmss(r.drop.atSec)}: ${pct(r.drop.fromWatch)} -> ${pct(r.drop.toWatch)} of viewers${where ? ` (${where})` : ""}${m?.line ? `, while the narrator says "${m.line}"` : ""}. Likely why: the line or picture there stops raising a question. Change: tighten or cut that moment, or put a new question just before it.`)
  }
  const subsPer1k = (s.subscribersGained / s.views) * 1000
  notes.push(`${s.subscribersGained} subscribers from ${s.views} views (${subsPer1k.toFixed(1)} per 1,000; counts the watch page only).`)
  return notes
}

/** The day's markdown report and a few summary lines for the console. */
export function reportMarkdown(date: string, reports: VideoReport[]): { markdown: string; summary: string[] } {
  const total = (k: keyof Stats) => reports.reduce((a, r) => a + r.last28[k], 0)
  const summary = [
    `${reports.length} videos. Last 28 days: ${total("views")} views, ${Math.round(total("estimatedMinutesWatched"))} minutes watched, ${total("subscribersGained")} subscribers gained.`,
    ...reports.slice(0, 5).map((r) => `- ${r.kind === "short" ? "Short" : "Film"} ${r.episode ?? ""}: ${r.lifetime.views} views, ${Math.round(r.lifetime.averageViewPercentage)}% watched${r.drop ? `, biggest drop at ${mmss(r.drop.atSec)}` : ""}`),
  ]
  const row = (label: string, s: Stats) =>
    `| ${label} | ${s.views} | ${s.engagedViews} | ${Math.round(s.estimatedMinutesWatched)} | ${mmss(s.averageViewDuration)} | ${Math.round(s.averageViewPercentage)}% | ${s.subscribersGained} | ${s.likes} | ${s.comments} |`
  const sections = reports.map((r) => [
    `## ${r.kind === "short" ? "Short" : "Film"}${r.episode ? `, episode ${r.episode}` : ""}: ${r.title}`,
    "",
    `\`${r.id}\` · ${r.privacy ?? "?"} · ${mmss(r.durationSec)} long · published ${r.publishedAt?.slice(0, 10) ?? "?"}`,
    "",
    "| | Views | Engaged views | Minutes watched | Avg duration | Avg % watched | Subs gained | Likes | Comments |",
    "|---|---|---|---|---|---|---|---|---|",
    row("Last 28 days", r.last28),
    row("Lifetime", r.lifetime),
    "",
    ...notesFor(r).map((n) => `- ${n}`),
    "",
  ].join("\n"))
  const markdown = [
    `# Daily report, ${date}`,
    "",
    ...summary,
    "",
    "Not in the API (see YouTube Studio): thumbnail impressions and click-through rate, Shorts viewed vs swiped away.",
    "",
    ...sections,
  ].join("\n")
  return { markdown, summary }
}
