// npm run report: the daily analytics report (read-only) -> reports/daily/<YYYY-MM-DD>.md and .json, stats.json history
import { existsSync } from "node:fs"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { AnalyticsScopeMissing, applyHistory, collectReports, reportMarkdown, type Snapshot } from "../src/modules/youtube/analytics.js"

const date = new Date().toISOString().slice(0, 10)
const dir = join("reports", "daily")
const historyPath = join(dir, "stats.json")
try {
  const reports = await collectReports()
  if (!reports.length) {
    console.log("No uploaded videos found (output/*/upload.json). Nothing to report.")
  } else {
    await mkdir(dir, { recursive: true })
    const history = existsSync(historyPath) ? (JSON.parse(await readFile(historyPath, "utf8")) as Snapshot[]) : []
    const updated = applyHistory(history, reports, date)
    const { markdown, summary } = reportMarkdown(date, reports)
    await writeFile(join(dir, `${date}.json`), JSON.stringify({ date, videos: reports }, null, 2), "utf8")
    await writeFile(join(dir, `${date}.md`), markdown, "utf8")
    await writeFile(historyPath, JSON.stringify(updated, null, 2), "utf8")
    console.log(summary.join("\n"))
    console.log(`\nFull report: ${join(dir, `${date}.md`)} (data: ${date}.json)`)
  }
} catch (err) {
  console.error(err instanceof AnalyticsScopeMissing ? err.message : `Report failed: ${err instanceof Error ? err.message : String(err)}`)
  process.exitCode = 1
}
