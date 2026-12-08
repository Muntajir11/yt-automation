import type { Db } from "./db.js"

/**
 * Schema migrations, applied in order, each exactly once.
 * Never edit a shipped migration; add a new one.
 */
const MIGRATIONS: { id: string; sql: string }[] = [
  {
    id: "001_kernel",
    sql: `
      CREATE TABLE workspaces (
        id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        slug        text NOT NULL UNIQUE,
        name        text NOT NULL,
        created_at  timestamptz NOT NULL DEFAULT now()
      );

      -- Per-workspace switches: provider order, pipeline overrides, etc.
      CREATE TABLE settings (
        workspace_id integer NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
        key          text NOT NULL,
        value        jsonb NOT NULL,
        updated_at   timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (workspace_id, key)
      );

      -- One row per episode (one main video and everything made for it).
      CREATE TABLE episodes (
        id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        workspace_id  integer NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
        pipeline      text NOT NULL,
        steps         jsonb NOT NULL,          -- pipeline snapshot taken at creation
        params        jsonb NOT NULL DEFAULT '{}'::jsonb,
        status        text NOT NULL CHECK (status IN ('running','waiting','failed','done','cancelled')),
        current_stage text,
        error         text,
        created_at    timestamptz NOT NULL DEFAULT now(),
        updated_at    timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX episodes_workspace_idx ON episodes (workspace_id, id DESC);

      -- The work list AND the history: one row per attempt of a stage.
      CREATE TABLE stage_runs (
        id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        episode_id    integer NOT NULL REFERENCES episodes(id) ON DELETE CASCADE,
        stage         text NOT NULL,
        status        text NOT NULL CHECK (status IN ('queued','running','succeeded','failed','cancelled')),
        attempt       integer NOT NULL DEFAULT 1,
        max_attempts  integer NOT NULL DEFAULT 3,
        run_after     timestamptz NOT NULL DEFAULT now(),
        lease_until   timestamptz,
        worker        text,
        provider      text,
        error         text,
        log           text NOT NULL DEFAULT '',
        started_at    timestamptz,
        finished_at   timestamptz,
        created_at    timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX stage_runs_claim_idx ON stage_runs (run_after, id) WHERE status = 'queued';
      CREATE INDEX stage_runs_lease_idx ON stage_runs (lease_until) WHERE status = 'running';
      CREATE INDEX stage_runs_episode_idx ON stage_runs (episode_id, id);

      -- Every file a stage produced. The bytes live in object storage (R2).
      CREATE TABLE artifacts (
        id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        episode_id    integer NOT NULL REFERENCES episodes(id) ON DELETE CASCADE,
        stage_run_id  integer NOT NULL REFERENCES stage_runs(id) ON DELETE CASCADE,
        stage         text NOT NULL,
        name          text NOT NULL,
        storage_key   text NOT NULL,
        content_type  text NOT NULL,
        bytes         bigint NOT NULL,
        sha256        text NOT NULL,
        created_at    timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX artifacts_lookup_idx ON artifacts (episode_id, name, id DESC);
    `,
  },
]

export async function migrate(db: Db): Promise<string[]> {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id         text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `)
  const done = new Set((await db.query<{ id: string }>("SELECT id FROM schema_migrations")).map((r) => r.id))
  const applied: string[] = []
  for (const m of MIGRATIONS) {
    if (done.has(m.id)) continue
    await db.transaction(async (tx) => {
      await tx.exec(m.sql)
      await tx.query("INSERT INTO schema_migrations (id) VALUES ($1)", [m.id])
    })
    applied.push(m.id)
  }
  return applied
}
