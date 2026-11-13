// Deterministic recordings of the journey: the scene is stepped at a fixed frame interval and every frame
// is rendered and captured, so playback speed is exact regardless of how slowly the (software) renderer
// draws. Encoded to VP9 WebM with the ffmpeg build that playwright-core installs.
//
//   BASE=http://127.0.0.1:4173/ node e2e/record.mjs [outDir]     (default docs/reviews/stage-2/media)
// Env: PROPS=box,lantern  T=detailed  FPS=30  SCALE=1.25 (device pixel ratio of the 384x832 viewport)
//      FFMPEG=path (default: newest ~/.cache/ms-playwright/ffmpeg-*/ffmpeg-linux)
// Output per prop: <prop>-journey.webm (normal speed, beats tapped after a 1.5 s pause),
//                  <prop>-contact-release-slow.webm (0.25x around the grip and the release).
// ROUTE=christmas: the Christmas camera/reveal demonstration (christmas.html): christmas-journey.webm only.
//   Q=style=crisp adds a query (Crisp Pixel); NAME=christmas-crisp names the file. For Crisp Pixel use
//   SCALE=1.40625: 540 x 1170 device pixels = the 270 x 585 art pixels at exactly x2.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173/';
const OUT = process.argv[2] ?? 'docs/reviews/stage-2/media';
const ROUTE = process.env.ROUTE ?? 'comparison';
const PROPS = ROUTE === 'christmas' ? ['christmas'] : (process.env.PROPS ?? 'box,lantern').split(',');
const T = process.env.T ?? 'detailed';
const FPS = Number(process.env.FPS ?? 30);
const SCALE = Number(process.env.SCALE ?? 1.25);
const ffmpegPath = () => {
  if (process.env.FFMPEG) return process.env.FFMPEG;
  const root = join(homedir(), '.cache', 'ms-playwright');
  const dirs = existsSync(root) ? readdirSync(root).filter((d) => d.startsWith('ffmpeg-')).sort() : [];
  for (const d of dirs.reverse()) { const p = join(root, d, 'ffmpeg-linux'); if (existsSync(p)) return p; }
  throw new Error('ffmpeg not found: run `npx playwright-core install ffmpeg` or set FFMPEG');
};

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

function encoder(file) {
  const ff = spawn(ffmpegPath(), ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', 'pipe:0', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '36', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '4', '-pix_fmt', 'yuv420p', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error(`ffmpeg exit ${c}`)))));
  return { write: (buf) => new Promise((res) => (ff.stdin.write(buf) ? res() : ff.stdin.once('drain', res))), end: async () => { ff.stdin.end(); await done; } };
}

for (const prop of PROPS) {
  const ctx = await browser.newContext({ viewport: { width: 384, height: 832 }, deviceScaleFactor: SCALE, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(ROUTE === 'christmas' ? `${BASE}christmas.html?chrome=0&panel=0${process.env.Q ? `&${process.env.Q}` : ''}` : `${BASE}dev.html?t=${T}&prop=${prop}&chrome=0&hud=0`, { timeout: 240000 });
  await page.waitForFunction(() => window.__app?.exp?.arms && window.__app.exp.pipeline.last.calls > 0, null, { timeout: 240000 });
  await page.evaluate(() => { window.__app.pause.set('user', true); });
  const frame = async (enc) => enc.write(await page.screenshot({ type: 'jpeg', quality: 88 }));

  // 1) the whole journey at normal speed
  {
    const file = join(OUT, `${process.env.NAME ?? prop}-journey.webm`);
    const enc = encoder(file);
    await page.evaluate(() => { const e = window.__app.exp; e.replay(); e.pose(); e.render(); });
    for (let i = 0; i < FPS; i++) await frame(enc); // 1 s on the entrance before the begin tap
    await page.evaluate(() => window.__app.exp.tap());
    let n = 0;
    for (;;) {
      const phase = await page.evaluate((dt) => {
        const e = window.__app.exp, j = e.journey;
        if ((j.phase === 'awaitPickup' || j.phase === 'awaitPlace') && j.t >= 1.5) e.tap();
        e.advance(dt); e.pose(); e.render();
        return j.phase;
      }, 1 / FPS);
      await frame(enc);
      if (phase === 'done' && ++n > FPS) break;
    }
    await enc.end();
    console.log('wrote', file, statSync(file).size);
  }
  // 2) quarter speed around contact (reach end -> lift start) and release (place end -> withdraw start)
  if (ROUTE !== 'christmas') {
    const file = join(OUT, `${prop}-contact-release-slow.webm`);
    const enc = encoder(file);
    for (const [from, until] of [['reach', 'lift'], ['place', 'withdraw']]) {
      await page.evaluate((from) => {
        const app = window.__app, e = app.exp;
        const D = { reach: 1.1, place: 1.4 };
        app.seek({ phase: from, t: (e.journey.durations[from] ?? D[from]) * 0.6 }, true); e.pose(); e.render();
      }, from);
      for (let i = 0; i < FPS / 2; i++) await frame(enc); // short hold on the first frame
      for (;;) {
        const phase = await page.evaluate((dt) => { const e = window.__app.exp; e.advance(dt); e.pose(); e.render(); return e.journey.phase; }, 1 / (FPS * 4));
        await frame(enc);
        if (phase === until) break;
      }
      for (let i = 0; i < FPS / 2; i++) await frame(enc);
    }
    await enc.end();
    console.log('wrote', file, statSync(file).size);
  }
  await ctx.close();
}
await browser.close();
