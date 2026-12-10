// Checks a Claude-written script with the pipeline's own rules (format, length, stock phrases, repetition,
// similarity to earlier episodes). Used by the /write-script skill before it hands the script back.
// Usage: node --import tsx scripts/check-script.ts episode-12
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { loadEpisodeHistory, outputRoot } from "../src/modules/history/index.js"
import type { ResearchBrief } from "../src/modules/research/index.js"
import { parseScriptDoc } from "../src/modules/script/index.js"
import { checkScript, studioDir } from "../src/modules/studio/index.js"
import type { TopicSpec } from "../src/modules/topics/index.js"

const arg = (process.argv[2] ?? "").replace(/^episode-/, "")
const id = Number(arg)
if (!Number.isInteger(id) || id <= 0) {
  console.error("usage: node --import tsx scripts/check-script.ts episode-12")
  process.exit(2)
}
const dir = studioDir(id)
const brief = JSON.parse(await readFile(join(dir, "brief.json"), "utf8")) as { topic: TopicSpec; research: ResearchBrief; targetSec: number }
let raw: unknown
try {
  raw = JSON.parse(await readFile(join(dir, "script.json"), "utf8"))
} catch (err) {
  console.error(`FAIL: cannot read ${join(dir, "script.json")}: ${err instanceof Error ? err.message : err}`)
  process.exit(1)
}
try {
  const doc = parseScriptDoc(raw, brief.topic, brief.research)
  const history = await loadEpisodeHistory(outputRoot({}), `episode-${id}-`)
  const problems = checkScript(doc, brief.targetSec, history)
  console.log(`${doc.beats.length} sections, ${doc.wordCount} words, about ${doc.estimatedDurationSec}s (target ${brief.targetSec}s)`)
  if (problems.length) {
    console.log("FAIL:")
    for (const p of problems) console.log(`- ${p}`)
    process.exit(1)
  }
  console.log("OK: the pipeline will accept this script.")
} catch (err) {
  console.error(`FAIL: ${err instanceof Error ? err.message : err}`)
  process.exit(1)
}
