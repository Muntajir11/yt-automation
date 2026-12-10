// Dev tool: run ONE stage of an existing episode against its saved artifacts, without the server or database.
// Outputs go to ./data/stage-preview/<episode>/<stage>/.   Usage: node --env-file=.env --import tsx scripts/run-stage.ts 11 thumbnail
import { copyFile, mkdir, mkdtemp, readdir, readFile, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { modules } from "../src/modules.js"
import type { StageContext } from "../src/kernel/types.js"

const [epArg, stageName] = process.argv.slice(2)
const episodeId = Number(epArg)
const root = join("data/files/owner/episodes", String(episodeId))
const stage = modules.flatMap((m) => m.stages ?? []).find((s) => s.name === stageName)
if (!stage || !episodeId) throw new Error("usage: run-stage.ts <episodeId> <stage>")

// latest file per artifact name (highest run id wins)
const latest = new Map<string, string>()
for (const dir of await readdir(root)) {
  for (const f of await readdir(join(root, dir))) {
    const m = f.match(/^(\d+)-(.+)$/)
    if (!m) continue
    const prev = latest.get(m[2]!)
    if (!prev || Number(prev.split(/[\\/]/).pop()!.split("-")[0]) < Number(m[1])) latest.set(m[2]!, join(root, dir, f))
  }
}
const providers = new Map<string, { name: string; impl: unknown }[]>()
for (const m of modules) for (const p of m.providers ?? []) providers.set(p.capability, [...(providers.get(p.capability) ?? []), { name: p.name, impl: p.impl }])
const order: Record<string, string[]> = {}
for (const m of modules) Object.assign(order, m.providerOrder ?? {})

const out = join("data/stage-preview", String(episodeId), stage.name)
await mkdir(out, { recursive: true })
const workDir = await mkdtemp(join(tmpdir(), `yf-stage-${stage.name}-`))
const need = (n: string) => {
  const f = latest.get(n)
  if (!f) throw new Error(`missing input ${n}`)
  return f
}
const ctx: StageContext = {
  episode: { id: episodeId, workspace: "owner", params: {} },
  run: { id: 0, attempt: 1 },
  workDir,
  signal: new AbortController().signal,
  log: (m) => console.log(`[${stage.name}] ${m}`),
  read: (n) => readFile(need(n)),
  readText: async (n) => (await readFile(need(n))).toString("utf8"),
  readJson: async (n) => JSON.parse((await readFile(need(n))).toString("utf8")),
  download: async (n, dest) => {
    const d = dest ?? join(workDir, n)
    await copyFile(need(n), d)
    return d
  },
  write: async (n, data) => {
    await writeFile(join(out, n), data)
    return {} as never
  },
  writeJson: async (n, v) => {
    await writeFile(join(out, n), JSON.stringify(v, null, 2))
    return {} as never
  },
  upload: async (n, p) => {
    await copyFile(p, join(out, n))
    return {} as never
  },
  call: async (cap, fn) => {
    const list = providers.get(cap) ?? []
    const names = order[cap] ?? list.map((p) => p.name)
    let last: unknown
    for (const name of names) {
      const p = list.find((x) => x.name === name)
      if (!p) continue
      try {
        return await fn(p.impl as never, name)
      } catch (err) {
        last = err
        console.log(`[${stage.name}] provider ${cap}:${name} failed: ${err instanceof Error ? err.message.slice(0, 160) : err}`)
      }
    }
    throw last ?? new Error(`no provider for ${cap}`)
  },
}
const t0 = Date.now()
await stage.run(ctx)
console.log(`[${stage.name}] done in ${Math.round((Date.now() - t0) / 1000)}s -> ${out}`)
process.exit(0)
