/**
 * Errors thrown by stages.
 *
 * - `retryable: true` (default): the kernel schedules another attempt with backoff
 *   until the step's maxAttempts is used up. Use for network blips, rate limits, timeouts.
 * - `retryable: false`: the episode fails immediately at this stage. Use for bad input,
 *   policy rejections, or anything a retry cannot fix.
 *
 * Errors that are not StageError are treated as retryable.
 */
export class StageError extends Error {
  readonly retryable: boolean

  constructor(message: string, retryable = true, options?: ErrorOptions) {
    super(message, options)
    this.name = "StageError"
    this.retryable = retryable
  }
}

/** Shorthand for a non-retryable failure. */
export function fatal(message: string, options?: ErrorOptions): StageError {
  return new StageError(message, false, options)
}

export function isRetryable(err: unknown): boolean {
  return !(err instanceof StageError) || err.retryable
}

/** One-line message for the run record. */
export function errorMessage(err: unknown): string {
  if (err instanceof Error) {
    const cause = err.cause instanceof Error ? ` (cause: ${err.cause.message})` : ""
    return `${err.message}${cause}`
  }
  return String(err)
}

/** Full detail (stack) for the run log. */
export function errorDetail(err: unknown): string {
  if (err instanceof Error) return err.stack ?? err.message
  return String(err)
}
