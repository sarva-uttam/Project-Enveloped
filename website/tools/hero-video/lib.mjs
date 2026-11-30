import { spawn } from 'node:child_process';
export const FF = process.env.FF;
export const W = 1280, H = 720, FS = W * H * 3;
export function decode(src, maxFrames) {
  return new Promise((res, rej) => {
    const p = spawn(FF, ['-v', 'error', '-i', src, '-frames:v', String(maxFrames), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);
    const chunks = []; p.stdout.on('data', d => chunks.push(d)); p.on('error', rej);
    p.on('close', () => { const all = Buffer.concat(chunks); const out = []; for (let i = 0; i + FS <= all.length; i += FS) out.push(new Float32Array(all.subarray(i, i + FS))); res(out); });
  });
}
export function writePng(path, data, w, h) {
  return new Promise((res) => {
    const p = spawn(FF, ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${w}x${h}`, '-i', '-', '-y', path]);
    const b = Buffer.alloc(w * h * 3); for (let i = 0; i < b.length; i++) b[i] = Math.max(0, Math.min(255, Math.round(data[i])));
    p.stdin.end(b); p.on('close', res);
  });
}
export const lum = (f, x, y) => { const i = (y * W + x) * 3; return 0.299 * f[i] + 0.587 * f[i + 1] + 0.114 * f[i + 2]; };
// SAD template match (grayscale), template from frame tf at rect, search around (ex, ey) +- r
export function match(tf, rect, f, ex, ey, r) {
  const [tx, ty, tw, th] = rect; let best = Infinity, bx = 0, by = 0;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    let s = 0; const ox = ex + dx, oy = ey + dy;
    for (let y = 0; y < th; y += 2) { for (let x = 0; x < tw; x += 2) s += Math.abs(lum(tf, tx + x, ty + y) - lum(f, ox + x, oy + y)); if (s > best) break; }
    if (s < best) { best = s; bx = ox; by = oy; }
  }
  return { x: bx, y: by, score: best / ((tw * th) / 4) };
}

