import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { openDb } from "../src/kernel/db.js"
import { Kernel, type KernelOptions } from "../src/kernel/kernel.js"
import { LocalStorage } from "../src/kernel/storage/local.js"
import type { FactoryModule } from "../src/kernel/types.js"
import type { TrendsDoc, TrendsProvider } from "../src/modules/trends/index.js"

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

/** Offline trend feed so tests never touch the network. Registered after `trendsModule` so it wins provider order. */
export const fakeTrendsModule: FactoryModule = {
  name: "fake-trends",
  providers: [
    {
      capability: "trends",
      name: "fake-trends",
      impl: {
        async fetchTrends({ geo }): Promise<TrendsDoc> {
          return {
            fetchedAt: "2026-12-10T00:00:00.000Z",
            geo,
            sourcesOk: ["google"],
            sourcesFailed: [],
            items: [
              { title: "concrete ships", source: "google", score: 90, context: "Museum reopens WWII concrete ship exhibit" },
              { title: "Hoover Dam", source: "wikipedia", score: 70 },
            ],
          }
        },
      } satisfies TrendsProvider,
    },
  ],
  providerOrder: { trends: ["fake-trends"] },
}
