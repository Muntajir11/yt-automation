import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { openDb } from "../src/kernel/db.js"
import { Kernel, type KernelOptions } from "../src/kernel/kernel.js"
import { LocalStorage } from "../src/kernel/storage/local.js"
import type { FactoryModule } from "../src/kernel/types.js"

/** A fresh kernel on in-memory Postgres + a temp folder. */
export async function testKernel(modules: FactoryModule[], options: Partial<KernelOptions> = {}) {
  const dir = await mkdtemp(join(tmpdir(), "yf-test-"))
  const db = await openDb("pglite:memory")
  const kernel = new Kernel({
    db,
    storage: new LocalStorage(dir),
    workspace: "owner",
    retryBaseMs: 0,
    logger: () => {},
    ...options,
  })
  for (const m of modules) kernel.use(m)
  await kernel.init()
  return {
    kernel,
    async cleanup() {
      await kernel.close()
      await rm(dir, { recursive: true, force: true })
    },
  }
}
