// Merry Christmas template: deterministic recordings (the scene is stepped at exactly 1/FPS and every frame
// is rendered and captured, so playback speed is exact however slowly the software renderer draws). These are
// simulated renders of the review route, not screen recordings of a device. VP9 WebM via the ffmpeg build
// that playwright-core installs (same method as e2e/record.mjs).
//
//   node e2e/merry-record.mjs [outDir]          (default docs/reviews/merry-christmas/media; dev server running)
// Env: BASE (http://127.0.0.1:5173)  FPS (20)  SCALE (1.40625: 540 x 1170 device px = the 270 x 585 art px x2)
//      READ (6 s on the invitation, with a slow scroll)  ONLY=journey|slow  CLIP=door|gift|letter|poker|replay|tree|three  FFMPEG=path
// Output: merry-journey.webm (normal speed; taps 1.5 s after each prompt; Close after READ s of reading)
//         merry-door-slow.webm, merry-gift-slow.webm (grip, lift, ribbon), merry-letter-slow.webm (envelope to
//         reading), merry-poker-slow.webm (0.25x); merry-replay.webm (normal speed: Replay waits for a fresh tap);
//         merry-tree-pass.webm (normal speed walk past the tree: run against two revisions for matched footage)
//         merry-three-views.webm (normal speed: the entrance and tree views in one take, then the settled ending)
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const BASE = process.env.BASE ?? 'http://127.0.0.1:5173';
const OUT = process.argv[2] ?? 'docs/reviews/merry-christmas/media';
const FPS = Number(process.env.FPS ?? 20);
const SCALE = Number(process.env.SCALE ?? 1.40625);
const READ = Number(process.env.READ ?? 6);
const ONLY = process.env.ONLY ?? '';
const CLIP = process.env.CLIP ?? ''; // e.g. CLIP=letter records only merry-letter-slow.webm
const ffmpegPath = () => {
  if (process.env.FFMPEG) return process.env.FFMPEG;
  const root = join(homedir(), '.cache', 'ms-playwright');
  const dirs = existsSync(root) ? readdirSync(root).filter((d) => d.startsWith('ffmpeg-')).sort() : [];
  for (const d of dirs.reverse()) { const p = join(root, d, 'ffmpeg-linux'); if (existsSync(p)) return p; }
  throw new Error('ffmpeg not found: run `npx playwright-core install ffmpeg` or set FFMPEG');
};
function encoder(file) {
  const ff = spawn(ffmpegPath(), ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', 'pipe:0', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '36', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '4', '-pix_fmt', 'yuv420p', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error(`ffmpeg exit ${c}`)))));
  return { write: (buf) => new Promise((res) => (ff.stdin.write(buf) ? res() : ff.stdin.once('drain', res))), end: async () => { ff.stdin.end(); await done; } };
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 384, height: 832 }, deviceScaleFactor: SCALE, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
await page.goto(`${BASE}/merry-christmas.html?panel=0&frame=fill`, { timeout: 240000 });
await page.waitForFunction(() => window.__page?.exp?.arms && window.__page.exp.ms.pipeline.last.calls > 0, null, { timeout: 240000 });
await page.evaluate(() => {
  const P = window.__page;
  P.pause.set('inspect', true);
  // one deterministic step of `dt` seconds of journey time, overlay included (the page's own clock is stopped)
  window.__rec = (dt, read) => {
    const e = P.exp, tl = e.timeline;
    if ((tl.beat === 'awaitPickup' || tl.beat === 'awaitEnvelope') && tl.t >= 1.5) e.tap();
    if (tl.beat === 'reading' && tl.t >= read) e.close();
    P.wall += dt; e.advance(dt); P.reader?.step(dt);
    if (tl.beat === 'reading' && P.reader) { const sc = P.reader.scroll, max = sc.scrollHeight - sc.clientHeight, u = Math.min(1, Math.max(0, (tl.t - 1.0) / (read - 1.8))); sc.scrollTop = max * Math.sin(Math.PI * u) ** 2 * 0.85; }
    document.querySelectorAll('.mcTop, .mcEnd, .mcFrame, .mcFrame *').forEach((el) => el.getAnimations().forEach((a) => { a.currentTime = (a.currentTime ?? 0) + dt * 1000; }));
    P.frame();
    return { beat: tl.beat, t: tl.t };
  };
});
const frame = async (enc) => enc.write(await page.screenshot({ type: 'jpeg', quality: 86 }));

if (ONLY !== 'slow') {
  const file = join(OUT, 'merry-journey.webm');
  const enc = encoder(file);
  await page.evaluate(() => { window.__page.frame(); });
  for (let i = 0; i < FPS * 1.5; i++) await frame(enc); // the porch, before "Step inside"
  await page.evaluate(() => window.__page.start());
  for (let n = 0; ; n++) {
    const s = await page.evaluate(([dt, read]) => window.__rec(dt, read), [1 / FPS, READ]);
    await frame(enc);
    if (s.beat === 'ending' && s.t > 11.5) break; // includes the first fire-tending gesture
    if (n % (FPS * 10) === 0) console.log('journey', s.beat, s.t.toFixed(1));
  }
  await enc.end();
  console.log('wrote', file, statSync(file).size);
}
if (ONLY !== 'journey') {
  // [file, segments [from beat, t, until beat, t], speed (journey seconds per video second)]
  const clips = [
    ['merry-door-slow.webm', [['approachDoor', 2.4, 'walk', 0.8]], 0.25],
    ['merry-gift-slow.webm', [['lean', 0.6, 'openLid', 1.0]], 0.25],
    ['merry-letter-slow.webm', [['flight', 2.6, 'reading', 0.5]], 0.25],
    ['merry-poker-slow.webm', [['pokerReach', 1.0, 'pokerLower', 1.0]], 0.25],
    ['merry-tree-pass.webm', [['walk', 7, 'walk', 14.5]], 1],
    // the three art-review views on the existing route, normal speed: entering (view A) and walking past the
    // tree (view B) in one take, then the letter lowered into the settled seated ending (view C)
    ['merry-three-views.webm', [['openDoor', 0.9, 'walk', 13.2], ['lower', 0, 'ending', 5]], 1],
  ];
  for (const [name, segs, speed] of clips) {
    if (CLIP && !name.includes(CLIP)) continue;
    const file = join(OUT, name);
    const enc = encoder(file);
    for (const [from, t0, until, t1] of segs) {
      await page.evaluate(([from, t0]) => { const P = window.__page; P.exp.replay(); if (from !== 'intro') P.start(); P.exp.seek(from, t0); P.wall = 99; P.frame(); }, [from, t0]);
      for (let i = 0; i < FPS / 2; i++) await frame(enc);
      for (;;) {
        const s = await page.evaluate(([dt, read]) => window.__rec(dt, read), [speed / FPS, 99]);
        await frame(enc);
        if (s.beat === until && s.t >= t1) break;
      }
      for (let i = 0; i < FPS / 2; i++) await frame(enc);
    }
    await enc.end();
    console.log('wrote', file, statSync(file).size);
  }
  if (!CLIP || 'replay'.includes(CLIP)) {
    // Replay at normal speed: the ending (with its frame), Replay, the idle opening waiting for a tap, the fresh
    // tap, and the journey controls fading in two seconds later
    const file = join(OUT, 'merry-replay.webm');
    const enc = encoder(file);
    await page.evaluate(() => { const P = window.__page; P.exp.replay(); P.start(); P.exp.seek('ending', 2.5); P.wall = 99; P.frame(); });
    const run = async (sec) => { for (let i = 0; i < sec * FPS; i++) { await page.evaluate((dt) => window.__rec(dt, 99), 1 / FPS); await frame(enc); } };
    await run(2.0);
    await page.evaluate(() => { window.__page.replay(); window.__page.frame(); });
    await run(3.0); // idle at the opening: nothing starts until the guest taps
    await page.evaluate(() => { window.__page.start(); window.__page.frame(); });
    await run(3.5); // the journey starts; the controls appear after two seconds
    await enc.end();
    console.log('wrote', file, statSync(file).size);
  }
}
await browser.close();
