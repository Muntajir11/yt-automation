// npm run report: the daily analytics report (read-only) -> reports/daily/<YYYY-MM-DD>.md
import { mkdir, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { AnalyticsScopeMissing, collectReports, reportMarkdown } from "../src/modules/youtube/analytics.js"

const date = new Date().toISOString().slice(0, 10)
try {
  const reports = await collectReports()
  if (!reports.length) {
    console.log("No uploaded videos found (output/*/upload.json). Nothing to report.")
  } else {
    const { markdown, summary } = reportMarkdown(date, reports)
    const path = join("reports", "daily", `${date}.md`)
    await mkdir(join("reports", "daily"), { recursive: true })
    await writeFile(path, markdown, "utf8")
    console.log(summary.join("\n"))
    console.log(`\nFull report: ${path}`)
  }
} catch (err) {
  console.error(err instanceof AnalyticsScopeMissing ? err.message : `Report failed: ${err instanceof Error ? err.message : String(err)}`)
  process.exitCode = 1
}
