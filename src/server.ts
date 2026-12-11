import { createServer, type IncomingMessage, type ServerResponse } from "node:http"
import { mkdir, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { studioDir } from "./modules/studio/index.js"
import { existsSync } from "node:fs"
import { readFile } from "node:fs/promises"
import { randomBytes } from "node:crypto"
import { consentUrl, exchangeCode, saveRefreshToken, uploadEpisodeFolder, type UploadProgress, type UploadRecord } from "./modules/youtube/uploader.js"
import { timingSafeEqual, createHash } from "node:crypto"
import { missingProviderEnv, type AppConfig } from "./config.js"
import { errorMessage } from "./kernel/errors.js"
import { Kernel, KernelError } from "./kernel/kernel.js"
import { loadPipelineSkills } from "./kernel/skills.js"
import { DASHBOARD_HTML } from "./ui.js"
import { handleSocialRoute, HttpError, type SocialContext } from "./modules/social/routes.js"

/**
 * Admin API. Reached only through the Cloudflare Tunnel (+ Cloudflare Access).
 * Every /api route also needs HTTP Basic auth with ADMIN_EMAIL / ADMIN_PASSWORD.
 *
 *   GET  /health                         liveness (no auth)
 *   GET  /api/ready                      db + storage + which provider keys are missing
 *   GET  /api/catalog                    modules, stages, providers, pipelines
 *   GET  /api/episodes                   recent episodes
 *   POST /api/episodes                   {pipeline, params?}  start an episode
 *   GET  /api/episodes/:id               episode + every run + every artifact
 *   POST /api/episodes/:id/approve       pass the gate it is waiting at
 *   POST /api/episodes/:id/rerun         {stage}  redirect: restart from a step
 *   POST /api/episodes/:id/cancel
 *   GET  /api/artifacts/:id              download an artifact's bytes
 *   GET  /api/settings                   workspace switches
 *   PUT  /api/settings/:key              {value}  e.g. providers.llm = ["openrouter","groq"]
 *   DELETE /api/settings/:key
 *   /api/library/*, /api/meta/*         video library and posting (src/modules/social/routes.ts)
 */

type Json = Record<string, unknown> | unknown[]

function send(res: ServerResponse, status: number, body: Json | null, headers: Record<string, string> = {}): void {
  const payload = body === null ? "" : JSON.stringify(body, null, 2)
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    ...headers,
  })
  res.end(payload)
}

async function readJson(req: IncomingMessage, limit = 1_000_000): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += (chunk as Buffer).length
    if (size > limit) throw new KernelError("request body too large", 413)
    chunks.push(chunk as Buffer)
  }
  if (size === 0) return {}
  try {
    const value: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"))
    if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error()
    return value as Record<string, unknown>
  } catch {
    throw new KernelError("body must be a JSON object")
  }
}

const digest = (s: string) => createHash("sha256").update(s).digest()

function authorized(req: IncomingMessage, admin: NonNullable<AppConfig["admin"]>): boolean {
  const header = req.headers.authorization ?? ""
  if (!header.startsWith("Basic ")) return false
  const decoded = Buffer.from(header.slice(6), "base64").toString("utf8")
  const sep = decoded.indexOf(":")
  if (sep < 0) return false
  const email = decoded.slice(0, sep).trim().toLowerCase()
  const password = decoded.slice(sep + 1)
  // Compare fixed-length digests so timing does not leak lengths.
  const okEmail = timingSafeEqual(digest(email), digest(admin.email))
  const okPass = timingSafeEqual(digest(password), digest(admin.password))
  return okEmail && okPass
}

/** Simple per-IP lockout for failed logins. */
const failures = new Map<string, { count: number; until: number }>()
function clientIp(req: IncomingMessage): string {
  const cf = req.headers["cf-connecting-ip"]
  return (Array.isArray(cf) ? cf[0] : cf) ?? req.socket.remoteAddress ?? "unknown"
}

const parseId = (s: string): number => {
  const n = Number(s)
  if (!Number.isInteger(n) || n < 1) throw new KernelError(`invalid id "${s}"`)
  return n
}

/** Upload jobs started from the dashboard (one per episode at a time). */
interface UploadJob {
  status: "running" | "done" | "error"
  progress: UploadProgress
  record?: UploadRecord
  error?: string
}
const uploadJobs = new Map<number, UploadJob>()
const oauthStates = new Set<string>()

async function exportFolder(kernel: Kernel, episodeId: number): Promise<string> {
  const art = await kernel.store.latestArtifact(episodeId, "export.json")
  if (!art) throw new KernelError("this episode has not been exported yet", 409)
  const doc = JSON.parse((await kernel.storage.get(art.storageKey)).toString("utf8")) as { folder?: string }
  if (!doc.folder || !existsSync(doc.folder)) throw new KernelError("the exported folder is missing on disk", 409)
  return doc.folder
}

export function createApiServer(kernel: Kernel, config: AppConfig, social: Partial<SocialContext> = {}) {
  const admin = config.admin
  if (!admin) throw new Error("admin credentials are required to start the API server")

  return createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost")
    const path = url.pathname.replace(/\/+$/, "") || "/"
    const method = req.method ?? "GET"

    try {
      if (method === "GET" && path === "/health") return send(res, 200, { ok: true })

      const isDashboard = method === "GET" && path === "/"
      if (!isDashboard && !path.startsWith("/api/")) return send(res, 404, { ok: false, error: "not found" })

      const ip = clientIp(req)
      const f = failures.get(ip)
      if (f && f.until > Date.now() && f.count >= 10) return send(res, 429, { ok: false, error: "too many failed logins" })
      if (!authorized(req, admin)) {
        const next = f && f.until > Date.now() ? f.count + 1 : 1
        failures.set(ip, { count: next, until: Date.now() + 15 * 60_000 })
        return send(res, 401, { ok: false, error: "unauthorized" }, { "www-authenticate": 'Basic realm="yt-factory"' })
      }
      failures.delete(ip)

      if (isDashboard) {
        res.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
          "x-content-type-options": "nosniff",
          "content-security-policy":
            "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; frame-ancestors 'none'",
        })
        return res.end(DASHBOARD_HTML)
      }

      // Library + publishing (YouTube / Instagram / Facebook), see src/modules/social/routes.ts.
      if (await handleSocialRoute(req, res, url, path, method, { send, readJson, ...social })) return

      const wsId = await kernel.workspaceId()
      let m: RegExpMatchArray | null

      if (method === "GET" && path === "/api/ready") {
        const checks: Record<string, string> = {}
        await kernel.store.ping().then(() => (checks.database = "ok"), (e) => (checks.database = errorMessage(e)))
        await kernel.storage.ping().then(() => (checks.storage = `ok (${kernel.storage.driver})`), (e) => (checks.storage = errorMessage(e)))
        const ok = checks.database === "ok" && checks.storage?.startsWith("ok") === true
        return send(res, ok ? 200 : 503, {
          ok,
          workspace: kernel.workspace,
          checks,
          queue: await kernel.store.queueDepth().catch(() => null),
          missingEnv: missingProviderEnv(),
        })
      }

      if (method === "GET" && path === "/api/catalog") {
        return send(res, 200, {
          modules: kernel.modules,
          skills: loadPipelineSkills().map(({ id, path }) => ({ id, path })),
          stages: kernel.stages.list().map(({ name, description, needs, produces, defaults }) => ({ name, description, needs, produces, defaults })),
          providers: kernel.providers.list(),
          pipelines: kernel.pipelines.list(),
        })
      }

      if (method === "GET" && path === "/api/episodes") {
        const limit = Math.min(Number(url.searchParams.get("limit") ?? 50) || 50, 200)
        return send(res, 200, { episodes: await kernel.store.listEpisodes(wsId, limit) })
      }

      if (method === "POST" && path === "/api/episodes") {
        const body = await readJson(req)
        if (typeof body.pipeline !== "string") throw new KernelError('"pipeline" is required')
        const params = body.params ?? {}
        if (typeof params !== "object" || params === null || Array.isArray(params)) throw new KernelError('"params" must be an object')
        const episode = await kernel.createEpisode({ pipeline: body.pipeline, params: params as Record<string, unknown> })
        return send(res, 201, { episode })
      }

      if ((m = path.match(/^\/api\/episodes\/(\d+)$/)) && method === "GET") {
        return send(res, 200, { ...(await kernel.detail(parseId(m[1]!))) })
      }

      // ---------- YouTube (manual, private upload) ----------
      if (method === "GET" && path === "/api/youtube/status") {
        return send(res, 200, {
          connected: Boolean((process.env.YOUTUBE_REFRESH_TOKEN ?? "").trim()),
          configured: Boolean((process.env.GOOGLE_CLIENT_ID ?? "").trim() && (process.env.GOOGLE_CLIENT_SECRET ?? "").trim()),
          redirectUri: (process.env.YOUTUBE_REDIRECT_URI ?? "").trim(),
        })
      }
      if (method === "GET" && path === "/api/youtube/connect") {
        const state = randomBytes(16).toString("hex")
        oauthStates.add(state)
        res.writeHead(302, { location: consentUrl(state) })
        return res.end()
      }
      if (method === "GET" && path === "/api/youtube/callback") {
        const state = url.searchParams.get("state") ?? ""
        const code = url.searchParams.get("code") ?? ""
        if (!oauthStates.delete(state)) throw new KernelError("sign-in link expired or was not started here; press Connect YouTube again", 400)
        if (!code) throw new KernelError(`Google did not approve access: ${url.searchParams.get("error") ?? "no code"}`, 400)
        await saveRefreshToken(await exchangeCode(code))
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" })
        return res.end('<p style="font-family:sans-serif">YouTube connected. You can close this tab and go back to the dashboard.</p>')
      }
      if ((m = path.match(/^\/api\/episodes\/(\d+)\/upload$/))) {
        const id = parseId(m[1]!)
        if (method === "GET") {
          const job = uploadJobs.get(id)
          if (job) return send(res, 200, { ...job })
          const folder = await exportFolder(kernel, id).catch(() => null)
          const recPath = folder ? join(folder, "upload.json") : ""
          if (recPath && existsSync(recPath)) {
            const record = JSON.parse(await readFile(recPath, "utf8")) as UploadRecord
            return send(res, 200, { status: record.video && record.short ? "done" : "partial", record, progress: { phase: "done", percent: record.video && record.short ? 100 : 0, message: "" } })
          }
          return send(res, 200, { status: "idle" })
        }
        if (method === "POST") {
          if (uploadJobs.get(id)?.status === "running") throw new KernelError("an upload for this episode is already running", 409)
          const folder = await exportFolder(kernel, id)
          const job: UploadJob = { status: "running", progress: { phase: "starting", percent: 0, message: "Starting" } }
          uploadJobs.set(id, job)
          void uploadEpisodeFolder(folder, (p) => (job.progress = p))
            .then((record) => {
              job.status = "done"
              job.record = record
            })
            .catch((err: unknown) => {
              job.status = "error"
              job.error = err instanceof Error ? err.message : String(err)
              job.progress = { phase: "error", percent: job.progress.percent, message: job.error }
            })
          return send(res, 202, { ...job })
        }
      }

      // Studio mode: pick one of the 5 topic ideas, then continue past the "topic.pick" gate.
      if ((m = path.match(/^\/api\/episodes\/(\d+)\/pick-topic$/)) && method === "POST") {
        const id = parseId(m[1]!)
        const body = await readJson(req)
        const index = Number(body.index)
        if (!Number.isInteger(index) || index < 0 || index > 9) throw new KernelError('"index" must be the number of an idea')
        const dir = studioDir(id)
        await mkdir(dir, { recursive: true })
        await writeFile(join(dir, "pick.json"), JSON.stringify({ index, pickedAt: new Date().toISOString() }), "utf8")
        return send(res, 200, { episode: await kernel.approve(id, `picked idea ${index + 1}`) })
      }

      if ((m = path.match(/^\/api\/episodes\/(\d+)\/(approve|rerun|cancel)$/)) && method === "POST") {
        const id = parseId(m[1]!)
        const body = await readJson(req)
        if (m[2] === "approve") return send(res, 200, { episode: await kernel.approve(id, typeof body.note === "string" ? body.note : undefined) })
        if (m[2] === "cancel") return send(res, 200, { episode: await kernel.cancel(id) })
        if (typeof body.stage !== "string") throw new KernelError('"stage" is required')
        return send(res, 200, { episode: await kernel.rerunFrom(id, body.stage) })
      }

      if ((m = path.match(/^\/api\/artifacts\/(\d+)$/)) && method === "GET") {
        const id = parseId(m[1]!)
        const rows = await kernel.db.query("SELECT storage_key, content_type, name FROM artifacts WHERE id = $1", [id])
        const row = rows[0]
        if (!row) throw new KernelError(`artifact ${id} not found`, 404)
        const data = await kernel.storage.get(String(row.storage_key))
        // Byte ranges let the dashboard's video players seek without downloading the whole file first.
        const range = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range ?? ""))
        if (range && (range[1] || range[2])) {
          const start = range[1] ? Number(range[1]) : Math.max(0, data.length - Number(range[2]))
          const end = range[1] && range[2] ? Math.min(Number(range[2]), data.length - 1) : data.length - 1
          if (start >= data.length || start > end) {
            res.writeHead(416, { "content-range": `bytes */${data.length}` })
            return res.end()
          }
          res.writeHead(206, {
            "content-type": String(row.content_type),
            "content-length": end - start + 1,
            "content-range": `bytes ${start}-${end}/${data.length}`,
            "accept-ranges": "bytes",
            "cache-control": "no-store",
          })
          return res.end(data.subarray(start, end + 1))
        }
        res.writeHead(200, {
          "content-type": String(row.content_type),
          "content-length": data.length,
          "accept-ranges": "bytes",
          "content-disposition": `inline; filename="${String(row.name)}"`,
          "cache-control": "no-store",
        })
        return res.end(data)
      }

      if (method === "GET" && path === "/api/settings") {
        return send(res, 200, { settings: await kernel.store.listSettings(wsId) })
      }

      if ((m = path.match(/^\/api\/settings\/([A-Za-z0-9._-]+)$/))) {
        const key = m[1]!
        if (method === "DELETE") {
          await kernel.store.deleteSetting(wsId, key)
          return send(res, 200, { ok: true })
        }
        if (method === "PUT") {
          const body = await readJson(req)
          if (!("value" in body)) throw new KernelError('"value" is required')
          if (key.startsWith("pipeline.")) {
            const errors = kernel.validate(body.value)
            if (errors.length) throw new KernelError(`invalid pipeline: ${errors.join("; ")}`)
          }
          if (key.startsWith("providers.")) kernel.providers.order(key.slice("providers.".length), body.value)
          await kernel.store.setSetting(wsId, key, body.value)
          return send(res, 200, { ok: true, key, value: body.value })
        }
      }

      return send(res, 404, { ok: false, error: "not found" })
    } catch (err) {
      if (err instanceof KernelError || err instanceof HttpError) return send(res, err.status, { ok: false, error: err.message })
      if (err instanceof Error && err.message.startsWith("unknown provider")) return send(res, 400, { ok: false, error: err.message })
      console.error(`[api] ${method} ${path} failed:`, err)
      return send(res, 500, { ok: false, error: "internal error" })
    }
  })
}
