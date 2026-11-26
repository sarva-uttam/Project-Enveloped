// TEMPORARY VISUAL — stands in for the owner's pixel-art atmospheric clip until one is supplied.
// An original, code-drawn night scene at 80 × 50 pixels (scaled up with crisp pixels): a moonlit sky, a few
// twinkling stars, hills, a row of small houses whose windows glow and flicker, a string of lanterns and gently
// falling snow. Deterministic in time with a 6 s period, so it repeats seamlessly. Silent by nature. When the real
// clip arrives, swap this for a muted, looping <video> in the same `.hs-film` slot.
export const FILM_IS_TEMPORARY = true;
const W = 80, H = 50, PERIOD = 6;

const rnd = (n: number) => { const x = Math.sin(n * 91.345) * 47453.5453; return x - Math.floor(x); };
const STARS = Array.from({ length: 16 }, (_, i) => ({ x: Math.floor(rnd(i) * W), y: Math.floor(rnd(i + 40) * 20), p: rnd(i + 80) }));
const FLAKES = Array.from({ length: 22 }, (_, i) => ({ x: rnd(i + 120) * W, s: 0.5 + rnd(i + 160) * 0.8, o: rnd(i + 200) }));
const HOUSES = [[6, 30, 12, 9], [20, 33, 10, 7], [33, 29, 14, 10], [50, 32, 11, 8], [64, 30, 12, 9]] as const;

export function drawFilm(g: CanvasRenderingContext2D, time: number): void {
  const t = ((time % PERIOD) + PERIOD) % PERIOD, ph = (t / PERIOD) * Math.PI * 2;
  const sky = ['#1b1430', '#241a3d', '#2f2049', '#3b2752', '#4a2f57'];
  sky.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 7, W, 7); });
  g.fillStyle = '#5a3658'; g.fillRect(0, 35, W, H);
  // moon
  g.fillStyle = '#f6e7b8'; g.fillRect(60, 6, 6, 6); g.fillRect(59, 7, 8, 4); g.fillStyle = '#e8d391'; g.fillRect(63, 8, 2, 2);
  // stars
  for (const s of STARS) { const on = Math.sin(ph * 2 + s.p * 9) > -0.2; g.fillStyle = on ? '#fff6d8' : '#8d7aa8'; g.fillRect(s.x, s.y, 1, 1); }
  // hills
  g.fillStyle = '#2b2343'; for (let x = 0; x < W; x++) { const h = 30 + Math.round(Math.sin(x * 0.12) * 2 + Math.sin(x * 0.05 + 1) * 3); g.fillRect(x, h, 1, H - h); }
  g.fillStyle = '#e9e4f2'; g.fillRect(0, 41, W, H - 41); g.fillStyle = '#cfc7e0'; g.fillRect(0, 41, W, 1);
  // houses with glowing windows
  HOUSES.forEach(([x, y, w, h], i) => {
    g.fillStyle = '#3a2a3c'; g.fillRect(x, y, w, h);
    g.fillStyle = '#f2f0fa'; for (let k = 0; w + 2 - 2 * k > 0; k++) g.fillRect(x - 1 + k, y - 1 - k, w + 2 - 2 * k, 1); // snowy roof
    const glow = 0.75 + 0.25 * Math.sin(ph * 3 + i * 1.7);
    g.fillStyle = `rgba(255, ${190 + Math.round(30 * glow)}, 110, ${glow})`;
    g.fillRect(x + 2, y + 3, 2, 2); g.fillRect(x + w - 4, y + 3, 2, 2);
    g.fillStyle = '#7a4a2a'; g.fillRect(x + Math.floor(w / 2) - 1, y + h - 3, 2, 3);
  });
  // lantern string
  g.fillStyle = '#2a1e30'; for (let x = 0; x < W; x++) g.fillRect(x, 18 + Math.round(Math.sin(x * 0.08) * 2 + 2), 1, 1);
  for (let i = 0; i < 7; i++) {
    const x = 5 + i * 11, y = 20 + Math.round(Math.sin(x * 0.08) * 2 + 2), sway = Math.round(Math.sin(ph + i) * 0.6);
    const warm = i % 2 ? '#ffb347' : '#ff7a59';
    g.fillStyle = warm; g.fillRect(x + sway, y, 2, 2);
    g.fillStyle = 'rgba(255, 200, 120, 0.25)'; g.fillRect(x - 1 + sway, y - 1, 4, 4);
  }
  // snow (each flake loops an exact number of times per period)
  g.fillStyle = '#ffffff';
  for (const f of FLAKES) { const y = ((t / PERIOD) * Math.round(1 + f.s * 2) + f.o) % 1 * (H + 4) - 2; const x = (f.x + Math.sin(ph + f.o * 6) * 1.5 + W) % W; g.fillRect(Math.round(x), Math.round(y), 1, 1); }
}

/** Runs the film into a canvas; returns controls so the owner can pause it off screen or in hidden tabs. */
export function mountFilm(canvas: HTMLCanvasElement) {
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  let raf = 0, running = false, t = 0, last = 0, acc = 0;
  const frame = (now: number) => {
    if (!running || !g) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now; t += dt; acc += dt;
    if (acc >= 1 / 12) { acc = 0; drawFilm(g, t); } // a deliberate 12 fps, like pixel animation
    raf = requestAnimationFrame(frame);
  };
  if (g) drawFilm(g, 0);
  return {
    play() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); },
    pause() { running = false; cancelAnimationFrame(raf); },
    playing: () => running,
  };
}

