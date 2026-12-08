import { hostname } from "node:os"

export type StorageConfig =
  | { driver: "local"; dir: string }
  | { driver: "r2"; endpoint: string; bucket: string; accessKeyId: string; secretAccessKey: string; region: string }

export interface AppConfig {
  port: number
  host: string
  databaseUrl: string
  storage: StorageConfig
  workspace: string
  admin: { email: string; password: string } | null
  runServer: boolean
  runWorker: boolean
  workerConcurrency: number
  workerId: string
}

const str = (env: NodeJS.ProcessEnv, name: string): string => (env[name] ?? "").trim()

function bool(env: NodeJS.ProcessEnv, name: string, fallback: boolean): boolean {
  const v = str(env, name).toLowerCase()
  if (v === "") return fallback
  if (["1", "true", "yes", "on"].includes(v)) return true
  if (["0", "false", "no", "off"].includes(v)) return false
  throw new Error(`${name} must be true or false (got "${v}")`)
}

function int(env: NodeJS.ProcessEnv, name: string, fallback: number): number {
  const v = str(env, name)
  if (v === "") return fallback
  const n = Number(v)
  if (!Number.isInteger(n) || n < 1) throw new Error(`${name} must be a positive integer (got "${v}")`)
  return n
}

/**
 * Read configuration from the environment. Defaults are chosen so a laptop works with
 * zero setup (embedded Postgres + local files). docker-compose sets the production values.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const problems: string[] = []

  const driver = (str(env, "STORAGE_DRIVER") || "local").toLowerCase()
  let storage: StorageConfig
  if (driver === "r2") {
    const need = ["S3_ENDPOINT", "S3_BUCKET", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY"]
    const missing = need.filter((n) => str(env, n) === "")
    if (missing.length) problems.push(`STORAGE_DRIVER=r2 needs ${missing.join(", ")}`)
    storage = {
      driver: "r2",
      endpoint: str(env, "S3_ENDPOINT"),
      bucket: str(env, "S3_BUCKET"),
      accessKeyId: str(env, "S3_ACCESS_KEY_ID"),
      secretAccessKey: str(env, "S3_SECRET_ACCESS_KEY"),
      region: str(env, "S3_REGION") || "auto",
    }
  } else if (driver === "local") {
    storage = { driver: "local", dir: str(env, "LOCAL_STORAGE_DIR") || "./data/files" }
  } else {
    problems.push(`STORAGE_DRIVER must be "local" or "r2" (got "${driver}")`)
    storage = { driver: "local", dir: "./data/files" }
  }

  const runServer = bool(env, "RUN_SERVER", true)
  const email = str(env, "ADMIN_EMAIL").toLowerCase()
  const password = str(env, "ADMIN_PASSWORD")
  let admin: AppConfig["admin"] = null
  if (email && password) {
    if (password.length < 12) problems.push("ADMIN_PASSWORD must be at least 12 characters")
    admin = { email, password }
  } else if (runServer) {
    problems.push("ADMIN_EMAIL and ADMIN_PASSWORD are required when RUN_SERVER=true")
  }

  if (problems.length) throw new Error(`configuration problems:\n  - ${problems.join("\n  - ")}`)

  return {
    port: int(env, "PORT", 3000),
    host: str(env, "HOST") || "127.0.0.1",
    databaseUrl: str(env, "DATABASE_URL") || "pglite:./data/pglite",
    storage,
    workspace: str(env, "WORKSPACE_SLUG") || "owner",
    admin,
    runServer,
    runWorker: bool(env, "RUN_WORKER", true),
    workerConcurrency: int(env, "WORKER_CONCURRENCY", 1),
    workerId: str(env, "WORKER_ID") || `${hostname()}:${process.pid}`,
  }
}

/** Env names that later modules will need. Reported by /ready, values never exposed. */
export const PROVIDER_ENV = [
  "GROQ_API_KEY",
  "OPENROUTER_API_KEY",
  "RUNPOD_API_KEY",
  "RUNPOD_IMAGE_ENDPOINT_ID",
  "PEXELS_API_KEY",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "YOUTUBE_REFRESH_TOKEN",
] as const

export function missingProviderEnv(env: NodeJS.ProcessEnv = process.env): string[] {
  return PROVIDER_ENV.filter((n) => str(env, n) === "")
}
