// Deterministic recordings of the journey: the scene is stepped at a fixed frame interval and every frame
// is rendered and captured, so playback speed is exact regardless of how slowly the (software) renderer
// draws. Encoded to VP9 WebM with the ffmpeg build that playwright-core installs.
//
//   BASE=http://127.0.0.1:4173/ node e2e/record.mjs [outDir]     (default docs/reviews/stage-2/media)
// Env: PROPS=box,lantern  T=detailed  FPS=30  SCALE=1.25 (device pixel ratio of the 384x832 viewport)
//      FFMPEG=path (default: newest ~/.cache/ms-playwright/ffmpeg-*/ffmpeg-linux)
// Output per prop: <prop>-journey.webm (normal speed, beats tapped after a 1.5 s pause),
//                  <prop>-contact-release-slow.webm (0.25x around the grip and the release).
// ROUTE=christmas: the Christmas journey (christmas.html): <NAME>-journey.webm (normal speed; the HTML overlay,
//   including the reading view, is updated every frame; the reading view is held READ seconds (default 5)
//   with a slow scroll through the invitation before Close) and <NAME>-contact-transition-slow.webm
//   (0.25x: palm contact and the roll under the box, the card reveal and hand-over, the close).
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
      const phase = await page.evaluate(([dt, read]) => {
        const app = window.__app, e = app.exp, j = e.journey;
        const reading = !!app.reader && j.phase === 'awaitPlace';
        if ((j.phase === 'awaitPickup' && j.t >= 1.5) || (j.phase === 'awaitPlace' && j.t >= (reading ? read : 1.5))) e.tap();
        e.advance(dt); const info = e.pose(); e.render(); app.updateOverlay?.(info);
        if (reading && app.reader.isReading) {
          // a slow scroll down and back while reading (as a guest would), smooth in and out
          const sc = app.reader.scroll, max = sc.scrollHeight - sc.clientHeight, u = Math.min(1, Math.max(0, (j.t - 1.0) / (read - 1.6)));
          sc.scrollTop = max * Math.sin(Math.PI * u) ** 2 * 0.9;
        }
        return j.phase;
      }, [1 / FPS, Number(process.env.READ ?? 5)]);
      await frame(enc);
      if (phase === 'done' && ++n > FPS) break;
    }
    await enc.end();
    console.log('wrote', file, statSync(file).size);
  }
  // 2c) Christmas: quarter speed through the palm contact and roll, the reveal and hand-over, and the close
  if (ROUTE === 'christmas') {
    const file = join(OUT, `${process.env.NAME ?? prop}-contact-transition-slow.webm`);
    const enc = encoder(file);
    for (const [from, k0, until, k1] of [['reach', 0.6, 'lift', 0.8], ['reveal', 0.25, 'awaitPlace', 0], ['carry', 0, 'carry', 0.45]]) {
      await page.evaluate(([from, k0]) => { const app = window.__app, e = app.exp; app.seek({ phase: from, t: e.journey.durations[from] * k0 }, true); const i = e.pose(); e.render(); app.updateOverlay?.(i); }, [from, k0]);
      for (let i = 0; i < FPS / 2; i++) await frame(enc);
      for (;;) {
        const done = await page.evaluate(([dt, until, k1]) => { const app = window.__app, e = app.exp, j = e.journey; e.advance(dt); const i = e.pose(); e.render(); app.updateOverlay?.(i); return j.phase === until && (k1 === 0 || j.k >= k1); }, [1 / (FPS * 4), until, k1]);
        await frame(enc);
        if (done) break;
      }
      for (let i = 0; i < FPS / 2; i++) await frame(enc);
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
