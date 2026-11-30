import { describe, expect, it } from 'vitest';
import { readUpload } from '../../supabase/functions/_shared/upload-body';

const MB = 1024 * 1024;
/** A stream of `chunks` chunks of `size` bytes; records how much was pulled and whether it was cancelled. */
function source(chunks: number, size: number, opts: { delayMs?: number; failAfter?: number } = {}) {
  const seen = { pulled: 0, cancelled: false };
  let i = 0;
  const stream = new ReadableStream<Uint8Array>({
    async pull(ctl) {
      if (opts.delayMs) await new Promise((r) => setTimeout(r, opts.delayMs));
      if (opts.failAfter !== undefined && i >= opts.failAfter) { ctl.error(new Error('connection reset')); return; }
      if (i++ >= chunks) { ctl.close(); return; }
      seen.pulled += size; ctl.enqueue(new Uint8Array(size).fill(1));
    },
    cancel() { seen.cancelled = true; },
  });
  return { stream, seen };
}

describe('reading a photo upload with limits on bytes and time', () => {
  it('returns an upload within the limit whole', async () => {
    const { stream } = source(4, 256 * 1024);
    const r = await readUpload(stream, MB, { maxBytes: 2 * MB });
    expect(r.kind).toBe('ok');
    expect(r.kind === 'ok' && r.bytes.length).toBe(MB);
  });

  it('accepts exactly the limit', async () => {
    const { stream } = source(2, MB);
    expect((await readUpload(stream, 2 * MB, { maxBytes: 2 * MB })).kind).toBe('ok');
  });

  it('drains a declared-oversized upload to the end, then refuses it as too large', async () => {
    const { stream, seen } = source(3, MB);
    expect((await readUpload(stream, 3 * MB, { maxBytes: 2 * MB })).kind).toBe('too-large');
    expect(seen.pulled).toBe(3 * MB);
    expect(seen.cancelled).toBe(false);
  });

  it('refuses an upload that grows past the limit without declaring its size', async () => {
    const { stream, seen } = source(3, MB);
    expect((await readUpload(stream, 0, { maxBytes: 2 * MB })).kind).toBe('too-large');
    expect(seen.pulled).toBe(3 * MB);
  });

  it('stops draining after the byte bound and cancels the stream', async () => {
    const { stream, seen } = source(100, MB);
    expect((await readUpload(stream, 0, { maxBytes: 2 * MB, drainMaxBytes: 4 * MB })).kind).toBe('too-large');
    expect(seen.cancelled).toBe(true);
    expect(seen.pulled).toBeLessThanOrEqual(6 * MB);
  });

  it('does not read at all when the declared size is beyond the drain bound', async () => {
    const { stream, seen } = source(100, MB);
    expect((await readUpload(stream, 50 * MB, { maxBytes: 2 * MB, drainMaxBytes: 4 * MB })).kind).toBe('too-large');
    expect(seen.cancelled).toBe(true);
    expect(seen.pulled).toBeLessThanOrEqual(MB);
  });

  it('stops draining a slow oversized upload after the time bound', async () => {
    const { stream, seen } = source(1000, MB, { delayMs: 20 });
    const t = Date.now();
    expect((await readUpload(stream, 3 * MB, { maxBytes: 2 * MB, drainMaxBytes: 8 * MB, drainMaxMs: 100 })).kind).toBe('too-large');
    expect(Date.now() - t).toBeLessThan(1000);
    expect(seen.cancelled).toBe(true);
  });

  it('gives up on an upload that arrives too slowly', async () => {
    const { stream, seen } = source(1000, 10, { delayMs: 20 });
    expect((await readUpload(stream, 0, { maxBytes: 2 * MB, readMaxMs: 100 })).kind).toBe('too-slow');
    expect(seen.cancelled).toBe(true);
  });

  it('reports an interrupted upload instead of throwing', async () => {
    const { stream } = source(10, 1000, { failAfter: 2 });
    expect((await readUpload(stream, 0, { maxBytes: 2 * MB })).kind).toBe('aborted');
  });

  it('treats a missing body as empty (the photo checks then refuse it)', async () => {
    const r = await readUpload(null, 0, { maxBytes: 2 * MB });
    expect(r.kind === 'ok' && r.bytes.length).toBe(0);
  });
});
