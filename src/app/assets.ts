// Asset loading with progress and a retryable failure.
export class AssetError extends Error {}

const cache = new Map<string, ArrayBuffer>();

export async function fetchWithProgress(url: string, onProgress: (loaded: number, total: number) => void): Promise<ArrayBuffer> {
  const hit = cache.get(url);
  if (hit) { onProgress(hit.byteLength, hit.byteLength); return hit; }
  let res: Response;
  try { res = await fetch(url); } catch (e) { throw new AssetError(`network error for ${url}: ${(e as Error).message}`); }
  if (!res.ok) throw new AssetError(`${res.status} for ${url}`);
  const total = Number(res.headers.get('content-length')) || 0;
  if (!res.body) { const b = await res.arrayBuffer(); onProgress(b.byteLength, b.byteLength); cache.set(url, b); return b; }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.byteLength;
    onProgress(loaded, total);
  }
  const out = new Uint8Array(loaded);
  let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.byteLength; }
  cache.set(url, out.buffer);
  return out.buffer;
}

let webglProbe: boolean | null = null;

/** Probe WebGL once and release the probe context (browsers cap the number of live contexts). */
export function webglAvailable(): boolean {
  if (webglProbe !== null) return webglProbe;
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    webglProbe = !!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { webglProbe = false; }
  return webglProbe;
}
