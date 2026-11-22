// Christmas review demo, Step 5: frame and screen-control checks (Chromium headless, SwiftShader). Drives the real
// page through window.__ca and real clicks/keys; deterministic 1/60 s steps except where real frames are needed
// (pause, hidden tab). Results go to OUT/results-ui.json; layout screenshots to OUT/.
//   URL (default http://127.0.0.1:5185/christmas-action.html)   OUT (default docs/experiments/christmas-action/step5)
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';

const URL = process.env.URL ?? 'http://127.0.0.1:5185/christmas-action.html';
const OUT = process.env.OUT ?? 'docs/experiments/christmas-action/step5';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const results = { browser: `Chromium ${browser.version()} headless, SwiftShader (software WebGL)`, checks: {}, errors: [] };
const ok = (name, pass, detail) => { results.checks[name] = { pass: !!pass, ...(detail === undefined ? {} : { detail }) }; console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 300)}`); };

async function open({ w = 384, h = 832, query = '?frame=fill' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => results.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') results.errors.push(m.text()); });
  await page.goto(`${URL}${query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__ca?.ready, null, { timeout: 120000 });
  await page.evaluate(() => { window.__ca.stop(); window.__ca.step(0.05); });
  await page.evaluate(HELPERS);
  return page;
}

function HELPERS() {
  const a = window.__ca;
  window.__u = {
    vis: (sel) => { const e = document.querySelector(sel); return !!e && getComputedStyle(e).visibility === 'visible' && +(e.style.opacity || 1) > 0.95; },
    gone: (sel) => { const e = document.querySelector(sel); return !e || getComputedStyle(e).visibility === 'hidden'; },
    btn: (id) => document.querySelector(`[data-control="${id}"]`),
    rect: (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom }; },
    /** shown buttons (enabled or not) with their boxes */
    buttons: () => [...document.querySelectorAll('.xcBtn')].filter((b) => !b.hidden && getComputedStyle(b.parentElement).visibility === 'visible').map((b) => ({ id: b.dataset.control, disabled: b.disabled, label: b.getAttribute('aria-label'), text: b.textContent.trim(), ...window.__u.rect(b) })),
    /** whether a tap at the centre of a button reaches that button */
    hitsSelf: (id) => { const b = window.__u.btn(id), r = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); },
    mode: () => document.querySelector('.xcUi').dataset.mode,
    cam: () => { const c = a.room.camera; return [...c.position.toArray(), c.rotation.x, c.rotation.y]; },
    frames: (n) => new Promise((res) => { let k = 0; const f = () => (++k >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }),
  };
}

const finale = (p) => p.evaluate(() => { const a = window.__ca; a.jumpClose(a.action.closeDuration + 0.05); a.step(2.5); });

// ------------------------------------------------------------------ 1. frame asset and decorative layer
{
  const p = await open();
  const f = await p.evaluate(async () => {
    const base = document.querySelector('.xcFrameBase'), cs = getComputedStyle(base);
    const img = new Image(); img.src = cs.borderImageSource.slice(5, -2); await img.decode();
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
    const d = x.getImageData(85, 128, 716, 1505).data; let nonzero = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) nonzero++;
    const edge = x.getImageData(0, 900, 60, 1).data; let solid = 0; for (let i = 3; i < edge.length; i += 4) if (edge[i] === 255) solid++;
    const star = document.querySelector('.xcFrameStar'), holly = document.querySelector('.xcFrameHolly');
    const ratio = (el) => { const r = el.getBoundingClientRect(); return +((r.width / r.height) / (el.naturalWidth / el.naturalHeight)).toFixed(4); };
    const bwRaw = cs.borderImageWidth, v = (bwRaw.match(/-?[\d.]+(?=px)/g) ?? []).map(Number);
    // CSS shorthand serialisation: 1-4 values (top, right, bottom, left)
    const bw = [v[0], v[1] ?? v[0], v[2] ?? v[0], v[3] ?? v[1] ?? v[0]];
    const u = parseFloat(getComputedStyle(document.getElementById('app')).getPropertyValue('--fu'));
    // corners: every border width is its source slice at the same scale (no stretching of the corner arrangements)
    const scaleErr = Math.max(...[200, 230, 220, 230].map((s, i) => Math.abs(bw[i] / s - u)));
    const app = document.getElementById('app').getBoundingClientRect(), canvas = document.querySelector('.c8Canvas').getBoundingClientRect();
    return { bwRaw, bw, image: [img.naturalWidth, img.naturalHeight], openingNonZeroAlpha: nonzero, borderSolidPx: solid, starAspect: ratio(star), hollyAspect: ratio(holly), u, scaleErr, pointerEvents: getComputedStyle(document.querySelector('.xcFrame')).pointerEvents, hit: document.elementFromPoint(20, 20)?.className, repeat: cs.borderImageRepeat, canvasFull: canvas.width === app.width && canvas.height === app.height };
  });
  ok('frame: opening genuinely transparent (alpha 0 throughout), border solid', f.openingNonZeroAlpha === 0 && f.borderSolidPx === 60, f);
  ok('frame: ornaments undistorted (corners at one uniform scale, star and holly at natural aspect, edges tile)', f.bw.length === 4 && f.scaleErr < 1e-6 && Math.abs(f.starAspect - 1) < 0.01 && Math.abs(f.hollyAspect - 1) < 0.01 && f.repeat === 'round', f);
  ok('frame: never takes input; the 3D scene stays full size underneath', f.pointerEvents === 'none' && f.hit === 'c8Canvas' && f.canvasFull, f);
  await p.close();
}

// ------------------------------------------------------------------ 2. Before Play, Play, keyboard, disabled controls
{
  const p = await open();
  const o = await p.evaluate(() => { const U = window.__u; return { mode: U.mode(), frame: U.vis('.xcFrame'), row: U.vis('.xcRow'), topHidden: U.gone('.xcTopL') && U.gone('.xcTopR'), buttons: U.buttons(), dim: +document.querySelector('.caDim').style.opacity, focusables: [...document.querySelectorAll('button')].filter((b) => !b.disabled && !b.closest('[inert]') && b.offsetParent !== null && getComputedStyle(b).visibility === 'visible').map((b) => b.dataset.control ?? b.className) }; });
  const ids = o.buttons.map((b) => b.id), [eye, play, rsvp] = o.buttons;
  ok('opening: frame, mild dimming, Eye (disabled) / Play (larger) / RSVP (disabled) in that order, no top controls', o.mode === 'opening' && o.frame && o.row && o.topHidden && ids.join() === 'eye,play,rsvp' && eye.disabled && !play.disabled && rsvp.disabled && play.w > eye.w * 1.2 && o.dim > 0.2 && o.dim < 0.45, o);
  ok('opening: symbols only (no words), accessible names, touch targets >= 44 px, only Play focusable', o.buttons.every((b) => b.text === '' && b.label && b.w >= 44 && b.h >= 44) && o.focusables.join() === 'play', o.focusables);
  // disabled Eye/RSVP: a tap and a keyboard attempt do nothing
  await p.mouse.click(eye.x + eye.w / 2, eye.y + eye.h / 2); await p.mouse.click(rsvp.x + rsvp.w / 2, rsvp.y + rsvp.h / 2);
  await p.evaluate(() => { window.__u.btn('eye').focus(); });
  await p.keyboard.press('Enter');
  const d = await p.evaluate(() => ({ phase: window.__ca.phase(), dialog: window.__ca.rsvpDialog.open, ax: [window.__u.btn('eye').disabled, window.__u.btn('rsvp').disabled], focusOnEye: document.activeElement === window.__u.btn('eye') }));
  ok('opening: disabled Eye and RSVP ignore touch and keyboard, expose disabled, open nothing', d.phase === 'opening' && !d.dialog && d.ax.every(Boolean) && !d.focusOnEye, d);
  await p.screenshot({ path: `${OUT}/01-before-play.png` });
  // keyboard: Tab reaches Play, focus is visible, Enter twice starts once
  await p.evaluate(() => document.activeElement?.blur());
  await p.keyboard.press('Tab');
  const fv = await p.evaluate(() => { const b = document.activeElement; return { id: b?.dataset?.control, outline: getComputedStyle(b).outlineStyle, ow: getComputedStyle(b).outlineWidth }; });
  await p.keyboard.press('Enter'); await p.keyboard.press('Enter');
  const s = await p.evaluate(() => { const a = window.__ca, U = window.__u; a.step(0.5); const r = { phase: a.phase(), frameGone: U.gone('.xcFrame'), rowGone: U.gone('.xcRow'), top: U.buttons().map((b) => b.id), walker: a.walker.enabled, explores: a.log.filter((l) => l.phase === 'explore').length, noBegin: !document.querySelector('.caBegin') }; a.step(0.6); r.dim = +document.querySelector('.caDim').style.opacity; return r; });
  ok('keyboard: Tab focuses Play with a visible focus ring', fv.id === 'play' && fv.outline !== 'none' && parseFloat(fv.ow) >= 2, fv);
  ok('Play (Enter twice): one start; frame and row fade swiftly, dimming removed, Pause / Sound / Share and the navigation switch shown (guided walk); no Begin control left', s.phase === 'explore' && s.frameGone && s.rowGone && s.top.join() === 'pause,sound,share,nav' && !s.walker && s.explores === 1 && s.dim < 0.01 && s.noBegin, s);
  await p.close();
}

// ------------------------------------------------------------------ 3. during interaction: layout, pause/resume, hidden tab, input isolation
{
  const p = await open();
  await p.evaluate(() => { const a = window.__ca; a.begin(); a.step(1); a.setNav('manual'); }); // Step 6: the exploration input tests run in manual mode
  const L = await p.evaluate(() => { const U = window.__u, B = U.buttons(); return { by: Object.fromEntries(B.map((b) => [b.id, b])), tog: U.rect(document.querySelector('.xcNav')), vw: innerWidth }; });
  const { pause, sound, share } = L.by;
  ok('interaction: Pause top left; Sound then Share side by side top right; inside the margins; joystick toggle clear of them', pause.x >= 12 && pause.y >= 12 && share.r <= L.vw - 12 && sound.r <= share.x && Math.abs(sound.y - share.y) < 1 && share.x - sound.r <= 16 && L.tog.y >= pause.b + 4, L);
  await p.screenshot({ path: `${OUT}/02-during-interaction.png` });
  ok('Sound: honest disabled state (this demo has no audio system)', sound.disabled && /no audio/i.test(sound.label), sound);
  // exploration pause: held input is cleared, nothing moves while paused, resume continues from the same state
  await p.keyboard.down('ArrowUp');
  await p.evaluate(() => window.__ca.step(0.2));
  const before = await p.evaluate(() => ({ cam: window.__u.cam(), clock: window.__ca.clock(), moving: window.__ca.walker.moving }));
  await p.click('[data-control="pause"]');
  await p.evaluate(async () => { window.__ca.start(); await window.__u.frames(30); });
  await p.keyboard.up('ArrowUp');
  const paused = await p.evaluate(() => ({ cam: window.__u.cam(), clock: window.__ca.clock(), moving: window.__ca.walker.moving, walker: window.__ca.walker.enabled, label: window.__u.btn('pause').getAttribute('aria-label'), icon: window.__u.btn('pause').dataset.icon, pressed: window.__u.btn('pause').getAttribute('aria-pressed') }));
  const dCam = Math.max(...paused.cam.map((v, i) => Math.abs(v - before.cam[i])));
  ok('Pause (exploration): held input cleared, camera and clocks frozen, symbol changes to resume', before.moving && !paused.moving && !paused.walker && dCam < 1e-9 && Math.abs(paused.clock - before.clock) < 1e-9 && paused.label === 'Resume' && paused.icon === 'play' && paused.pressed === 'true', { dCam, before: before.clock, paused });
  await p.click('[data-control="pause"]');
  const res = await p.evaluate(async () => { const c0 = window.__ca.clock(); await window.__u.frames(20); return { walker: window.__ca.walker.enabled, dClock: window.__ca.clock() - c0, label: window.__u.btn('pause').getAttribute('aria-label') }; });
  ok('Resume (exploration): continues with no accumulated time; walking input re-enabled', res.walker && res.dClock > 0 && res.dClock <= 21 * 0.05 + 1e-9 && res.label === 'Pause', res);
  // action pause across a hidden tab: no jump on resume
  await p.evaluate(() => { const a = window.__ca; a.stop(); a.jump(12); a.setPaused(false); });
  const t0 = await p.evaluate(() => window.__ca.t());
  await p.click('[data-control="pause"]');
  const hid = await p.evaluate(async () => {
    const a = window.__ca, setHidden = (h) => { Object.defineProperty(document, 'hidden', { get: () => h, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); };
    a.start(); await window.__u.frames(10); const tPaused = a.t();
    setHidden(true); const runningHidden = a.running(); await new Promise((r) => setTimeout(r, 400));
    setHidden(false); await window.__u.frames(10); const tAfterShow = a.t(), stillPaused = a.userPaused();
    window.__u.btn('pause').click(); await window.__u.frames(2); const t1 = a.t(); await window.__u.frames(10); const t2 = a.t();
    return { tPaused, runningHidden, tAfterShow, stillPaused, t1, t2 };
  });
  ok('Pause (action) with a hidden tab: action clock frozen, stays paused when the tab returns, resumes without a jump', Math.abs(hid.tPaused - t0) < 1e-9 && !hid.runningHidden && Math.abs(hid.tAfterShow - t0) < 1e-9 && hid.stillPaused && hid.t1 - t0 <= 0.1 + 1e-9 && hid.t2 > hid.t1, { t0, ...hid });
  // a drag that starts on a control never reaches the scene (no look, no walk)
  await p.evaluate(() => { const a = window.__ca; a.stop(); a.replay(); a.begin(); a.step(1); a.setNav('manual'); });
  const c0 = await p.evaluate(() => window.__u.cam());
  const sb = await p.evaluate(() => window.__u.rect(window.__u.btn('pause')));
  await p.mouse.move(sb.x + 10, sb.y + 10); await p.mouse.down(); await p.mouse.move(sb.x + 140, sb.y + 160, { steps: 8 }); await p.mouse.up();
  const c1 = await p.evaluate(() => { window.__ca.step(0.3); return { cam: window.__u.cam(), paused: window.__ca.userPaused() }; });
  ok('a drag that starts on a control does not move the camera', Math.max(...c1.cam.map((v, i) => Math.abs(v - c0[i]))) < 1e-9, { c0, c1 });
  await p.close();
}

// ------------------------------------------------------------------ 4. Share: native, cancelled, copy fallback, copy failure
{
  const p = await open({ query: '?frame=fill&dev=1' });
  await p.evaluate(() => { const a = window.__ca; a.begin(); a.step(1); });
  const r = await p.evaluate(async () => {
    const U = window.__u, toast = () => document.querySelector('.xcToast'), on = () => toast().classList.contains('xcToast--on');
    const out = {}, calls = [], wait = () => new Promise((res) => setTimeout(res, 60));
    Object.defineProperty(navigator, 'share', { value: (d) => { calls.push(d); return Promise.resolve(); }, configurable: true });
    Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
    U.btn('share').click(); await wait(); out.native = { data: calls[0], toast: on() };
    Object.defineProperty(navigator, 'share', { value: () => Promise.reject(new DOMException('cancelled', 'AbortError')), configurable: true });
    U.btn('share').click(); await wait(); out.cancel = { toast: on() };
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    let copied = null; Object.defineProperty(navigator, 'clipboard', { value: { writeText: (t) => { copied = t; return Promise.resolve(); } }, configurable: true });
    U.btn('share').click(); await wait(); out.copy = { copied, toast: on(), text: toast().textContent };
    toast().classList.remove('xcToast--on');
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) }, configurable: true }); document.execCommand = () => false;
    U.btn('share').click(); await wait(); out.fail = { toast: on(), text: toast().textContent };
    return out;
  });
  const clean = (u) => !!u && !u.includes('?') && !u.includes('dev') && u.endsWith('/christmas-action.html');
  ok('Share: native share sheet with the invitation URL (no development parameters), no message', clean(r.native.data?.url) && !r.native.toast, r.native);
  ok('Share: a cancelled share sheet is quiet', !r.cancel.toast, r.cancel);
  ok('Share: copy-link fallback when native sharing is unavailable, reported', clean(r.copy.copied) && r.copy.toast && /copied/i.test(r.copy.text), r.copy);
  ok('Share: a failed copy is reported accurately, with the link to copy by hand', r.fail.toast && /could not be copied/i.test(r.fail.text) && r.fail.text.includes('christmas-action.html'), r.fail);
  await p.close();
}

// ------------------------------------------------------------------ 5. reading, closing, finale, Eye, RSVP, Replay
{
  const p = await open();
  await p.evaluate(() => { const a = window.__ca; a.begin(); a.step(1); a.jump(a.action.duration); a.step(0.5); });
  const rd = await p.evaluate(() => { const U = window.__u, pr = U.rect(U.btn('pause')); return { mode: U.mode(), phase: window.__ca.phase(), topGone: U.gone('.xcTopL') && U.gone('.xcTopR'), frameGone: U.gone('.xcFrame'), tapAtPause: !!document.elementFromPoint(pr.x + pr.w / 2, pr.y + pr.h / 2)?.closest('.caRead'), closeBtn: !!document.querySelector('.caReadClose') }; });
  ok('reading: Pause and the other controls are hidden (a tap there reaches the letter); the letter keeps its close control', rd.phase === 'reading' && rd.mode === 'reading' && rd.topGone && rd.frameGone && rd.tapAtPause && rd.closeBtn, rd);
  await p.evaluate(() => window.__ca.closeInvitation());
  const cl = await p.evaluate(() => {
    const a = window.__ca, U = window.__u, exit = a.action.cfg.close.exit;
    a.step(exit * 0.5); const during = { mode: U.mode(), topGone: U.gone('.xcTopR') };
    a.step(exit * 0.5 + 0.4); return { during, phase: a.phase(), mode: U.mode(), top: U.buttons().map((b) => b.id) };
  });
  ok('closing the letter: controls stay away while it leaves (no overlap with its close control), then Pause, Sound and Share return until the finale', cl.during.mode === 'reading' && cl.during.topGone && cl.phase === 'closing' && cl.mode === 'interaction' && cl.top.join() === 'pause,sound,share', cl);
  // the arriving letter (before reading opens) also has the screen to itself
  await p.evaluate(() => { const a = window.__ca; a.jump(a.action.at.sweep + 0.2); a.setPaused(false); a.step(0.5); });
  const arr = await p.evaluate(() => ({ phase: window.__ca.phase(), mode: window.__u.mode(), topGone: window.__u.gone('.xcTopL') && window.__u.gone('.xcTopR') }));
  ok('arriving letter: the scene controls step aside before reading opens', arr.phase === 'action' && arr.mode === 'reading' && arr.topGone, arr);
  await p.evaluate(() => { const a = window.__ca; a.jump(a.action.duration); a.step(0.5); a.closeInvitation(); a.step(a.action.cfg.close.exit + 0.4); });
  const fin = await p.evaluate(() => {
    const a = window.__ca, U = window.__u; for (let i = 0; i < 60 * 12 && a.phase() !== 'ending'; i++) a.step(1 / 60);
    a.step(2.5);
    const app = getComputedStyle(document.getElementById('app'));
    return { phase: a.phase(), mode: U.mode(), frame: U.vis('.xcFrame'), buttons: U.buttons(), pauseHidden: U.btn('pause').hidden, foTop: parseFloat(app.getPropertyValue('--fo-top')), foSide: parseFloat(app.getPropertyValue('--fo-side')), vw: innerWidth, hits: ['eye', 'replay', 'rsvp', 'share'].map((id) => U.hitsSelf(id)) };
  });
  const by = Object.fromEntries(fin.buttons.map((b) => [b.id, b]));
  ok('finale: frame returns; Eye / Replay (larger) / RSVP active in the lower-middle row; Sound and Share top right; Pause gone', fin.phase === 'ending' && fin.mode === 'finale' && fin.frame && fin.pauseHidden && by.eye && !by.eye.disabled && by.replay && !by.replay.disabled && by.rsvp && !by.rsvp.disabled && by.replay.w > by.eye.w * 1.2 && by.sound && by.share && !by.pause && fin.hits.every(Boolean), fin);
  ok('finale: Sound and Share sit inside the frame opening, clear of the ornament', by.share.y >= fin.foTop && by.share.r <= fin.vw - fin.foSide && by.sound.y >= fin.foTop, { share: by.share, foTop: fin.foTop, foSide: fin.foSide });
  await p.screenshot({ path: `${OUT}/03-finale.png` });
  const fixed = await p.evaluate(() => { const a = window.__ca, U = window.__u, r0 = U.rect(U.btn('replay')), c0 = U.cam(); a.step(6); const r1 = U.rect(U.btn('replay')), c1 = U.cam(); return { moved: Math.abs(r1.x - r0.x) + Math.abs(r1.y - r0.y), yawChange: Math.abs(c1[4] - c0[4]) }; });
  ok('finale: the frame and controls stay fixed while the view keeps its peaceful cycle', fixed.moved === 0 && fixed.yawChange > 0.01, fixed);
  // Eye: reopen directly at the top, no gift action replay; closing returns to the finale without re-settling
  const eye = await p.evaluate(() => {
    const a = window.__ca, U = window.__u, out = {}, closeT0 = a.action.closeT, settledEye = U.cam()[1], logLen = a.log.length;
    U.btn('eye').click(); a.step(0.6);
    out.open1 = { phase: a.phase(), open: a.invitation.open, scroll: a.invitation.scroll, mode: U.mode(), frameGone: U.gone('.xcFrame'), rowGone: U.gone('.xcRow'), topGone: U.gone('.xcTopR'), t: a.t(), duration: a.action.duration };
    a.invitation.root.dispatchEvent(new WheelEvent('wheel', { deltaY: 600, bubbles: true, cancelable: true })); a.step(1.5); out.scrolled = a.invitation.scroll;
    a.closeInvitation(); a.step(0.8);
    out.back = { phase: a.phase(), mode: U.mode(), frame: U.vis('.xcFrame'), closeT: a.action.closeT, closeT0, eyeY: U.cam()[1], settledEye, phases: a.log.slice(logLen).map((l) => l.phase), focus: document.activeElement?.dataset?.control };
    U.btn('eye').click(); a.step(0.6); out.open2 = { phase: a.phase(), scroll: a.invitation.scroll };
    a.closeInvitation(); a.step(0.8); out.final = a.phase();
    return out;
  });
  ok('Eye: reopens the invitation directly at its top (no gift action), hiding the frame and finale controls', eye.open1.phase === 'reading' && eye.open1.open && eye.open1.scroll === 0 && eye.open1.mode === 'reading' && eye.open1.frameGone && eye.open1.rowGone && eye.open1.topGone && eye.open1.t === eye.open1.duration && !eye.back.phases.includes('action'), eye.open1);
  ok('Eye: closing returns to the finale where its cycle was, without re-settling; reopening starts at the top again', eye.back.phase === 'ending' && eye.back.mode === 'finale' && eye.back.frame && eye.back.closeT >= eye.back.closeT0 && Math.abs(eye.back.eyeY - eye.back.settledEye) < 0.01 && eye.back.focus === 'eye' && eye.scrolled > 0 && eye.open2.scroll === 0 && eye.final === 'ending', { ...eye.back, scrolled: eye.scrolled, open2: eye.open2 });
  // RSVP: no configured destination -> the labelled development sample; Escape returns to the finale
  await p.click('[data-control="rsvp"]');
  const rs = await p.evaluate(() => { const d = document.querySelector('.xcRsvp'); return { open: window.__ca.rsvpDialog.open, label: d.textContent, modal: d.querySelector('[role="dialog"]').getAttribute('aria-modal'), blocked: document.querySelector('.xcUi').inert, focusIn: d.contains(document.activeElement) }; });
  await p.click('.xcRsvpChoices button'); const choice = await p.evaluate(() => document.querySelector('.xcRsvpStatus').textContent);
  await p.screenshot({ path: `${OUT}/04-rsvp-sample.png` });
  await p.keyboard.press('Escape');
  const rs2 = await p.evaluate(() => ({ open: window.__ca.rsvpDialog.open, phase: window.__ca.phase(), blocked: document.querySelector('.xcUi').inert, focus: document.activeElement?.dataset?.control }));
  ok('RSVP: no destination configured -> clearly labelled development sample (nothing sent or saved); modal; Escape returns to the finale', rs.open && /development sample/i.test(rs.label) && /nothing is sent or saved/i.test(rs.label) && rs.modal === 'true' && rs.blocked && rs.focusIn && /not sent/i.test(choice) && !rs2.open && rs2.phase === 'ending' && !rs2.blocked && rs2.focus === 'rsvp', { rs: { ...rs, label: rs.label.slice(0, 80) }, choice, rs2 });
  // Replay: repeated taps start one run; complete reset; interaction controls restored
  const rp = await p.evaluate(() => {
    const a = window.__ca, U = window.__u, n0 = a.log.filter((l) => l.phase === 'explore').length;
    U.btn('replay').click(); U.btn('replay').click(); a.step(0.1); U.btn('replay').click(); a.step(0.6);
    return { phase: a.phase(), explores: a.log.filter((l) => l.phase === 'explore').length - n0, armed: a.trigger.armed, scroll: a.invitation.scroll, hands: a.hands.group.visible, closeT: a.action.closeT, t: a.t(), mode: U.mode(), frameGone: U.gone('.xcFrame'), rowGone: U.gone('.xcRow'), top: U.buttons().map((b) => b.id), walker: a.walker.enabled };
  });
  ok('Replay (three taps): one fresh run without a reload; trigger, scroll, hands, clocks reset; frame and row gone; interaction controls back', rp.phase === 'explore' && rp.explores === 1 && rp.armed && rp.scroll === 0 && !rp.hands && rp.closeT === null && rp.t === 0 && rp.mode === 'interaction' && rp.frameGone && rp.rowGone && rp.top.join() === 'pause,sound,share,nav' && !rp.walker, rp);
  await p.close();
}

// ------------------------------------------------------------------ 6. responsive layouts and desktop
for (const [w, h, name, query] of [[384, 832, '384x832', '?frame=fill'], [360, 740, '360x740-narrow', '?frame=fill'], [412, 915, '412x915-tall', '?frame=fill'], [1440, 900, '1440x900-desktop', '']]) {
  const p = await open({ w, h, query });
  const shot = async (tag) => {
    const m = await p.evaluate(() => {
      const U = window.__u, el = document.getElementById('app'), app = el.getBoundingClientRect(), cs = getComputedStyle(el);
      const fo = { top: parseFloat(cs.getPropertyValue('--fo-top')), side: parseFloat(cs.getPropertyValue('--fo-side')), bottom: parseFloat(cs.getPropertyValue('--fo-bottom')) };
      const s = app.width / el.offsetWidth; // desktop: the phone stage is scaled as a whole
      const B = U.buttons().map((b) => ({ id: b.id, x: (b.x - app.x) / s, y: (b.y - app.y) / s, r: (b.r - app.x) / s, b: (b.b - app.y) / s, w: b.w / s, h: b.h / s }));
      const W = app.width / s, H = app.height / s, inside = B.every((b) => b.x >= 0 && b.y >= 0 && b.r <= W && b.b <= H);
      let overlap = false; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], c = B[j]; if (a.x < c.r && c.x < a.r && a.y < c.b && c.y < a.b) overlap = true; }
      const frameOn = U.vis('.xcFrame'), inOpening = !frameOn || B.every((b) => b.x >= fo.side && b.r <= W - fo.side && b.y >= fo.top && b.b <= H - fo.bottom);
      return { W: Math.round(W), H: Math.round(H), n: B.length, inside, overlap, inOpening, min: Math.min(...B.map((b) => Math.min(b.w, b.h))), framed: document.body.classList.contains('framed') };
    });
    await p.screenshot({ path: `${OUT}/layout-${name}-${tag}.png` });
    return m;
  };
  const a = await shot('opening');
  await p.evaluate(() => { window.__ca.begin(); window.__ca.step(1); });
  const b = await shot('interaction');
  await finale(p);
  const c = await shot('finale');
  ok(`layout ${name}: all controls on screen, no overlaps, >= 44 px, inside the frame opening whenever the frame shows`, [a, b, c].every((m) => m.inside && !m.overlap && m.inOpening && m.min >= 44) && a.n === 3 && b.n === 4 && c.n === 5, { a, b, c });
  await p.close();
}

// ------------------------------------------------------------------ 7. resize, reduced motion
{
  const p = await open();
  await finale(p);
  await p.setViewportSize({ width: 832, height: 384 }); await p.waitForTimeout(150);
  const ls = await p.evaluate(() => { window.__ca.step(0.1); const cs = getComputedStyle(document.getElementById('app')); return { fu: parseFloat(cs.getPropertyValue('--fu')), buttons: window.__u.buttons().length, frame: window.__u.vis('.xcFrame') }; });
  await p.setViewportSize({ width: 384, height: 832 }); await p.waitForTimeout(150);
  const pt = await p.evaluate(() => { window.__ca.step(0.1); return parseFloat(getComputedStyle(document.getElementById('app')).getPropertyValue('--fu')); });
  ok('resize during the finale: the frame rescales from the narrower dimension and the controls stay', Math.abs(ls.fu - 384 / 1778) < 1e-4 && Math.abs(pt - 384 / 885) < 1e-4 && ls.buttons === 5 && ls.frame, { ls, pt });
  await p.close();
  const q = await open({ query: '?frame=fill&motion=reduce' });
  const rm = await q.evaluate(() => { const a = window.__ca, U = window.__u; a.begin(); a.step(0.2); return { frameGone: U.gone('.xcFrame'), rowGone: U.gone('.xcRow'), top: U.vis('.xcTopR') }; });
  ok('reduced motion: the interface uses brief fades (frame, row and top controls settled within 0.2 s)', rm.frameGone && rm.rowGone && rm.top, rm);
  await q.close();
}

ok('no page errors', results.errors.length === 0, results.errors.slice(0, 5));
writeFileSync(`${OUT}/results-ui.json`, JSON.stringify(results, null, 2) + '\n');
const failed = Object.entries(results.checks).filter(([, v]) => !v.pass).map(([k]) => k);
console.log(failed.length ? `FAILED: ${failed.join(' | ')}` : 'ALL PASS');
await browser.close();
