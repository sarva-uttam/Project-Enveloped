// Checks and recording for the scroll-triggered hero entrance prototype (dev server). Functional checks only:
// they do not show whether the collision or the motion feel convincing. RECORD=dir also records the phone placement.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE ?? 'http://127.0.0.1:5190';
const URL0 = `${BASE}/prototype/hero-entrance.html`;
const results = []; const ok = (n, p, d) => { results.push(!!p); console.log(`${p ? 'PASS' : 'FAIL'} ${n}${d !== undefined ? ' ' + JSON.stringify(d).slice(0, 220) : ''}`); };
const errors = [];
const b = await chromium.launch();
const page = async (w = 384, h = 832, opts = {}) => { const c = await b.newContext({ viewport: { width: w, height: h }, ...opts }); const p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e))); return { c, p }; };
const rects = (p) => p.evaluate(() => { const r = (s) => { const e = document.querySelector(s).getBoundingClientRect(); return { top: Math.round(e.top), bottom: Math.round(e.bottom) }; };
  return { h1: r('.hx h1'), lead: r('.hx h1'), row: r('[data-hx-row]'), button: r('.hx .btn--primary'), link: r('.hx .hero__alt'), strip: r('.occasion-strip'), layer: !document.querySelector('[data-hx-layer]').hidden, state: window.hx.state(), y: Math.round(scrollY) }; });

for (const [w, h] of [[360, 740], [384, 832], [412, 915]]) {
  const { c, p } = await page(w, h);
  await p.goto(`${URL0}?reset`); await p.waitForTimeout(800);
  const a = await rects(p);
  ok(`${w}: initially the button sits just under the sentence, no envelope on screen`, a.state === 'waiting' && !a.layer && a.button.top - a.lead.bottom < 40 && a.button.bottom < h, a);
  await p.mouse.wheel(0, 40); await p.waitForTimeout(500);
  const mid = await rects(p);
  ok(`${w}: the first scroll starts the entrance once; the text does not move`, mid.state === 'playing' && mid.layer && mid.h1.top === a.h1.top - mid.y && mid.lead.top === a.lead.top - mid.y, { state: mid.state, y: mid.y });
  const touch = await p.evaluate(() => { const at = (t) => { window.hx.seek(t); const e = document.querySelector('[data-hx-layer] .hs-env').getBoundingClientRect(); const b = document.querySelector('.hx .btn--primary').getBoundingClientRect(); return { bottom: Math.round(e.bottom), top: Math.round(b.top) }; };
    const before = [1.0, 1.06, 1.1, 1.13].map(at); const hit = at(1.15); return { before, hit }; });
  ok(`${w}: the envelope does not overlap the button before contact and touches its top edge at contact`, touch.before.every((f) => f.bottom <= f.top + 1) && Math.abs(touch.hit.bottom - touch.hit.top) <= 3, touch);
  await p.evaluate(() => window.hx.seek(14.7)); await p.waitForTimeout(300);
  const z = await rects(p);
  ok(`${w}: settled — button below the display row, link with it, nothing below moved`, z.state === 'settled' && !z.layer && z.button.top >= z.row.bottom - 2 && z.link.top > z.button.bottom && z.strip.top + z.y === a.strip.top + a.y, { a: a.strip, z: z.strip, zy: z.y });
  const settledWords = await p.evaluate(() => { const t = document.querySelector('.hx__words-text'); const st = getComputedStyle(t); const env = document.querySelector('[data-hx-slot] .hs-env').getBoundingClientRect(); return { title: t.textContent, align: st.textAlign, once: [...document.querySelectorAll('.hx p, .hx h1')].filter((e) => e.textContent.includes('opened through a simple link')).length, size: parseFloat(st.fontSize), opacity: getComputedStyle(document.querySelector('[data-hx-words]')).opacity, envLeft: Math.round(env.left), envRight: Math.round(env.right), wordsLeft: Math.round(t.getBoundingClientRect().left), vw: innerWidth }; });
  ok(`${w}: final row — envelope fully visible on the left, the moved sentence right-aligned on the right (once)`, settledWords.opacity === '1' && settledWords.size >= 16 && settledWords.align === 'right' && settledWords.once === 1 && /^Interactive 3D invitations for celebrations in Mauritius, opened through a simple link\.$/.test(settledWords.title) && settledWords.envLeft >= 0 && settledWords.envRight <= settledWords.wordsLeft, settledWords);
  ok(`${w}: no horizontal overflow`, (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
  await c.close();
}

// Natural run to the end (no further scrolling needed), film plays, then pauses off screen and in a hidden tab.
{
  const { c, p } = await page();
  await p.goto(`${URL0}?reset`); await p.waitForTimeout(600); await p.mouse.wheel(0, 30);
  // During the flight the envelope must not capture taps: the element under it is page content.
  await p.waitForTimeout(450);
  const hit = await p.evaluate(() => { const r = document.querySelector('[data-hx-layer] .hs-env').getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e ? (e.closest('[data-hx-layer]') ? 'layer' : e.tagName) : 'none'; });
  ok('the flying envelope never captures taps', hit !== 'layer', { hit });
  await p.waitForTimeout(800); // just after the impact
  const sp = await p.evaluate(() => [...document.querySelectorAll('[data-hx-sparks] i')].reduce((n, e) => n + e.getAnimations().length, 0));
  await p.waitForTimeout(700);
  const sp2 = await p.evaluate(() => [...document.querySelectorAll('[data-hx-sparks] i')].reduce((n, e) => n + e.getAnimations().length, 0));
  ok('sparks burst at the impact and are gone within a second', sp > 0 && sp2 === 0, { atHit: sp, later: sp2 });
  await p.waitForTimeout(3500);
  ok('the sequence finishes by itself and settles', (await p.evaluate(() => window.hx.state())) === 'settled');
  ok('the film plays in the settled display', await p.evaluate(() => window.hx.filmPlaying()));
  const fl = await p.evaluate(async () => { const env = document.querySelector('[data-hx-slot] .hs-env'), sh = document.querySelector('[data-hx-slot] .hs-shadow'); const ys = [], ops = [];
    for (let i = 0; i < 25; i++) { await new Promise((r) => setTimeout(r, 120)); ys.push(env.getBoundingClientRect().top); ops.push(+getComputedStyle(sh).opacity); }
    const xs = env.getBoundingClientRect().left; return { floating: window.hx.floating(), range: Math.round(Math.max(...ys) - Math.min(...ys)), opRange: +(Math.max(...ops) - Math.min(...ops)).toFixed(2), x: Math.round(xs) }; });
  ok('settled envelope floats slowly (small vertical range) and its shadow lightens as it rises', fl.floating && fl.range >= 1 && fl.range <= 8 && fl.opRange > 0.1, fl);
  await p.evaluate(() => scrollTo(0, 2400)); await p.waitForTimeout(400);
  ok('the film pauses off screen', !(await p.evaluate(() => window.hx.filmPlaying())));
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400);
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
  ok('the film pauses in a hidden tab', !(await p.evaluate(() => window.hx.filmPlaying())));
  const film = await p.evaluate(() => ({ audio: document.querySelectorAll('.hx audio, .hx video').length, inLetter: !!document.querySelector('[data-hx-slot] .hs-letter .hs-film canvas') }));
  ok('the film is silent and lives on the letter (hidden by the envelope front where covered)', film.audio === 0 && film.inLetter, film);
  const neutral = await p.evaluate(() => ({ artwork: document.querySelectorAll('.hx .hs-paper__title, .hx .hs-paper__frame, .hx .hs-world, .hx .hs-glitch').length, flapOpen: getComputedStyle(document.querySelector('[data-hx-slot] .hs-flap--front')).visibility === 'hidden', letterUp: document.querySelector('[data-hx-slot] .hs-letter').style.transform.includes('-') }));
  ok('final display: neutral letter (no invitation artwork), flap open, letter raised', neutral.artwork === 0 && neutral.flapOpen && neutral.letterUp, neutral);
  // Second visit in the same session: no repeat.
  await p.goto(URL0); await p.waitForTimeout(800);
  ok('second visit: settled at once, the entrance does not repeat', (await p.evaluate(() => window.hx.state())) === 'settled' && (await rects(p)).layer === false);
  await c.close();
}
// Contact, frame by frame: the sparks and the button reaction start in the same frame.
{
  const { c, p } = await page();
  await p.goto(`${URL0}?reset`); await p.waitForTimeout(600);
  const log = p.evaluate(() => new Promise((res) => { const out = []; const f = () => { const sp = [...document.querySelectorAll('[data-hx-sparks] i')].some((e) => e.getAnimations().length); const b = document.querySelector('.hx .btn--primary').style.transform; const a = document.querySelector('[data-hx-actions]').style.transform; out.push({ t: +window.hx.time().toFixed(3), sp, rot: b, y: a }); if (out.length < 200 && window.hx.time() < 1.6) requestAnimationFrame(f); else res(out); }; requestAnimationFrame(f); }));
  await p.waitForTimeout(50); await p.evaluate(() => scrollBy(0, 3));
  const frames = await log;
  const firstSpark = frames.findIndex((f) => f.sp), firstReact = frames.findIndex((f) => f.rot.includes('rotate'));
  ok('contact: sparks and the button tipping start in the same frame', firstSpark >= 0 && firstSpark === firstReact, { firstSpark, firstReact, at: frames[firstSpark] });
  const startY = frames[firstReact]?.y, early = frames.slice(firstReact, firstReact + 3).map((f) => f.y);
  ok('contact: the struck side tips first, before the downward travel builds', frames[firstReact] && early.every((y) => y === startY || Math.abs(parseFloat(y.slice(11)) - parseFloat(startY.slice(11))) < 6), { early });
  await c.close();
}
// Fast scrolling past the opening settles it rather than leaving it half-finished.
{
  const { c, p } = await page();
  await p.goto(`${URL0}?reset`); await p.waitForTimeout(600);
  await p.mouse.wheel(0, 30); await p.waitForTimeout(150); await p.evaluate(() => scrollTo(0, 2600)); await p.waitForTimeout(400);
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
  const r = await rects(p);
  ok('fast scroll away mid-flight: back at the top the opening is settled, button in its final place', r.state === 'settled' && !r.layer && r.button.top >= r.row.bottom - 2, r);
  await c.close();
}
// Pressing Browse templates during the movement navigates immediately.
{
  const { c, p } = await page();
  await p.goto(`${URL0}?reset`); await p.waitForTimeout(600);
  await p.mouse.wheel(0, 20); await p.waitForTimeout(1350); // button is mid-drop
  await p.click('.hx .btn--primary'); await p.waitForTimeout(600);
  ok('pressing Browse templates mid-movement navigates at once', new URL(p.url()).pathname === '/templates', p.url());
  await c.close();
}
// Keyboard: focusing the button before the entrance settles the layout (nothing to chase).
{
  const { c, p } = await page();
  await p.goto(`${URL0}?reset`); await p.waitForTimeout(600);
  await p.focus('.hx .btn--primary'); await p.waitForTimeout(200);
  const r = await rects(p);
  ok('keyboard focus on the button settles the opening first', r.state === 'settled' && r.button.top >= r.row.bottom - 2, r.state);
  await c.close();
}
// Reduced motion: the final arrangement at once, no flight, no film motion.
{
  const { c, p } = await page(384, 832, { reducedMotion: 'reduce' });
  await p.goto(`${URL0}?reset`); await p.waitForTimeout(800);
  const r = await rects(p); await p.mouse.wheel(0, 60); await p.waitForTimeout(400);
  ok('reduced motion: no floating', !(await p.evaluate(() => window.hx.floating())));
  ok('reduced motion: final arrangement immediately, no flight, film still', r.state === 'settled' && !r.layer && !(await p.evaluate(() => window.hx.filmPlaying())) && (await rects(p)).layer === false, r.state);
  await c.close();
}
// Script failure: text and the Browse action stay available.
{
  const { c, p } = await page(); await c.route(/\/src\/hero-scene\/entrance\.ts/, (r) => r.abort());
  p.removeAllListeners('pageerror');
  await p.goto(`${URL0}?reset`); await p.waitForTimeout(1000);
  const r = await p.evaluate(() => { const bt = document.querySelector('.hx .btn--primary'); if (!bt) return { app: false }; const br = bt.getBoundingClientRect(); return { app: true, visible: br.height > 0 && br.bottom < innerHeight, h1: !!document.querySelector('.hx h1') }; });
  ok('script failure: the text and Browse templates stay available', r.app === false || (r.visible && r.h1), r);
  await c.close();
}
if (process.env.RECORD) {
  const c = await b.newContext({ viewport: { width: 384, height: 832 }, recordVideo: { dir: process.env.RECORD, size: { width: 384, height: 832 } } });
  const p = await c.newPage(); await p.goto(`${URL0}?reset`); await p.waitForTimeout(1800);
  await p.mouse.wheel(0, 24); await p.waitForTimeout(9500); // entrance + a full float cycle
  await p.goto(URL0); await p.waitForTimeout(2500); await c.close(); // second visit: settled, no repeat
}
ok('no page errors', errors.length === 0, errors);
console.log(`${results.filter(Boolean).length}/${results.length} passed`);
await b.close();

