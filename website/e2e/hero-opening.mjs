// Checks for the hero opening prototype v7 (dev server: npm run dev). Functional and geometric checks only: they do
// not show whether the flight, the hit or the fall feel convincing — that is judged in the recording and frame sheets.
//   node e2e/hero-opening.mjs                 run the checks
//   RECORD=dir node e2e/hero-opening.mjs      also record the portrait run (entrance + two cycles) and the marquee
import { chromium } from 'playwright-core';
const BASE = process.env.BASE ?? 'http://127.0.0.1:5190';
const URL0 = `${BASE}/prototype/hero-opening.html`;
const HIT = 1.6;
const results = []; const ok = (n, p, d) => { results.push(!!p); console.log(`${p ? 'PASS' : 'FAIL'} ${n}${d !== undefined ? ' ' + JSON.stringify(d).slice(0, 260) : ''}`); };
const errors = [];
const b = await chromium.launch();
const page = async (w = 384, h = 832, opts = {}, { played = false } = {}) => {
  const c = await b.newContext({ viewport: { width: w, height: h }, ...opts });
  await c.addInitScript(([d, pl]) => { try { localStorage.setItem('enveloped.dev.preview', d); if (pl) sessionStorage.setItem('enveloped.heroOpening', '1'); } catch { /* */ } }, [w > 700 ? 'desktop' : 'mobile', played]);
  const p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e))); return { c, p };
};
const rects = (p) => p.evaluate(() => {
  const r = (s) => { const e = document.querySelector(s).getBoundingClientRect(); return { top: Math.round(e.top), bottom: Math.round(e.bottom), left: Math.round(e.left), right: Math.round(e.right) }; };
  const env = document.querySelector('.e7');
  return { h1: r('.hx7 h1'), header: r('header'), env: r('.e7'), button: r('.hx7 .btn'), link: r('.hx7 .hero__alt'), caption: r('.hx7__caption'), mq: r('[data-mq]'), envOpacity: getComputedStyle(env).opacity, captionOpacity: getComputedStyle(document.querySelector('.hx7__caption')).opacity, state: window.hx.state(), y: Math.round(scrollY), vw: innerWidth };
});
// Lowest corner of the envelope and the button's top edge (both in viewport pixels).
const contactAt = (p, t) => p.evaluate((t) => { window.hx.seek(t); const pts = [...document.querySelectorAll('.e7__pt')].map((e) => e.getBoundingClientRect()); const low = pts.reduce((a, b2) => (b2.top > a.top ? b2 : a)); const bt = document.querySelector('.hx7 .btn').getBoundingClientRect(); return { low: Math.round(low.top), x: Math.round(low.left), btnTop: Math.round(bt.top), btnL: Math.round(bt.left), btnR: Math.round(bt.right) }; }, t);

for (const [w, h] of [[360, 740], [384, 832], [412, 915], [1366, 768]]) {
  const { c, p } = await page(w, h);
  await p.goto(`${URL0}?reset`); await p.waitForTimeout(900);
  const a = await rects(p);
  const fs = await p.evaluate(() => { const h1 = document.querySelector('.hx7 h1'), em = h1.querySelector('em'); const st = getComputedStyle(h1);
    return { title: parseFloat(st.fontSize), lines: Math.round(h1.getBoundingClientRect().height / parseFloat(st.lineHeight)), emColour: getComputedStyle(em).color, emItalic: getComputedStyle(em).fontStyle, overflow: h1.scrollWidth - h1.clientWidth, headerH: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) }; });
  ok(`${w}: large three-line headline, red italic final phrase, header unchanged`, fs.title >= (w > 700 ? 64 : 42) && fs.lines === 3 && fs.emItalic === 'italic' && fs.emColour === 'rgb(168, 35, 27)' && fs.overflow <= 0 && a.header.bottom - a.header.top <= fs.headerH + 1, { ...fs, header: a.header.bottom - a.header.top });
  ok(`${w}: initially Browse templates sits just under the headline; no envelope, no caption yet`, a.state === 'waiting' && a.envOpacity === '0' && a.captionOpacity === '0' && a.button.top - a.h1.bottom >= 10 && a.button.top - a.h1.bottom <= 90 && a.button.bottom < h, { gap: a.button.top - a.h1.bottom, env: a.envOpacity, cap: a.captionOpacity });
  await p.mouse.wheel(0, 40); await p.waitForTimeout(400);
  const mid = await rects(p);
  ok(`${w}: the first scroll starts the entrance; the headline does not move`, mid.state === 'playing' && mid.h1.top === a.h1.top - mid.y, { state: mid.state, y: mid.y });
  const from = await p.evaluate(() => { window.hx.seek(0.04); const r = document.querySelector('.e7').getBoundingClientRect(); return { right: Math.round(r.right), width: Math.round(r.width) }; });
  ok(`${w}: the envelope starts beyond the left edge, small`, from.right <= 2 && from.width < 120, from);
  const before = []; for (const t of [HIT - 0.2, HIT - 0.12, HIT - 0.06, HIT - 0.02]) before.push(await contactAt(p, t));
  const hit = await contactAt(p, HIT);
  ok(`${w}: no overlap before contact; at contact the envelope's lowest corner meets the button's top edge`, before.every((f) => f.low <= f.btnTop + 1) && Math.abs(hit.low - hit.btnTop) <= 3 && hit.x > hit.btnL && hit.x < hit.btnR, { before: before.map((f) => f.btnTop - f.low), hit });
  await p.evaluate(() => window.hx.finish()); await p.waitForTimeout(400);
  const z = await rects(p);
  const txt = await p.evaluate(() => ({ old: document.body.textContent.includes('opened through a simple link'), note: document.body.textContent.includes('temporary artwork'), caption: [...document.querySelectorAll('.hx7 *')].filter((e) => e.children.length === 0 && e.textContent.trim() === 'A little world. A special celebration.').length, village: document.querySelectorAll('.hx7 canvas, .hs-film, .hs-paper__frame').length }));
  ok(`${w}: settled — envelope fully visible on the right, caption once (below it; on desktop beside it), then Browse templates, then the left-aligned link`, z.state === 'settled' && z.env.left >= 0 && z.env.right <= z.vw && (z.env.left + z.env.right) / 2 > (w > 700 ? z.vw * 0.55 : z.vw * 0.5) && (w > 700 ? z.caption.right <= z.env.left : z.caption.top >= z.env.bottom - 4) && z.button.top > z.caption.bottom && z.link.top >= z.button.bottom && Math.abs(z.link.left - z.button.left) <= 4 && txt.caption === 1, { env: z.env, cap: z.caption, btn: z.button, link: z.link });
  ok(`${w}: the old paragraph, the temporary-artwork note and the old village/frame are gone`, !txt.old && !txt.note && txt.village === 0, txt);
  ok(`${w}: content below does not move when the opening settles`, z.mq.top + z.y === a.mq.top + a.y, { before: a.mq.top + a.y, after: z.mq.top + z.y });
  ok(`${w}: no horizontal overflow`, (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
  await c.close();
}

// The natural run at 384: contact frame, fall, link, shadow, settle, cycle, float, video pausing.
{
  const { c, p } = await page();
  await p.goto(`${URL0}?reset`); await p.waitForTimeout(800);
  // Frame-by-frame sampler: every animation frame records sparks, the button's transform and the link.
  await p.evaluate(() => { window.samples = []; const t0 = performance.now(); const btn = document.querySelector('.hx7 .btn'), link = document.querySelector('.hx7 .hero__alt'), sh = document.querySelector('[data-hx7-shadow]');
    const tick = () => { const br = btn.getBoundingClientRect(), lr = link.getBoundingClientRect(); window.samples.push({ ms: performance.now() - t0, t: window.hx.time(), sparks: [...document.querySelectorAll('[data-hx7-sparks] i')].reduce((n, e) => n + e.getAnimations().length, 0), tf: btn.style.transform, btnBottom: br.bottom, linkTop: lr.top, linkOp: +getComputedStyle(link).opacity, shadow: +getComputedStyle(sh).opacity, state: window.hx.state() }); if (window.samples.length < 400) requestAnimationFrame(tick); };
    requestAnimationFrame(tick); });
  await p.mouse.wheel(0, 30);
  await p.waitForTimeout(700);
  const hitTest = await p.evaluate(() => { const r = document.querySelector('.e7').getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e ? (e.closest('[data-hx7-stage]') ? 'stage' : e.tagName) : 'none'; });
  ok('the flying envelope never captures taps', hitTest !== 'stage', { hitTest });
  await p.waitForTimeout(4200);
  const s = await p.evaluate(() => window.samples);
  const firstSpark = s.findIndex((f) => f.sparks > 0), firstTip = s.findIndex((f) => f.tf.includes('rotate'));
  ok('contact frame: the sparks and the button reaction start in the same frame', firstSpark > 0 && firstSpark === firstTip, { firstSpark, firstTip, t: s[firstSpark]?.t });
  const sparkEnd = s.findIndex((f, i) => i > firstSpark && f.sparks === 0);
  ok('sparks are brief (gone within 0.7 s)', sparkEnd > 0 && s[sparkEnd].ms - s[firstSpark].ms < 700, { ms: sparkEnd > 0 ? Math.round(s[sparkEnd].ms - s[firstSpark].ms) : null });
  const ty = (f) => { const m = /translateY\((-?[\d.]+)px\)/.exec(f.tf); return m ? +m[1] : 0; };
  const fall = s.slice(firstTip).filter((f) => f.t - s[firstTip].t <= 1.0);
  const ys = fall.map(ty), drop = -ty(s[firstTip - 1] ?? s[0]);
  const landIdx = ys.findIndex((y) => y >= -drop * 0.02); // first frame at the resting surface
  const v1 = landIdx > 4 ? ys[Math.floor(landIdx / 2)] - ys[0] : 0, v2 = landIdx > 4 ? ys[landIdx] - ys[Math.floor(landIdx / 2)] : 0;
  const tipFirst = fall.slice(0, 3).every((f) => f.tf.includes('rotate')) && (ys[1] - ys[0]) < 3;
  const rotDuring = fall.slice(Math.floor(landIdx / 3), landIdx).filter((f) => f.tf.includes('rotate')).length;
  // Direction changes after touching down (ignoring repeated identical frames).
  const dirs = []; for (let i = landIdx + 1; i < ys.length; i++) { const d = ys[i] - ys[i - 1]; if (Math.abs(d) > 0.05) dirs.push(Math.sign(d)); }
  let turns = 0; for (let i = 1; i < dirs.length; i++) if (dirs[i] !== dirs[i - 1]) turns++;
  ok('button fall: tips first, then a readable build in speed (not an instant drop), tilt carried through the fall', drop > 100 && landIdx >= 10 && tipFirst && v2 > v1 * 1.6 && rotDuring >= 3, { drop: Math.round(drop), framesToLand: landIdx, firstHalf: Math.round(v1), secondHalf: Math.round(v2), rotDuring });
  const end = s[s.length - 1];
  ok('button fall: one restrained landing response, then level and in place', turns >= 1 && turns <= 2 && Math.min(...ys.slice(landIdx)) > -drop * 0.04 && end.tf === '', { turns, rebound: Math.round(-Math.min(...ys.slice(landIdx))), endTransform: end.tf });
  const linkClash = s.filter((f) => f.linkOp > 0.05 && f.linkTop < f.btnBottom - 1).length;
  const linkHidden = s.some((f) => f.linkOp < 0.05);
  ok('the custom link never collides with the falling button; it gets out of the way and settles separately', linkClash === 0 && linkHidden && end.linkOp === 1, { linkClash, linkHidden });
  const atHit = s[firstSpark].shadow, later = Math.max(...s.filter((f) => f.t > 2.7).map((f) => f.shadow));
  ok('the ground shadow forms only as the envelope nears its resting place', atHit < 0.05 && later > 0.6, { atHit, later });
  ok('the entrance finishes by itself', end.state === 'settled');
  const cyc = await p.evaluate(() => ({ phase: window.hx.phase() }));
  ok('the repeating cycle starts after the entrance (no second flight)', ['open', 'rise', 'play'].includes(cyc.phase), cyc);
  await p.waitForTimeout(1600);
  ok('the video plays on the raised letter', await p.evaluate(() => window.hx.videoPlaying() && window.hx.phase() === 'play'));
  const fl = await p.evaluate(async () => { const env = document.querySelector('.e7'), sh = document.querySelector('[data-hx7-shadow]'); const ys = [], xs = [], ops = [];
    for (let i = 0; i < 30; i++) { await new Promise((r) => setTimeout(r, 170)); const r = env.getBoundingClientRect(); ys.push(r.top); xs.push(r.left); ops.push(+getComputedStyle(sh).opacity); }
    return { floating: window.hx.floating(), range: +(Math.max(...ys) - Math.min(...ys)).toFixed(1), xRange: +(Math.max(...xs) - Math.min(...xs)).toFixed(1), opRange: +(Math.max(...ops) - Math.min(...ops)).toFixed(2) }; });
  ok('settled levitation: small vertical drift, no sideways drift, the shadow responds to height', fl.floating && fl.range >= 2 && fl.range <= 12 && fl.xRange <= 1 && fl.opRange > 0.1, fl);
  const vid = await p.evaluate(() => { const v = document.querySelector('.hx7 .e7__letter video'); return { muted: v.muted, controls: v.controls, inLetter: !!v.closest('.e7__letter'), audio: document.querySelectorAll('.hx7 audio').length, fit: getComputedStyle(v).objectFit, ar: +(v.videoWidth / v.videoHeight).toFixed(3) }; });
  ok('the video is silent, without controls, cropped to fill (not stretched) on the letter', vid.muted && !vid.controls && vid.inLetter && vid.audio === 0 && vid.fit === 'cover' && Math.abs(vid.ar - 0.5625) < 0.01, vid);
  await p.evaluate(() => scrollTo(0, 2600)); await p.waitForTimeout(500);
  const off = await p.evaluate(() => ({ v: window.hx.videoPlaying(), f: window.hx.floating(), ph: window.hx.phase() }));
  await p.waitForTimeout(600);
  ok('off screen: video, cycle and levitation pause', !off.v && !off.f && (await p.evaluate(() => window.hx.phase())) === off.ph, off);
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(500);
  ok('back on screen: the cycle resumes', await p.evaluate(() => window.hx.floating()));
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
  ok('hidden tab: video and levitation pause', await p.evaluate(() => !window.hx.videoPlaying() && !window.hx.floating()));
  await c.close();
}

// A full cycle (video sped up only for the check): lowers inside, closes, resets while hidden, opens again.
{
  const { c, p } = await page(384, 832, {}, { played: true });
  await p.goto(URL0); await p.waitForTimeout(400);
  const log = await p.evaluate(async () => { const out = []; const v = document.querySelector('.e7 video'), closed = document.querySelector('.e7__flap--closed'), letter = document.querySelector('.e7__letter');
    let lastPh = ''; const t0 = performance.now();
    while (performance.now() - t0 < 9000) { await new Promise((r) => requestAnimationFrame(r)); v.playbackRate = 6; const ph = window.hx.phase(); if (ph !== lastPh) { out.push({ ph, vt: +v.currentTime.toFixed(2), flapClosed: closed.style.opacity === '1', letter: letter.style.transform }); lastPh = ph; } }
    return out; });
  const seq = log.map((l) => l.ph).join('>');
  ok('cycle order: open > rise > play > lower > close > hold > open', /open>rise>play>lower>close>hold>open/.test(seq), seq);
  const close = log.find((l) => l.ph === 'close'), hold = log.find((l) => l.ph === 'hold');
  ok('the letter is fully inside before the flap closes; the video restarts only while the envelope is closed', close && /\* -?0\.0000\)/.test(close.letter) && hold && hold.flapClosed && hold.vt === 0, { close, hold });
  ok('position stays fixed through the cycle (no second flight, no sparks)', await p.evaluate(() => [...document.querySelectorAll('[data-hx7-sparks] i')].every((e) => e.getAnimations().length === 0)));
  await c.close();
}

// Video failure: the still stays on the letter and the cycle continues without errors.
{
  const { c, p } = await page(384, 832, {}, { played: true });
  await c.route(/hero-letter\/letter\.(webm|mp4)/, (r) => r.abort());
  await p.goto(URL0); await p.waitForTimeout(3500);
  const st = await p.evaluate(() => { const v = document.querySelector('.e7 video'); return { phase: window.hx.phase(), playing: window.hx.videoPlaying(), bg: getComputedStyle(v).backgroundImage.includes('letter-'), poster: v.poster.includes('letter-') }; });
  ok('if the video fails, the letter keeps a still picture and the cycle carries on', !st.playing && st.bg && st.poster && ['play', 'rise', 'lower', 'close', 'hold', 'open'].includes(st.phase), st);
  await c.close();
}

// Second visit, fast scroll, press mid-fall + Back, focus.
{
  const { c, p } = await page();
  await p.goto(`${URL0}?reset`); await p.waitForTimeout(500); await p.mouse.wheel(0, 30); await p.waitForTimeout(300);
  await p.goto(URL0); await p.waitForTimeout(400);
  ok('a second visit does not replay the entrance', (await p.evaluate(() => window.hx.state())) === 'settled');
  await p.evaluate(() => sessionStorage.removeItem('enveloped.heroOpening')); await p.goto(URL0); await p.waitForTimeout(500);
  await p.mouse.wheel(0, 30); await p.waitForTimeout(150); await p.evaluate(() => scrollTo(0, 2600)); await p.waitForTimeout(400);
  ok('scrolling away fast never leaves the opening mid-animation', (await p.evaluate(() => window.hx.state())) === 'settled');
  await p.evaluate(() => { sessionStorage.removeItem('enveloped.heroOpening'); scrollTo(0, 0); }); await p.goto(URL0); await p.waitForTimeout(500);
  await p.mouse.wheel(0, 30); await p.waitForTimeout(1780); // just after the hit, while the button is falling
  const box = await p.evaluate(() => { const r = document.querySelector('.hx7 .btn').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, tf: document.querySelector('.hx7 .btn').style.transform }; });
  await p.mouse.click(box.x, box.y); await p.waitForTimeout(700);
  ok('pressing Browse templates during the fall navigates at once', new URL(p.url()).pathname === '/templates', { url: p.url(), tf: box.tf });
  await p.goBack(); await p.waitForTimeout(900);
  const back = await p.evaluate(() => ({ state: window.hx?.state(), phase: window.hx?.phase(), btn: document.querySelector('.hx7 .btn').style.transform, env: getComputedStyle(document.querySelector('.e7')).opacity }));
  ok('returning with Back shows the settled layout (no replay) and the cycle runs', back.state === 'settled' && back.btn === '' && back.env === '1' && back.phase !== 'idle', back);
  await p.evaluate(() => sessionStorage.removeItem('enveloped.heroOpening')); await p.goto(URL0); await p.waitForTimeout(500);
  await p.mouse.wheel(0, 30); await p.waitForTimeout(1900); // mid-fall, a touch that becomes a scroll: pointerdown then pointercancel
  await p.evaluate(() => { const b2 = document.querySelector('.hx7 .btn'); b2.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' })); b2.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerType: 'touch' })); });
  await p.waitForTimeout(1100);
  const cancel = await p.evaluate(() => ({ state: window.hx.state(), linkOp: getComputedStyle(document.querySelector('.hx7 .hero__alt')).opacity, btn: document.querySelector('.hx7 .btn').style.transform, link: document.querySelector('.hx7 .hero__alt').style.transform, path: location.pathname }));
  ok('a press cancelled mid-fall settles everything: the link is visible and both actions are in place', cancel.state === 'settled' && cancel.linkOp === '1' && cancel.btn === '' && cancel.link === '' && cancel.path.endsWith('hero-opening.html'), cancel);
  await p.evaluate(() => sessionStorage.removeItem('enveloped.heroOpening')); await p.goto(URL0); await p.waitForTimeout(400);
  await p.keyboard.press('Tab'); for (let i = 0; i < 12; i++) { const inHero = await p.evaluate(() => !!document.activeElement.closest('.hx7__actions')); if (inHero) break; await p.keyboard.press('Tab'); }
  await p.waitForTimeout(100);
  ok('keyboard focus on the actions settles the opening', (await p.evaluate(() => window.hx.state())) === 'settled');
  await c.close();
}

// Reduced motion: the final open-envelope still, no flight, sparks, levitation or automatic marquee.
{
  const { c, p } = await page(384, 832, { reducedMotion: 'reduce' });
  await p.goto(`${URL0}?reset`); await p.waitForTimeout(600); await p.mouse.wheel(0, 40); await p.waitForTimeout(800);
  const r = await p.evaluate(() => ({ state: window.hx.state(), phase: window.hx.phase(), floating: window.hx.floating(), video: window.hx.videoPlaying(), flapOpen: document.querySelector('.e7__flap--closed').style.opacity === '0', letterUp: document.querySelector('.e7__letter').style.transform.includes('-0.34'), poster: document.querySelector('.e7 video').poster.includes('letter-poster'), sparks: [...document.querySelectorAll('[data-hx7-sparks] i')].some((e) => e.getAnimations().length), caption: getComputedStyle(document.querySelector('.hx7__caption')).opacity, mq: { still: document.querySelector('[data-mq]').classList.contains('is-still'), copies: document.querySelectorAll('[data-mq-copy]').length, scroll: getComputedStyle(document.querySelector('[data-mq-viewport]')).overflowX, toggle: document.querySelector('[data-mq-toggle]').hidden } }));
  ok('reduced motion: open envelope with the still on the raised letter, caption, actions in place; nothing moves', r.state === 'settled' && r.phase === 'still' && !r.floating && !r.video && r.flapOpen && r.letterUp && r.poster && !r.sparks && r.caption === '1', r);
  ok('reduced motion: the occasions are a still row scrolled by hand, without duplicates or the pause control', r.mq.still && r.mq.copies === 0 && r.mq.scroll === 'auto' && r.mq.toggle, r.mq);
  await c.close();
}

// No controller (animation failure): the markup's own still.
{
  const { c, p } = await page();
  await p.goto(`${URL0}?static`); await p.waitForTimeout(600);
  const st = await p.evaluate(() => { const env = document.querySelector('.e7').getBoundingClientRect(), btn = document.querySelector('.hx7 .btn').getBoundingClientRect(), cap = document.querySelector('.hx7__caption').getBoundingClientRect();
    return { envOk: env.left >= 0 && env.right <= innerWidth && env.width > 150, flapOpen: getComputedStyle(document.querySelector('.e7__flap--closed')).opacity === '0', letterUp: getComputedStyle(document.querySelector('.e7__letter')).transform !== 'none', order: cap.top >= env.bottom - 4 && btn.top > cap.bottom }; });
  ok('without the animation the opening still shows the open envelope, the letter picture, caption and actions', st.envOk && st.flapOpen && st.letterUp && st.order, st);
  await c.close();
}

// Marquee: right-moving, seamless, accessible, pausable.
{
  const { c, p } = await page(384, 832, {}, { played: true });
  await p.goto(URL0); await p.waitForTimeout(800);
  const m = await p.evaluate(async () => {
    const root = document.querySelector('[data-mq]'), set = root.querySelector('[data-mq-set]'), copies = root.querySelectorAll('[data-mq-copy]');
    const firstX0 = set.querySelector('a').getBoundingClientRect().left; await new Promise((r) => setTimeout(r, 1000)); const firstX1 = set.querySelector('a').getBoundingClientRect().left;
    const tabbable = [...root.querySelectorAll('a')].filter((a) => a.tabIndex >= 0).length;
    const chips = [...set.querySelectorAll('a')].map((a) => ({ name: a.querySelector('.mq__name').textContent, state: a.querySelector('.mq__state').textContent, href: a.getAttribute('href') }));
    const gapA = copies[0].getBoundingClientRect().left - set.getBoundingClientRect().left, setW = set.getBoundingClientRect().width;
    return { moved: +(firstX1 - firstX0).toFixed(1), running: window.mq.running(), tabbable, real: set.querySelectorAll('a').length, copiesHidden: [...copies].every((n) => n.getAttribute('aria-hidden') === 'true' && !n.hasAttribute('inert') && [...n.querySelectorAll('a')].every((a) => a.tabIndex === -1)), seam: +(gapA - setW).toFixed(2), cover: root.querySelector('[data-mq-track]').getBoundingClientRect().width >= setW + root.querySelector('[data-mq-viewport]').clientWidth * 2 - 1, chips };
  });
  // A wrap during the second moves the first chip back by one set width; either way it moved right at a slow speed.
  ok('marquee drifts slowly to the right', m.running && ((m.moved > 10 && m.moved < 45) || m.moved < -500), { moved: m.moved });
  ok('marquee wraps seamlessly: copies sit exactly one set apart and always cover the row', Math.abs(m.seam) < 0.5 && m.cover, { seam: m.seam, cover: m.cover });
  ok('repeated chips add no keyboard stops or screen-reader repeats', m.copiesHidden && m.tabbable === m.real, { tabbable: m.tabbable, real: m.real });
  const xmas = m.chips.find((x) => x.name === 'Christmas');
  ok('availability is accurate and the links work (Christmas ready → filtered templates; custom → custom request)', xmas && xmas.state === 'Ready' && xmas.href === '/templates?occasion=christmas' && m.chips.filter((x) => x.state === 'Ready').length === 1 && m.chips.every((x) => (x.state === 'Custom') === (x.href === '/custom')), { xmas, ready: m.chips.filter((x) => x.state === 'Ready').map((x) => x.name) });
  await p.locator('[data-mq-toggle]').scrollIntoViewIfNeeded(); await p.click('[data-mq-toggle]'); await p.mouse.move(5, 5);
  const paused = await p.evaluate(async () => { const a = window.mq.offset(); await new Promise((r) => setTimeout(r, 600)); return { still: window.mq.offset() === a, label: document.querySelector('[data-mq-toggle]').textContent.trim(), aria: document.querySelector('[data-mq-toggle]').getAttribute('aria-label') }; });
  ok('the pause control stops the row and says how to resume', paused.still && paused.label === 'Play' && /Play/.test(paused.aria), paused);
  await p.click('[data-mq-toggle]'); await p.mouse.move(5, 5); await p.waitForTimeout(200);
  ok('the play control resumes it', await p.evaluate(() => window.mq.running()));
  // A visible chip that belongs to a hidden copy (pause first so it stays put).
  const copyChip = async () => p.evaluate(() => { const v = document.querySelector('[data-mq-viewport]').getBoundingClientRect();
    const a = [...document.querySelectorAll('[data-mq-copy] a')].find((e) => { const r = e.getBoundingClientRect(); return r.left > v.left + 20 && r.right < v.right - 20; });
    if (!a) return null; const r = a.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; const hit = document.elementFromPoint(x, y); return { x, y, href: a.getAttribute('href'), hitIsLink: !!hit && hit.closest('a') === a }; });
  const showCopies = () => p.evaluate(() => { const w = document.querySelector('[data-mq-set]').getBoundingClientRect().width; document.querySelector('[data-mq-track]').style.transform = `translate3d(${(-w - 40).toFixed(1)}px, 0, 0)`; });
  const vp = await p.evaluate(() => { const r = document.querySelector('[data-mq-viewport]').getBoundingClientRect(); return { x: r.left + 60, y: r.top + r.height / 2 }; });
  await p.mouse.move(vp.x, vp.y); await p.waitForTimeout(150);
  ok('hovering the row pauses it', !(await p.evaluate(() => window.mq.running())));
  await p.mouse.move(5, 5); await p.waitForTimeout(150);
  await p.click('[data-mq-toggle]'); await p.mouse.move(5, 5); await showCopies();
  const cc = await copyChip();
  await p.click('[data-mq-toggle]'); await p.mouse.move(5, 5);
  if (cc) { await p.mouse.move(cc.x, cc.y); await p.mouse.down(); await p.mouse.move(cc.x + 60, cc.y, { steps: 5 }); await p.mouse.up(); await p.mouse.move(5, 5); }
  const afterDrag = await p.evaluate(() => ({ running: window.mq.running(), url: location.pathname }));
  ok('touching or dragging the row pauses it, and a drag that starts on a chip does not open it', !!cc && !afterDrag.running && afterDrag.url.endsWith('hero-opening.html'), { ...afterDrag, startedOnChip: !!cc });
  await p.waitForTimeout(2600);
  ok('it resumes on its own a moment after the interaction', await p.evaluate(() => window.mq.running()));
  await p.focus('[data-mq-toggle]'); for (let i = 0; i < 8; i++) await p.keyboard.press('Tab'); // real keyboard focus onto the last chip
  const foc = await p.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(), v = document.querySelector('[data-mq-viewport]').getBoundingClientRect(); return { running: window.mq.running(), inView: r.left >= v.left - 1 && r.right <= v.right + 1 }; });
  ok('keyboard focus pauses the row and brings the focused chip into view', !foc.running && foc.inView, foc);
  await p.evaluate(() => document.activeElement.blur()); await p.click('[data-mq-toggle]'); await p.mouse.move(5, 5); await showCopies();
  const tap = await copyChip();
  ok('a visible repeated chip is a working link under the finger', !!tap && tap.hitIsLink, tap);
  if (tap) { await p.mouse.click(tap.x, tap.y); await p.waitForTimeout(600); }
  const u = new URL(p.url());
  ok('tapping it opens its category', !!tap && u.pathname + u.search === tap.href, { url: p.url(), href: tap?.href });
  await c.close();
}

ok('no page errors', errors.length === 0, errors.slice(0, 3));

if (process.env.RECORD) {
  const dir = process.env.RECORD;
  // Portrait run at normal speed: entrance, then two complete open/play/close cycles.
  const c = await b.newContext({ viewport: { width: 384, height: 832 }, recordVideo: { dir, size: { width: 384, height: 832 } } });
  await c.addInitScript(() => { try { localStorage.setItem('enveloped.dev.preview', 'mobile'); } catch { /* */ } });
  const p = await c.newPage();
  await p.goto(`${URL0}?reset`); await p.waitForTimeout(1500);
  await p.mouse.wheel(0, 24); // the visitor starts scrolling; nothing locks the page
  await p.waitForTimeout(3600);
  const cyc0 = await p.evaluate(() => window.hx.cycles());
  await p.waitForFunction((n) => window.hx.cycles() >= n + 2 && window.hx.phase() === 'open', cyc0, { timeout: 45000, polling: 100 });
  await p.waitForTimeout(1200);
  await c.close();
  // Marquee clip: drifting right, paused with the control, resumed.
  const c2 = await b.newContext({ viewport: { width: 384, height: 832 }, recordVideo: { dir, size: { width: 384, height: 832 } } });
  await c2.addInitScript(() => { try { localStorage.setItem('enveloped.dev.preview', 'mobile'); sessionStorage.setItem('enveloped.heroOpening', '1'); } catch { /* */ } });
  const p2 = await c2.newPage();
  await p2.goto(URL0); await p2.waitForTimeout(500);
  await p2.evaluate(() => scrollTo({ top: document.querySelector('[data-mq]').getBoundingClientRect().top + scrollY - 420 })); await p2.waitForTimeout(4500);
  await p2.click('[data-mq-toggle]'); await p2.mouse.move(5, 5); await p2.waitForTimeout(2500);
  await p2.click('[data-mq-toggle]'); await p2.mouse.move(5, 5); await p2.waitForTimeout(3500);
  await c2.close();
  console.log('recorded into', dir);
}

await b.close();
const passed = results.filter(Boolean).length;
console.log(`\n${passed}/${results.length} checks passed`);
process.exit(passed === results.length ? 0 : 1);
