import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PROFILE_LOAD, isTransient, withShortRetry } from '../src/account/short-retry';

const OPTS = { attemptMs: 1000, retryDelayMs: 300 };

describe('first profile load: one short, time-limited retry', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('treats no answer, timeouts and server errors as transient, and refusals as final', () => {
    expect([0, 408, 500, 502, 503, 520].every((status) => isTransient({ status }))).toBe(true);
    expect([200, 400, 401, 403, 404, 406, 409].some((status) => isTransient({ status }))).toBe(false);
  });

  it('retries a network failure once, then returns the second answer', async () => {
    const attempt = vi.fn().mockResolvedValueOnce({ status: 0 }).mockResolvedValueOnce({ status: 200, data: 'ok' });
    const run = withShortRetry(attempt, OPTS);
    await vi.advanceTimersByTimeAsync(OPTS.retryDelayMs);
    expect(await run).toEqual({ status: 200, data: 'ok' });
    expect(attempt).toHaveBeenCalledTimes(2);
  });

  it('gives up after the single retry when the service stays unreachable', async () => {
    const attempt = vi.fn().mockResolvedValue({ status: 503 });
    const run = withShortRetry(attempt, OPTS);
    await vi.advanceTimersByTimeAsync(OPTS.retryDelayMs);
    expect((await run).status).toBe(503);
    expect(attempt).toHaveBeenCalledTimes(2);
  });

  it.each([401, 403])('never retries a %i refusal', async (status) => {
    const attempt = vi.fn().mockResolvedValue({ status });
    expect((await withShortRetry(attempt, OPTS)).status).toBe(status);
    expect(attempt).toHaveBeenCalledTimes(1);
  });

  it('cuts off an attempt that never answers, so the whole load ends within attempt + pause + attempt', async () => {
    // An attempt that only finishes when its signal fires, like a request to a service that accepted the
    // connection but never answers.
    const attempt = vi.fn((signal: AbortSignal) => new Promise<{ status: number }>((resolve) => signal.addEventListener('abort', () => resolve({ status: 0 }))));
    let settled = false;
    const run = withShortRetry(attempt, OPTS).then((r) => { settled = true; return r; });
    await vi.advanceTimersByTimeAsync(OPTS.attemptMs + OPTS.retryDelayMs + OPTS.attemptMs - 1);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect((await run).status).toBe(0);
    expect(attempt).toHaveBeenCalledTimes(2);
  });

  it('keeps the worst case for the profile load under 3 seconds', () => {
    expect(PROFILE_LOAD.attemptMs * 2 + PROFILE_LOAD.retryDelayMs).toBeLessThanOrEqual(2500);
  });
});
