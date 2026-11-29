// Checks for the hero opening prototype v7, revision 2 (compact start, automatic entrance, impact cascade, playlist).
// Dev server: npm run dev. Functional and geometric checks only: they do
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
  return { h1: r('.hx7 h1'), header: r('header'), env: r('.e7'), button: r('.hx7 .btn'), link: r('.hx7 .hero__alt'), caption: r('.hx7__caption'), mq: r('[data-mq]'), coll: r('.collection'), envOpacity: getComputedStyle(env).opacity, captionOpacity: getComputedStyle(document.querySelector('.hx7__caption')).opacity, state: window.hx.state(), y: Math.round(scrollY), vw: innerWidth };
});
// Lowest corner of the envelope and the button's top edge (both in viewport pixels).
const contactAt = (p, t) => p.evaluate((t) => { window.hx.seek(t); const pts = [...document.querySelectorAll('.e7__pt')].map((e) => e.getBoundingClientRect()); const low = pts.reduce((a, b2) => (b2.top > a.top ? b2 : a)); const bt = document.querySelector('.hx7 .btn').getBoundingClientRect(); return { low: Math.round(low.top), x: Math.round(low.left), btnTop: Math.round(bt.top), btnL: Math.round(bt.left), btnR: Math.round(bt.right) }; }, t);

const activeVideo = "document.querySelector('.e7__video:not(.e7__video--standby)')";
const metrics = []; const metric = (n, v) => { metrics.push([n, v]); console.log(`METRIC ${n} ${JSON.stringify(v)}`); };

for (const [w, h] of [[360, 740], [384, 832], [412, 915], [1366, 768]]) {
  const { c, p } = await page(w, h);
  await p.goto(`${URL0}?reset`); await p.waitForTimeout(700);
  const a = await rects(p);
  const fs = await p.evaluate(() => { const h1 = document.querySelector('.hx7 h1'), em = h1.querySelector('em'); const st = getComputedStyle(h1);
    return { title: parseFloat(st.fontSize), lines: Math.round(h1.getBoundingClientRect().height / parseFloat(st.lineHeight)), emColour: getComputedStyle(em).color, emItalic: getComputedStyle(em).fontStyle, overflow: h1.scrollWidth - h1.clientWidth, headerH: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) }; });
  ok(`${w}: large three-line headline, red italic final phrase, header unchanged`, fs.title >= (w > 700 ? 64 : 42) && fs.lines === 3 && fs.emItalic === 'italic' && fs.emColour === 'rgb(168, 35, 27)' && fs.overflow <= 0 && a.header.bottom - a.header.top <= fs.headerH + 1, fs);
  ok(`${w}: compact start — Browse templates under the headline, link, occasions and collection follow closely; no envelope space`, a.state === 'waiting' && a.envOpacity === '0' && a.caption.bottom - a.caption.top === 0 && a.button.top - a.h1.bottom >= 10 && a.button.top - a.h1.bottom <= 60 && a.link.top - a.button.bottom <= 20 && a.mq.top - a.link.bottom <= 60 && a.coll.top - a.mq.bottom <= 80, { gapTitle: a.button.top - a.h1.bottom, gapLink: a.link.top - a.button.bottom, gapMq: a.mq.top - a.link.bottom, gapColl: a.coll.top - a.mq.bottom });
  await p.waitForTimeout(800);
  const st = await p.evaluate(() => ({ state: window.hx.state(), t: window.hx.time(), y: scrollY }));
  ok(`${w}: the entrance starts by itself about one second after the page shows (no scrolling)`, st.state === 'playing' && st.y === 0 && st.t > 0.1 && st.t < 0.9, st);
  const from = await p.evaluate(() => { window.hx.seek(0.04); const r = document.querySelector('.e7').getBoundingClientRect(); return { right: Math.round(r.right), width: Math.round(r.width) }; });
  ok(`${w}: the envelope starts beyond the left edge, small`, from.right <= 2 && from.width < 120, from);
  const before = []; for (const t of [HIT - 0.2, HIT - 0.12, HIT - 0.06, HIT - 0.02]) before.push(await contactAt(p, t));
  const hit = await contactAt(p, HIT);
  ok(`${w}: no overlap before contact; at contact the envelope's lowest corner meets the button's top edge`, before.every((f) => f.low <= f.btnTop + 1) && Math.abs(hit.low - hit.btnTop) <= 3 && hit.x > hit.btnL && hit.x < hit.btnR, { before: before.map((f) => f.btnTop - f.low), hit });
  await p.evaluate(() => window.hx.finish()); await p.waitForTimeout(400);
  const z = await rects(p);
  const d = await p.evaluate(() => window.hx.deltas());
  const txt = await p.evaluate(() => ({ old: document.body.textContent.includes('opened through a simple link'), note: document.body.textContent.includes('temporary artwork'), caption: [...document.querySelectorAll('.hx7 *')].filter((e) => e.children.length === 0 && e.textContent.trim() === 'A little world. A special celebration.').length, village: document.querySelectorAll('.hx7 canvas, .hs-film, .hs-paper__frame').length, transforms: window.hx.blocks().map((b) => b.style.transform).filter(Boolean).length }));
  ok(`${w}: settled — envelope fully visible on the right, caption once (below it; on desktop beside it), then Browse templates, then the left-aligned link`, z.state === 'settled' && z.env.left >= 0 && z.env.right <= z.vw && (z.env.left + z.env.right) / 2 > (w > 700 ? z.vw * 0.55 : z.vw * 0.5) && (w > 700 ? z.caption.right <= z.env.left : z.caption.top >= z.env.bottom - 4) && z.button.top > z.caption.bottom && z.link.top >= z.button.bottom && Math.abs(z.link.left - z.button.left) <= 4 && txt.caption === 1, { env: z.env, cap: z.caption, btn: z.button, link: z.link });
  ok(`${w}: the space opened equals the distance the blocks travelled (no double spacing); no transforms left`, z.mq.top + z.y === a.mq.top - Math.round(d[2]) && txt.transforms === 0 && d.every((x) => Math.abs(x - d[0]) < 1), { moved: d.map(Math.round), mqBefore: a.mq.top, mqAfter: z.mq.top + z.y });
  ok(`${w}: the old paragraph, the temporary-artwork note and the old village/frame are gone`, !txt.old && !txt.note && txt.village === 0, txt);
  ok(`${w}: no horizontal overflow`, (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
  await c.close();
}

// The exact contact boundary, checked every run (a natural run only lands on it by chance).
{
  const pose = async (t) => { const { c, p } = await page(); await p.goto(`${URL0}?reset`); await p.waitForTimeout(300);
    const r = await p.evaluate((t) => { window.hx.seek(t); const btn = window.hx.blocks()[0];
      return { tf: btn.style.transform, sparks: [...document.querySelectorAll('[data-hx7-sparks] i')].reduce((n, e) => n + e.getAnimations().length, 0), open: document.querySelector('[data-hx7]').classList.contains('is-open') }; }, t);
    await c.close(); return r; };
  const before = await pose(1.6 - 1e-6), at = await pose(1.6), next = await pose(1.6 + 1 / 60);
  ok('just before contact: no sparks, button untouched, layout not yet open', before.sparks === 0 && before.tf === '' && !before.open, before);
  ok('at contact: sparks start and the button is held in the cascade at its old place', at.sparks > 0 && at.open && /translateY\(-\d/.test(at.tf), at);
  const tilt = +(/rotate\((-?[\d.]+)deg\)/.exec(next.tf)?.[1] ?? 0);
  ok('one frame after contact: the button visibly tilts while the sparks still run', next.sparks > 0 && tilt > 0.5, { ...next, tilt });
}

// The natural run at 384: every frame of the impact cascade, measured.
{
  const { c, p } = await page();
  await p.addInitScript(() => { window.__cls = 0; window.__shifts = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__cls += e.value; window.__shifts.push({ t: Math.round(e.startTime), v: +e.value.toFixed(4), input: e.hadRecentInput }); } }).observe({ type: 'layout-shift', buffered: true }); } catch { /* */ } });
  await p.goto(`${URL0}?reset`);
  await p.evaluate(() => { window.samples = []; const t0 = performance.now(); const q = (s) => document.querySelector(s);
    const tick = () => { const blocks = window.hx.blocks(); window.samples.push({ ms: performance.now() - t0, t: window.hx.time(), state: window.hx.state(), sparks: [...document.querySelectorAll('[data-hx7-sparks] i')].reduce((n, e) => n + e.getAnimations().length, 0),
      tf: blocks.map((b) => b.style.transform), rects: blocks.map((b) => { const r = b.getBoundingClientRect(); return [r.top, r.bottom]; }), h1: q('.hx7 h1').getBoundingClientRect().top, header: q('header').getBoundingClientRect().top, shadow: +getComputedStyle(q('[data-hx7-shadow]')).opacity });
      if (window.samples.length < 520) requestAnimationFrame(tick); };
    requestAnimationFrame(tick); });
  await p.waitForTimeout(1900);
  const hitTest = await p.evaluate(() => { const r = document.querySelector('.e7').getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e ? (e.closest('[data-hx7-stage]') ? 'stage' : e.tagName) : 'none'; });
  ok('the flying envelope never captures taps', hitTest !== 'stage', { hitTest });
  await p.waitForTimeout(5200);
  const s = await p.evaluate(() => window.samples);
  const deltas = await p.evaluate(() => window.hx.deltas());
  const ty = (f, i) => { const m = /translateY\((-?[\d.]+)px\)/.exec(f.tf[i] || ''); return m ? +m[1] : 0; };
  const firstSpark = s.findIndex((f) => f.sparks > 0), firstTip = s.findIndex((f) => (f.tf[0] || '').includes('rotate'));
  const startMs = s.findIndex((f) => f.state === 'playing');
  ok('the entrance starts about 1 s after the page shows', startMs >= 0 && s[startMs].ms > 850 && s[startMs].ms < 1400, { startedAtMs: startMs >= 0 ? Math.round(s[startMs].ms) : null });
  // The tilt grows from rest (3.6° peak, cubic onset over 0.12 s ≈ 90°/s at contact) and is only written once it
  // reaches 0.0005°, i.e. ~5.6 µs after contact. Timers are coarsened to 0.1 ms, so the clock can land exactly on the
  // contact time; inside that window the button must have entered the cascade on the contact frame and be visibly
  // tilted on the next one. Outside it the check is unchanged. The boundary itself is checked deterministically below.
  const WINDOW = 0.0005 / ((3 * 3.6) / 0.12);
  const contactDt = firstSpark > 0 ? s[firstSpark].t - 1.6 : NaN;
  const atBoundary = contactDt >= 0 && contactDt < WINDOW;
  const entered = firstSpark > 0 && /translateY\(/.test(s[firstSpark].tf[0] || '');
  ok('contact frame: the sparks and the button reaction start in the same frame',
    firstSpark > 0 && (atBoundary ? entered && firstTip === firstSpark + 1 : firstSpark === firstTip),
    { firstSpark, firstTip, contactDt, atBoundary, entered });
  const sparkEnd = s.findIndex((f, i) => i > firstSpark && f.sparks === 0);
  ok('sparks are brief (gone within 0.7 s)', sparkEnd > 0 && s[sparkEnd].ms - s[firstSpark].ms < 700, { ms: sparkEnd > 0 ? Math.round(s[sparkEnd].ms - s[firstSpark].ms) : null });
  const fall = s.slice(firstTip);
  const ys = fall.map((f) => ty(f, 0)), drop = -deltas[0];
  const landIdx = ys.findIndex((y) => y >= -drop * 0.03); // first frame at the resting surface (frames rarely hit exactly 0)
  // Distance covered in the first and second half of the fall *time* (frame times vary, so split by time, not frames).
  const tMid = landIdx > 4 ? (fall[0].ms + fall[landIdx].ms) / 2 : 0, mid = fall.findIndex((f) => f.ms >= tMid);
  const v1 = landIdx > 4 ? ys[mid] - ys[0] : 0, v2 = landIdx > 4 ? ys[landIdx] - ys[mid] : 0;
  const rotDuring = fall.slice(1, landIdx).filter((f) => (f.tf[0] || '').includes('rotate')).length;
  ok('button: tips at contact, then falls with a readable build in speed and the tilt carried through', drop > 100 && landIdx >= 10 && v2 > v1 * 1.6 && rotDuring >= landIdx * 0.6, { drop: Math.round(drop), framesToLand: landIdx, firstHalf: Math.round(v1), secondHalf: Math.round(v2), rotDuring });
  const dirs = []; for (let i = landIdx + 1; i < ys.length; i++) { const dd = ys[i] - ys[i - 1]; if (Math.abs(dd) > 0.05) dirs.push(Math.sign(dd)); }
  let turns = 0; for (let i = 1; i < dirs.length; i++) if (dirs[i] !== dirs[i - 1]) turns++;
  const rebound = -Math.min(...ys.slice(landIdx));
  ok('button: lands in its final place with a small, diminishing response, then level', turns >= 1 && turns <= 4 && rebound <= drop * 0.04 && s[s.length - 1].tf[0] === '', { turns, rebound: +rebound.toFixed(1) });
  const nB = deltas.length;
  const released = Array.from({ length: nB }, (_, i) => s.findIndex((f, k) => k >= firstTip && f.tf[i] !== '' && ty(f, i) > deltas[i] + 0.5));
  const landedAt = Array.from({ length: nB }, (_, i) => s.findIndex((f, k) => k > released[i] && ty(f, i) >= -0.5));
  ok('cascade: the button, the link and every section below fall as blocks, in order (button first)', released.every((r) => r >= 0) && released.every((r, i) => i === 0 || r >= released[i - 1]) && landedAt.every((l) => l > 0), { releasedFrame: released, landedFrame: landedAt });
  let overlap = 0, worst = 0; const pairs = new Set();
  for (const f of s) for (let i = 1; i < nB; i++) { const ov = f.rects[i - 1][1] - f.rects[i][0]; if (ov > 1) { overlap++; worst = Math.max(worst, ov); pairs.add(`${i - 1}-${i}@${f.t.toFixed(2)}`); } }
  ok('cascade: blocks never overlap while falling (rotated outlines, 1 px rounding tolerance)', overlap === 0, { framesOverlapping: overlap, worstPx: +worst.toFixed(1), pairs: [...pairs].slice(0, 8) });
  const h1Moves = new Set(s.map((f) => Math.round(f.h1))).size, hdMoves = new Set(s.map((f) => Math.round(f.header))).size;
  ok('the header and the headline never move', h1Moves === 1 && hdMoves === 1, { h1Moves, hdMoves });
  const end = s[s.length - 1];
  ok('every block ends exactly in its layout place (no transform left)', end.tf.every((x) => x === ''), end.tf);
  const atHit = s[firstSpark].shadow, later = Math.max(...s.filter((f) => f.t > 2.7).map((f) => f.shadow));
  ok('the ground shadow forms only as the envelope nears its resting place', atHit < 0.05 && later > 0.6, { atHit, later });
  // Honest movement figures (reported, not judged).
  const moving = s.filter((f) => f.tf.some((x) => x !== ''));
  metric('blocks moved by the impact', nB);
  metric('distance each block travels (px)', deltas.map((x) => Math.round(-x)));
  metric('time from contact until every block is at rest (ms)', moving.length ? Math.round(moving[moving.length - 1].ms - s[firstSpark].ms) : 0);
  metric('peak block speed (px/s)', Math.round(Math.max(...fall.slice(1).map((f, i) => (ty(f, 0) - ty(fall[i], 0)) / ((f.ms - fall[i].ms) / 1000)))));
  const cls = await p.evaluate(() => ({ cls: +window.__cls.toFixed(4), shifts: window.__shifts }));
  metric('Cumulative Layout Shift reported by Chromium during the run', cls);
  ok('the entrance finishes by itself', end.state === 'settled' || (await p.evaluate(() => window.hx.state())) === 'settled');
  ok('the repeating cycle starts after the entrance (no second flight)', ['hold', 'open', 'rise', 'play'].includes(await p.evaluate(() => window.hx.phase())));
  await p.waitForFunction(() => window.hx.phase() === 'play', null, { timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(300);
  ok('the video plays on the raised letter', await p.evaluate(() => window.hx.videoPlaying() && window.hx.phase() === 'play'));
  const fl = await p.evaluate(async () => { const env = document.querySelector('.e7'), sh = document.querySelector('[data-hx7-shadow]'); const ys2 = [], xs = [], ops = [];
    for (let i = 0; i < 30; i++) { await new Promise((r) => setTimeout(r, 170)); const r = env.getBoundingClientRect(); ys2.push(r.top); xs.push(r.left); ops.push(+getComputedStyle(sh).opacity); }
    return { floating: window.hx.floating(), range: +(Math.max(...ys2) - Math.min(...ys2)).toFixed(1), xRange: +(Math.max(...xs) - Math.min(...xs)).toFixed(1), opRange: +(Math.max(...ops) - Math.min(...ops)).toFixed(2) }; });
  ok('settled levitation: small vertical drift, no sideways drift, the shadow responds to height', fl.floating && fl.range >= 2 && fl.range <= 12 && fl.xRange <= 1 && fl.opRange > 0.1, fl);
  const vid = await p.evaluate(() => { const v = document.querySelector('.e7__video:not(.e7__video--standby)'); return { muted: [...document.querySelectorAll('.e7 video')].every((x) => x.muted), controls: v.controls, inLetter: !!v.closest('.e7__letter'), audio: document.querySelectorAll('.hx7 audio').length, fit: getComputedStyle(v).objectFit, ar: +(v.videoWidth / v.videoHeight).toFixed(3), hidden: v.closest('[aria-hidden="true"]') !== null }; });
  ok('the video is silent, without controls, decorative (hidden from assistive tech), cropped to fill on the letter', vid.muted && !vid.controls && vid.inLetter && vid.audio === 0 && vid.fit === 'cover' && Math.abs(vid.ar - 0.5625) < 0.01 && vid.hidden, vid);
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

// The final arrangement equals the reduced-motion arrangement (same positions after landing).
{
  const r1 = await page(384, 832, {}, { played: false }); await r1.p.goto(`${URL0}?reset`); await r1.p.waitForTimeout(7500);
  const A = await rects(r1.p); await r1.c.close();
  const r2 = await page(384, 832, { reducedMotion: 'reduce' }); await r2.p.goto(`${URL0}?reset`); await r2.p.waitForTimeout(600);
  const B = await rects(r2.p); await r2.c.close();
  // (The marquee itself is shorter under reduced motion: no pause control. So the collection is compared to the marquee.)
  ok('after landing, every position matches the reduced-motion final layout', ['button', 'link', 'caption', 'mq'].every((k) => Math.abs(A[k].top - B[k].top) <= 1) && Math.abs((A.coll.top - A.mq.bottom) - (B.coll.top - B.mq.bottom)) <= 1, { auto: [A.button.top, A.link.top, A.mq.top, A.coll.top], reduced: [B.button.top, B.link.top, B.mq.top, B.coll.top] });
}

// Playlist: switches only while concealed, prepares only the next clip (video sped up only for the check).
{
  const { c, p } = await page(384, 832, {}, { played: true });
  const fetched = new Set(); p.on('request', (r) => { const m = /hero-letter\/(\w+)\.(webm|mp4)/.exec(r.url()); if (m) fetched.add(m[1]); });
  await p.goto(URL0); await p.waitForTimeout(300);
  const log = await p.evaluate(async () => { const out = []; const closed = document.querySelector('.e7__flap--closed'), letter = document.querySelector('.e7__letter');
    let last = ''; const t0 = performance.now();
    while (performance.now() - t0 < 17000) { await new Promise((r) => requestAnimationFrame(r)); document.querySelectorAll('.e7 video').forEach((v) => { v.playbackRate = 6; });
      const ph = window.hx.phase(), clip = window.hx.clip(), key = ph + clip;
      if (key !== last) { const v = document.querySelector('.e7__video:not(.e7__video--standby)'); out.push({ ph, clip, flapClosed: closed.style.opacity === '1', letter: letter.style.transform, ready: v.readyState, vt: +v.currentTime.toFixed(2), requested: window.hx.requestedClips() }); last = key; } }
    return out; });
  const seq = log.map((l) => l.ph).join('>');
  ok('cycle order: open > rise > play > lower > close > hold > open', /open>rise>play>lower>close>hold/.test(seq.replace(/(\w+)(>\1)+/g, '$1')), seq);
  const switches = log.filter((l, i) => i > 0 && l.clip !== log[i - 1].clip);
  ok('the clip advances through the playlist', switches.length >= 1 && log[0].clip === 'letter' && switches[0].clip === 'garden', switches.map((x) => x.clip));
  ok('it switches only while the envelope is closed and the letter fully inside, onto a decoded first frame', switches.every((x) => x.ph === 'hold' && x.flapClosed && /\* -?0\.0000\)/.test(x.letter) && x.ready >= 2 && x.vt === 0), switches);
  const maxAhead = Math.max(...log.map((l, i) => l.requested.length - (log.slice(0, i + 1).filter((x, k) => k === 0 || x.clip !== log[k - 1].clip).length)));
  ok('only the current clip and, at most, the next are loaded (not the whole collection)', maxAhead <= 1 && fetched.size <= switches.length + 2, { maxAhead, fetched: [...fetched] });
  await c.close();
}

// Playlist: an unavailable next clip is skipped; the current clip is reused meanwhile.
{
  const { c, p } = await page(384, 832, {}, { played: true });
  await c.route(/hero-letter\/garden\.(webm|mp4)/, (r) => r.abort());
  await p.goto(URL0); await p.waitForTimeout(300);
  const clips = await p.evaluate(async () => { const out = []; const t0 = performance.now();
    while (performance.now() - t0 < 17000) { await new Promise((r) => requestAnimationFrame(r)); document.querySelectorAll('.e7 video').forEach((v) => { v.playbackRate = 6; }); const k = window.hx.phase() + ':' + window.hx.clip(); if (out[out.length - 1] !== k) out.push(k); }
    return out; });
  const order = [...new Set(clips.map((k) => k.split(':')[1]))];
  ok('an unavailable clip is skipped: the current clip plays again, then the next working one follows', !order.includes('garden') && order[0] === 'letter' && clips.filter((k) => k === 'open:letter').length >= 2 && order.includes('ballroom'), { order, opens: clips.filter((k) => k.startsWith('open')) });
  await c.close();
}

// The current clip unavailable: its still stays on the letter and the cycle carries on.
{
  const { c, p } = await page(384, 832, {}, { played: true });
  await c.route(/hero-letter\/letter\.(webm|mp4)/, (r) => r.abort());
  await p.goto(URL0); await p.waitForTimeout(3500);
  const st = await p.evaluate(() => { const v = document.querySelector('.e7__video:not(.e7__video--standby)'); return { phase: window.hx.phase(), playing: window.hx.videoPlaying(), bg: getComputedStyle(v).backgroundImage.includes('letter-'), poster: v.poster.includes('letter-') }; });
  ok('if the current clip fails, the letter keeps its still picture and the cycle carries on', !st.playing && st.bg && st.poster && ['play', 'rise', 'lower', 'close', 'hold', 'open'].includes(st.phase), st);
  await c.close();
}

// Interruption: the visitor always wins.
{
  const { c, p } = await page();
  await p.goto(`${URL0}?reset`); await p.waitForTimeout(2000);
  await p.goto(URL0); await p.waitForTimeout(400);
  ok('a second visit does not replay the entrance (settled at once)', await p.evaluate(() => window.hx.state() === 'settled' && window.hx.opened()));
  // Scrolling during the one-second wait: settle at once and keep what the visitor sees in place.
  await p.evaluate(() => sessionStorage.removeItem('enveloped.heroOpening')); await p.goto(URL0); await p.waitForTimeout(300);
  const mqBefore = await p.evaluate(() => document.querySelector('[data-mq]').getBoundingClientRect().top + scrollY);
  await p.mouse.wheel(0, 300); await p.waitForTimeout(400);
  const sc = await p.evaluate(() => ({ state: window.hx.state(), t: window.hx.time(), mqView: document.querySelector('[data-mq]').getBoundingClientRect().top, y: scrollY }));
  ok('scrolling before the entrance settles the page at once (no flight) and keeps the visitor\'s place', sc.state === 'settled' && sc.t === 0 && Math.abs(sc.mqView - (mqBefore - 300)) <= 2, { ...sc, expectedMqView: mqBefore - 300 });
  // Scrolling during the fall: settle promptly.
  await p.evaluate(() => { sessionStorage.removeItem('enveloped.heroOpening'); scrollTo(0, 0); }); await p.goto(URL0);
  await p.waitForFunction(() => window.hx.time() > 1.75, null, { timeout: 5000, polling: 'raf' });
  await p.mouse.wheel(0, 120);
  const t0 = Date.now(); await p.waitForFunction(() => window.hx.state() === 'settled' && window.hx.blocks().every((b) => b.style.transform === ''), null, { timeout: 2000, polling: 'raf' }).catch(() => {});
  const sf = await p.evaluate(() => ({ state: window.hx.state(), left: window.hx.blocks().map((b) => b.style.transform).filter(Boolean).length }));
  ok('scrolling during the fall settles every block promptly (within a few frames)', sf.state === 'settled' && sf.left === 0 && Date.now() - t0 < 600, { ...sf, ms: Date.now() - t0 });
  // Pressing Browse templates during the fall navigates at once.
  await p.evaluate(() => { sessionStorage.removeItem('enveloped.heroOpening'); scrollTo(0, 0); }); await p.goto(URL0);
  await p.waitForFunction(() => window.hx.time() > 1.85, null, { timeout: 5000, polling: 'raf' });
  const box = await p.evaluate(() => { const r = document.querySelector('.hx7 .btn').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, tf: document.querySelector('.hx7 .btn').style.transform }; });
  await p.mouse.click(box.x, box.y); await p.waitForTimeout(700);
  ok('pressing Browse templates during the fall navigates at once', new URL(p.url()).pathname === '/templates', { url: p.url(), tf: box.tf });
  await p.goBack(); await p.waitForTimeout(900);
  const back = await p.evaluate(() => ({ state: window.hx?.state(), opened: window.hx?.opened(), phase: window.hx?.phase(), left: window.hx.blocks().map((b) => b.style.transform).filter(Boolean).length, env: getComputedStyle(document.querySelector('.e7')).opacity }));
  ok('returning with Back shows the settled layout (no replay) and the cycle runs', back.state === 'settled' && back.opened && back.left === 0 && back.env === '1' && back.phase !== 'idle', back);
  // A touch that turns into a scroll during the fall (pointerdown, pointercancel): everything settles, nothing hidden.
  await p.evaluate(() => sessionStorage.removeItem('enveloped.heroOpening')); await p.goto(URL0);
  await p.waitForFunction(() => window.hx.time() > 1.9, null, { timeout: 5000, polling: 'raf' });
  await p.evaluate(() => { const b2 = document.querySelector('.hx7 .btn'); b2.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' })); b2.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerType: 'touch' })); });
  await p.waitForTimeout(1100);
  const cancel = await p.evaluate(() => ({ state: window.hx.state(), linkOp: getComputedStyle(document.querySelector('.hx7 .hero__alt')).opacity, left: window.hx.blocks().map((b) => b.style.transform).filter(Boolean).length, path: location.pathname }));
  ok('a press cancelled mid-fall settles everything; the held block glides into place; all visible', cancel.state === 'settled' && cancel.linkOp === '1' && cancel.left === 0 && cancel.path.endsWith('hero-opening.html'), cancel);
  // Keyboard: Tab during the flight settles it.
  await p.evaluate(() => sessionStorage.removeItem('enveloped.heroOpening')); await p.goto(URL0);
  await p.waitForFunction(() => window.hx.time() > 0.6, null, { timeout: 5000, polling: 'raf' });
  await p.keyboard.press('Tab'); await p.waitForTimeout(100);
  ok('pressing Tab during the entrance settles it', (await p.evaluate(() => window.hx.state())) === 'settled');
  await c.close();
}

// Reduced motion: the final arrangement at once; no flight, sparks, levitation or automatic marquee.
{
  const { c, p } = await page(384, 832, { reducedMotion: 'reduce' });
  await p.goto(`${URL0}?reset`); await p.waitForTimeout(1600);
  const r = await p.evaluate(() => ({ state: window.hx.state(), opened: window.hx.opened(), t: window.hx.time(), phase: window.hx.phase(), floating: window.hx.floating(), video: window.hx.videoPlaying(), flapOpen: document.querySelector('.e7__flap--closed').style.opacity === '0', letterUp: document.querySelector('.e7__letter').style.transform.includes('-0.34'), poster: document.querySelector('.e7 video').poster.includes('letter-poster'), requested: window.hx.requestedClips().length, sparks: [...document.querySelectorAll('[data-hx7-sparks] i')].some((e) => e.getAnimations().length), caption: getComputedStyle(document.querySelector('.hx7__caption')).opacity, mq: { still: document.querySelector('[data-mq]').classList.contains('is-still'), copies: document.querySelectorAll('[data-mq-copy]').length, scroll: getComputedStyle(document.querySelector('[data-mq-viewport]')).overflowX, toggle: document.querySelector('[data-mq-toggle]').hidden } }));
  ok('reduced motion: final arrangement at once — open envelope with the still on the raised letter, caption, actions; no video loaded', r.state === 'settled' && r.opened && r.t === 0 && r.phase === 'still' && !r.floating && !r.video && r.flapOpen && r.letterUp && r.poster && r.requested === 0 && !r.sparks && r.caption === '1', r);
  ok('reduced motion: the occasions are a still row scrolled by hand, without duplicates or the pause control', r.mq.still && r.mq.copies === 0 && r.mq.scroll === 'auto' && r.mq.toggle, r.mq);
  await c.close();
}

// Without the script (controller not run): a compact, usable page.
{
  const { c, p } = await page();
  await p.goto(`${URL0}?static`); await p.waitForTimeout(600);
  const st = await p.evaluate(() => { const h1 = document.querySelector('.hx7 h1').getBoundingClientRect(), btn = document.querySelector('.hx7 .btn').getBoundingClientRect(), link = document.querySelector('.hx7 .hero__alt').getBoundingClientRect(), mq = document.querySelector('[data-mq]').getBoundingClientRect();
    return { stage: getComputedStyle(document.querySelector('.hx7__stage')).display, gapTitle: Math.round(btn.top - h1.bottom), linkBelow: link.top >= btn.bottom, gapMq: Math.round(mq.top - link.bottom), href: document.querySelector('.hx7 .btn').getAttribute('href') }; });
  ok('without the script the page is compact and usable (no envelope, no reserved space, working links)', st.stage === 'none' && st.gapTitle <= 60 && st.linkBelow && st.gapMq <= 60 && st.href === '/templates', st);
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
    const chips = [...set.querySelectorAll('a')].map((a) => ({ name: a.querySelector('.mq__name').textContent, labelled: a.hasAttribute('aria-label'), state: a.querySelector('.mq__state')?.textContent ?? null, cls: a.className, href: a.getAttribute('href') }));
    const gapA = copies[0].getBoundingClientRect().left - set.getBoundingClientRect().left, setW = set.getBoundingClientRect().width;
    return { moved: +(firstX1 - firstX0).toFixed(1), running: window.mq.running(), tabbable, real: set.querySelectorAll('a').length, copiesHidden: [...copies].every((n) => n.getAttribute('aria-hidden') === 'true' && !n.hasAttribute('inert') && [...n.querySelectorAll('a')].every((a) => a.tabIndex === -1)), seam: +(gapA - setW).toFixed(2), cover: root.querySelector('[data-mq-track]').getBoundingClientRect().width >= setW + root.querySelector('[data-mq-viewport]').clientWidth * 2 - 1, chips };
  });
  // A wrap during the second moves the first chip back by one set width; either way it moved right at a slow speed.
  ok('marquee drifts slowly to the right', m.running && ((m.moved > 10 && m.moved < 45) || m.moved < -500), { moved: m.moved });
  ok('marquee wraps seamlessly: copies sit exactly one set apart and always cover the row', Math.abs(m.seam) < 0.5 && m.cover, { seam: m.seam, cover: m.cover });
  ok('repeated chips add no keyboard stops or screen-reader repeats', m.copiesHidden && m.tabbable === m.real, { tabbable: m.tabbable, real: m.real });
  const xmas = m.chips.find((x) => x.name === 'Christmas');
  // Owner, 30 Nov 2026: the chips are navigation only. No "Ready/Concept/Custom" labels and one visual treatment
  // (supersedes the v7 availability labels); the visible name is the accessible name. Links must still be right.
  ok('chips are plain navigation: no status labels, one treatment, links still right (Christmas → filtered templates)', xmas && xmas.href === '/templates?occasion=christmas' && m.chips.every((x) => x.state === null && !x.labelled && x.cls === 'mq__chip') && m.chips.every((x) => x.href === '/custom' || x.href.startsWith('/templates?occasion=')), { xmas, chips: m.chips.map((x) => [x.name, x.href]) });
  await p.locator('[data-mq-toggle]').scrollIntoViewIfNeeded(); await p.click('[data-mq-toggle]'); await p.mouse.move(5, 5);
  const paused = await p.evaluate(async () => { const a = window.mq.offset(); await new Promise((r) => setTimeout(r, 600)); const t = document.querySelector('[data-mq-toggle]'); return { still: window.mq.offset() === a, text: t.textContent.trim(), aria: t.getAttribute('aria-label'), w: t.getBoundingClientRect().width, h: t.getBoundingClientRect().height }; });
  // Owner, 30 Nov 2026: no prominent "Pause" button; a discreet icon-only control (no visible word) with an accessible
  // name and a full 44px target replaces it (supersedes the v7 "Pause/Play" wording check).
  ok('the discreet stop control stops the row, shows no word, and its name says how to restart', paused.still && paused.text === '' && /^Start the moving occasions$/.test(paused.aria) && paused.w >= 44 && paused.h >= 44, paused);
  await p.click('[data-mq-toggle]'); await p.mouse.move(5, 5); await p.waitForTimeout(200);
  ok('the play control resumes it', await p.evaluate(() => window.mq.running()));
  // A visible chip that belongs to a hidden copy (pause first so it stays put).
  // A clone only needs a genuine 44px visible hit region; it need not fit wholly between both edge fades.
  // Do not reposition the track in the test: that detached its pixels from the controller's actual offset.
  const copyChip = async () => p.evaluate(() => {
    const v = document.querySelector('[data-mq-viewport]').getBoundingClientRect();
    for (const a of document.querySelectorAll('[data-mq-copy] a')) {
      const r = a.getBoundingClientRect();
      const left = Math.max(r.left, v.left + 16), right = Math.min(r.right, v.right - 16);
      if (right - left < 44) continue;
      const x = (left + right) / 2, y = r.top + r.height / 2;
      const hit = document.elementFromPoint(x, y);
      if (hit?.closest('a') === a) return { x, y, href: a.getAttribute('href'), hitIsLink: true };
    }
    return null;
  });
  const vp = await p.evaluate(() => { const r = document.querySelector('[data-mq-viewport]').getBoundingClientRect(); return { x: r.left + 60, y: r.top + r.height / 2 }; });
  await p.mouse.move(vp.x, vp.y); await p.waitForTimeout(150);
  ok('hovering the row pauses it', !(await p.evaluate(() => window.mq.running())));
  await p.mouse.move(5, 5); await p.waitForTimeout(150);
  await p.click('[data-mq-toggle]'); await p.mouse.move(5, 5);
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
  await p.evaluate(() => document.activeElement.blur()); await p.click('[data-mq-toggle]'); await p.mouse.move(5, 5);
  // Keyboard focus just brought the real last chip into view, which leaves every repeated chip off screen. Bring one
  // under the finger the way a visitor would: drag the row (the controller tracks the drag), then tap.
  const dragToCopy = async () => {
    for (let i = 0; i < 30; i++) {
      const found = await copyChip(); if (found) return found;
      const r = await p.evaluate(() => { const v = document.querySelector('[data-mq-viewport]').getBoundingClientRect(); return { x: v.left + 30, y: v.top + v.height / 2, w: v.width }; });
      await p.mouse.move(r.x, r.y); await p.mouse.down(); await p.mouse.move(r.x + Math.min(250, r.w - 60), r.y, { steps: 8 }); await p.mouse.up();
    }
    return null;
  };
  const tap = await dragToCopy();
  ok('a visible repeated chip is a working link under the finger', !!tap && tap.hitIsLink, tap);
  if (tap) { await p.mouse.click(tap.x, tap.y); await p.waitForTimeout(600); }
  const u = new URL(p.url());
  ok('tapping it opens its category', !!tap && u.pathname + u.search === tap.href, { url: p.url(), href: tap?.href });
  await c.close();
}

ok('no page errors', errors.length === 0, errors.slice(0, 3));

if (process.env.RECORD) {
  const dir = process.env.RECORD;
  // Portrait run at normal speed: compact page, one-second wait, entrance and cascade, then two complete cycles
  // (the second plays the next playlist clip).
  const c = await b.newContext({ viewport: { width: 384, height: 832 }, recordVideo: { dir, size: { width: 384, height: 832 } } });
  await c.addInitScript(() => { try { localStorage.setItem('enveloped.dev.preview', 'mobile'); } catch { /* */ } });
  const p = await c.newPage();
  await p.goto(`${URL0}?reset`); // compact page, the one-second wait, the entrance, the cascade — no input at all
  await p.waitForFunction(() => window.hx.state() === 'settled', null, { timeout: 15000, polling: 200 });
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

