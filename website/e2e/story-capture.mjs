// Captures the silent homepage "Inside an invitation" footage from the saved Christmas Magic template, without
// changing it. Serve the template's existing review build first (it is not rebuilt):
//   cd templates/christmas-magic && npm run preview:review        (http://127.0.0.1:4174)
// then, from website/:
//   node e2e/story-capture.mjs probe     → phase timeline + a frame every second (scratch folder) to choose moments
//   CHAPTERS='[..]' END=.. node e2e/story-capture.mjs
//                                        → frames at FPS, encoded to public/media/story/christmas-journey.webm (VP9,
//                                          no audio) plus the chapter stills; timings go to src/content/story-timeline.json
// The template is driven deterministically with its review hooks (window.__ca.stop() / step(dt)), the same way its own
// smoke check does, so every frame is exactly 1/FPS of real template time. ?dev=1 is not used: no development
// controls appear in the footage. The review build contains no host RSVP number.
import { chromium } from 'playwright-core';
import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';

const MODE = process.argv[2] ?? 'capture';
const URL = process.env.URL ?? 'http://127.0.0.1:4174/index.html';
const FPS = +(process.env.FPS ?? 24);
const W = 384, H = 832; // the story device's 768 : 1664 screen
const OUT = 'public/media/story';
const SCRATCH = process.env.SCRATCH ?? 'e2e/out/story-probe';
const FF = process.env.FFMPEG ?? `${homedir()}/.cache/ms-playwright/ffmpeg-1013/ffmpeg-linux`;
// Template seconds after Play where each story chapter settles (chosen from the probe; recorded in story-timeline.json).
const CHAPTERS = JSON.parse(process.env.CHAPTERS ?? 'null');
const END = +(process.env.END ?? 0);
const SKIP = +(process.env.SKIP ?? 0); // template seconds after Play that the footage starts at
const READ_FROM = +(process.env.READ_FROM ?? 1e9), READ_SPEED = +(process.env.READ_SPEED ?? 60);

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H } });
const p = await ctx.newPage(); p.setDefaultTimeout(180000);
const errors = []; p.on('pageerror', (e) => errors.push(String(e)));
await p.goto(`${URL}?frame=fill`, { waitUntil: 'load' });
await p.waitForFunction(() => window.__ca?.ready);
await p.evaluate(() => { window.__ca.stop(); window.__ca.step(0.1); });
await p.click('[data-control="play"]');
const state = () => p.evaluate(() => ({ phase: window.__ca.phase(), open: window.__ca.invitation.open, mode: document.querySelector('.xcUi').dataset.mode }));
const step = (dt) => p.evaluate((d) => window.__ca.step(d), dt);

if (MODE === 'probe') {
  mkdirSync(SCRATCH, { recursive: true });
  const log = [];
  let last = '';
  for (let t = 0; t <= 75; t += 0.5) {
    const s = await state();
    const key = `${s.phase}/${s.open}/${s.mode}`;
    if (key !== last) { log.push({ t, ...s }); last = key; console.log(t, key); }
    if (Number.isInteger(t)) await p.screenshot({ path: `${SCRATCH}/t${String(t).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 70 });
    if (t >= READ_FROM) await p.evaluate((d) => window.__ca.invitation.nudge(d), READ_SPEED / 2);
    await step(0.5);
  }
  writeFileSync(`${SCRATCH}/timeline.json`, JSON.stringify(log, null, 2));
} else {
  if (!CHAPTERS || !END) throw new Error('Set CHAPTERS (JSON array of template seconds) and END from the probe.');
  mkdirSync(OUT, { recursive: true });
  // Playwright's ffmpeg has no pipe input, so frames are appended to one MJPEG file and encoded afterwards.
  mkdirSync(SCRATCH, { recursive: true });
  const FRAMES = `${SCRATCH}/frames.mjpeg`;
  rmSync(FRAMES, { force: true });
  const write = async (buf) => appendFileSync(FRAMES, buf);
  for (let t = 0; t < SKIP; t += 0.5) await step(0.5); // advance to the start without recording
  // The file is a time-compressed recording: real speed for the moment each chapter settles on (from SLOW_BEFORE
  // seconds before it to SLOW_AFTER after), and FAST times real speed in between, so the page's fast-forward between
  // chapters never needs an extreme playback rate. Every frame is still a genuine rendered frame of the template.
  const SLOW_BEFORE = +(process.env.SLOW_BEFORE ?? 1.2), SLOW_AFTER = +(process.env.SLOW_AFTER ?? 0.4), FAST = +(process.env.FAST ?? 2);
  const speedAt = (t) => (CHAPTERS.some((c) => t >= c - SLOW_BEFORE && t <= c + SLOW_AFTER) ? 1 : FAST);
  const marks = [];
  let frame = 0, t = SKIP, next = 0;
  while (t <= END) {
    // While the letter is open, scroll it gently so the footage shows the wording being read.
    if (t >= READ_FROM) await p.evaluate((d) => window.__ca.invitation.nudge(d), READ_SPEED / FPS);
    if (next < CHAPTERS.length && t >= CHAPTERS[next] - 1e-6) {
      marks.push(+(frame / FPS).toFixed(3));
      await p.screenshot({ path: `${OUT}/chapter-${next + 1}.jpg`, type: 'jpeg', quality: 78 });
      next++;
    }
    await write(await p.screenshot({ type: 'jpeg', quality: 88 }));
    const dt = speedAt(t) / FPS;
    await step(dt); t += dt; frame++;
    if (frame % FPS === 0) process.stdout.write(`\r${(frame / FPS).toFixed(0)} s of footage, template ${t.toFixed(1)} s`);
  }
  // 320 px wide, 15 fps, VP9 CRF 52 (about 1.4 MB for 25 s), a keyframe on every chapter moment so step jumps are instant.
  const enc = spawnSync(FF, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', `file:${FRAMES}`,
    '-vf', 'scale=320:-2', '-r', '15', '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuv420p', '-b:v', '0', '-crf', process.env.CRF ?? '52', '-g', '60',
    '-force_key_frames', marks.join(','), '-row-mt', '1', '-deadline', 'good', '-cpu-used', '1', '-an', `${OUT}/christmas-journey.webm`], { stdio: 'inherit' });
  if (enc.status !== 0) throw new Error(`ffmpeg failed (${enc.status})`);
  writeFileSync(`src/content/story-timeline.json`, JSON.stringify({ source: 'templates/christmas-magic dist-review (unchanged), driven with window.__ca step()', fps: FPS, size: [W, H], skip: SKIP, templateSeconds: CHAPTERS, chapters: marks, duration: +(frame / FPS).toFixed(3), compression: { fast: FAST, slowBefore: SLOW_BEFORE, slowAfter: SLOW_AFTER }, encoded: { width: 320, fps: 15, codec: 'VP9', crf: +(process.env.CRF ?? 52) }, captured: new Date().toLocaleDateString('en-CA') }, null, 2) + '\n');
  console.log('\nframes', frame);
}
await browser.close();
if (errors.length) { console.error('page errors', errors); process.exit(1); }
