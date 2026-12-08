import { mkdir } from "node:fs/promises"

/**
 * Minimal database interface so the kernel does not care which Postgres it talks to.
 *
 * - `postgres://...`  -> real Postgres via `pg` (production, docker compose)
 * - `pglite:memory`   -> in-process Postgres (tests)
 * - `pglite:<dir>`    -> in-process Postgres persisted to a folder (local dev, no Docker)
 */
export type Row = Record<string, unknown>

export interface Db {
  query<T extends Row = Row>(sql: string, params?: unknown[]): Promise<T[]>
  /** Run one or more statements without parameters (migrations). */
  exec(sql: string): Promise<void>
  transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T>
  close(): Promise<void>
  readonly kind: "pg" | "pglite"
}

export async function openDb(url: string): Promise<Db> {
  if (url.startsWith("pglite:")) return openPglite(url.slice("pglite:".length))
  if (url.startsWith("postgres://") || url.startsWith("postgresql://")) return openPg(url)
  throw new Error(`DATABASE_URL must start with postgres://, postgresql:// or pglite: (got "${url.split(":")[0]}:")`)
}

async function openPg(url: string): Promise<Db> {
  const { default: pg } = await import("pg")
  // int8 (count, bigint) as JS number; our values stay far below 2^53.
  pg.types.setTypeParser(20, (v: string) => Number(v))
  const pool = new pg.Pool({ connectionString: url, max: 10 })

  type Queryable = { query: (sql: string, params?: unknown[]) => Promise<{ rows: Row[] }> }
  const wrap = (q: Queryable, inTx: boolean): Db => {
    const db: Db = {
      kind: "pg",
      async query<T extends Row = Row>(sql: string, params?: unknown[]) {
        const res = await q.query(sql, params)
        return res.rows as T[]
      },
      async exec(sql: string) {
        await q.query(sql)
      },
      async transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
        if (inTx) return fn(db)
        const client = await pool.connect()
        try {
          await client.query("BEGIN")
          const out = await fn(wrap(client, true))
          await client.query("COMMIT")
          return out
        } catch (err) {
          await client.query("ROLLBACK").catch(() => {})
          throw err
        } finally {
          client.release()
        }
      },
      async close() {
        if (!inTx) await pool.end()
      },
    }
    return db
  }
  return wrap(pool, false)
}

async function openPglite(location: string): Promise<Db> {
  let mod: typeof import("@electric-sql/pglite")
  try {
    mod = await import("@electric-sql/pglite")
  } catch {
    throw new Error("pglite is a dev dependency. Use a postgres:// DATABASE_URL in production.")
  }
  const isMemory = location === "" || location === "memory"
  if (!isMemory) await mkdir(location, { recursive: true })
  const pg = isMemory ? new mod.PGlite() : new mod.PGlite(location)
  await pg.waitReady

  type Queryable = {
    query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }>
    exec: (sql: string) => Promise<unknown>
  }
  const wrap = (q: Queryable, inTx: boolean): Db => {
    const db: Db = {
      kind: "pglite",
      async query<T extends Row = Row>(sql: string, params?: unknown[]) {
        const res = await q.query(sql, params)
        return res.rows as T[]
      },
      async exec(sql: string) {
        await q.exec(sql)
      },
      async transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
        if (inTx) return fn(db)
        return pg.transaction((tx) => fn(wrap(tx, true)))
      },
      async close() {
        if (!inTx) await pg.close()
      },
    }
    return db
  }
  return wrap(pg, false)
}
