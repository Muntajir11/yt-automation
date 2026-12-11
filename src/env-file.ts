import { existsSync } from "node:fs"
import { readFile, writeFile } from "node:fs/promises"

/**
 * Writes KEY=value lines into the .env file (replacing an existing line or appending) and into the running process.
 * Used by the dashboard's Connect buttons so tokens never have to be copied by hand. Values are never logged.
 * Writes are serialised so two Connect flows finishing together cannot lose a line.
 */

let queue: Promise<unknown> = Promise.resolve()

function serialise<T>(fn: () => Promise<T>): Promise<T> {
  const next = queue.then(fn, fn)
  queue = next.catch(() => undefined)
  return next
}

const KEY = /^[A-Z][A-Z0-9_]*$/

export function saveEnvValues(values: Record<string, string>, envPath = ".env"): Promise<void> {
  for (const [key, value] of Object.entries(values)) {
    if (!KEY.test(key)) throw new Error(`invalid .env key "${key}"`)
    if (/[\r\n]/.test(value)) throw new Error(`the value for ${key} contains a line break`)
  }
  return serialise(async () => {
    let text = existsSync(envPath) ? await readFile(envPath, "utf8") : ""
    for (const [key, value] of Object.entries(values)) {
      const line = `${key}=${value}`
      const re = new RegExp(`^${key}=.*$`, "m")
      text = re.test(text) ? text.replace(re, () => line) : `${text.replace(/\s*$/, "")}${text.trim() ? "\n" : ""}${line}\n`
    }
    await writeFile(envPath, text, "utf8")
    for (const [key, value] of Object.entries(values)) process.env[key] = value
  })
}

/** Empties the given keys (keeps the lines, so the user still sees where they go). */
export function clearEnvValues(keys: string[], envPath = ".env"): Promise<void> {
  return saveEnvValues(Object.fromEntries(keys.map((k) => [k, ""])), envPath)
}
