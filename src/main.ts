import { createKernel } from "./app.js"
import { loadConfig } from "./config.js"
import { createApiServer } from "./server.js"

/** Production entry: API server and/or worker in one process (both on by default). */
async function main() {
  const config = loadConfig()
  const kernel = await createKernel(config)
  console.log(`[main] workspace "${config.workspace}", storage ${config.storage.driver}, db ${kernel.db.kind}, modules: ${kernel.modules.join(", ")}`)

  const server = config.runServer ? createApiServer(kernel, config) : null
  if (server) {
    await new Promise<void>((resolve) => server.listen(config.port, config.host, resolve))
    console.log(`[main] API listening on http://${config.host}:${config.port}`)
  }
  const worker = config.runWorker ? kernel.startWorker({ concurrency: config.workerConcurrency, worker: config.workerId }) : null

  let stopping = false
  const shutdown = async (signal: string) => {
    if (stopping) return
    stopping = true
    console.log(`[main] ${signal}: shutting down`)
    server?.close()
    await worker?.stop()
    await kernel.close()
    process.exit(0)
  }
  process.on("SIGINT", () => void shutdown("SIGINT"))
  process.on("SIGTERM", () => void shutdown("SIGTERM"))
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
