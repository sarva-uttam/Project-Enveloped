// Hands component: reference-versus-model pose comparisons. Pairs each model capture
// (docs/components/hands/review/compare/model-<A|B>-<ss.ss>-<pose>.png, made by hands-review.mjs) with the
// reference frame nearest that timestamp, labelled, one image per pose plus a combined sheet. The reference
// frames are the owner's uploads and stay OUTSIDE Git (REF_DIR and OUT default to the experiments folder).
//   REF_DIR (default ../references/hand-forearm-01/frames, with A/ and B/ playback frames)
//   MODEL_DIR (default docs/components/hands/review/compare)  OUT (default ../references/hand-forearm-01/compare)
import { chromium } from 'playwright-core';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const REF_DIR = process.env.REF_DIR || '../references/hand-forearm-01/frames';
const MODEL_DIR = process.env.MODEL_DIR || 'docs/components/hands/review/compare';
const OUT = process.env.OUT || '../references/hand-forearm-01/compare';
mkdirSync(OUT, { recursive: true });
const SOURCE = { A: 'gemini_generated_video_a05a9db7.mp4', B: 'gemini_generated_video_62d5a376.mp4' };
const CLIP = { claw: 'openSpread', spread: 'openSpread', fist: 'curlReopen', 'palms-down': 'wristRotation', 'palms-to-camera': 'wristRotation', rest: 'rest / fullSequence', reach: 'reach', grip: 'grip', hold: 'liftHold', lowered: 'lowerRelease', release: 'lowerRelease' };

const pairs = readdirSync(MODEL_DIR).filter((f) => /^model-[AB]-\d\d\.\d\d-.+\.png$/.test(f)).sort().map((f) => {
  const [, ref, ts, pose] = f.match(/^model-([AB])-(\d\d\.\d\d)-(.+)\.png$/);
  const frames = readdirSync(join(REF_DIR, ref)).filter((x) => x.endsWith('.jpg'));
  const near = frames.map((x) => [x, Math.abs(Number(x.slice(2, 7)) - Number(ts))]).sort((a, b) => a[1] - b[1])[0][0];
  return { model: join(MODEL_DIR, f), ref: join(REF_DIR, ref, near), label: `${ref} ${Number(near.slice(2, 7)).toFixed(2)} s`, refName: ref, ts, pose };
});
const browser = await chromium.launch();
const page = await browser.newPage();
const uri = (p) => `data:image/${p.endsWith('png') ? 'png' : 'jpeg'};base64,${readFileSync(p).toString('base64')}`;
const composite = async (list, cols) => page.evaluate(async ([list, cols]) => {
  const W = 640, H = 360, pad = 26, cw = W * 2 + 12, ch = H + pad;
  const c = document.createElement('canvas'); c.width = cw * cols; c.height = ch * Math.ceil(list.length / cols);
  const g = c.getContext('2d'); g.fillStyle = '#141018'; g.fillRect(0, 0, c.width, c.height); g.font = '15px monospace';
  for (let i = 0; i < list.length; i++) {
    const p = list[i], x = (i % cols) * cw, y = Math.floor(i / cols) * ch;
    for (const [k, src] of [[0, p.ref], [1, p.model]]) { const im = new Image(); im.src = src; await im.decode(); g.drawImage(im, x + k * (W + 6), y + pad, W, H); }
    g.fillStyle = '#ffd36e'; g.fillText(`Reference ${p.label} (generated)`, x + 4, y + 18);
    g.fillStyle = '#9fe0ff'; g.fillText(`Model: ${p.clip} - ${p.pose}`, x + W + 10, y + 18);
  }
  return c.toDataURL('image/jpeg', 0.88);
}, [list, cols]);
const items = pairs.map((p) => ({ ref: uri(p.ref), model: uri(p.model), label: p.label, source: SOURCE[p.refName], clip: CLIP[p.pose] ?? '', pose: p.pose }));
for (let i = 0; i < pairs.length; i++) writeFileSync(join(OUT, `compare-${pairs[i].refName}-${pairs[i].ts}-${pairs[i].pose}.jpg`), Buffer.from((await composite([items[i]], 1)).split(',')[1], 'base64'));
writeFileSync(join(OUT, 'compare-sheet.jpg'), Buffer.from((await composite(items, 2)).split(',')[1], 'base64'));
console.log(JSON.stringify(pairs.map((p) => ({ pose: p.pose, reference: p.label, model: p.model })), null, 1));
await browser.close();
