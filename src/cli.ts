import { createKernel } from "./app.js"
import { loadConfig } from "./config.js"
import { errorMessage } from "./kernel/errors.js"
import type { EpisodeDetail, Kernel } from "./kernel/kernel.js"
import { stepName } from "./kernel/types.js"

const HELP = `
Usage: npm run cli -- <command> [args]

  status                          recent episodes
  catalog                         modules, stages, providers, pipelines
  create <pipeline> [json]        start an episode, e.g. create demo '{"text":"hi"}'
  show <episode>                  every step, attempt, error and file of an episode
  approve <episode>               pass the gate it is waiting at
  rerun <episode> <step>          redirect: restart from a step (earlier outputs reused)
  cancel <episode>
  stage <episode> <stage>         debug: run ONE stage now, does not move the episode
  work                            process the queue until nothing is due, then exit
  worker                          run a worker until Ctrl+C
  settings                        list workspace switches
  set <key> <json>                e.g. set providers.text '["reverse"]'
  unset <key>
`

function printDetail({ episode: e, runs, artifacts }: EpisodeDetail): void {
  console.log(`Episode ${e.id}  [${e.status.toUpperCase()}]  pipeline=${e.pipeline}  at=${e.currentStage ?? "-"}`)
  if (e.error) console.log(`  error: ${e.error}`)
  console.log(`  params: ${JSON.stringify(e.params)}`)
  console.log("  steps:")
  for (const s of e.steps) {
    const name = stepName(s)
    const tries = runs.filter((r) => r.stage === name)
    const last = tries.at(-1)
    const mark = !last ? "·" : last.status === "succeeded" ? "✓" : last.status === "failed" ? "✗" : last.status === "cancelled" ? "-" : "…"
    const gate = "gate" in s ? " (gate)" : ""
    console.log(`    ${mark} ${name}${gate}${last ? `  ${last.status}, attempt ${last.attempt}/${last.maxAttempts}` : ""}${last?.provider ? `, via ${last.provider}` : ""}`)
    if (last?.error) console.log(`        error: ${last.error}`)
  }
  if (artifacts.length) {
    console.log("  files:")
    for (const a of artifacts) console.log(`    #${a.id} ${a.stage}/${a.name}  ${a.bytes} B  run ${a.stageRunId}`)
  }
}

async function run(kernel: Kernel, cmd: string, args: string[]): Promise<void> {
  const id = () => {
    const n = Number(args[0])
    if (!Number.isInteger(n)) throw new Error("episode id required")
    return n
  }
  const wsId = await kernel.workspaceId()
  switch (cmd) {
    case "status": {
      const eps = await kernel.store.listEpisodes(wsId, 20)
      if (!eps.length) console.log("no episodes yet")
      for (const e of eps) console.log(`#${e.id}  ${e.status.padEnd(9)} ${e.pipeline.padEnd(12)} at=${e.currentStage ?? "-"}${e.error ? `  ! ${e.error}` : ""}`)
      console.log(await kernel.store.queueDepth())
      return
    }
    case "catalog":
      console.log(JSON.stringify({ modules: kernel.modules, stages: kernel.stages.list().map((s) => ({ name: s.name, needs: s.needs, produces: s.produces })), providers: kernel.providers.list(), pipelines: kernel.pipelines.list() }, null, 2))
      return
    case "create": {
      if (!args[0]) throw new Error("pipeline name required")
      const params = args[1] ? (JSON.parse(args[1]) as Record<string, unknown>) : {}
      const ep = await kernel.createEpisode({ pipeline: args[0], params })
      console.log(`created episode ${ep.id}. Run "npm run cli -- work" to process it.`)
      return
    }
    case "show":
      return printDetail(await kernel.detail(id()))
    case "approve":
      await kernel.approve(id())
      return printDetail(await kernel.detail(id()))
    case "rerun":
      if (!args[1]) throw new Error("step name required")
      await kernel.rerunFrom(id(), args[1])
      return printDetail(await kernel.detail(id()))
    case "cancel":
      await kernel.cancel(id())
      return printDetail(await kernel.detail(id()))
    case "stage": {
      if (!args[1]) throw new Error("stage name required")
      const r = await kernel.runStageNow(id(), args[1])
      console.log(`run ${r.id}: ${r.status}${r.error ? ` - ${r.error}` : ""}`)
      console.log(r.log)
      return
    }
    case "work": {
      const n = await kernel.drain()
      console.log(`processed ${n} run(s)`)
      return
    }
    case "worker": {
      const w = kernel.startWorker()
      await new Promise<void>((resolve) => process.once("SIGINT", resolve))
      await w.stop()
      return
    }
    case "settings":
      console.log(JSON.stringify(await kernel.store.listSettings(wsId), null, 2))
      return
    case "set": {
      const [key, raw] = args
      if (!key || raw === undefined) throw new Error("usage: set <key> <json>")
      const value: unknown = JSON.parse(raw)
      if (key.startsWith("pipeline.")) {
        const errors = kernel.validate(value)
        if (errors.length) throw new Error(`invalid pipeline:\n  - ${errors.join("\n  - ")}`)
      }
      if (key.startsWith("providers.")) kernel.providers.order(key.slice("providers.".length), value)
      await kernel.store.setSetting(wsId, key, value)
      console.log(`set ${key} = ${JSON.stringify(value)}`)
      return
    }
    case "unset":
      if (!args[0]) throw new Error("key required")
      await kernel.store.deleteSetting(wsId, args[0])
      console.log(`unset ${args[0]}`)
      return
    default:
      console.log(HELP)
  }
}

async function main() {
  const [cmd = "help", ...args] = process.argv.slice(2)
  if (cmd === "help" || cmd === "--help") return console.log(HELP)
  // The CLI never needs the API server's admin credentials.
  const kernel = await createKernel(loadConfig({ ...process.env, RUN_SERVER: "false" }))
  try {
    await run(kernel, cmd, args)
  } finally {
    await kernel.close()
  }
}

main().catch((err) => {
  console.error(`error: ${errorMessage(err)}`)
  process.exit(1)
})
