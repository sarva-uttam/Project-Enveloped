// Local performance sample (production build, local server, headless desktop Chromium; NOT a phone or real network).
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const BASE = process.env.BASE ?? 'http://127.0.0.1:4190';
const b = await chromium.launch();
const out = {};
for (const cpu of [1, 4]) {
  const c = await b.newContext({ viewport: { width: 384, height: 832 }, deviceScaleFactor: 2 });
  const p = await c.newPage();
  const cdp = await c.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await p.addInitScript(() => {
    window.__m = { lcp: 0, cls: 0, long: [] };
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__m.lcp = e.startTime; window.__m.lcpEl = e.element?.className || e.element?.tagName; })).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__m.cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__m.long.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true });
  });
  await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  const frames = await p.evaluate(() => new Promise((res) => {
    const v = document.querySelector('.hero-media__video'); if (!v || !v.requestVideoFrameCallback) return res(null);
    let n = 0, dropped0 = v.getVideoPlaybackQuality?.().droppedVideoFrames ?? 0; const t0 = performance.now();
    const cb = () => { n++; if (performance.now() - t0 < 4000) v.requestVideoFrameCallback(cb); else res({ fps: +(n / ((performance.now() - t0) / 1000)).toFixed(1), dropped: (v.getVideoPlaybackQuality?.().droppedVideoFrames ?? 0) - dropped0, src: v.currentSrc.split('/').pop() }); };
    v.requestVideoFrameCallback(cb);
  }));
  const m = await p.evaluate(() => ({ fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0), lcp: Math.round(window.__m.lcp), lcpEl: window.__m.lcpEl, cls: +window.__m.cls.toFixed(4), longTasks: window.__m.long }));
  out[`cpu_x${cpu}`] = { ...m, video: frames };
  await c.close();
}
// MP4 fallback: block WebM so the browser has to use the H.264 file.
{
  const c = await b.newContext({ viewport: { width: 384, height: 832 } }); await c.route(/\.webm$/, (r) => r.abort());
  const p = await c.newPage(); await p.goto(BASE + '/'); await p.waitForTimeout(2500);
  out.mp4Fallback = await p.evaluate(() => { const v = document.querySelector('.hero-media__video'); return { src: v.currentSrc.split('/').pop(), playing: !v.paused && document.querySelector('[data-hero-media]').classList.contains('is-playing') }; });
  await c.close();
}
out.method = 'Production build served by vite preview on localhost; headless Chromium (desktop, software rendering) with a 384x832 viewport at DPR 2; CPU throttling via CDP. Not a physical phone, not a real network.';
console.log(JSON.stringify(out, null, 1));
if (process.env.SAVE) writeFileSync(process.env.SAVE, JSON.stringify(out, null, 2));
await b.close();

