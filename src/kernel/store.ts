import type { Db, Row } from "./db.js"
import type { Artifact, Episode, EpisodeStatus, RunStatus, StageRun, Step } from "./types.js"

const date = (v: unknown): Date => (v instanceof Date ? v : new Date(String(v)))
const dateOrNull = (v: unknown): Date | null => (v === null || v === undefined ? null : date(v))
const strOrNull = (v: unknown): string | null => (v === null || v === undefined ? null : String(v))

function toEpisode(r: Row): Episode {
  return {
    id: Number(r.id),
    workspaceId: Number(r.workspace_id),
    workspaceSlug: String(r.workspace_slug),
    pipeline: String(r.pipeline),
    steps: r.steps as Step[],
    params: (r.params ?? {}) as Record<string, unknown>,
    status: r.status as EpisodeStatus,
    currentStage: strOrNull(r.current_stage),
    error: strOrNull(r.error),
    createdAt: date(r.created_at),
    updatedAt: date(r.updated_at),
  }
}

function toRun(r: Row): StageRun {
  return {
    id: Number(r.id),
    episodeId: Number(r.episode_id),
    stage: String(r.stage),
    status: r.status as RunStatus,
    attempt: Number(r.attempt),
    maxAttempts: Number(r.max_attempts),
    runAfter: date(r.run_after),
    leaseUntil: dateOrNull(r.lease_until),
    worker: strOrNull(r.worker),
    provider: strOrNull(r.provider),
    error: strOrNull(r.error),
    log: String(r.log ?? ""),
    startedAt: dateOrNull(r.started_at),
    finishedAt: dateOrNull(r.finished_at),
    createdAt: date(r.created_at),
  }
}

function toArtifact(r: Row): Artifact {
  return {
    id: Number(r.id),
    episodeId: Number(r.episode_id),
    stageRunId: Number(r.stage_run_id),
    stage: String(r.stage),
    name: String(r.name),
    storageKey: String(r.storage_key),
    contentType: String(r.content_type),
    bytes: Number(r.bytes),
    sha256: String(r.sha256),
    createdAt: date(r.created_at),
  }
}

const EPISODE_SELECT = `
  SELECT e.*, w.slug AS workspace_slug
  FROM episodes e JOIN workspaces w ON w.id = e.workspace_id
`

/** All SQL lives here. The rest of the kernel speaks in records. */
export class Store {
  constructor(readonly db: Db) {}

  // ---------- workspaces & settings ----------

  async ensureWorkspace(slug: string, name = slug): Promise<number> {
    const rows = await this.db.query(
      `INSERT INTO workspaces (slug, name) VALUES ($1, $2)
       ON CONFLICT (slug) DO UPDATE SET slug = EXCLUDED.slug
       RETURNING id`,
      [slug, name],
    )
    return Number(rows[0]!.id)
  }

  async workspaceId(slug: string): Promise<number | null> {
    const rows = await this.db.query("SELECT id FROM workspaces WHERE slug = $1", [slug])
    return rows[0] ? Number(rows[0].id) : null
  }

  async getSetting(workspaceId: number, key: string): Promise<unknown> {
    const rows = await this.db.query("SELECT value FROM settings WHERE workspace_id = $1 AND key = $2", [workspaceId, key])
    return rows[0]?.value
  }

  async setSetting(workspaceId: number, key: string, value: unknown): Promise<void> {
    await this.db.query(
      `INSERT INTO settings (workspace_id, key, value) VALUES ($1, $2, $3::jsonb)
       ON CONFLICT (workspace_id, key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
      [workspaceId, key, JSON.stringify(value)],
    )
  }

  async deleteSetting(workspaceId: number, key: string): Promise<void> {
    await this.db.query("DELETE FROM settings WHERE workspace_id = $1 AND key = $2", [workspaceId, key])
  }

  async listSettings(workspaceId: number): Promise<Record<string, unknown>> {
    const rows = await this.db.query("SELECT key, value FROM settings WHERE workspace_id = $1 ORDER BY key", [workspaceId])
    return Object.fromEntries(rows.map((r) => [String(r.key), r.value]))
  }

  // ---------- episodes ----------

  async insertEpisode(workspaceId: number, pipeline: string, steps: Step[], params: Record<string, unknown>): Promise<Episode> {
    const rows = await this.db.query(
      `INSERT INTO episodes (workspace_id, pipeline, steps, params, status)
       VALUES ($1, $2, $3::jsonb, $4::jsonb, 'running') RETURNING id`,
      [workspaceId, pipeline, JSON.stringify(steps), JSON.stringify(params)],
    )
    return (await this.getEpisode(Number(rows[0]!.id)))!
  }

  async getEpisode(id: number): Promise<Episode | null> {
    const rows = await this.db.query(`${EPISODE_SELECT} WHERE e.id = $1`, [id])
    return rows[0] ? toEpisode(rows[0]) : null
  }

  async listEpisodes(workspaceId: number, limit = 50): Promise<Episode[]> {
    const rows = await this.db.query(`${EPISODE_SELECT} WHERE e.workspace_id = $1 ORDER BY e.id DESC LIMIT $2`, [workspaceId, limit])
    return rows.map(toEpisode)
  }

  async updateEpisode(id: number, patch: { status: EpisodeStatus; currentStage?: string | null; error?: string | null }): Promise<void> {
    await this.db.query(
      `UPDATE episodes
       SET status = $2,
           current_stage = CASE WHEN $3::boolean THEN $4 ELSE current_stage END,
           error = $5,
           updated_at = now()
       WHERE id = $1`,
      [id, patch.status, patch.currentStage !== undefined, patch.currentStage ?? null, patch.error ?? null],
    )
  }

  // ---------- stage runs (work list + history) ----------

  async insertRun(input: {
    episodeId: number
    stage: string
    maxAttempts: number
    attempt?: number
    delayMs?: number
    /** "running" claims it immediately for `worker` (used by the CLI single-stage runner). */
    status?: "queued" | "running" | "succeeded"
    worker?: string
    leaseMs?: number
    log?: string
  }): Promise<StageRun> {
    const status = input.status ?? "queued"
    const rows = await this.db.query(
      `INSERT INTO stage_runs (episode_id, stage, status, attempt, max_attempts, run_after, worker,
                               lease_until, started_at, finished_at, log)
       VALUES ($1, $2, $3, $4, $5,
               now() + ($6::int * interval '1 millisecond'),
               $7,
               CASE WHEN $3 = 'running' THEN now() + ($8::int * interval '1 millisecond') END,
               CASE WHEN $3 IN ('running','succeeded') THEN now() END,
               CASE WHEN $3 = 'succeeded' THEN now() END,
               $9)
       RETURNING *`,
      [
        input.episodeId,
        input.stage,
        status,
        input.attempt ?? 1,
        input.maxAttempts,
        input.delayMs ?? 0,
        input.worker ?? null,
        input.leaseMs ?? 0,
        input.log ?? "",
      ],
    )
    return toRun(rows[0]!)
  }

  /** Atomically take the next due run. Safe with many workers (SKIP LOCKED). */
  async claimRun(worker: string, leaseMs: number): Promise<StageRun | null> {
    const rows = await this.db.query(
      `UPDATE stage_runs
       SET status = 'running', worker = $1, started_at = now(),
           lease_until = now() + ($2::int * interval '1 millisecond')
       WHERE id = (
         SELECT id FROM stage_runs
         WHERE status = 'queued' AND run_after <= now()
         ORDER BY run_after, id
         FOR UPDATE SKIP LOCKED
         LIMIT 1
       )
       RETURNING *`,
      [worker, leaseMs],
    )
    return rows[0] ? toRun(rows[0]) : null
  }

  async heartbeat(runId: number, leaseMs: number, logChunk: string): Promise<void> {
    await this.db.query(
      `UPDATE stage_runs
       SET lease_until = now() + ($2::int * interval '1 millisecond'), log = log || $3
       WHERE id = $1 AND status = 'running'`,
      [runId, leaseMs, logChunk],
    )
  }

  /** Close a running attempt. Returns false if it was no longer running (e.g. cancelled by a rerun). */
  async finishRun(
    runId: number,
    status: "succeeded" | "failed" | "cancelled",
    extra: { error?: string | null; provider?: string | null; logChunk?: string } = {},
  ): Promise<boolean> {
    const rows = await this.db.query(
      `UPDATE stage_runs
       SET status = $2, error = $3, provider = COALESCE($4, provider), log = log || $5,
           finished_at = now(), lease_until = NULL
       WHERE id = $1 AND status = 'running'
       RETURNING id`,
      [runId, status, extra.error ?? null, extra.provider ?? null, extra.logChunk ?? ""],
    )
    return rows.length > 0
  }

  /** Runs whose worker stopped heartbeating (crash, OOM, VM reboot). Marks them failed. */
  async expireLeases(): Promise<StageRun[]> {
    const rows = await this.db.query(
      `UPDATE stage_runs
       SET status = 'failed', error = 'lease expired: worker stopped responding', finished_at = now(), lease_until = NULL
       WHERE status = 'running' AND lease_until < now()
       RETURNING *`,
    )
    return rows.map(toRun)
  }

  /** Cancel queued and running attempts of an episode (before a rerun, or on cancel). */
  async cancelOpenRuns(episodeId: number, reason: string): Promise<number> {
    const rows = await this.db.query(
      `UPDATE stage_runs
       SET status = 'cancelled', error = $2, finished_at = now(), lease_until = NULL
       WHERE episode_id = $1 AND status IN ('queued','running')
       RETURNING id`,
      [episodeId, reason],
    )
    return rows.length
  }

  async getRun(id: number): Promise<StageRun | null> {
    const rows = await this.db.query("SELECT * FROM stage_runs WHERE id = $1", [id])
    return rows[0] ? toRun(rows[0]) : null
  }

  async listRuns(episodeId: number): Promise<StageRun[]> {
    const rows = await this.db.query("SELECT * FROM stage_runs WHERE episode_id = $1 ORDER BY id", [episodeId])
    return rows.map(toRun)
  }

  async queueDepth(): Promise<{ queued: number; running: number }> {
    const rows = await this.db.query(
      `SELECT count(*) FILTER (WHERE status = 'queued') AS queued,
              count(*) FILTER (WHERE status = 'running') AS running
       FROM stage_runs`,
    )
    return { queued: Number(rows[0]?.queued ?? 0), running: Number(rows[0]?.running ?? 0) }
  }

  // ---------- artifacts ----------

  async insertArtifact(a: Omit<Artifact, "id" | "createdAt">): Promise<Artifact> {
    const rows = await this.db.query(
      `INSERT INTO artifacts (episode_id, stage_run_id, stage, name, storage_key, content_type, bytes, sha256)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [a.episodeId, a.stageRunId, a.stage, a.name, a.storageKey, a.contentType, a.bytes, a.sha256],
    )
    return toArtifact(rows[0]!)
  }

  /** Newest artifact with this name from a run that succeeded. Failed/cancelled runs never leak. */
  async latestArtifact(episodeId: number, name: string): Promise<Artifact | null> {
    const rows = await this.db.query(
      `SELECT a.* FROM artifacts a JOIN stage_runs r ON r.id = a.stage_run_id
       WHERE a.episode_id = $1 AND a.name = $2 AND r.status = 'succeeded'
       ORDER BY a.id DESC LIMIT 1`,
      [episodeId, name],
    )
    return rows[0] ? toArtifact(rows[0]) : null
  }

  async listArtifacts(episodeId: number): Promise<Artifact[]> {
    const rows = await this.db.query("SELECT * FROM artifacts WHERE episode_id = $1 ORDER BY id", [episodeId])
    return rows.map(toArtifact)
  }

  async ping(): Promise<void> {
    await this.db.query("SELECT 1")
  }
}
