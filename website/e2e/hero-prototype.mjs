// Checks and recording for the hero scene prototype (dev server). Functional checks only; they say nothing about
// whether the scene looks right. RECORD=dir also records one full cycle at normal speed.
// Run: node --experimental-strip-types e2e/hero-prototype.mjs  (imports the TypeScript timeline directly)
import { chromium } from 'playwright-core';
import { stateAt, LOOP } from '../src/hero-scene/timeline.ts';
const BASE = process.env.BASE ?? 'http://127.0.0.1:5190';
const results = []; const ok = (n, p, d) => { results.push({ n, p: !!p }); console.log(`${p ? 'PASS' : 'FAIL'} ${n}${d !== undefined ? ' ' + JSON.stringify(d).slice(0, 200) : ''}`); };
const errors = [];

const a = stateAt(0), z = stateAt(LOOP - 1e-6);
const diff = Object.keys(a).filter((k) => k !== 'glitchStep' && Math.abs(a[k] - z[k]) > 1e-3);
ok('loop start and end poses match', diff.length === 0, diff);
ok('letter is fully inside and the flap closed at the join', a.flap === 0 && a.letterY === 0 && a.letterOpacity === 1 && a.world === 0);

// No aggressive flashing: large brightness changes (picture on/off, letter on/off) at most 3 per second.
{
  let worst = 0;
  for (const key of ['world', 'letterOpacity']) {
    const cross = [];
    let prev = stateAt(0)[key] > 0.5;
    for (let i = 1; i <= LOOP * 60; i++) { const v = stateAt(i / 60)[key] > 0.5; if (v !== prev) cross.push(i / 60); prev = v; }
    for (const c0 of cross) worst = Math.max(worst, cross.filter((c) => c >= c0 && c < c0 + 1).length / 2);
  }
  ok('no more than 3 flashes in any second (picture and letter changes)', worst <= 3, { worstFlashesPerSecond: worst });
}

const b = await chromium.launch();
{
  const c = await b.newContext({ viewport: { width: 384, height: 832 } }); const p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e)));
  await p.goto(`${BASE}/prototype/hero-mobile.html`); await p.waitForTimeout(1500);
  const t1 = await p.evaluate(() => window.heroScene.time()); await p.waitForTimeout(700);
  const t2 = await p.evaluate(() => window.heroScene.time());
  ok('scene plays on load', t2 > t1 + 0.4, { t1, t2 });
  const fold = await p.evaluate(() => ({ cta: document.querySelector('.hero .btn--primary').getBoundingClientRect().bottom, h: innerHeight }));
  ok('Browse templates is visible without scrolling at 384x832', fold.cta < fold.h, fold);
  await p.evaluate(() => scrollTo(0, 1600)); await p.waitForTimeout(500);
  ok('scene pauses off screen', !(await p.evaluate(() => window.heroScene.playing())));
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400);
  ok('scene resumes on screen', await p.evaluate(() => window.heroScene.playing()));
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
  ok('scene pauses in a hidden tab', !(await p.evaluate(() => window.heroScene.playing())));
  const imgs = await p.evaluate(() => [...new Set([...document.querySelectorAll('.hs-world, .hs-glitch i')].map((e) => getComputedStyle(e).backgroundImage).filter((s) => s !== 'none' && s.startsWith('url')))]);
  ok('the world on the paper uses only the real Christmas Magic image', imgs.length >= 1 && imgs.every((s) => /christmas-magic-card-800\.webp/.test(s)), imgs);
  ok('no sound: the scene has no audio or video elements', (await p.evaluate(() => document.querySelectorAll('.hs-stage audio, .hs-stage video').length)) === 0);
  await c.close();
}
{
  const c = await b.newContext({ viewport: { width: 1100, height: 900 } }); const p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e)));
  await p.goto(`${BASE}/prototype/hero.html`); await p.waitForTimeout(1000);
  let outside = 0;
  for (const t of [4.3, 4.4, 4.5, 13.0, 13.1]) {
    outside += await p.evaluate((t) => { window.heroScene.pause(); window.heroScene.seek(t);
      const L = document.querySelector('.rv__scene .hs-letter').getBoundingClientRect();
      return [...document.querySelectorAll('.rv__scene .hs-strip')].filter((s) => { const r = s.getBoundingClientRect(); return r.left < L.left - 30 || r.right > L.right + 30; }).length; }, t);
  }
  ok('glitch slices stay within the letter (strips clip them)', outside === 0, { outside });
  // The letter never leaves through the top of the stage (only the left edge, during the escape).
  const top = await p.evaluate(() => { let worst = Infinity; const st = document.querySelector('.rv__scene .hs-stage').getBoundingClientRect();
    for (let t = 8.2; t <= 11.75; t += 0.05) { window.heroScene.seek(t); document.querySelectorAll('.rv__scene .hs-strip').forEach((s) => { worst = Math.min(worst, s.getBoundingClientRect().top - st.top); }); }
    return Math.round(worst); });
  ok('letter stays below the top edge of the stage throughout the rise, look-around and escape', top >= 0, { minGapPx: top });
  await c.close();
}
{
  const c = await b.newContext({ viewport: { width: 384, height: 832 }, reducedMotion: 'reduce' }); const p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e)));
  await p.goto(`${BASE}/prototype/hero-mobile.html`); await p.waitForTimeout(1200);
  const r = await p.evaluate(async () => { await new Promise((res) => setTimeout(res, 600)); return { playing: window.heroScene.playing(), world: getComputedStyle(document.querySelector('.hs-letter')).getPropertyValue('--world') }; });
  ok('reduced motion shows a still with Christmas Magic on the letter and does not animate', !r.playing && parseFloat(r.world) > 0.9, r);
  await c.close();
}
if (process.env.RECORD) {
  const c = await b.newContext({ viewport: { width: 1100, height: 900 }, recordVideo: { dir: process.env.RECORD, size: { width: 1100, height: 900 } } });
  const p = await c.newPage(); await p.goto(`${BASE}/prototype/hero.html`); await p.waitForTimeout(500);
  await p.evaluate(() => window.heroScene.seek(0)); await p.waitForTimeout(21500); await c.close();
}
ok('no page errors', errors.length === 0, errors);
console.log(`${results.filter((r) => r.p).length}/${results.length} passed`);
await b.close();
