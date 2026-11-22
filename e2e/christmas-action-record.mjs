// Christmas main action: one complete recording (opening, Begin, exploration to point 2, the action, invitation
// moved by hand with the wheel in both directions and closed (diagonal-left exit), the ending's fireplace/tree alternation). The real page is driven in exact 1/30 s steps through window.__ca (fades run on
// the scene clock), at 384 x 832 CSS px with DPR 1.875 (720 x 1560 frames), Chromium headless with SwiftShader.
// Frames are JPEG, concatenated as MJPEG and encoded to VP9 WebM by Playwright's bundled ffmpeg.
//   URL (default http://127.0.0.1:5185/christmas-action.html)   OUT (default ../recordings/christmas-main-action.webm)
//   FRAMES_DIR (optional: keep every KEEP_EVERY-th frame as PNG)
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';

const URL = process.env.URL || 'http://127.0.0.1:5185/christmas-action.html';
const OUT = process.env.OUT || '../recordings/christmas-main-action.webm';
const FRAMES_DIR = process.env.FRAMES_DIR || '';
const KEEP = Number(process.env.KEEP_EVERY || 30);
const FPS = 30, DT = 1 / FPS;
const FFMPEG = process.env.FFMPEG || join(homedir(), '.cache/ms-playwright/ffmpeg-1013/ffmpeg-linux');
mkdirSync(dirname(OUT), { recursive: true }); if (FRAMES_DIR) mkdirSync(FRAMES_DIR, { recursive: true });

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 384, height: 832 }, deviceScaleFactor: 1.875 })).newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.stack || String(e)));
await page.goto(`${URL}?frame=fill`, { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => window.__ca?.ready, null, { timeout: 300000 });
await page.evaluate(() => { window.__ca.stop(); window.__ca.replay(); });
const MJPEG = OUT.replace(/\.webm$/, '.frames.mjpeg');
if (existsSync(MJPEG)) unlinkSync(MJPEG);
const t0 = Date.now(), marks = [];
let frame = 0;
async function shoot(label) {
  appendFileSync(MJPEG, await page.screenshot({ type: 'jpeg', quality: 90 }));
  if (FRAMES_DIR && frame % KEEP === 0) await page.screenshot({ path: join(FRAMES_DIR, `f${String(frame).padStart(4, '0')}-${label}.png`) });
  frame++;
}
async function hold(secs, label, input = {}, each) {
  for (let k = 0, n = Math.round(secs * FPS); k < n; k++) {
    await page.evaluate(([dt, input]) => window.__ca.step(dt, input), [DT, input]);
    if (each) await each(k, n);
    await shoot(label);
  }
}
const mark = async (label) => marks.push({ label, t: +(frame / FPS).toFixed(2), state: await page.evaluate(() => ({ phase: window.__ca.phase(), actionT: +window.__ca.t().toFixed(2) })) });

await mark('opening'); await hold(2.2, 'opening');
await page.click('[data-control="play"]'); await mark('begin');
await hold(1.0, 'begin');
// exploration: the Part 1 route from the door to the marker at point 2
for (const [secs, f, s, turn] of [[0.4, 0, 0, 0], [2.6, 1, 0, 0], [0.34, 0, 0, 0.5], [2.4, 1, 0, 0]]) {
  await hold(secs, 'explore', { forward: f, strafe: s, turn });
  if ((await page.evaluate(() => window.__ca.phase())) !== 'explore') break;
}
await mark('action');
for (let guard = 0; guard < 60 * FPS && (await page.evaluate(() => window.__ca.phase())) === 'action'; guard++) await hold(DT, 'action');
await mark('reading'); await hold(1.6, 'reading');
// read: move the whole letter by hand with the mouse wheel (real input events), down to its end, back up part of
// the way and down again, pausing to read, then close with the x control
await page.mouse.move(200, 480);
const wheel = async (secs, label, dy) => hold(secs, label, {}, async () => page.mouse.wheel(0, dy));
await wheel(1.6, 'scroll-down', 9); await hold(1.2, 'read');
await wheel(1.0, 'scroll-up', -9); await hold(0.8, 'read');
await wheel(0.8, 'scroll-down', 9); await hold(1.2, 'read-end');
await page.click('.caReadClose'); await mark('close');
for (let guard = 0; guard < 20 * FPS && (await page.evaluate(() => window.__ca.phase())) === 'closing'; guard++) await hold(DT, 'closing');
// the ending: settled at the fire, a long hold, a slow look to the tree, a hold, and the slow turn back
await mark('ending'); await hold(22, 'ending');
const code = await new Promise((r) => spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', MJPEG, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '30', '-deadline', 'good', '-cpu-used', '4', '-pix_fmt', 'yuv420p', OUT], { stdio: 'inherit' }).on('close', r));
if (code !== 0) errors.push(`ffmpeg exited with ${code}`); else unlinkSync(MJPEG);
const info = { out: OUT, frames: frame, fps: FPS, seconds: +(frame / FPS).toFixed(2), marks, viewport: '384x832 CSS px, DPR 1.875 (720x1560 frames)', browser: `Chromium ${browser.version()} headless, SwiftShader`, renderMinutes: +((Date.now() - t0) / 60000).toFixed(1), errors };
writeFileSync(OUT.replace(/\.webm$/, '.json'), JSON.stringify(info, null, 2) + '\n');
console.log(JSON.stringify(info));
await browser.close();
