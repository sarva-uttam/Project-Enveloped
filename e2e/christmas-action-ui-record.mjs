// Christmas review demo, Step 5: one short recording of the frame and screen controls (Before Play -> Play ->
// Pause/Resume -> Share copy fallback -> the end of the action and reading with the controls hidden -> close ->
// finale with the frame -> Eye re-read -> RSVP sample -> Replay). The real page is driven in exact 1/30 s steps
// through window.__ca, with real clicks; a small ring marks each tap (recording aid only, not part of the page).
// 384 x 832 CSS px at DPR 1.25 (480 x 1040 frames), Chromium headless with SwiftShader, VP9 WebM via Playwright's
// bundled ffmpeg.
//   URL (default http://127.0.0.1:5185/christmas-action.html)   OUT (default ../recordings/christmas-step5-controls.webm)
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';

const URL = process.env.URL || 'http://127.0.0.1:5185/christmas-action.html';
const OUT = process.env.OUT || '../recordings/christmas-step5-controls.webm';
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

await hold(1.5);
await tap('[data-control="play"]', 'play'); await hold(1.4);
await hold(1.2, { forward: 1 });
await tap('[data-control="pause"]', 'pause'); await hold(1.2, { forward: 1 });
await tap('[data-control="pause"]', 'resume'); await hold(0.8, { forward: 1 });
await tap('[data-control="share"]', 'share (copy fallback)'); await hold(1.8);
// skip ahead to the last seconds of the action (development jump), then the arrival and reading
await page.evaluate(() => { const a = window.__ca; a.jump(a.action.duration - 2.5); a.setPaused(false); });
marks.push({ label: 'jump to the end of the action', t: +(frame / FPS).toFixed(2) });
await hold(4.0);
await page.evaluate(() => window.__ca.invitation.root.dispatchEvent(new WheelEvent('wheel', { deltaY: 500, bubbles: true, cancelable: true })));
await hold(1.4);
await tap('.caReadClose', 'close the letter');
for (let i = 0; i < FPS * 12; i++) { const ph = await page.evaluate(() => window.__ca.phase()); if (ph === 'ending') break; await hold(DT); }
marks.push({ label: 'finale', t: +(frame / FPS).toFixed(2) });
await hold(2.6);
await tap('[data-control="eye"]', 'eye (re-read)'); await hold(2.2);
await tap('.caReadClose', 'close (back to the finale)'); await hold(1.8);
await tap('[data-control="rsvp"]', 'rsvp (development sample)'); await hold(1.0);
await tap('.xcRsvpChoices button:first-child', 'sample choice'); await hold(1.4);
await tap('.xcRsvpClose', 'close the sample'); await hold(0.8);
await tap('[data-control="replay"]', 'replay'); await hold(2.0);

const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', MJPEG, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '32', '-deadline', 'good', '-cpu-used', '4', '-pix_fmt', 'yuv420p', OUT], { stdio: 'inherit' });
const code = await new Promise((r) => ff.on('close', r));
if (code !== 0) errors.push(`ffmpeg exited with ${code}`); else unlinkSync(MJPEG);
const meta = { file: OUT, frames: frame, seconds: +(frame / FPS).toFixed(2), fps: FPS, size: '480x1040 (384x832 CSS px, DPR 1.25)', renderer: 'Chromium headless, SwiftShader (software WebGL)', renderMinutes: +((Date.now() - t0) / 60000).toFixed(1), marks, errors };
writeFileSync(OUT.replace(/\.webm$/, '.json'), JSON.stringify(meta, null, 2) + '\n');
console.log(JSON.stringify({ ...meta, marks: marks.length }));
await browser.close();
