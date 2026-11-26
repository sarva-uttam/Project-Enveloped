// Samples rendered pixels across the hero video edge (page paper vs video paper) from a real Chromium screenshot.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE ?? 'http://127.0.0.1:5190';
const b = await chromium.launch();
for (const [w, h] of [[384, 832], [1280, 720]]) {
  const c = await b.newContext({ viewport: { width: w, height: h } });
  await c.addInitScript(() => { try { localStorage.setItem('enveloped.dev.preview', 'desktop'); } catch {} });
  const p = await c.newPage(); await p.goto(BASE + '/'); await p.waitForTimeout(2500);
  const playing = await p.evaluate(() => document.querySelector('[data-hero-media]')?.classList.contains('is-playing'));
  const r = await p.evaluate(() => { const e = document.querySelector('[data-hero-media]').getBoundingClientRect(); return { x: e.x, y: e.y, w: e.width, h: e.height }; });
  const buf = await p.screenshot({ type: 'png' });
  const out = await p.evaluate(async ({ b64, r }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const cv = new OffscreenCanvas(img.width, img.height); const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
    const dpr = img.width / innerWidth;
    const avg = (x, y, s = 10) => { const d = g.getImageData(Math.round(x * dpr), Math.round(y * dpr), s, s).data; const a = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) { a[0] += d[i]; a[1] += d[i + 1]; a[2] += d[i + 2]; } return a.map((v) => Math.round(v / (d.length / 4))); };
    const y = r.y + r.h * 0.12; // a row through the paper above the envelope
    const xs = [r.x - 30, r.x - 2, r.x + r.w * 0.05, r.x + r.w * 0.12, r.x + r.w * 0.2].filter((x) => x >= 0);
    return xs.map((x) => ({ x: Math.round(x), rgb: avg(x, y).join(',') }));
  }, { b64: buf.toString('base64'), r });
  console.log(w, 'playing', playing, JSON.stringify(out));
  await c.close();
}
await b.close();

