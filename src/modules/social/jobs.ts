/**
 * In-memory background jobs for the dashboard's upload buttons, one per (episode, platform item). The files on disk
 * (upload.json, posts.json) stay the durable truth; finished jobs are kept for an hour so the UI can show the result.
 */

export interface JobProgress {
  phase: string
  percent: number
  message: string
}

export interface Job {
  key: string
  status: "running" | "done" | "error"
  progress: JobProgress
  error?: string
  startedAt: string
  finishedAt?: string
}

export class JobConflict extends Error {}

const KEEP_MS = 60 * 60_000

export class JobRegistry {
  private jobs = new Map<string, Job>()
  private groups = new Map<string, string>() // lock group -> running key

  start(key: string, lockGroup: string, run: (report: (p: JobProgress) => void) => Promise<void>): Job {
    this.prune()
    if (this.jobs.get(key)?.status === "running") throw new JobConflict("this upload is already running")
    const holder = this.groups.get(lockGroup)
    if (holder && this.jobs.get(holder)?.status === "running") throw new JobConflict("another upload for this platform is running; wait for it to finish")
    const job: Job = { key, status: "running", progress: { phase: "starting", percent: 0, message: "Starting" }, startedAt: new Date().toISOString() }
    this.jobs.set(key, job)
    this.groups.set(lockGroup, key)
    void Promise.resolve()
      .then(() => run((p) => (job.progress = { ...p, percent: Math.max(0, Math.min(100, Math.round(p.percent))) })))
      .then(
        () => {
          job.status = "done"
          job.progress = { phase: "done", percent: 100, message: job.progress.message || "Done" }
        },
        (err: unknown) => {
          job.status = "error"
          job.error = err instanceof Error ? err.message : String(err)
          job.progress = { phase: "error", percent: job.progress.percent, message: job.error }
        },
      )
      .finally(() => {
        job.finishedAt = new Date().toISOString()
        if (this.groups.get(lockGroup) === key) this.groups.delete(lockGroup)
      })
    return job
  }

  get(key: string): Job | undefined {
    return this.jobs.get(key)
  }

  running(): Job[] {
    return [...this.jobs.values()].filter((j) => j.status === "running")
  }

  private prune(): void {
    const now = Date.now()
    for (const [k, j] of this.jobs) if (j.finishedAt && now - Date.parse(j.finishedAt) > KEEP_MS) this.jobs.delete(k)
  }
}
