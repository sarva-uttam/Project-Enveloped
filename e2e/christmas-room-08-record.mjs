// Christmas room 08 (eight-reference demo): a short exploration recording. The real walking controller and its
// collision are driven by a scripted input timeline in exact 1/30 s steps (window.__demo.step / look), in the
// S24 Ultra viewport (384 x 832 CSS px, DPR 2.8125, SwiftShader), so the recording shows true walking pace
// regardless of how slowly the software renderer draws. Frames are JPEG, concatenated into one MJPEG file and
// encoded by Playwright's bundled ffmpeg as VP9 WebM, 720 x 1560 nearest-neighbour.
//   BASE (default http://127.0.0.1:5183/)  OUT (default ../recordings/christmas-room-08-exploration.webm)
//   FRAMES_DIR (optional: keep every Nth frame as a PNG)   KEEP_EVERY (default 15)
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { appendFileSync, mkdirSync, unlinkSync, existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';

const BASE = process.env.BASE || 'http://127.0.0.1:5183/';
const OUT = process.env.OUT || '../recordings/christmas-room-08-exploration.webm';
const FRAMES_DIR = process.env.FRAMES_DIR || '';
const KEEP = Number(process.env.KEEP_EVERY || 15);
const FPS = 30;
const FFMPEG = process.env.FFMPEG || join(homedir(), '.cache/ms-playwright/ffmpeg-1013/ffmpeg-linux');
mkdirSync(dirname(OUT), { recursive: true }); if (FRAMES_DIR) mkdirSync(FRAMES_DIR, { recursive: true });

/** The walk: [seconds, forward, strafe, turn (+ right), pitch rate (rad/s, + up)]. */
const TIMELINE = process.env.TIMELINE ? JSON.parse(process.env.TIMELINE) : [
  [1.0, 0, 0, 0, 0],        // on the porch, facing the decorated door
  [2.7, 1, 0, 0, 0.07],     // through the open door into the room
  [1.3, 0.35, 0, -0.55, 0], // drifting left: the window and the tree
  [1.0, 0, 0, 0, 0],
  [2.2, 0, 0, 0.62, 0],     // turning right past the fireplace to the shelving, armchair and sofa
  [0.8, 0, 0, 0, 0],
  [1.5, 0, 0, 0.62, 0],     // on round to the entrance wall
  [1.1, 0, 0, 0, 0.55],     // looking up into the vault
  [1.1, 0, 0, 0, -0.55],
  [2.9, 1, 0, 0, -0.03],    // back out through the doorway onto the porch
  [1.6, 0, 0, 0, 0.05],     // the snowy path and the village
];

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 384, height: 832 }, deviceScaleFactor: 2.8125 })).newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.stack || String(e)));
await page.goto(`${BASE}christmas-room-08.html?frame=fill`, { waitUntil: 'commit', timeout: 120000 });
await page.waitForFunction(() => window.__demo && window.__demo.room.pipeline.last.calls > 0, null, { timeout: 300000 });
await page.evaluate(() => { const d = window.__demo; if (d.joystickVisible()) document.querySelector('.c8Toggle').click(); d.view(6); });
const MJPEG = OUT.replace(/\.webm$/, '.frames.mjpeg');
if (existsSync(MJPEG)) unlinkSync(MJPEG);
const args = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', MJPEG, '-vf', 'scale=720:1560:flags=neighbor', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '28', '-deadline', 'good', '-cpu-used', '4', '-pix_fmt', 'yuv420p', OUT];
const t0 = Date.now(), poses = [];
let i = 0;
for (const [secs, forward, strafe, turn, pitchRate] of TIMELINE) {
  for (let k = 0, n = Math.round(secs * FPS); k < n; k++, i++) {
    const t = i / FPS;
    const pose = await page.evaluate(([t, forward, strafe, turn, pitchRate, dt]) => {
      const d = window.__demo; d.walker.step({ forward, strafe, turn }, dt); if (d.trigger) d.trigger.check(d.walker.pos[0], d.walker.pos[1]); d.freeze(2 + t); d.walker.look(0, -pitchRate * dt); d.room.tick(2 + t); d.room.render(); return d.pose();
    }, [t, forward, strafe, turn, pitchRate, 1 / FPS]);
    if (k === 0 || k === n - 1) poses.push({ t: +t.toFixed(2), pos: pose.pos.map((v) => +v.toFixed(2)), yawDeg: +(pose.yaw * 57.2958).toFixed(0) });
    appendFileSync(MJPEG, await page.screenshot({ type: 'jpeg', quality: 92 }));
    if (FRAMES_DIR && i % KEEP === 0) await page.screenshot({ path: join(FRAMES_DIR, `f${String(i).padStart(4, '0')}-t${t.toFixed(2)}.png`) });
  }
}
const code = await new Promise((r) => spawn(FFMPEG, args, { stdio: 'inherit' }).on('close', r));
if (code !== 0) errors.push(`ffmpeg exited with ${code}`); else unlinkSync(MJPEG);
const info = { out: OUT, frames: i, fps: FPS, seconds: i / FPS, timeline: TIMELINE, poses, viewport: '384x832 CSS px, DPR 2.8125, encoded 720x1560 nearest-neighbour', browser: `Chromium ${browser.version()} headless, SwiftShader`, renderMinutes: +((Date.now() - t0) / 60000).toFixed(1), errors };
writeFileSync(OUT.replace(/\.webm$/, '.json'), JSON.stringify(info, null, 2) + '\n');
console.log(JSON.stringify(info));
await browser.close();
