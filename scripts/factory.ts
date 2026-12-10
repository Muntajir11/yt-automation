// Drives the RUNNING dashboard (start it yourself with `npm.cmd run dev`) for the /make-video skill.
// Reads ADMIN_EMAIL / ADMIN_PASSWORD (and PORT) from .env itself and never prints them. It never uploads.
//
//   node --import tsx scripts/factory.ts start [subject words...]   new episode-voiced episode (subject optional)
//   node --import tsx scripts/factory.ts list                        recent episodes
//   node --import tsx scripts/factory.ts status <id>                 where it is, what failed, useful paths
//   node --import tsx scripts/factory.ts wait <id> [seconds]         block until it pauses, fails or finishes (default 540)
//   node --import tsx scripts/factory.ts ideas <id>                  the 5 topic ideas
//   node --import tsx scripts/factory.ts more-ideas <id>             5 new ideas (never repeats)
//   node --import tsx scripts/factory.ts pick <id> <1-5>             pick an idea and continue
//   node --import tsx scripts/factory.ts approve <id> [note]         pass the gate it is waiting at
//   node --import tsx scripts/factory.ts rerun <id> <stage>          restart from a step (earlier outputs are kept)
//   node --import tsx scripts/factory.ts cancel <id>
//   node --import tsx scripts/factory.ts output <id>                 the exported episode folder and its files
//   node --import tsx scripts/factory.ts download <id> <artifact> [file]   save an artifact (e.g. narration.wav,
//                                                                    voice.json, narration.srt) to studio/episode-<id>/film/
import { existsSync, readFileSync } from "node:fs"
import { mkdir, writeFile } from "node:fs/promises"
import { join } from "node:path"

const PIPELINE = "episode-voiced"
const STUDIO = (process.env.STUDIO_DIR ?? "").trim() || "./studio"

function readEnvFile(): Record<string, string> {
  const out: Record<string, string> = {}
  if (!existsSync(".env")) return out
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
    if (!m) continue
    let v = m[2]!
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1)
    else v = v.replace(/\s+#.*$/, "")
    out[m[1]!] = v
  }
  return out
}

const env = { ...readEnvFile(), ...process.env } as Record<string, string | undefined>
const email = (env.ADMIN_EMAIL ?? "").trim().toLowerCase()
const password = env.ADMIN_PASSWORD ?? ""
const base = (env.FACTORY_URL ?? "").trim() || `http://127.0.0.1:${(env.PORT ?? "").trim() || "3000"}`

function fail(msg: string): never {
  console.error(`ERROR: ${msg}`)
  process.exit(1)
}

async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  if (!email || !password) fail("ADMIN_EMAIL / ADMIN_PASSWORD are not set in .env")
  let res: Response
  try {
    res = await fetch(`${base}${path}`, {
      method,
      headers: {
        authorization: `Basic ${Buffer.from(`${email}:${password}`).toString("base64")}`,
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    fail(`the dashboard is not running at ${base}. Ask the user to start it with: npm.cmd run dev`)
  }
  const text = await res.text()
  if (!res.ok) {
    let msg = text.slice(0, 400)
    try {
      msg = (JSON.parse(text) as { error?: string }).error ?? msg
    } catch {}
    fail(`${method} ${path} -> ${res.status}: ${msg}`)
  }
  return (text ? JSON.parse(text) : {}) as T
}

interface Episode {
  id: number
  pipeline: string
  status: string
  currentStage: string | null
  error: string | null
  params: Record<string, unknown>
  steps: ({ stage: string } | { gate: string })[]
}
interface Run {
  id: number
  stage: string
  status: string
  error: string | null
  log: string
}
interface Artifact {
  id: number
  name: string
}
interface Detail {
  episode: Episode
  runs: Run[]
  artifacts: Artifact[]
}

const stepName = (s: Episode["steps"][number]) => ("gate" in s ? s.gate : s.stage)
const detail = (id: number) => api<Detail>("GET", `/api/episodes/${id}`)
const artifactJson = async <T>(d: Detail, name: string): Promise<T | null> => {
  const art = [...d.artifacts].reverse().find((a) => a.name === name)
  return art ? api<T>("GET", `/api/artifacts/${art.id}`) : null
}

/** What the user / Claude should do next at each pause of the episode-voiced flow. */
const NEXT: Record<string, string> = {
  "topic.pick": "pick an idea: factory.ts ideas <id>, then factory.ts pick <id> <n> (or more-ideas <id>)",
  "script.write": "verify the facts in studio/episode-<id>/BRIEF.md, write script.json (/write-script rules), pass scripts/check-script.ts, then factory.ts approve <id>",
  "voice.record": "user records every block of studio/episode-<id>/VOICEOVER.md into studio/episode-<id>/voice/; meanwhile Claude writes visual-plan.json and passes check-script.ts; then factory.ts approve <id>",
}

function summarize(d: Detail): string {
  const e = d.episode
  const names = e.steps.map(stepName)
  const done = new Set(d.runs.filter((r) => r.status === "succeeded").map((r) => r.stage))
  const at = e.currentStage ? names.indexOf(e.currentStage) : -1
  const lines = [
    `episode ${e.id} (${e.pipeline}): ${e.status}${e.currentStage ? ` at "${e.currentStage}"` : ""} [step ${at + 1}/${names.length}; ${names.filter((n) => done.has(n)).length} done]`,
  ]
  if (e.status === "failed" || e.error) {
    const failed = [...d.runs].reverse().find((r) => r.status === "failed")
    lines.push(`error: ${e.error ?? failed?.error ?? "unknown"}`)
    if (failed?.log) lines.push(`last log lines of ${failed.stage}:\n${failed.log.trim().split("\n").slice(-6).join("\n")}`)
  }
  if (e.status === "waiting" && e.currentStage && NEXT[e.currentStage]) lines.push(`next: ${NEXT[e.currentStage]!.replaceAll("<id>", String(e.id))}`)
  const dir = join(STUDIO, `episode-${e.id}`)
  lines.push(`studio folder: ${dir}`)
  return lines.join("\n")
}

const [cmd, ...rest] = process.argv.slice(2)
const id = Number(rest[0])
const needId = () => {
  if (!Number.isInteger(id) || id < 1) fail(`usage: factory.ts ${cmd} <episodeId> ...`)
}

switch (cmd) {
  case "start": {
    const subject = rest.join(" ").trim()
    const { episode } = await api<{ episode: Episode }>("POST", "/api/episodes", { pipeline: PIPELINE, params: subject ? { topic: subject } : {} })
    console.log(`started episode ${episode.id} (${PIPELINE})${subject ? ` about: ${subject}` : " from trending stories"}`)
    console.log(`next: node --import tsx scripts/factory.ts wait ${episode.id}`)
    break
  }
  case "list": {
    const { episodes } = await api<{ episodes: Episode[] }>("GET", "/api/episodes?limit=15")
    for (const e of episodes) console.log(`${e.id}\t${e.pipeline}\t${e.status}${e.currentStage ? ` @ ${e.currentStage}` : ""}`)
    break
  }
  case "status": {
    needId()
    console.log(summarize(await detail(id)))
    break
  }
  case "wait": {
    needId()
    const limitMs = (Number(rest[1]) > 0 ? Number(rest[1]) : 540) * 1000
    const t0 = Date.now()
    let last = ""
    for (;;) {
      const d = await detail(id)
      const where = `${d.episode.status}@${d.episode.currentStage ?? ""}`
      if (where !== last) console.log(`[${Math.round((Date.now() - t0) / 1000)}s] ${d.episode.status}${d.episode.currentStage ? ` at "${d.episode.currentStage}"` : ""}`)
      last = where
      if (d.episode.status !== "running") {
        console.log(summarize(d))
        break
      }
      if (Date.now() - t0 > limitMs) {
        console.log(`still running after ${Math.round(limitMs / 1000)}s; run wait again.\n${summarize(d)}`)
        break
      }
      await new Promise((r) => setTimeout(r, 5000))
    }
    break
  }
  case "ideas": {
    needId()
    const doc = await artifactJson<{ round: number; ideas: { title: string; hook?: string; pitch: string; trend?: { title: string } }[] }>(await detail(id), "topic-ideas.json")
    if (!doc) fail("no ideas yet; run: factory.ts wait " + id)
    console.log(`round ${doc.round}:`)
    doc.ideas.forEach((i, n) => console.log(`${n + 1}. ${i.title}\n   hook: ${i.hook ?? "-"}\n   why: ${i.pitch}${i.trend ? `\n   trend: ${i.trend.title}` : ""}`))
    break
  }
  case "more-ideas": {
    needId()
    await api("POST", `/api/episodes/${id}/rerun`, { stage: "topic-ideas" })
    console.log(`asking for 5 new ideas; next: factory.ts wait ${id}, then factory.ts ideas ${id}`)
    break
  }
  case "pick": {
    needId()
    const n = Number(rest[1])
    if (!Number.isInteger(n) || n < 1) fail("usage: factory.ts pick <episodeId> <1-5>")
    await api("POST", `/api/episodes/${id}/pick-topic`, { index: n - 1 })
    console.log(`picked idea ${n}; next: factory.ts wait ${id}`)
    break
  }
  case "approve": {
    needId()
    const { episode } = await api<{ episode: Episode }>("POST", `/api/episodes/${id}/approve`, { note: rest.slice(1).join(" ") || "approved via /make-video" })
    console.log(`approved; episode ${id} is ${episode.status}. next: factory.ts wait ${id}`)
    break
  }
  case "rerun": {
    needId()
    if (!rest[1]) fail("usage: factory.ts rerun <episodeId> <stage>")
    await api("POST", `/api/episodes/${id}/rerun`, { stage: rest[1] })
    console.log(`rerunning episode ${id} from "${rest[1]}"; next: factory.ts wait ${id}`)
    break
  }
  case "cancel": {
    needId()
    await api("POST", `/api/episodes/${id}/cancel`, {})
    console.log(`episode ${id} cancelled`)
    break
  }
  case "output": {
    needId()
    const doc = await artifactJson<{ folder: string; files: string[] }>(await detail(id), "export.json")
    if (!doc) fail(`episode ${id} has not been exported yet`)
    console.log(`folder: ${doc.folder}`)
    for (const f of doc.files) console.log(`  ${f}`)
    break
  }
  case "download": {
    needId()
    const name = rest[1]
    if (!name) fail("usage: factory.ts download <episodeId> <artifactName> [destFile]")
    const art = [...(await detail(id)).artifacts].reverse().find((a) => a.name === name)
    if (!art) fail(`episode ${id} has no artifact "${name}" yet`)
    const res = await fetch(`${base}/api/artifacts/${art.id}`, { headers: { authorization: `Basic ${Buffer.from(`${email}:${password}`).toString("base64")}` } })
    if (!res.ok) fail(`download of ${name} failed: ${res.status}`)
    // Mastered narration is stored as MP3 under its .wav artifact name; save it with the extension it really has.
    const fileName = res.headers.get("content-type") === "audio/mpeg" ? name.replace(/\.wav$/, ".mp3") : name
    const dest = rest[2] ?? join(STUDIO, `episode-${id}`, "film", fileName)
    await mkdir(join(dest, ".."), { recursive: true })
    await writeFile(dest, Buffer.from(await res.arrayBuffer()))
    console.log(`saved ${name} (${res.headers.get("content-type")}) -> ${dest}`)
    break
  }
  default:
    console.log(readFileSync(new URL(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).join("\n"))
    process.exit(cmd ? 2 : 0)
}
