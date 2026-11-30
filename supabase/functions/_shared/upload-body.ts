// Reads an upload's body for the profile-photo function, with limits on bytes and on time.
//
// Why an oversized upload is drained rather than cut off: the Supabase edge runtime only delivers a reply once the
// request body has been read. If the function answers while the body is still unread (even after cancelling the
// stream), the visitor waits until the runtime's time limit (observed with the local runtime, 30 November 2026).
// So for an upload over the limit, the function keeps reading and throwing away the rest, keeping nothing in memory,
// and only then answers "too large". This is not an immediate refusal: the visitor's upload finishes sending first.
// Draining stops after DRAIN_MAX_BYTES or DRAIN_MAX_MS, whichever comes first; the stream is then cancelled.
// Trade-off, measured locally: past those bounds the runtime again holds the "too large" reply until its own time
// limit. Only a client that bypasses the website can get there (the editor sends a few hundred kilobytes at most),
// and the function stops reading and holds nothing in memory while it waits.
//
// Plain Web Streams only, so it runs unchanged in Deno (the function) and in Node (the unit tests).

/** Most bytes thrown away while draining an oversized upload; past this the stream is cancelled. */
export const DRAIN_MAX_BYTES = 8 * 1024 * 1024;
/** Longest time spent draining an oversized upload. */
export const DRAIN_MAX_MS = 5_000;
/** Longest time spent receiving an upload within the limit (a picture from the editor is well under 1 MB). */
export const READ_MAX_MS = 20_000;

export type UploadBody =
  | { kind: 'ok'; bytes: Uint8Array }
  | { kind: 'too-large' }
  | { kind: 'too-slow' }
  | { kind: 'aborted' };

export interface UploadLimits { maxBytes: number; drainMaxBytes?: number; drainMaxMs?: number; readMaxMs?: number }

type Reader = ReadableStreamDefaultReader<Uint8Array>;
const TIMED_OUT = Symbol('timed-out');

/** One read that gives up at `deadline` (a Date.now() value). */
async function readBefore(reader: Reader, deadline: number): Promise<ReadableStreamReadResult<Uint8Array> | typeof TIMED_OUT> {
  const left = deadline - Date.now();
  if (left <= 0) return TIMED_OUT;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<typeof TIMED_OUT>((resolve) => { timer = setTimeout(() => resolve(TIMED_OUT), left); });
  try {
    return await Promise.race([reader.read(), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

async function cancelQuietly(reader: Reader): Promise<void> {
  try { await reader.cancel(); } catch { /* already closed or errored */ }
}

/** Reads and discards the rest of an oversized upload, within the byte and time bounds. */
async function drain(reader: Reader, seen: number, maxBytes: number, maxMs: number): Promise<void> {
  const deadline = Date.now() + maxMs;
  let total = seen;
  for (;;) {
    if (total > maxBytes) { await cancelQuietly(reader); return; }
    const r = await readBefore(reader, deadline);
    if (r === TIMED_OUT) { await cancelQuietly(reader); return; }
    if (r.done) return;
    total += r.value.length;
  }
}

/** Reads `body` up to `maxBytes`. Never holds more than `maxBytes` in memory. Never throws. */
export async function readUpload(body: ReadableStream<Uint8Array> | null, declaredLength: number, limits: UploadLimits): Promise<UploadBody> {
  const { maxBytes, drainMaxBytes = DRAIN_MAX_BYTES, drainMaxMs = DRAIN_MAX_MS, readMaxMs = READ_MAX_MS } = limits;
  if (!body) return { kind: 'ok', bytes: new Uint8Array() };
  const reader = body.getReader();
  try {
    if (declaredLength > maxBytes) {
      // Declared beyond what draining would cover: do not spend time reading it at all.
      if (declaredLength > drainMaxBytes) await cancelQuietly(reader);
      else await drain(reader, 0, drainMaxBytes, drainMaxMs);
      return { kind: 'too-large' };
    }
    const deadline = Date.now() + readMaxMs;
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const r = await readBefore(reader, deadline);
      if (r === TIMED_OUT) { await cancelQuietly(reader); return { kind: 'too-slow' }; }
      if (r.done) break;
      total += r.value.length;
      if (total > maxBytes) { await drain(reader, total, drainMaxBytes, drainMaxMs); return { kind: 'too-large' }; }
      chunks.push(r.value);
    }
    const bytes = new Uint8Array(total);
    let o = 0;
    for (const c of chunks) { bytes.set(c, o); o += c.length; }
    return { kind: 'ok', bytes };
  } catch {
    // The visitor went away mid-upload (the stream errored): there is nobody left to answer.
    await cancelQuietly(reader);
    return { kind: 'aborted' };
  }
}
