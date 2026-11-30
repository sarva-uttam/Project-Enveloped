// A request with a time limit per attempt and at most one short automatic retry, for the first profile load.
//
// The account library's own retries (three, waiting 1 + 2 + 4 s, with no time limit per request) made a customer
// wait about 7 s, or indefinitely when the service accepted the connection but never answered, before "Try again"
// appeared. Here each attempt is cut off after `attemptMs`, and only a transient failure (no answer, a timeout or a
// server error) is retried once after `retryDelayMs`. Refusals (not signed in, not allowed) are never retried.
// Worst case: attemptMs + retryDelayMs + attemptMs.

export interface ShortRetryOptions {
  /** Time limit for each attempt. */
  attemptMs: number;
  /** Pause before the single retry. */
  retryDelayMs: number;
}

/** First profile load: worst case 1.1 + 0.3 + 1.1 = 2.5 s before the retryable error is shown. */
export const PROFILE_LOAD: ShortRetryOptions = { attemptMs: 1100, retryDelayMs: 300 };

/** Anything with an HTTP status; status 0 means no answer (network failure, timeout or cancellation). */
export interface StatusResult { status: number }

/** No answer at all, or a server-side failure worth one more try. 4xx refusals are final. */
export const isTransient = (r: StatusResult): boolean => r.status === 0 || r.status === 408 || r.status >= 500;

/**
 * Runs `attempt` with an AbortSignal that fires after `attemptMs`. If the result is transient, waits `retryDelayMs`
 * and runs it once more. Returns the last result; `attempt` must report failures as results, not by throwing.
 */
export async function withShortRetry<T extends StatusResult>(attempt: (signal: AbortSignal) => PromiseLike<T>, opts: ShortRetryOptions): Promise<T> {
  const once = async (): Promise<T> => {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), opts.attemptMs);
    try { return await attempt(ctl.signal); } finally { clearTimeout(timer); }
  };
  const first = await once();
  if (!isTransient(first)) return first;
  await new Promise((resolve) => setTimeout(resolve, opts.retryDelayMs));
  return once();
}
