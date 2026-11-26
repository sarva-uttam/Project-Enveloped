// Removes the incidental invitation lettering (pseudo names + body text) from the rising letter.
import { W, H } from './lib.mjs';
// letter offset (dy of top ornament vs frame 57) and envelope offset (dy of seal vs frame 57), measured by track.mjs
const LETTER = { 26: 108, 27: 108, 28: 108, 29: 107, 30: 107, 31: 106, 32: 105, 33: 104, 34: 102, 35: 101, 36: 94, 37: 88, 38: 80, 39: 73, 40: 65, 41: 56, 42: 48, 43: 39, 44: 31, 45: 23, 46: 15, 47: 8, 48: 3, 49: -1, 50: -4, 51: -4, 52: -4, 53: -3, 54: -2, 55: -1, 56: -1, 57: 0 };
const SEAL = { 26: -37, 27: -38, 28: -47, 29: -52, 30: -49, 31: -45, 32: -40, 33: -36, 34: -31, 35: -26, 36: -21, 37: -17, 38: -12, 39: -8, 40: -4, 41: -1, 42: 2, 43: 3, 44: 4, 45: 5, 46: 5, 47: 4, 48: 4, 49: 3, 50: 3, 51: 3, 52: 2, 53: 2, 54: 2, 55: 1, 56: 0, 57: 0 };
export const CLEAN_FROM = 26;
// Lower edge of the opening flap (tip x, tip y, y at x=420, y at x=860) while it still covers the letter.
const FLAP = { 26: [640, 390, 310, 285], 27: [645, 385, 300, 295], 28: [645, 335, 285, 280], 29: [645, 305, 260, 255], 30: [640, 311, 246, 246], 31: [640, 285, 260, 260], 32: [640, 250, 250, 250] };
const flapEdge = (x, n) => { const f = FLAP[n]; if (!f) return -1; const [tx, ty, yl, yr] = f; return x < tx ? yl + (ty - yl) * (x - 420) / (tx - 420) : ty + (yr - ty) * (x - tx) / (860 - tx); };
const FLAP_MARGIN = { 26: 5, 27: 5, 28: 22, 29: 17, 30: 14, 31: 12, 32: 12 };
const SEAL_C = [638, 478], SEAL_R = 51;
const BOX = { x0: 496, x1: 784, y0: 226, y1: 436 };
const vline = (x, sd) => Math.min(350 + 0.667 * (x - 435), 355 - 0.667 * (x - 855)) + sd;
function morph(src, w, h, r, op) { // separable max/min filter on one channel
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = op === 'max' ? -1 : 999; for (let k = -r; k <= r; k++) { const xx = Math.min(w - 1, Math.max(0, x + k)); const s = src[y * w + xx]; v = op === 'max' ? Math.max(v, s) : Math.min(v, s); } tmp[y * w + x] = v; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = op === 'max' ? -1 : 999; for (let k = -r; k <= r; k++) { const yy = Math.min(h - 1, Math.max(0, y + k)); const s = tmp[yy * w + x]; v = op === 'max' ? Math.max(v, s) : Math.min(v, s); } out[y * w + x] = v; }
  return out;
}
function boxBlur(src, w, h, r) {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, c = 0; for (let k = -r; k <= r; k++) { const xx = x + k; if (xx >= 0 && xx < w) { s += src[y * w + xx]; c++; } } tmp[y * w + x] = s / c; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, c = 0; for (let k = -r; k <= r; k++) { const yy = y + k; if (yy >= 0 && yy < h) { s += tmp[yy * w + x]; c++; } } out[y * w + x] = s / c; }
  return out;
}
export function cleanLetter(frame, n) {
  if (!(n in LETTER)) return;
  const ld = LETTER[n], sd = SEAL[n], pad = 10;
  const x0 = BOX.x0 - pad, y0 = Math.max(0, BOX.y0 + ld - pad), x1 = BOX.x1 + pad, y1 = Math.min(H - 1, BOX.y1 + ld + pad);
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  // binary mask: inside the text box and above the pocket edge
  const m = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x0 + x, Y = y0 + y;
    const inSeal = (X - SEAL_C[0]) ** 2 + (Y - SEAL_C[1] - sd) ** 2 < SEAL_R * SEAL_R;
    const belowFlap = FLAP[n] ? Y > flapEdge(X, n) + FLAP_MARGIN[n] && Y > 330 : true;
    m[y * w + x] = (X >= BOX.x0 && X <= BOX.x1 && Y >= BOX.y0 + ld && Y <= BOX.y1 + ld && Y < vline(X, sd) + 1 && !inSeal && belowFlap) ? 1 : 0;
  }
  const soft = boxBlur(boxBlur(m, w, h, 2), w, h, 1).map((v, i) => Math.min(v, m[i] ? 1 : v));
  const L = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y0 + y) * W + x0 + x) * 3; L[y * w + x] = 0.299 * frame[i] + 0.587 * frame[i + 1] + 0.114 * frame[i + 2]; }
  const closedL = morph(morph(L, w, h, 6, 'max'), w, h, 6, 'min');
  // text = noticeably darker than the locally closed paper; dilate so anti-aliased stroke edges go too
  const t0 = new Float32Array(w * h).map((_, i) => (closedL[i] - L[i] > 4 ? 1 : 0));
  const t = morph(t0, w, h, 2, 'max');
  const p = new Float32Array(w * h).map((_, i) => 1 - t[i]);
  const pb = boxBlur(boxBlur(p, w, h, 9), w, h, 9), pB = boxBlur(boxBlur(p, w, h, 28), w, h, 28);
  for (let c = 0; c < 3; c++) {
    const ch = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) ch[y * w + x] = frame[((y0 + y) * W + x0 + x) * 3 + c] * p[y * w + x];
    const fill = boxBlur(boxBlur(ch, w, h, 9), w, h, 9), fillB = boxBlur(boxBlur(ch, w, h, 28), w, h, 28);
    for (let i = 0; i < w * h; i++) {
      const a = soft[i]; if (a <= 0) continue;
      const idx = ((y0 + ((i / w) | 0)) * W + x0 + (i % w)) * 3 + c;
      const paper = (fill[i] + 0.15 * fillB[i]) / (pb[i] + 0.15 * pB[i] + 1e-6); // wide window fills dense lettering
      const tt = Math.max(t[i], 0.35); // keep a little original paper grain where there is no text
      frame[idx] = frame[idx] * (1 - a * tt) + paper * a * tt;
    }
  }
}

