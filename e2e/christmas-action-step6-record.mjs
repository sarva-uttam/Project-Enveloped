// Christmas review demo, Step 6: one recording of both navigation modes and the revised action and reveal (Before
// Play -> Play -> the guided walk -> switch to exploring freely and walk -> back to the guided walk (rejoin) ->
// guided arrival at point 2 -> the whole action with the corrected hands -> the envelope, the wavy letter flight and
// its single bottom entry -> reading -> close -> the finale with the medallions). The real page is driven in exact
// 1/30 s steps through window.__ca, with real clicks; a small ring marks each tap (recording aid only).
// 384 x 832 CSS px at DPR 1.25 (480 x 1040 frames), Chromium headless with SwiftShader, VP9 WebM via Playwright's
// bundled ffmpeg.
//   URL (default http://127.0.0.1:5185/christmas-action.html)   OUT (default ../recordings/christmas-step6-refinement.webm)
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';

const URL = process.env.URL || 'http://127.0.0.1:5185/christmas-action.html';
const OUT = process.env.OUT || '../recordings/christmas-step6-refinement.webm';
const FPS = 30, DT = 1 / FPS;
const FFMPEG = process.env.FFMPEG || join(homedir(), '.cache/ms-playwright/ffmpeg-1013/ffmpeg-linux');
mkdirSync(dirname(OUT), { recursive: true });

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 384, height: 832 }, deviceScaleFactor: 1.25 })).newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.stack || String(e)));
await page.goto(`${URL}?frame=fill`, { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => window.__ca?.ready, null, { timeout: 300000 });
await page.evaluate(() => {
  window.__ca.stop(); window.__ca.replay();
  // native sharing is unavailable in headless Chromium; the copy fallback is shown (the clipboard is stubbed)
  Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.resolve() }, configurable: true });
  const s = document.createElement('style');
  s.textContent = '.recTap{position:fixed;width:46px;height:46px;margin:-23px 0 0 -23px;border:3px solid #fff;border-radius:50%;box-shadow:0 0 0 2px rgba(0,0,0,.5);pointer-events:none;z-index:99}';
  document.head.append(s);
});
const MJPEG = OUT.replace(/\.webm$/, '.frames.mjpeg');
if (existsSync(MJPEG)) unlinkSync(MJPEG);
const t0 = Date.now(), marks = [];
let frame = 0, tapFrames = 0;
async function shoot() {
  if (tapFrames > 0 && --tapFrames === 0) await page.evaluate(() => document.querySelector('.recTap')?.remove());
  appendFileSync(MJPEG, await page.screenshot({ type: 'jpeg', quality: 88 }));
  frame++;
}
async function hold(secs, input = {}) {
  for (let k = 0, n = Math.round(secs * FPS); k < n; k++) {
    await page.evaluate(([dt, input]) => window.__ca.step(dt, input), [DT, input]);
    await shoot();
  }
}
async function tap(selector, label) {
  const b = await page.locator(selector).boundingBox();
  await page.evaluate(([x, y]) => { const r = document.createElement('div'); r.className = 'recTap'; r.style.left = `${x}px`; r.style.top = `${y}px`; document.body.append(r); }, [b.x + b.width / 2, b.y + b.height / 2]);
  tapFrames = 10;
  await page.click(selector);
  marks.push({ label, t: +(frame / FPS).toFixed(2), state: await page.evaluate(() => ({ phase: window.__ca.phase(), mode: document.querySelector('.xcUi').dataset.mode })) });
}

await hold(1.4);
await tap('[data-control="play"]', 'play'); await hold(3.2);
await tap('[data-control="nav"]', 'explore freely (manual)'); await hold(0.6);
await hold(1.4, { forward: 0.8, turn: 0.55 }); await hold(1.0, { forward: 0.7, strafe: 0.6 });
await tap('[data-control="nav"]', 'back to the guided walk'); 
for (let i = 0; i < FPS * 20; i++) { if (await page.evaluate(() => window.__ca.phase()) !== 'explore') break; await hold(DT); }
marks.push({ label: 'point 2 reached (trigger)', t: +(frame / FPS).toFixed(2) });
for (let i = 0; i < FPS * 45; i++) { if (await page.evaluate(() => window.__ca.phase()) === 'reading') break; await hold(DT); }
marks.push({ label: 'reading', t: +(frame / FPS).toFixed(2) });
await hold(1.0);
await page.evaluate(() => window.__ca.invitation.root.dispatchEvent(new WheelEvent('wheel', { deltaY: 420, bubbles: true, cancelable: true })));
await hold(1.6);
await tap('.caReadClose', 'close the letter');
for (let i = 0; i < FPS * 12; i++) { if (await page.evaluate(() => window.__ca.phase()) === 'ending') break; await hold(DT); }
marks.push({ label: 'finale', t: +(frame / FPS).toFixed(2) });
await hold(4.0);

const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', MJPEG, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '32', '-deadline', 'good', '-cpu-used', '4', '-pix_fmt', 'yuv420p', OUT], { stdio: 'inherit' });
const code = await new Promise((r) => ff.on('close', r));
if (code !== 0) errors.push(`ffmpeg exited with ${code}`); else unlinkSync(MJPEG);
const meta = { file: OUT, frames: frame, seconds: +(frame / FPS).toFixed(2), fps: FPS, size: '480x1040 (384x832 CSS px, DPR 1.25)', renderer: 'Chromium headless, SwiftShader (software WebGL)', renderMinutes: +((Date.now() - t0) / 60000).toFixed(1), marks, errors };
writeFileSync(OUT.replace(/\.webm$/, '.json'), JSON.stringify(meta, null, 2) + '\n');
console.log(JSON.stringify({ ...meta, marks: marks.length }));
await browser.close();
