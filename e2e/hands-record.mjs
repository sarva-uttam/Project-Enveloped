// Hands component demo: short demo recordings. The real clip player (crossfades and safe switching included)
// is advanced in exact 1/30 s steps through window.__hands.step, so the recordings show true speed regardless of
// how slowly the software renderer draws. Frames are JPEG, concatenated into MJPEG and encoded by Playwright's
// bundled ffmpeg as VP9 WebM. Headless Chromium, SwiftShader.
//   BASE (default http://127.0.0.1:5184/)  OUT_DIR (default ../recordings)  ONLY=wide|portrait
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const BASE = process.env.BASE || 'http://127.0.0.1:5184/';
const OUT_DIR = process.env.OUT_DIR || '../recordings';
const FPS = 30;
const FFMPEG = process.env.FFMPEG || join(homedir(), '.cache/ms-playwright/ffmpeg-1013/ffmpeg-linux');
mkdirSync(OUT_DIR, { recursive: true });

/** [action, argument, seconds]: 'play' a clip, 'view' a camera, 'overlay' on/off, 'seek' within the clip. */
const RUNS = {
  wide: {
    file: 'hands-01-demo-wide.webm', viewport: { width: 1280, height: 720 }, dpr: 1, scale: '1280:720',
    script: [
      ['view', 'first person', 0], ['play', 'rest', 0.6],
      ['play', 'openSpread', 3.0], ['play', 'curlReopen', 1.6], ['play', 'wristRotation', 3.0],
      ['play', 'fullSequence', 9.6],
      ['view', 'side', 0], ['seek', 2.0, 0], ['run', '', 4.2],
      ['view', 'contact right', 0], ['overlay', 'both', 0], ['seek', 2.1, 0], ['run', '', 0.9], ['overlay', 'none', 0],
    ],
  },
  portrait: {
    file: 'hands-01-fullsequence-portrait.webm', viewport: { width: 384, height: 832 }, dpr: 2.8125, scale: '720:1560',
    script: [['view', 'first person', 0], ['play', 'fullSequence', 9.4]],
  },
};

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const info = { browser: `Chromium ${browser.version()} headless, SwiftShader`, fps: FPS, runs: {} };
for (const [name, run] of Object.entries(RUNS)) {
  if (process.env.ONLY && process.env.ONLY !== name) continue;
  const page = await (await browser.newContext({ viewport: run.viewport, deviceScaleFactor: run.dpr })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.stack || String(e)));
  await page.goto(`${BASE}hands.html?panel=0&chrome=0&clip=rest`);
  await page.waitForFunction(() => window.__hands && window.__hands.ready, null, { timeout: 300000 });
  await page.evaluate(() => { const H = window.__hands; H.freeze(); H.player.reset('rest'); H.step(0); });
  const out = join(OUT_DIR, run.file), mjpeg = out.replace(/\.webm$/, '.frames.mjpeg');
  if (existsSync(mjpeg)) unlinkSync(mjpeg);
  const t0 = Date.now(), marks = [];
  let frames = 0;
  for (const [action, arg, secs] of run.script) {
    await page.evaluate(([action, arg]) => {
      const H = window.__hands;
      if (action === 'view') H.actions.view(arg);
      else if (action === 'play') H.actions.play(arg);
      else if (action === 'seek') { H.player.seek(arg); H.player.playing = true; }
      else if (action === 'overlay') { H.actions.overlay('skeleton', arg === 'both'); H.actions.overlay('contacts', arg === 'both'); }
    }, [action, arg]);
    if (secs > 0) marks.push({ t: +(frames / FPS).toFixed(2), action, arg });
    for (let k = 0, n = Math.round(secs * FPS); k < n; k++, frames++) {
      await page.evaluate((dt) => window.__hands.step(dt), 1 / FPS);
      appendFileSync(mjpeg, await page.screenshot({ type: 'jpeg', quality: 92 }));
    }
  }
  const args = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', mjpeg, '-vf', `scale=${run.scale}:flags=neighbor`, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '30', '-deadline', 'good', '-cpu-used', '4', '-pix_fmt', 'yuv420p', out];
  const code = await new Promise((r) => spawn(FFMPEG, args, { stdio: 'inherit' }).on('close', r));
  if (code !== 0) errors.push(`ffmpeg exited with ${code}`); else unlinkSync(mjpeg);
  info.runs[name] = { out, frames, seconds: +(frames / FPS).toFixed(2), viewport: `${run.viewport.width}x${run.viewport.height} CSS px, DPR ${run.dpr}; encoded ${run.scale.replace(':', 'x')} nearest-neighbour`, marks, renderMinutes: +((Date.now() - t0) / 60000).toFixed(1), errors };
  await page.context().close();
}
writeFileSync(join(OUT_DIR, 'hands-01-recordings.json'), JSON.stringify(info, null, 2) + '\n');
console.log(JSON.stringify(info, null, 1));
await browser.close();
