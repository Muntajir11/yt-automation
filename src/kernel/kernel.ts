import { hostname, tmpdir } from "node:os"
import { mkdtemp, rm, stat } from "node:fs/promises"
import { basename, join } from "node:path"
import { randomBytes } from "node:crypto"
import type { Db } from "./db.js"
import { StageError, errorDetail, errorMessage, fatal, isRetryable } from "./errors.js"
import { migrate } from "./migrations.js"
import { PipelineRegistry, ProviderRegistry, StageRegistry, validateSteps } from "./registry.js"
import { Store } from "./store.js"
import type { Storage } from "./storage/storage.js"
import { guessContentType, sha256, sha256File } from "./storage/storage.js"
import type { Artifact, Episode, FactoryModule, StageContext, StageDef, StageRun, StageStep, Step } from "./types.js"
import { isGate, stepName } from "./types.js"

export interface KernelOptions {
  db: Db
  storage: Storage
  /** Default workspace. The owner's channel is "owner". */
  workspace: string
  leaseMs?: number
  heartbeatMs?: number
  /** First retry delay; doubles each attempt. */
  retryBaseMs?: number
  retryMaxMs?: number
  pollMs?: number
  defaultTimeoutMs?: number
  defaultMaxAttempts?: number
  logger?: (line: string) => void
}

export interface EpisodeDetail {
  episode: Episode
  runs: StageRun[]
  artifacts: Artifact[]
}

export class KernelError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message)
    this.name = "KernelError"
  }
}

/**
 * The orchestrator. It owns the episode state machine and is the only thing that
 * connects stages together. Stages never call each other.
 */
export class Kernel {
  readonly stages = new StageRegistry()
  readonly providers = new ProviderRegistry()
  readonly pipelines = new PipelineRegistry()
  readonly modules: string[] = []
  readonly store: Store
  readonly storage: Storage
  readonly db: Db

  private readonly opts: Required<Omit<KernelOptions, "db" | "storage">>
  private workspaceIds = new Map<string, number>()

  constructor(options: KernelOptions) {
    this.db = options.db
    this.storage = options.storage
    this.store = new Store(options.db)
    this.opts = {
      workspace: options.workspace,
      leaseMs: options.leaseMs ?? 5 * 60_000,
      heartbeatMs: options.heartbeatMs ?? 30_000,
      retryBaseMs: options.retryBaseMs ?? 30_000,
      retryMaxMs: options.retryMaxMs ?? 15 * 60_000,
      pollMs: options.pollMs ?? 2_000,
      defaultTimeoutMs: options.defaultTimeoutMs ?? 10 * 60_000,
      defaultMaxAttempts: options.defaultMaxAttempts ?? 3,
      logger: options.logger ?? ((line) => console.log(line)),
    }
  }

  // ---------- setup ----------

  use(mod: FactoryModule): this {
    for (const s of mod.stages ?? []) this.stages.register(s)
    for (const p of mod.providers ?? []) this.providers.register(p)
    for (const [cap, order] of Object.entries(mod.providerOrder ?? {})) this.providers.setDefaultOrder(cap, order)
    for (const p of mod.pipelines ?? []) this.pipelines.register(p)
    this.modules.push(mod.name)
    return this
  }

  async init(): Promise<void> {
    const applied = await migrate(this.db)
    if (applied.length) this.opts.logger(`[kernel] applied migrations: ${applied.join(", ")}`)
    await this.workspaceId(this.opts.workspace, true)
    // Built-in pipelines must be valid at boot; fail fast otherwise.
    for (const p of this.pipelines.list()) {
      const errors = validateSteps(p.steps, this.stages)
      if (errors.length) throw new Error(`pipeline "${p.name}" is invalid:\n  - ${errors.join("\n  - ")}`)
    }
  }

  async close(): Promise<void> {
    await this.db.close()
  }

  get workspace(): string {
    return this.opts.workspace
  }

  async workspaceId(slug = this.opts.workspace, create = false): Promise<number> {
    const cached = this.workspaceIds.get(slug)
    if (cached) return cached
    const id = create ? await this.store.ensureWorkspace(slug) : await this.store.workspaceId(slug)
    if (!id) throw new KernelError(`unknown workspace "${slug}"`, 404)
    this.workspaceIds.set(slug, id)
    return id
  }

  // ---------- pipelines ----------

  /** Pipeline steps for a workspace: settings override (`pipeline.<name>`) wins over code. */
  async resolvePipeline(name: string, workspace = this.opts.workspace): Promise<Step[]> {
    const wsId = await this.workspaceId(workspace)
    const override = await this.store.getSetting(wsId, `pipeline.${name}`)
    if (override !== undefined) return override as Step[]
    const def = this.pipelines.get(name)
    if (!def) throw new KernelError(`unknown pipeline "${name}"`, 404)
    return def.steps
  }

  validate(steps: unknown): string[] {
    return validateSteps(steps, this.stages)
  }

  // ---------- episode lifecycle ----------

  async createEpisode(input: { pipeline: string; params?: Record<string, unknown>; workspace?: string }): Promise<Episode> {
    const workspace = input.workspace ?? this.opts.workspace
    const steps = await this.resolvePipeline(input.pipeline, workspace)
    const errors = this.validate(steps)
    if (errors.length) throw new KernelError(`pipeline "${input.pipeline}" is invalid: ${errors.join("; ")}`)
    const wsId = await this.workspaceId(workspace)
    const ep = await this.store.insertEpisode(wsId, input.pipeline, steps, input.params ?? {})
    this.opts.logger(`[ep ${ep.id}] created (${input.pipeline})`)
    await this.enqueueStep(ep, 0)
    return (await this.store.getEpisode(ep.id))!
  }

  private stepIndex(ep: Episode, name: string): number {
    return ep.steps.findIndex((s) => stepName(s) === name)
  }

  private maxAttempts(step: StageStep): number {
    return step.maxAttempts ?? this.stages.get(step.stage)?.defaults?.maxAttempts ?? this.opts.defaultMaxAttempts
  }

  private async enqueueStep(ep: Episode, index: number): Promise<void> {
    const step = ep.steps[index]
    if (!step) {
      await this.store.updateEpisode(ep.id, { status: "done", currentStage: null, error: null })
      this.opts.logger(`[ep ${ep.id}] done`)
      return
    }
    if (isGate(step)) {
      await this.store.updateEpisode(ep.id, { status: "waiting", currentStage: step.gate, error: null })
      this.opts.logger(`[ep ${ep.id}] waiting for approval at gate "${step.gate}"`)
      return
    }
    await this.store.insertRun({ episodeId: ep.id, stage: step.stage, maxAttempts: this.maxAttempts(step) })
    await this.store.updateEpisode(ep.id, { status: "running", currentStage: step.stage, error: null })
  }

  /** Human approval at a gate. Records who/what approved in the run history. */
  async approve(episodeId: number, note = "approved"): Promise<Episode> {
    const ep = await this.mustGetEpisode(episodeId)
    if (ep.status !== "waiting" || !ep.currentStage) throw new KernelError(`episode ${episodeId} is not waiting at a gate (status: ${ep.status})`, 409)
    const idx = this.stepIndex(ep, ep.currentStage)
    await this.store.insertRun({ episodeId, stage: ep.currentStage, maxAttempts: 1, status: "succeeded", worker: "human", log: `${note}\n` })
    this.opts.logger(`[ep ${episodeId}] gate "${ep.currentStage}" approved`)
    await this.enqueueStep(ep, idx + 1)
    return (await this.store.getEpisode(episodeId))!
  }

  /**
   * Redirect: restart the episode from any step. Earlier outputs are reused, so nothing
   * before `stage` runs again. Open attempts are cancelled and can no longer advance.
   */
  async rerunFrom(episodeId: number, stage: string): Promise<Episode> {
    const ep = await this.mustGetEpisode(episodeId)
    const idx = this.stepIndex(ep, stage)
    if (idx < 0) throw new KernelError(`episode ${episodeId} has no step "${stage}" (steps: ${ep.steps.map(stepName).join(", ")})`)
    await this.store.cancelOpenRuns(episodeId, `superseded by rerun from "${stage}"`)
    this.opts.logger(`[ep ${episodeId}] rerun from "${stage}"`)
    await this.enqueueStep(ep, idx)
    return (await this.store.getEpisode(episodeId))!
  }

  async cancel(episodeId: number): Promise<Episode> {
    await this.mustGetEpisode(episodeId)
    await this.store.cancelOpenRuns(episodeId, "episode cancelled")
    await this.store.updateEpisode(episodeId, { status: "cancelled", error: null })
    this.opts.logger(`[ep ${episodeId}] cancelled`)
    return (await this.store.getEpisode(episodeId))!
  }

  async detail(episodeId: number): Promise<EpisodeDetail> {
    const episode = await this.mustGetEpisode(episodeId)
    const [runs, artifacts] = await Promise.all([this.store.listRuns(episodeId), this.store.listArtifacts(episodeId)])
    return { episode, runs, artifacts }
  }

  private async mustGetEpisode(id: number): Promise<Episode> {
    const ep = await this.store.getEpisode(id)
    if (!ep) throw new KernelError(`episode ${id} not found`, 404)
    return ep
  }

  // ---------- workers ----------

  /** Claim and execute one due run. Returns false when nothing was due. */
  async runOnce(worker = defaultWorkerId()): Promise<boolean> {
    await this.recoverExpired()
    const run = await this.store.claimRun(worker, this.opts.leaseMs)
    if (!run) return false
    await this.execute(run, true)
    return true
  }

  /** Run until the queue has nothing due. Handy for tests and one-off CLI runs. */
  async drain(worker = defaultWorkerId(), maxRuns = 1000): Promise<number> {
    let n = 0
    while (n < maxRuns && (await this.runOnce(worker))) n++
    return n
  }

  /**
   * Debug: run ONE stage of an episode right now, using its existing inputs.
   * Writes a run record and artifacts but does not move the episode forward.
   */
  async runStageNow(episodeId: number, stage: string): Promise<StageRun> {
    const ep = await this.mustGetEpisode(episodeId)
    if (!this.stages.get(stage)) throw new KernelError(`unknown stage "${stage}"`, 404)
    const run = await this.store.insertRun({
      episodeId: ep.id,
      stage,
      maxAttempts: 1,
      status: "running",
      worker: `cli@${hostname()}`,
      leaseMs: this.opts.leaseMs,
    })
    await this.execute(run, false)
    return (await this.store.getRun(run.id))!
  }

  startWorker(options: { concurrency?: number; worker?: string } = {}): { stop: () => Promise<void> } {
    const concurrency = Math.max(1, options.concurrency ?? 1)
    const base = options.worker ?? defaultWorkerId()
    let running = true
    let wake: (() => void) | null = null
    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        const t = setTimeout(resolve, ms)
        wake = () => {
          clearTimeout(t)
          resolve()
        }
      })

    const loop = async (i: number) => {
      const id = concurrency > 1 ? `${base}#${i}` : base
      while (running) {
        try {
          const didWork = await this.runOnce(id)
          if (!didWork) await sleep(this.opts.pollMs)
        } catch (err) {
          this.opts.logger(`[worker ${id}] loop error: ${errorDetail(err)}`)
          await sleep(this.opts.pollMs)
        }
      }
    }
    const loops = Array.from({ length: concurrency }, (_, i) => loop(i + 1))
    this.opts.logger(`[worker ${base}] started (concurrency ${concurrency})`)
    return {
      stop: async () => {
        running = false
        ;(wake as (() => void) | null)?.()
        await Promise.all(loops)
      },
    }
  }

  private async recoverExpired(): Promise<void> {
    const expired = await this.store.expireLeases()
    for (const run of expired) {
      this.opts.logger(`[ep ${run.episodeId}][${run.stage}#${run.attempt}] lease expired`)
      const fromCli = run.worker?.startsWith("cli@") ?? false
      await this.afterFailure(run, new StageError("lease expired: worker stopped responding", true), !fromCli)
    }
  }

  private async afterFailure(run: StageRun, err: unknown, advance: boolean): Promise<void> {
    if (!advance) return
    const ep = await this.store.getEpisode(run.episodeId)
    if (!ep || ep.status === "cancelled") return
    if (isRetryable(err) && run.attempt < run.maxAttempts) {
      const delay = Math.min(this.opts.retryBaseMs * 2 ** (run.attempt - 1), this.opts.retryMaxMs)
      await this.store.insertRun({
        episodeId: run.episodeId,
        stage: run.stage,
        attempt: run.attempt + 1,
        maxAttempts: run.maxAttempts,
        delayMs: delay,
      })
      this.opts.logger(`[ep ${run.episodeId}][${run.stage}] retry ${run.attempt + 1}/${run.maxAttempts} in ${delay} ms`)
      return
    }
    const why = isRetryable(err) ? `failed after ${run.attempt} attempt(s)` : "failed (not retryable)"
    await this.store.updateEpisode(run.episodeId, {
      status: "failed",
      currentStage: run.stage,
      error: `${run.stage} ${why}: ${errorMessage(err)}`,
    })
    this.opts.logger(`[ep ${run.episodeId}] FAILED at "${run.stage}": ${errorMessage(err)}`)
  }

  private async execute(run: StageRun, advance: boolean): Promise<void> {
    const tag = `[ep ${run.episodeId}][${run.stage}#${run.attempt}]`
    const ep = await this.store.getEpisode(run.episodeId)
    if (!ep || ep.status === "cancelled") {
      await this.store.finishRun(run.id, "cancelled", { error: "episode cancelled" })
      return
    }
    const stage = this.stages.get(run.stage)
    if (!stage) {
      const err = fatal(`stage "${run.stage}" is not registered in this kernel (modules: ${this.modules.join(", ")})`)
      if (await this.store.finishRun(run.id, "failed", { error: err.message })) await this.afterFailure(run, err, advance)
      return
    }

    const step = ep.steps.find((s): s is StageStep => !isGate(s) && s.stage === run.stage)
    const timeoutMs = step?.timeoutMs ?? stage.defaults?.timeoutMs ?? this.opts.defaultTimeoutMs

    let pending = ""
    const log = (msg: string) => {
      pending += `[${new Date().toISOString()}] ${msg}\n`
      this.opts.logger(`${tag} ${msg}`)
    }
    const takeLog = () => {
      const out = pending
      pending = ""
      return out
    }

    const controller = new AbortController()
    const providersUsed: string[] = []
    const written = new Set<string>()
    const workDir = await mkdtemp(join(tmpdir(), `yf-${run.episodeId}-${run.stage.replace(/[^a-z0-9_-]/gi, "_")}-`))
    const heartbeat = setInterval(() => {
      this.store.heartbeat(run.id, this.opts.leaseMs, takeLog()).catch((e) => this.opts.logger(`${tag} heartbeat failed: ${errorMessage(e)}`))
    }, this.opts.heartbeatMs)

    const ctx = this.makeContext({ ep, run, stage, workDir, signal: controller.signal, log, written, providersUsed })
    const started = Date.now()
    log(`start (attempt ${run.attempt}/${run.maxAttempts}, timeout ${timeoutMs} ms)`)

    try {
      await withTimeout(stage.run(ctx), timeoutMs, controller)
      const missing = stage.produces.filter((n) => !written.has(n))
      if (missing.length) throw fatal(`stage "${stage.name}" finished without writing: ${missing.join(", ")}`)
      log(`ok in ${Date.now() - started} ms`)
      const ok = await this.store.finishRun(run.id, "succeeded", { provider: providersUsed.join(", ") || null, logChunk: takeLog() })
      if (!ok || !advance) return
      const fresh = await this.store.getEpisode(ep.id)
      if (fresh && fresh.status === "running" && fresh.currentStage === run.stage) {
        await this.enqueueStep(fresh, this.stepIndex(fresh, run.stage) + 1)
      }
    } catch (err) {
      log(`error after ${Date.now() - started} ms: ${errorDetail(err)}`)
      const ok = await this.store.finishRun(run.id, "failed", {
        error: errorMessage(err),
        provider: providersUsed.join(", ") || null,
        logChunk: takeLog(),
      })
      if (ok) await this.afterFailure(run, err, advance)
    } finally {
      clearInterval(heartbeat)
      await rm(workDir, { recursive: true, force: true }).catch(() => {})
    }
  }

  private makeContext(args: {
    ep: Episode
    run: StageRun
    stage: StageDef
    workDir: string
    signal: AbortSignal
    log: (m: string) => void
    written: Set<string>
    providersUsed: string[]
  }): StageContext {
    const { ep, run, stage, workDir, signal, log, written, providersUsed } = args
    const store = this.store
    const storage = this.storage
    const providers = this.providers

    const input = async (name: string): Promise<Artifact> => {
      if (!stage.needs.includes(name)) throw fatal(`stage "${stage.name}" read "${name}" but does not list it in needs`)
      const a = await store.latestArtifact(ep.id, name)
      if (!a) throw fatal(`input "${name}" not found for episode ${ep.id} (did the step that produces it succeed?)`)
      return a
    }
    const checkOutput = (name: string) => {
      if (!stage.produces.includes(name)) throw fatal(`stage "${stage.name}" wrote "${name}" but does not list it in produces`)
      if (!/^[A-Za-z0-9._-]+$/.test(name)) throw fatal(`artifact name "${name}" may only use letters, digits, . _ -`)
    }
    const keyFor = (name: string) => `${ep.workspaceSlug}/episodes/${ep.id}/${stage.name}/${run.id}-${name}`

    const record = async (name: string, key: string, contentType: string, bytes: number, hash: string) => {
      const a = await store.insertArtifact({
        episodeId: ep.id,
        stageRunId: run.id,
        stage: stage.name,
        name,
        storageKey: key,
        contentType,
        bytes,
        sha256: hash,
      })
      written.add(name)
      log(`wrote ${name} (${bytes} bytes)`)
      return a
    }

    const ctx: StageContext = {
      episode: { id: ep.id, workspace: ep.workspaceSlug, params: ep.params },
      run: { id: run.id, attempt: run.attempt },
      workDir,
      signal,
      log,
      async read(name) {
        return storage.get((await input(name)).storageKey)
      },
      async readText(name) {
        return (await ctx.read(name)).toString("utf8")
      },
      async readJson<T>(name: string) {
        return JSON.parse(await ctx.readText(name)) as T
      },
      async download(name, destPath) {
        const a = await input(name)
        const dest = destPath ?? join(workDir, "in", basename(name))
        await storage.getFile(a.storageKey, dest)
        return dest
      },
      async write(name, data, contentType) {
        checkOutput(name)
        const buf = typeof data === "string" ? Buffer.from(data, "utf8") : data
        const ct = contentType ?? guessContentType(name)
        const key = keyFor(name)
        await storage.put(key, buf, ct)
        return record(name, key, ct, buf.length, sha256(buf))
      },
      async writeJson(name, value) {
        return ctx.write(name, JSON.stringify(value, null, 2), "application/json")
      },
      async upload(name, filePath, contentType) {
        checkOutput(name)
        const ct = contentType ?? guessContentType(name)
        const key = keyFor(name)
        const [{ size }, hash] = await Promise.all([stat(filePath), sha256File(filePath)])
        await storage.putFile(key, filePath, ct)
        return record(name, key, ct, size, hash)
      },
      async call<P, R>(capability: string, fn: (provider: P, providerName: string) => Promise<R>): Promise<R> {
        let order: string[]
        try {
          order = providers.order(capability, await store.getSetting(ep.workspaceId, `providers.${capability}`))
        } catch (e) {
          throw fatal(errorMessage(e))
        }
        if (order.length === 0) throw fatal(`no providers registered for "${capability}"`)
        let last: unknown
        let anyRetryable = false
        for (const name of order) {
          try {
            const out = await fn(providers.get<P>(capability, name), name)
            providersUsed.push(`${capability}:${name}`)
            return out
          } catch (e) {
            if (signal.aborted) throw e
            last = e
            if (isRetryable(e)) anyRetryable = true
            providersUsed.push(`${capability}:${name}(failed)`)
            log(`provider ${capability}:${name} failed: ${errorMessage(e)}`)
          }
        }
        throw new StageError(`all providers failed for "${capability}" [${order.join(" -> ")}]: ${errorMessage(last)}`, anyRetryable, { cause: last })
      },
    }
    return ctx
  }
}

export function defaultWorkerId(): string {
  return `${hostname()}:${process.pid}:${randomBytes(2).toString("hex")}`
}

function withTimeout<T>(work: Promise<T>, ms: number, controller: AbortController): Promise<T> {
  let timer: NodeJS.Timeout | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const err = new StageError(`timed out after ${ms} ms`, true)
      reject(err)
      controller.abort(err)
    }, ms)
  })
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer))
}
