// Bakes the website hero animation from the supplied green-screen envelope clip.
// Usage (from website/): FF=/path/to/ffmpeg node tools/hero-video/bake.mjs media-source/hero-envelope/gemini_generated_video_fd68397e.mp4 public/media/hero [--debug <dir>]
// Use relative paths with forward slashes so both Node and a Windows ffmpeg.exe (WSL) can read them.
// Steps: remove incidental lettering -> chroma key -> composite on the hero paper colour with a neutral shadow
// -> crop -> time-remap into an open / rest / close / pause loop -> encode MP4 (H.264) + WebM (VP9) + WebP poster.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { decode, writePng, FF, W, H } from './lib.mjs';
import { cleanLetter, CLEAN_FROM } from './clean.mjs';

const [src, outDir] = process.argv.slice(2);
const dbgIdx = process.argv.indexOf('--debug'); const dbgDir = dbgIdx > 0 ? process.argv[dbgIdx + 1] : null;
if (!FF || !src || !outDir) { console.error('FF env var, source and outDir are required'); process.exit(1); }
// The lettering/flap tables in clean.mjs were measured on this exact clip; refuse anything else.
const SOURCE_SHA256 = 'a5b1e3d27a7f4f95e641d3d0e0364e52e77951a46f2a3e649d3dd1a2a932ae3f';
const hash = createHash('sha256').update(readFileSync(src)).digest('hex');
if (hash !== SOURCE_SHA256) { console.error('source hash mismatch: this tool only fits the supplied envelope clip'); process.exit(1); }

const LAST = 57;                    // last clean frame before the source's glitch bars (58-69)
const PAPER = [250, 246, 241];      // --paper (#faf6f1): the hero background the video sits on
const BG = [20, 182, 42];           // measured green screen colour
const SHADOW_TINT = [0.92, 1.0, 1.12]; // warm-neutral shadow (more blue absorbed than red)
const FPS = 24;

function boxBlur(a, w, h, r) {
  const t = new Float32Array(w * h), o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x <= r; x++) s += a[y * w + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) { t[y * w + x] = s / (2 * r + 1); s += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)]; } }
  for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) { o[y * w + x] = s / (2 * r + 1); s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
  return o;
}

// Returns { alpha, fg (despilled/unmixed foreground), shadow } for one frame.
function key(f) {
  const N = W * H, a0 = new Float32Array(N), sh = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const r = f[i * 3], g = f[i * 3 + 1], b = f[i * 3 + 2];
    const gEx = g - Math.max(r, b);
    a0[i] = 1 - Math.min(1, Math.max(0, (gEx - 10) / 78));
    sh[i] = a0[i] === 0 ? Math.max(0, 1 - g / BG[1] - 0.012) : -1; // shadow measured only on clean background
  }
  // 4:2:0 chroma makes the raw matte stair-stepped: soften by ~1px, then restore a firm core.
  const ab = boxBlur(a0, W, H, 1);
  const alpha = new Float32Array(N);
  for (let i = 0; i < N; i++) { const v = Math.min(1, Math.max(0, (ab[i] - 0.06) / 0.88)); alpha[i] = v * v * (3 - 2 * v); }
  // shadow: fill unknown (foreground) pixels from neighbours, then smooth away compression noise
  const known = new Float32Array(N), val = new Float32Array(N);
  for (let i = 0; i < N; i++) { if (sh[i] >= 0) { known[i] = 1; val[i] = sh[i]; } }
  const kb = boxBlur(boxBlur(known, W, H, 6), W, H, 6), vb = boxBlur(boxBlur(val, W, H, 6), W, H, 6);
  const shadow = new Float32Array(N);
  for (let i = 0; i < N; i++) shadow[i] = kb[i] > 0.02 ? vb[i] / kb[i] : 0;
  const fg = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const a = alpha[i]; if (a <= 0) continue;
    let r = f[i * 3], g = f[i * 3 + 1], b = f[i * 3 + 2];
    if (a < 0.98) { // unmix the green that bled into anti-aliased edges
      const k = 1 - shadow[i], am = Math.max(a, 0.35);
      r = (r - (1 - am) * BG[0] * k) / am; g = (g - (1 - am) * BG[1] * k) / am; b = (b - (1 - am) * BG[2] * k) / am;
    }
    g = Math.min(g, Math.max(r, b) + 4); // despill: green never exceeds the warmer channels by more than a hair
    fg[i * 3] = r; fg[i * 3 + 1] = g; fg[i * 3 + 2] = b;
  }
  return { alpha, fg, shadow };
}

function composite({ alpha, fg, shadow }, bg, shadowStrength) {
  const out = new Float32Array(W * H * 3);
  for (let i = 0; i < W * H; i++) {
    const a = alpha[i], s = shadow[i] * shadowStrength;
    for (let c = 0; c < 3; c++) {
      const back = bg[c] * (1 - Math.min(0.6, s * SHADOW_TINT[c]));
      out[i * 3 + c] = fg[i * 3 + c] * a + back * (1 - a);
    }
  }
  return out;
}

console.log('decoding…');
const frames = await decode(src, LAST + 1);
for (let n = CLEAN_FROM; n <= LAST; n++) cleanLetter(frames[n], n);
console.log('keying…');
const keyed = frames.map(key);

// Crop: centred on the union of the envelope matte over all frames, with room for the soft shadow below.
let bx0 = W, by0 = H, bx1 = 0, by1 = 0;
for (const k of keyed) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (k.alpha[y * W + x] > 0.01) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
}
const MX = 84, MT = 34, MB = 74;
const cx0 = Math.max(0, bx0 - MX), cx1 = Math.min(W - 1, bx1 + MX), cy0 = Math.max(0, by0 - MT), cy1 = Math.min(H - 1, by1 + MB);
const CW = (cx1 - cx0 + 1) & ~1, CH = (cy1 - cy0 + 1) & ~1;
console.log('envelope bbox', bx0, by0, bx1, by1, '-> crop', cx0, cy0, CW, CH);

const FEATHER = 44; // force the outermost band to the exact paper colour so the page never shows a box edge
function crop(full, bg) {
  const o = new Float32Array(CW * CH * 3);
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    const d = Math.min(x, y, CW - 1 - x, CH - 1 - y), e = Math.min(1, d / FEATHER), w = e * e * (3 - 2 * e);
    for (let c = 0; c < 3; c++) o[(y * CW + x) * 3 + c] = full[((cy0 + y) * W + cx0 + x) * 3 + c] * w + bg[c] * (1 - w);
  }
  return o;
}
const baked = keyed.map(k => crop(composite(k, PAPER, 1), PAPER));

// Timeline (source-frame positions per output frame): pause, eased open, rest, eased close, pause.
const ease = (startEase, endEase, a, b) => { // a -> b with linear velocity ramps covering startEase/endEase source frames
  const dir = Math.sign(b - a), dist = Math.abs(b - a), mid = dist - startEase - endEase, out = [];
  const tS = 2 * startEase, tE = 2 * endEase, T = tS + mid + tE;
  for (let t = 0; t < T; t++) {
    let d; if (t < tS) d = (t * t) / (2 * tS); else if (t < tS + mid) d = startEase + (t - tS); else { const u = T - t; d = dist - (u * u) / (2 * tE); }
    out.push(a + dir * d);
  }
  return out;
};
const hold = (p, frames) => Array(frames).fill(p);
const timeline = [...hold(0, 10), ...ease(6, 10, 0, LAST), ...hold(LAST, 34), ...ease(10, 6, LAST, 0), ...hold(0, 24)];
console.log('loop frames', timeline.length, 'seconds', (timeline.length / FPS).toFixed(2));

const at = p => { const i = Math.floor(p), j = Math.min(LAST, i + 1), t = p - i; if (t < 1e-3) return baked[i];
  const o = new Float32Array(baked[i].length); for (let k = 0; k < o.length; k++) o[k] = baked[i][k] * (1 - t) + baked[j][k] * t; return o; };

function encode(args, name) {
  return new Promise((res, rej) => {
    const p = spawn(FF, ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${CW}x${CH}`, '-r', String(FPS), '-i', '-', ...args, '-y', name], { stdio: ['pipe', 'inherit', 'inherit'] });
    p.on('error', rej); p.on('close', c => (c === 0 ? res() : rej(new Error(name + ' exit ' + c))));
    (async () => { for (const pos of timeline) { const f = at(pos), b = Buffer.alloc(f.length); for (let k = 0; k < f.length; k++) b[k] = Math.max(0, Math.min(255, Math.round(f[k])));
      if (!p.stdin.write(b)) await new Promise(r => p.stdin.once('drain', r)); } p.stdin.end(); })();
  });
}
const COLOUR = ['-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];
console.log('encoding mp4…');
await encode(['-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-profile:v', 'high', '-tune', 'film', ...COLOUR, '-movflags', '+faststart', '-an'], `${outDir}/hero-envelope.mp4`);
console.log('encoding webm…');
await encode(['-c:v', 'libvpx-vp9', '-crf', '30', '-b:v', '0', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '1', ...COLOUR, '-an'], `${outDir}/hero-envelope.webm`);
// Stills: the loop's first frame (closed) is the normal placeholder, so playback starts without a jump;
// the open letter is the settled image for reduced motion.
const still = (f, name) => new Promise((res, rej) => { const p = spawn(FF, ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${CW}x${CH}`, '-i', '-', '-c:v', 'libwebp', '-quality', '86', '-y', name]);
  const b = Buffer.alloc(f.length); for (let k = 0; k < f.length; k++) b[k] = Math.max(0, Math.min(255, Math.round(f[k]))); p.on('close', c => (c === 0 ? res() : rej(new Error(name)))); p.stdin.end(b); });
await still(baked[0], `${outDir}/hero-envelope-closed.webp`);
await still(baked[LAST], `${outDir}/hero-envelope-open.webp`);

if (dbgDir) { // edge checks on dark and light backgrounds, straight from the matte (no shadow)
  for (const n of [0, 18, 30, 40, 57]) {
    await writePng(`${dbgDir}/matte-night-${n}.png`, crop(composite(keyed[n], [31, 20, 17], 0), [31, 20, 17]), CW, CH);
    await writePng(`${dbgDir}/matte-grey-${n}.png`, crop(composite(keyed[n], [128, 128, 128], 0), [128, 128, 128]), CW, CH);
    await writePng(`${dbgDir}/paper-${n}.png`, baked[n], CW, CH);
  }
}
console.log('done', CW, CH);

