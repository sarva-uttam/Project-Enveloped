// Christmas room experiment 01: recording of the complete sequence (pass 4: closed-door hold before the tap, the
// door opening with the camera held, the walk, and the end hold). Each frame is rendered at an exact time on the
// real sequence clock (window.__exp.seek; the door follows the same clock) with the ambient clock advancing at 30 frames per second,
// in the S24 Ultra viewport (384 x 832 CSS px, DPR 2.8125, SwiftShader). The recording therefore shows the
// motion at its true pace, independent of how slowly the software renderer draws each frame. Frames are
// JPEG frames, concatenated into one MJPEG file (the bundled ffmpeg has no pipe protocol), then encoded by
// Playwright's bundled ffmpeg as VP9 WebM, scaled 2:3 with nearest-neighbour
// sampling (720 x 1560: two output pixels per art pixel, no smoothing).
//   BASE (default http://127.0.0.1:5181/)  OUT (default ../recordings/christmas-room-01-journey.webm)
//   FRAMES_DIR (optional: keep every Nth frame as a PNG for review)   KEEP_EVERY (default 15)
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { appendFileSync, mkdirSync, unlinkSync, existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';

const BASE = process.env.BASE || 'http://127.0.0.1:5181/';
const OUT = process.env.OUT || '../recordings/christmas-room-01-journey.webm';
const FRAMES_DIR = process.env.FRAMES_DIR || '';
const KEEP = Number(process.env.KEEP_EVERY || 15);
const FPS = 30, HOLD_START = 1.0, HOLD_END = 1.5;
const FFMPEG = process.env.FFMPEG || join(homedir(), '.cache/ms-playwright/ffmpeg-1013/ffmpeg-linux');
mkdirSync(dirname(OUT), { recursive: true }); if (FRAMES_DIR) mkdirSync(FRAMES_DIR, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 384, height: 832 }, deviceScaleFactor: 2.8125 })).newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.stack || String(e)));
await page.goto(`${BASE}christmas-room-01.html?panel=0&frame=fill`, { waitUntil: 'commit', timeout: 120000 });
await page.waitForFunction(() => window.__exp && window.__exp.room.pipeline.last.calls > 0, null, { timeout: 300000 });
const duration = await page.evaluate(() => window.__exp.room.rig.duration);
const total = Math.round((HOLD_START + duration + HOLD_END) * FPS);
const MJPEG = OUT.replace(/\.webm$/, '.frames.mjpeg');
if (existsSync(MJPEG)) unlinkSync(MJPEG);
const args = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', MJPEG, '-vf', 'scale=720:1560:flags=neighbor', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '28', '-deadline', 'good', '-cpu-used', '4', '-pix_fmt', 'yuv420p', OUT];
const t0 = Date.now();
for (let i = 0; i < total; i++) {
  const t = i / FPS, k = Math.min(1, Math.max(0, (t - HOLD_START) / duration));
  await page.evaluate(([t, k]) => { window.__exp.freeze(2 + t); window.__exp.seek(k); }, [t, k]);
  const jpg = await page.screenshot({ type: 'jpeg', quality: 92 });
  appendFileSync(MJPEG, jpg);
  if (FRAMES_DIR && i % KEEP === 0) await page.screenshot({ path: join(FRAMES_DIR, `f${String(i).padStart(4, '0')}-t${t.toFixed(2)}.png`) });
}
const code = await new Promise((r) => spawn(FFMPEG, args, { stdio: 'inherit' }).on('close', r));
if (code !== 0) errors.push(`ffmpeg exited with ${code}`); else unlinkSync(MJPEG);
const info = { out: OUT, frames: total, fps: FPS, seconds: total / FPS, journeySeconds: duration, holdStart: HOLD_START, holdEnd: HOLD_END, viewport: '384x832 CSS px, DPR 2.8125, encoded 720x1560 nearest-neighbour', browser: `Chromium ${browser.version()} headless, SwiftShader`, renderMinutes: +((Date.now() - t0) / 60000).toFixed(1), errors };
writeFileSync(OUT.replace(/\.webm$/, '.json'), JSON.stringify(info, null, 2) + '\n');
console.log(JSON.stringify(info));
await browser.close();
