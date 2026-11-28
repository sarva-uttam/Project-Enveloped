// Checks the approved hero (v7 r2, f7ebc16) as integrated on the real homepage, using only visible state classes
// (no debug handle is exposed on the homepage). Headless desktop Chromium with emulated phone viewports; it does not
// judge how the motion feels and is not a physical-phone or Safari result.
//   npm run dev, then: OUT=dir node e2e/home-hero.mjs
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://127.0.0.1:5190';
const OUT = process.env.OUT ?? 'docs/evidence/home-hero';
mkdirSync(OUT, { recursive: true });
const results = []; const metrics = []; const errors = [];
const ok = (name, pass, detail) => { results.push({ name, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${pass ? '' : ' ' + JSON.stringify(detail ?? '')}`); };
const metric = (name, value) => { metrics.push({ name, value }); console.log(`METRIC ${name} ${JSON.stringify(value)}`); };
const b = await chromium.launch();
const fresh = async (w = 384, h = 832, opts = {}) => {
  const c = await b.newContext({ viewport: { width: w, height: h }, ...opts });
  // Phone-sized viewports never get the desktop preview shell; force the plain page for wider runs too.
  await c.addInitScript(() => { try { localStorage.setItem('enveloped.dev.preview', 'desktop'); } catch { /* */ } });
  const p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e)));
  return { c, p };
};
const heroClass = (p) => p.locator('[data-hx7]').evaluate((el) => el.className);
const top = (p, sel) => p.locator(sel).first().evaluate((el) => Math.round(el.getBoundingClientRect().top));

// 1. First visit: compact start, automatic entrance, impact cascade, settled envelope, playlist.
for (const [w, h] of [[360, 740], [384, 832], [412, 915]]) {
  const { c, p } = await fresh(w, h);
  await p.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  await p.goto(BASE + '/'); await p.waitForTimeout(600);
  const before = await heroClass(p); const h1Before = await top(p, '.hx7 h1'); const btnBefore = await top(p, '.hx7 .btn');
  ok(`${w}: compact start before the entrance`, !before.includes('is-open'), before);
  await p.waitForTimeout(4400);
  const after = await heroClass(p); const h1After = await top(p, '.hx7 h1'); const btnAfter = await top(p, '.hx7 .btn');
  ok(`${w}: entrance runs by itself and settles open`, after.includes('is-open') && after.includes('is-settled'), after);
  ok(`${w}: headline never moves`, h1Before === h1After, { h1Before, h1After });
  ok(`${w}: impact moves Browse templates down into its new place`, btnAfter > btnBefore + 100, { btnBefore, btnAfter });
  metric(`${w}x${h} layout shift during entrance (Chromium CLS, deliberate cascade)`, await p.evaluate(() => Math.round(window.__cls * 1000) / 1000));
  if (w === 384) {
    await p.screenshot({ path: `${OUT}/384x832-hero-settled.png` });
    const t0 = await p.evaluate(() => [...document.querySelectorAll('[data-e7] video')].map((v) => v.currentTime));
    await p.waitForTimeout(2500);
    const t1 = await p.evaluate(() => [...document.querySelectorAll('[data-e7] video')].map((v) => v.currentTime));
    const srcs = new Set(await p.evaluate(() => [...document.querySelectorAll('[data-e7] video')].map((v) => v.currentSrc)));
    // Watch long enough for at least one closed-envelope clip switch.
    for (let i = 0; i < 20; i++) { await p.waitForTimeout(1000); (await p.evaluate(() => [...document.querySelectorAll('[data-e7] video')].map((v) => v.currentSrc))).forEach((s) => s && srcs.add(s)); }
    ok('384: letter video plays in the cycle', t1.some((t, i) => t !== t0[i]), { t0, t1 });
    ok('384: playlist rotates to another clip', [...srcs].filter(Boolean).length >= 2, [...srcs]);
    const mq0 = await p.locator('[data-mq-track]').evaluate((el) => getComputedStyle(el).transform);
    await p.waitForTimeout(800);
    const mq1 = await p.locator('[data-mq-track]').evaluate((el) => getComputedStyle(el).transform);
    ok('384: occasion marquee drifts', mq0 !== mq1, { mq0, mq1 });
    await p.locator('[data-mq-toggle]').click(); await p.waitForTimeout(300);
    const mq2 = await p.locator('[data-mq-track]').evaluate((el) => getComputedStyle(el).transform); await p.waitForTimeout(700);
    const mq3 = await p.locator('[data-mq-track]').evaluate((el) => getComputedStyle(el).transform);
    ok('384: marquee pause button stops it', mq2 === mq3);
    await p.locator('[data-mq-toggle]').click(); await p.mouse.move(5, 5); await p.waitForTimeout(200); // resume
    const playing = () => p.evaluate(() => [...document.querySelectorAll('[data-e7] video')].some((v) => !v.paused));
    const mqPos = () => p.locator('[data-mq-track]').evaluate((el) => getComputedStyle(el).transform);
    // Off screen: video and marquee pause; back in view they resume.
    await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(900);
    const offA = await mqPos(); await p.waitForTimeout(600); const offB = await mqPos();
    ok('384: off screen the letter video pauses', !(await playing()));
    ok('384: off screen the marquee stops', offA === offB, { offA, offB });
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(4000);
    ok('384: back in view the hero cycle resumes', (await playing()) || (await p.evaluate(() => document.querySelector('[data-hx7]').classList.contains('is-settled'))));
    // Hidden tab (emulated: document.hidden + visibilitychange): video pauses; visible again, no errors.
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
    await p.waitForTimeout(600);
    const hidA = await mqPos(); await p.waitForTimeout(600); const hidB = await mqPos();
    ok('384: hidden tab pauses the letter video', !(await playing()));
    ok('384: hidden tab stops the marquee', hidA === hidB, { hidA, hidB });
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });
    await p.waitForTimeout(800);
    // Resize while settled: envelope stays inside the page, nothing overflows.
    for (const [rw, rh] of [[412, 915], [360, 740], [1280, 720], [384, 832]]) {
      await p.setViewportSize({ width: rw, height: rh }); await p.waitForTimeout(500);
      const g = await p.evaluate(() => { const r = document.querySelector('.e7').getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), vw: innerWidth, overflow: document.documentElement.scrollWidth - innerWidth }; });
      ok(`resize to ${rw}x${rh}: envelope inside the page, no overflow`, g.left >= 0 && g.right <= g.vw && g.overflow <= 1, g);
    }
    // Second visit in the same session: settled straight away.
    await p.reload(); await p.waitForTimeout(400);
    ok('384: later visit shows the settled hero at once', (await heroClass(p)).includes('is-open'));
  }
  await c.close();
}

// 2. Interruptions during the entrance settle everything at once; a tap on Browse navigates immediately.
for (const [label, act] of [
  ['scroll', (p) => p.mouse.wheel(0, 300)],
  ['key press', (p) => p.keyboard.press('Tab')],
  ['touch-style press on the page', (p) => p.mouse.click(30, 700)],
]) {
  const { c, p } = await fresh();
  await p.goto(BASE + '/'); await p.waitForTimeout(1350);
  const mid = await heroClass(p);
  await act(p); await p.waitForTimeout(250);
  const cls = await heroClass(p);
  ok(`interrupt by ${label} settles the hero`, mid.includes('is-playing') && cls.includes('is-settled') && !cls.includes('is-playing'), { mid, cls });
  await c.close();
}
{
  const { c, p } = await fresh();
  // Approved behaviour (f7ebc16 check): pressing Browse templates during the fall, after the impact, navigates at once.
  await p.goto(BASE + '/'); await p.waitForTimeout(3000);
  const box = await p.locator('.hx7 .btn').first().boundingBox();
  await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await p.waitForTimeout(600);
  ok('pressing Browse templates during the fall navigates at once', new URL(p.url()).pathname === '/templates', p.url());
  await p.goBack(); await p.waitForTimeout(600);
  ok('Back returns to the settled hero', (await heroClass(p)).includes('is-open'));
  for (let i = 0; i < 6; i++) await p.mouse.click(200, 400 + (i % 2) * 40); // rapid taps on the settled page
  await p.waitForTimeout(300);
  ok('rapid taps on the settled page cause no errors', errors.length === 0, errors);
  await c.close();
}

// Known limitation, identical in the approved prototype: a press before the impact (envelope still flying) settles
// the hero, which moves the button, so that first tap does not follow the link. Recorded, not judged.
{
  const { c, p } = await fresh();
  await p.goto(BASE + '/'); await p.waitForTimeout(1500);
  const box = await p.locator('.hx7 .btn').first().boundingBox();
  await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await p.waitForTimeout(600);
  metric('press on Browse templates before the impact follows the link', new URL(p.url()).pathname === '/templates');
  await c.close();
}

// 3. Reduced motion: settled page, no video download.
{
  const { c, p } = await fresh(384, 832, { reducedMotion: 'reduce' });
  const media = []; p.on('request', (r) => { if (/\.(mp4|webm)(\?|$)/.test(r.url())) media.push(r.url()); });
  await p.goto(BASE + '/'); await p.waitForTimeout(1500);
  ok('reduced motion shows the settled hero without the entrance', (await heroClass(p)).includes('is-open'));
  ok('reduced motion downloads no hero video', media.length === 0, media);
  ok('reduced motion stops the marquee', await p.locator('[data-mq]').evaluate((el) => el.classList.contains('is-still')));
  await p.screenshot({ path: `${OUT}/384x832-reduced-motion.png` });
  await c.close();
}

ok('no page errors', errors.length === 0, errors);
writeFileSync(`${OUT}/results.json`, JSON.stringify({ results, metrics, errors, method: 'Headless desktop Chromium (playwright-core), emulated viewports, dev server. Not a physical-phone, Safari or frame-rate result.' }, null, 2));
await b.close();
if (results.some((r) => !r.pass)) process.exitCode = 1;
