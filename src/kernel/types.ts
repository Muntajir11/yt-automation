/**
 * The contracts every module plugs into. If you are writing a new stage or provider,
 * this file is all you need to read.
 */

// ---------- Pipelines ----------

/** A normal step runs a stage. */
export interface StageStep {
  stage: string
  /** Attempts before the episode fails at this step. Overrides the stage default. */
  maxAttempts?: number
  /** Per-attempt time limit. Overrides the stage default. */
  timeoutMs?: number
}

/** A gate pauses the episode until a human approves it. */
export interface GateStep {
  gate: string
}

export type Step = StageStep | GateStep

export const isGate = (s: Step): s is GateStep => "gate" in s
export const stepName = (s: Step): string => (isGate(s) ? s.gate : s.stage)

export interface PipelineDef {
  name: string
  description?: string
  steps: Step[]
}

// ---------- Records ----------

export type EpisodeStatus = "running" | "waiting" | "failed" | "done" | "cancelled"
export type RunStatus = "queued" | "running" | "succeeded" | "failed" | "cancelled"

export interface Episode {
  id: number
  workspaceId: number
  workspaceSlug: string
  pipeline: string
  steps: Step[]
  params: Record<string, unknown>
  status: EpisodeStatus
  currentStage: string | null
  error: string | null
  createdAt: Date
  updatedAt: Date
}

export interface StageRun {
  id: number
  episodeId: number
  stage: string
  status: RunStatus
  attempt: number
  maxAttempts: number
  runAfter: Date
  leaseUntil: Date | null
  worker: string | null
  provider: string | null
  error: string | null
  log: string
  startedAt: Date | null
  finishedAt: Date | null
  createdAt: Date
}

export interface Artifact {
  id: number
  episodeId: number
  stageRunId: number
  stage: string
  name: string
  storageKey: string
  contentType: string
  bytes: number
  sha256: string
  createdAt: Date
}

// ---------- Stages ----------

export interface StageContext {
  readonly episode: {
    readonly id: number
    readonly workspace: string
    /** Inputs given when the episode was created (e.g. a forced topic). */
    readonly params: Readonly<Record<string, unknown>>
  }
  readonly run: { readonly id: number; readonly attempt: number }
  /** Empty scratch folder for this attempt. Deleted afterwards. */
  readonly workDir: string
  /** Aborted when the attempt times out. Pass it to fetch() and child processes. */
  readonly signal: AbortSignal

  log(message: string): void

  // Inputs: only names listed in the stage's `needs`.
  read(name: string): Promise<Buffer>
  readText(name: string): Promise<string>
  readJson<T = unknown>(name: string): Promise<T>
  /** Download an input to a file (for FFmpeg etc). Returns the local path. */
  download(name: string, destPath?: string): Promise<string>

  // Outputs: only names listed in the stage's `produces`. Every one must be written.
  write(name: string, data: Buffer | string, contentType?: string): Promise<Artifact>
  writeJson(name: string, value: unknown): Promise<Artifact>
  upload(name: string, filePath: string, contentType?: string): Promise<Artifact>

  /**
   * Use a capability (llm, tts, image, stock, ...). Providers are tried in the order
   * configured for the workspace, falling back to the next one if a provider throws.
   */
  call<P, R>(capability: string, fn: (provider: P, providerName: string) => Promise<R>): Promise<R>
}

export interface StageDef {
  name: string
  description?: string
  /** Artifact names this stage reads. Must be produced by an earlier step. */
  needs: readonly string[]
  /** Artifact names this stage must write. */
  produces: readonly string[]
  defaults?: { maxAttempts?: number; timeoutMs?: number }
  run(ctx: StageContext): Promise<void>
}

// ---------- Modules ----------

export interface ProviderDef {
  capability: string
  name: string
  impl: unknown
}

/**
 * A module bundles stages, providers and pipelines. The kernel loads a list of modules;
 * nothing else is wired by hand.
 */
export interface FactoryModule {
  name: string
  stages?: StageDef[]
  providers?: ProviderDef[]
  /** Default provider order per capability, e.g. { llm: ["groq", "openrouter"] }. */
  providerOrder?: Record<string, string[]>
  pipelines?: PipelineDef[]
}
