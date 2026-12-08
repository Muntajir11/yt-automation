import type { AppConfig } from "./config.js"
import { openDb } from "./kernel/db.js"
import { Kernel } from "./kernel/kernel.js"
import { LocalStorage } from "./kernel/storage/local.js"
import { R2Storage } from "./kernel/storage/r2.js"
import type { Storage } from "./kernel/storage/storage.js"
import type { FactoryModule } from "./kernel/types.js"
import { modules as defaultModules } from "./modules.js"

export function createStorage(config: AppConfig["storage"]): Storage {
  return config.driver === "r2" ? new R2Storage(config) : new LocalStorage(config.dir)
}

/** Build a ready-to-use kernel: database migrated, workspace present, modules loaded. */
export async function createKernel(config: AppConfig, modules: FactoryModule[] = defaultModules): Promise<Kernel> {
  const db = await openDb(config.databaseUrl)
  const kernel = new Kernel({ db, storage: createStorage(config.storage), workspace: config.workspace })
  for (const m of modules) kernel.use(m)
  try {
    await kernel.init()
  } catch (err) {
    await db.close().catch(() => {})
    throw err
  }
  return kernel
}
