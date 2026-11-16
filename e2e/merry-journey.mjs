// Merry Christmas template: the complete journey checked in headless Chromium on emulated phone screens.
// Time is stepped deterministically (software WebGL renders a frame in ~1 s, so real-time playback is not
// practical); the page renders at each checkpoint. Run: node e2e/merry-journey.mjs (dev server running).
//   BASE (default http://127.0.0.1:5173)   OUT (docs/reviews/merry-christmas/journey)
// Writes results-checks.json { date, browser, base, args, checks: [{ name, pass, detail }], errors }.
// These are automated functional checks; they say nothing about artistic quality or phone performance.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const BASE = process.env.BASE || 'http://127.0.0.1:5173';
const OUT = process.env.OUT || 'docs/reviews/merry-christmas/journey';
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'];
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), args: ARGS });
const checks = [];
const check = (name, pass, detail = '') => { checks.push({ name, pass: !!pass, detail }); console.log(pass ? 'PASS' : 'FAIL', name, detail); };
const errors = [];
const REACH = 0.92 * (0.178 + 0.17); // the placeholder arm's comfortable reach (0.92 of full extension)

async function open(viewport, dpr, query = '') {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: dpr, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text()); });
  await page.goto(`${BASE}/merry-christmas.html?panel=0${query}`);
  await page.waitForFunction(() => window.__page?.exp && window.__page.exp.ms.pipeline.last.calls > 0, null, { timeout: 180000 });
  await page.evaluate(() => {
    const p = window.__page;
    p.pause.set('inspect', true); // stop the page's own clock; time is stepped below
    window.__step = (s) => { const n = Math.round(s / 0.05); for (let i = 0; i < n; i++) { p.wall += 0.05; p.exp.advance(0.05); p.reader?.step(0.05); } p.frame(); return p.exp.timeline.beat; };
    window.__until = (beat, max = 200) => { for (let i = 0; i < max * 20 && p.exp.timeline.beat !== beat; i++) { p.wall += 0.05; p.exp.advance(0.05); p.reader?.step(0.05); } p.frame(); return p.exp.timeline.beat; };
    window.__reach = () => { const e = p.exp, out = {}; for (const s of ['R', 'L']) { const t = e.lastTargets[s]; if (t && e.handsVisible[s]) out[s] = +t.wrist.distanceTo(t.shoulder).toFixed(3); } return out; };
  });
  return { ctx, page };
}
const shot = (page, name) => page.screenshot({ path: join(OUT, `${name}.jpg`), type: 'jpeg', quality: 80 });
const vis = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e || e.hidden) return false; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.05; }, sel);
const live = (page, on) => page.evaluate((v) => window.__page.pause.set('inspect', !v), on);
const targetPx = (page, W, H) => page.evaluate(([w, h]) => { const t = window.__page.lastInfo.target; return { x: (t.x * 0.5 + 0.5) * w, y: (1 - (t.y * 0.5 + 0.5)) * h }; }, [W, H]);
const overlap = (a, b) => a && b && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const maxReach = (r) => Math.max(0, ...Object.values(r));

// ---------------------------------------------------------------------------------------------- main run
{
  const W = 384, H = 832;
  const { ctx, page } = await open({ width: W, height: H }, 2);
  check('opening: greeting and "Step inside"; controls hidden before the start', await vis(page, '.mcGreeting') && await vis(page, '.mcStartBtn') && await page.evaluate(() => document.querySelector('.mcTop').classList.contains('pre')));
  const sb = await page.locator('.mcStartBtn').boundingBox();
  check('opening: the start button sits low on the screen, at the doormat', sb.y > H * 0.65, `y=${Math.round(sb.y)}`);
  check('opening: door closed, gift on its stool, poker on its stand', await page.evaluate(() => { const s = window.__page.exp.ms.set; return s.gift.root.position.distanceTo(s.giftRest.pos) < 1e-6 && s.poker.position.distanceTo(s.pokerRest.pos) < 1e-6 && Math.abs(s.door.hinge.rotation.y) < 1e-6; }));
  // door geometry, from the porch: knob LEFT of the door's centre, hinge pivot RIGHT, opening carries the knob inward
  const door = await page.evaluate(() => {
    const T = window.__THREE, s = window.__page.exp.ms.set, d = s.door, X = -1.35;
    d.setState(0); s.root.updateMatrixWorld(true);
    const knob0 = d.knobPoint.getWorldPosition(new T.Vector3()), pivot0 = d.hinge.getWorldPosition(new T.Vector3());
    d.setState(0.5); s.root.updateMatrixWorld(true);
    const knob1 = d.knobPoint.getWorldPosition(new T.Vector3()), pivot1 = d.hinge.getWorldPosition(new T.Vector3());
    d.setState(0); s.root.updateMatrixWorld(true);
    return { knobX: knob0.x - X, pivotX: pivot0.x - X, inward: knob0.z - knob1.z, pivotMoved: pivot0.distanceTo(pivot1) };
  });
  check('door: knob on the LEFT and hinges on the RIGHT (seen from the porch); it swings INWARD about the right-hand pivot', door.knobX < -0.3 && door.pivotX > 0.4 && door.inward > 0.3 && door.pivotMoved < 1e-6, JSON.stringify(Object.fromEntries(Object.entries(door).map(([k, v]) => [k, +v.toFixed(3)]))));
  await shot(page, '01-opening');
  await live(page, true);
  for (let i = 0; i < 5; i++) await page.locator('.mcStartBtn').click({ force: true, timeout: 2000 }).catch(() => undefined);
  await page.waitForTimeout(1500); // live: the audio context runs (pausing suspends it)
  check('start: rapid taps start the journey exactly once', await page.evaluate(() => window.__page.exp.timeline.counts.starts === 1));
  check('audio: starts from the start tap (context running, music fading up)', await page.evaluate(() => window.__page.audio.state === 'running' && window.__page.audio.started), await page.evaluate(() => `${window.__page.audio.state} music ${window.__page.audio.musicLevel().toFixed(3)}`));
  await live(page, false);
  await page.evaluate(() => { window.__page.exp.seek('approachDoor', 0); window.__page.wall = window.__page.controlsAt - 2; window.__step(1.0); });
  check('controls: still hidden 1 s after the start tap', await page.evaluate(() => document.querySelector('.mcTop').classList.contains('pre')));
  await page.evaluate(() => window.__step(1.2));
  const pb = await page.locator('.mcPauseBtn').boundingBox(), sbn = await page.locator('.mcTopRight .mcBtn').nth(0).boundingBox(), shb = await page.locator('.mcTopRight .mcBtn').nth(1).boundingBox();
  check('controls: appear 2 s after the start tap; Pause top left, Sound above Share top right', await page.evaluate(() => !document.querySelector('.mcTop').classList.contains('pre')) && pb.x < 60 && pb.y < 80 && sbn.x > W - 90 && shb.x > W - 90 && sbn.y < shb.y, `pause ${Math.round(pb.x)},${Math.round(pb.y)} sound ${Math.round(sbn.x)},${Math.round(sbn.y)} share ${Math.round(shb.x)},${Math.round(shb.y)}`);
  check('controls: pixel icons with accessible names (no visible text)', await page.evaluate(() => [...document.querySelectorAll('.mcTop .mcBtn')].every((b) => b.querySelector('svg') && b.textContent.trim() === '' && (b.getAttribute('aria-label') || '').length > 2)));
  // the knob: approach, grasp, turn
  await page.evaluate(() => window.__until('reachKnob'));
  check('door: the slow approach ends at the knob side of the door', await page.evaluate(() => window.__page.exp.camera.position.z < 2.64 + 0.45));
  await page.evaluate(() => window.__step(0.6));
  check('knob: the hand approaches but is not yet holding (reaching near is not holding)', await page.evaluate(() => window.__page.exp.handsVisible.R && !window.__page.exp.diag.knobHeld));
  await page.evaluate(() => window.__step(0.9));
  const kn = await page.evaluate(() => ({ held: window.__page.exp.diag.knobHeld, dist: window.__page.exp.diag.knobDist, turn: window.__page.exp.ms.set.door.knobPoint.parent.rotation.z, reach: window.__reach() }));
  check('knob: the fingers close round it and the wrist turns it (palm on the knob, knob rotated)', kn.held && kn.dist < 0.03 && Math.abs(kn.turn) > 0.3, JSON.stringify(kn));
  check('knob: within a natural reach (no over-extension)', maxReach(kn.reach) <= REACH, JSON.stringify(kn.reach));
  await shot(page, '02-knob');
  await page.evaluate(() => window.__until('openDoor'));
  const guide = [];
  for (const t of [0.3, 0.3, 0.25]) { await page.evaluate((s) => window.__step(s), t); guide.push(await page.evaluate(() => ({ held: window.__page.exp.diag.knobHeld, dist: +window.__page.exp.diag.knobDist.toFixed(3), angle: +(-window.__page.exp.ms.set.door.hinge.rotation.y).toFixed(3), reach: Math.max(0, ...Object.values(window.__reach())) }))); }
  check('door: the grip stays connected while the hand guides the door inward', guide.every((g) => g.held && g.dist < 0.03 && g.reach <= REACH) && guide[2].angle > guide[0].angle, JSON.stringify(guide));
  await shot(page, '03-door-guided');
  await page.evaluate(() => window.__step(1.2));
  check('door: the hand releases and withdraws; the door carries on opening', await page.evaluate(() => !window.__page.exp.diag.knobHeld && !window.__page.exp.handsVisible.R && -window.__page.exp.ms.set.door.hinge.rotation.y > 0.4));
  const crossing = await page.evaluate(() => { const p = window.__page; for (let i = 0; i < 400 && p.exp.camera.position.z > 2.5; i++) { p.exp.advance(0.05); p.frame(); } return { angle: -p.exp.ms.set.door.hinge.rotation.y, beat: p.exp.timeline.beat, x: p.exp.camera.position.x }; });
  check('door: open past 80 degrees when the camera passes the threshold (through the opening)', crossing.angle > (80 * Math.PI) / 180 && crossing.beat === 'walk' && Math.abs(crossing.x + 1.35) < 0.26, JSON.stringify(crossing));
  // the continuous walk
  const walk = await page.evaluate(() => { const p = window.__page, ys = []; let last = p.exp.camera.position.clone(), stops = 0, moved = 0; while (p.exp.timeline.beat === 'walk') { p.exp.advance(0.1); p.exp.pose(); const c = p.exp.camera.position; const d = c.distanceTo(last); if (p.exp.timeline.t > 2.2 && p.exp.timeline.beat === 'walk' && d < 0.005) stops++; moved += d; last = c.clone(); if (p.exp.timeline.t > 3 && p.exp.timeline.t < 14) ys.push(c.y); } p.frame(); return { stops, moved: +moved.toFixed(2), bob: +(Math.max(...ys) - Math.min(...ys)).toFixed(4) }; });
  check('walk: the camera keeps moving from the doorway to the fire (no sightseeing stops)', walk.stops === 0 && walk.moved > 4, JSON.stringify(walk));
  check('walk: a gentle vertical walking motion (under 1.5 cm, mid-walk)', walk.bob > 0.003 && walk.bob < 0.015, JSON.stringify(walk));
  await page.evaluate(() => window.__until('watch'));
  check('sit: seated eye height at the fireside cushion, facing the fire', await page.evaluate(() => { const c = window.__page.exp.camera, d = new window.__THREE.Vector3(); c.getWorldDirection(d); return c.position.y < 1.0 && c.position.y > 0.8 && d.z < -0.6; }), await page.evaluate(() => `eye ${window.__page.exp.camera.position.y.toFixed(3)} m`));
  check('audio: door and footstep effects during the entrance and walk', await page.evaluate(() => { const p = window.__page.audio.requested; return p.includes('door') && p.filter((x) => x === 'step').length >= 8; }), await page.evaluate(() => `${window.__page.audio.requested.filter((x) => x === 'step').length} steps`));
  await shot(page, '04-seated');
  // poker: grip, contact, log, embers, withdrawal
  await page.evaluate(() => window.__until('pokerReach'));
  await page.evaluate(() => window.__step(1.5));
  check('poker: the fingers close round the handle and it moves with the hand', await page.evaluate(() => window.__page.exp.diag.pokerHeld && window.__page.exp.handsVisible.R), await page.evaluate(() => JSON.stringify(window.__reach())));
  check('poker: within a natural seated reach', maxReach(await page.evaluate(() => window.__reach())) <= REACH);
  await page.evaluate(() => window.__until('poke'));
  await page.evaluate(() => window.__step(0.6));
  check('poker: no log movement before the tip touches it', await page.evaluate(() => window.__page.exp.diag.logShift === 0 && window.__page.exp.diag.tipDepth === 0));
  let contact = null;
  for (let i = 0; i < 30 && !contact; i++) { await page.evaluate(() => window.__step(0.05)); const d = await page.evaluate(() => ({ depth: window.__page.exp.diag.tipDepth, shift: window.__page.exp.diag.logShift, stir: window.__page.exp.ms.set.fire.stir })); if (d.depth > 0) contact = d; }
  check('poker: the tip meets the log; the log moves because of the contact; a restrained ember response', !!contact && contact.shift > 0 && contact.shift <= 0.02 && contact.stir > 0.05 && contact.stir < 0.7, JSON.stringify(contact));
  await shot(page, '05-poke');
  await page.evaluate(() => window.__until('pokerLower'));
  const shift = await page.evaluate(() => window.__page.exp.diag.logShift);
  check('poker: the log stays where it was pushed', shift > 0.01, `shift ${shift.toFixed(4)} m`);
  await page.evaluate(() => window.__until('twinkle'));
  check('poker: lowered out of view, not returned to its stand (off screen beside the cushion)', await page.evaluate(() => { const s = window.__page.exp.ms.set; return s.poker.position.distanceTo(s.pokerRest.pos) > 0.3 && s.poker.position.y < 0.1 && !window.__page.exp.handsVisible.R; }));
  await page.evaluate(() => window.__step(1.0));
  check('gift: twinkles only now, on its stool within the seated reach', await page.evaluate(() => window.__page.exp.ms.set.gift.root.getObjectByName('giftTwinkle').visible));
  await page.evaluate(() => window.__until('awaitPickup'));
  check('pickup: waits at the gift with a "Tap the gift" prompt; still seated', await vis(page, '.mcPrompt') && (await page.locator('.mcPrompt').textContent()).includes('gift') && await page.evaluate(() => window.__page.exp.camera.position.y < 1.0));
  await shot(page, '06-await-pickup');
  await live(page, true); await page.touchscreen.tap(30, H - 40); await live(page, false);
  check('pickup: a tap far from the gift is ignored', await page.evaluate(() => window.__page.exp.timeline.beat === 'awaitPickup'));
  const g = await targetPx(page, W, H);
  await live(page, true); for (let i = 0; i < 8; i++) await page.touchscreen.tap(g.x, g.y); await live(page, false);
  check('pickup: eight taps on the gift start one pickup and do not skip ahead', await page.evaluate(() => ['lean', 'grip'].includes(window.__page.exp.timeline.beat) && window.__page.exp.timeline.counts.reveals === 0));
  const seated = await page.evaluate(() => { const p = window.__page; let maxY = 0, closed = true, reach = 0; while (p.exp.timeline.beat !== 'untie') { p.exp.advance(0.1); if (p.exp.timeline.beat === 'untie') break; p.exp.pose(); maxY = Math.max(maxY, p.exp.camera.position.y); closed &&= p.exp.diag.giftClosed && p.exp.ms.set.gift.ribbon === 0; reach = Math.max(reach, ...Object.values(window.__reach())); } p.frame(); return { maxY: +maxY.toFixed(3), closed, reach: +reach.toFixed(3) }; });
  check('pickup: the guest stays seated, the box stays CLOSED through the grip and lift, within reach', seated.maxY < 0.96 && seated.closed && seated.reach <= REACH, JSON.stringify(seated));
  check('lift: both hands support the closed box in front of the viewer', await page.evaluate(() => { const e = window.__page.exp, p = e.ms.set.gift.root.getWorldPosition(new window.__THREE.Vector3()), c = e.camera.position; return e.handsVisible.R && e.handsVisible.L && p.y < c.y - 0.2 && p.distanceTo(c) < 0.75; }));
  await shot(page, '07-hold');
  await page.evaluate(() => window.__step(1.2));
  check('ribbon: the right hand draws the flexible ribbon off while the left palm supports the box', await page.evaluate(() => { const e = window.__page.exp; return e.handsVisible.R && e.handsVisible.L && e.ms.set.gift.ribbon > 0.3 && e.diag.ribbonOnLid < 1; }));
  await shot(page, '08-ribbon');
  await page.evaluate(() => window.__until('openLid'));
  check('ribbon: cleared from the lid and gone before the lid opens', await page.evaluate(() => { const e = window.__page.exp; return e.diag.ribbonOnLid === 0 && !e.ms.set.gift.root.getObjectByName('giftRibbon').visible && e.ms.set.gift.lidOpen === 0; }));
  await page.evaluate(() => window.__step(0.8));
  check('lid: the right hand opens it while the left hand keeps supporting the box', await page.evaluate(() => { const e = window.__page.exp, l = e.lastTargets.L, gp = e.ms.set.gift.root.getWorldPosition(new window.__THREE.Vector3()); return e.ms.set.gift.lidOpen > 0.3 && e.handsVisible.L && l.wrist.distanceTo(gp) < 0.2; }));
  await shot(page, '09-lid');
  await page.evaluate(() => window.__until('awaitEnvelope'));
  check('box: open, envelope visible inside, "Tap the envelope" prompt', await page.evaluate(() => { const s = window.__page.exp.ms.set; return s.gift.lidOpen >= 1 && s.gift.inside.visible; }) && (await page.locator('.mcPrompt').textContent()).includes('envelope'));
  check('audio: ribbon, lid and confetti effects', await page.evaluate(() => ['ribbon', 'lid', 'confetti'].every((x) => window.__page.audio.requested.includes(x))));
  const e2 = await targetPx(page, W, H);
  await live(page, true); for (let i = 0; i < 6; i++) await page.touchscreen.tap(e2.x, e2.y); await live(page, false);
  check('envelope: taps launch the flight exactly once', await page.evaluate(() => window.__page.exp.timeline.counts.reveals === 1));
  await page.evaluate(() => window.__step(1.5));
  check('flight: hands hidden and the box out of the frame once the envelope escapes', await page.evaluate(() => { const e = window.__page.exp, p = e.ms.set.gift.root.getWorldPosition(new window.__THREE.Vector3()).project(e.camera); return !e.handsVisible.R && !e.handsVisible.L && (Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || p.z > 1); }));
  await shot(page, '10-flight');
  await page.evaluate(() => window.__until('extract'));
  const settled = await page.evaluate(() => { const e = window.__page.exp, env = e.reveal.envelope.root, c = env.getWorldPosition(new window.__THREE.Vector3()).project(e.camera), q = env.getWorldQuaternion(new window.__THREE.Quaternion()), up = new window.__THREE.Vector3(0, 1, 0).applyQuaternion(q), camUp = new window.__THREE.Vector3(0, 1, 0).applyQuaternion(e.camera.quaternion); return { inFrame: Math.abs(c.x) < 0.6 && Math.abs(c.y) < 0.6, tilt: +(Math.acos(Math.min(1, up.dot(camUp))) * 57.3).toFixed(1) }; });
  check('flight: the envelope settles in view at a slight diagonal', settled.inFrame && settled.tilt > 4 && settled.tilt < 20, JSON.stringify(settled));
  await page.evaluate(() => window.__step(1.6));
  check('extract: a separate folded letter has slid out of the open envelope', await page.evaluate(() => { const d = window.__page.exp.reveal.diag; return d.letterShown && d.separation > 0.06 && window.__page.exp.reveal.letter.root.parent !== window.__page.exp.reveal.envelope.root; }), await page.evaluate(() => JSON.stringify(window.__page.exp.reveal.diag)));
  await shot(page, '11-extract');
  await page.evaluate(() => window.__until('unfold'));
  check('extract: the envelope has gone below the frame', await page.evaluate(() => !window.__page.exp.reveal.diag.envelopeShown));
  await page.evaluate(() => window.__step(0.9));
  check('unfold: the letter unfolds', await page.evaluate(() => window.__page.exp.reveal.diag.fold > 0.9));
  await shot(page, '12-unfold');
  await page.evaluate(() => window.__step(0.75));
  check('unfold: the letter leaves through the top of the frame', await page.evaluate(() => window.__page.exp.reveal.diag.letterNdcY > 1.1), await page.evaluate(() => `ndc y ${window.__page.exp.reveal.diag.letterNdcY.toFixed(2)}`));
  await page.evaluate(() => window.__until('arrive'));
  const arr = await page.evaluate(() => ({ letter3d: window.__page.exp.reveal.letter.root.visible, op: getComputedStyle(document.querySelector('.mcScroll')).opacity, enter: getComputedStyle(document.querySelector('.mcLetter')).getPropertyValue('--mc-enter'), bg: getComputedStyle(document.querySelector('.mcPaper')).backgroundColor }));
  check('arrive: only one letter on screen; the reading letter enters from the top, fully opaque (no dissolve, no ghosting)', !arr.letter3d && Number(arr.op) === 1 && /rgb\(251, 243, 224\)/.test(arr.bg), JSON.stringify(arr));
  await page.evaluate(() => window.__step(0.4));
  await shot(page, '13-arrive');
  await page.evaluate(() => window.__until('reading'));
  await page.evaluate(() => window.__step(0.3));
  const paper = await page.locator('.mcPaper').boundingBox();
  check('reading: the letter is about 85-90 % of the screen width with space above', paper.width / W > 0.82 && paper.width / W < 0.92 && paper.y > 40, `${((paper.width / W) * 100).toFixed(1)} % wide, top ${Math.round(paper.y)} px`);
  const x = await page.locator('.mcLetter .mcX').boundingBox();
  check('reading: the X sits at the top right of the invitation, not the screen', x.x + x.width <= paper.x + paper.width + 14 && x.x > paper.x + paper.width * 0.7 && x.y < paper.y + 40, `X ${Math.round(x.x)},${Math.round(x.y)}`);
  const snd = await page.locator('.mcTopRight .mcBtn').nth(0).boundingBox(), shr = await page.locator('.mcTopRight .mcBtn').nth(1).boundingBox();
  check('reading: the X never overlaps Sound or Share', !overlap(x, snd) && !overlap(x, shr), `X ${JSON.stringify(x)}`);
  check('reading: the room is dimmed behind; the scene is inert; Pause hidden; "V" hint shown', await page.evaluate(() => Number(getComputedStyle(document.querySelector('.mcDim')).opacity) > 0.4 && document.querySelector('#stage').inert === true && getComputedStyle(document.querySelector('.mcPauseBtn')).visibility === 'hidden') && await vis(page, '.mcMore'));
  await shot(page, '14-reading');
  const scrolled = await page.evaluate(async () => { const s = document.querySelector('.mcScroll'); s.scrollTop = 420; await new Promise((r) => setTimeout(r, 100)); return s.scrollTop; });
  check('reading: the whole letter scrolls; scrolling does not re-trigger the journey', scrolled > 300 && await page.evaluate(() => window.__page.exp.timeline.beat === 'reading' && window.__page.exp.timeline.counts.reveals === 1), `scrollTop ${scrolled}`);
  await page.evaluate(() => { const s = document.querySelector('.mcScroll'); s.scrollTop = s.scrollHeight; });
  await page.evaluate(() => window.__step(0.05));
  check('reading: the "V" hint disappears at the end of the letter', await page.evaluate(() => document.querySelector('.mcMore').classList.contains('gone')));
  await page.evaluate(async () => { const s = document.querySelector('.mcScroll'); s.scrollTop = 520; await new Promise((r) => setTimeout(r, 60)); });
  await live(page, true); for (let i = 0; i < 5; i++) await page.locator('.mcLetter .mcX').click({ force: true, timeout: 1500 }).catch(() => undefined); await live(page, false);
  check('close: X lowers the letter; rapid clicks close once', await page.evaluate(() => window.__page.exp.timeline.counts.closes === 1 && window.__page.exp.timeline.beat === 'lower'));
  await page.evaluate(() => window.__until('ending'));
  await page.evaluate(() => window.__step(1.0));
  check('ending: still seated facing the flames (no stand-up); letter and hands gone', await page.evaluate(() => window.__page.exp.camera.position.y < 1.0 && !window.__page.exp.handsVisible.R && document.querySelector('.mcLetter').hidden));
  await page.evaluate(() => document.querySelector('.mcEnd').getAnimations().forEach((a) => a.finish())); // its entrance animation runs in real time
  const btns = await page.evaluate(() => [...document.querySelectorAll('.mcEnd .mcBtn')].map((b) => { const r = b.getBoundingClientRect(); return { x: r.x, w: r.width, h: r.height, label: b.getAttribute('aria-label'), text: b.textContent.trim(), icon: !!b.querySelector('svg') }; }));
  check('ending: three icon-only buttons (left Replay, larger centre Eye, right attendance) with distinct accessible names', btns.length === 3 && btns.every((b) => b.icon && b.text === '' && b.w >= 48 && b.h >= 48) && btns[1].w > btns[0].w * 1.2 && btns[1].w > btns[2].w * 1.2 && btns[0].x < btns[1].x && btns[1].x < btns[2].x && new Set(btns.map((b) => b.label)).size === 3 && /replay/i.test(btns[0].label) && /read/i.test(btns[1].label) && /attendance/i.test(btns[2].label), JSON.stringify(btns.map((b) => [Math.round(b.w), b.label])));
  const eb = await page.locator('.mcEnd').boundingBox();
  check('ending: controls in the bottom third; Sound and Share top right; Pause absent', eb.y > H * 0.6 && await page.evaluate(() => getComputedStyle(document.querySelector('.mcPauseBtn')).visibility === 'hidden') && await vis(page, '.mcTopRight'), `end bar y ${Math.round(eb.y)}`);
  check('ending: the fire is the subject (the firebox is in the frame)', await page.evaluate(() => { const e = window.__page.exp, p = e.ms.set.fire.group.getWorldPosition(new window.__THREE.Vector3()).project(e.camera); return Math.abs(p.x) < 0.5 && p.y > -0.8 && p.y < 0.3; }));
  await page.evaluate(() => window.__step(8));
  check('ending: stays alive with occasional right-hand fire tending', await page.evaluate(() => window.__page.exp.handsVisible.R));
  await shot(page, '15-ending');
  // Eye
  await page.locator('.mcEndSide').first().focus(); await page.keyboard.press('Tab'); // keyboard focus (focus-visible)
  check('keyboard: the centre Eye button takes a visible focus ring', await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle !== 'none' && document.activeElement.classList.contains('mcEndMain')));
  await live(page, true); await page.evaluate(() => document.querySelector('.mcEndMain').click()); await live(page, false);
  await page.evaluate(() => window.__step(1.0)); await page.waitForTimeout(250);
  const eyeScroll = await page.evaluate(() => document.querySelector('.mcScroll').scrollTop);
  check('Eye: reopens the invitation for reading at the previous scroll position (no repeated flight)', Math.abs(eyeScroll - 520) < 30 && await vis(page, '.mcPaper') && await page.evaluate(() => window.__page.exp.timeline.counts.reveals === 1 && window.__page.exp.timeline.beat === 'ending'), `scrollTop ${eyeScroll}`);
  await page.evaluate(() => window.__step(0.3));
  const x2a = await page.locator('.mcLetter .mcX').boundingBox(); await page.evaluate(() => window.__step(0.3)); const x2b = await page.locator('.mcLetter .mcX').boundingBox();
  check('Eye: no jitter once reopened', Math.abs(x2a.y - x2b.y) < 0.5, `${x2a.y} -> ${x2b.y}`);
  await live(page, true); await page.locator('.mcLetter .mcX').click({ force: true }); await live(page, false);
  await page.evaluate(() => window.__step(1.2));
  check('Eye: closing lowers it again; the ending continues', await page.evaluate(() => document.querySelector('.mcLetter').hidden && window.__page.exp.timeline.beat === 'ending'));
  // attendance demonstration (distinct from reading; nothing is sent)
  const requests = [];
  page.on('request', (r) => requests.push(r.url()));
  await live(page, true); await page.evaluate(() => document.querySelectorAll('.mcEnd .mcBtn')[2].click()); await live(page, false);
  await page.evaluate(() => window.__step(0.2));
  check('attendance: opens its own demonstration panel, not the invitation', await vis(page, '.mcRsvp') && await page.evaluate(() => document.querySelector('.mcLetter').hidden) && (await page.locator('.mcRsvp').textContent()).includes('Demonstration'));
  await shot(page, '16-attendance');
  await page.locator('.mcRsvpYes').click();
  const conf = await page.locator('.mcRsvpConfirm').textContent();
  check('attendance: "Attending" shows a clear local confirmation that says nothing was sent', conf.includes('You chose: Attending') && /nothing has been sent/i.test(conf) && await page.evaluate(() => document.querySelector('.mcRsvpYes').getAttribute('aria-pressed') === 'true'), conf);
  await shot(page, '17-attendance-chosen');
  await page.locator('.mcRsvpChange').click();
  await page.locator('.mcRsvpNo').click();
  const conf2 = await page.locator('.mcRsvpConfirm').textContent();
  check('attendance: the choice can be changed ("Not attending")', conf2.includes('Not attending') && await page.evaluate(() => document.querySelector('.mcRsvpYes').getAttribute('aria-pressed') === 'false'));
  const panelText = (await page.locator('.mcRsvp').textContent()).toLowerCase();
  check('attendance: never claims a response was sent or a host notified', !panelText.includes('response sent') && !panelText.includes('host notified') && !panelText.includes('has been sent to') && panelText.includes('not sent'), panelText.slice(0, 160));
  await page.locator('.mcRsvp .mcX').click();
  await page.evaluate(() => { window.__step(0.05); document.querySelector('.mcEnd').getAnimations().forEach((a) => a.finish()); });
  check('attendance: closes; the ending controls return', !(await vis(page, '.mcRsvp')) && await vis(page, '.mcEnd'));
  check('attendance: no network request was made by the demonstration', requests.length === 0, requests.slice(0, 3).join(' '));
  // keyboard Escape on the letter
  await live(page, true); await page.evaluate(() => document.querySelector('.mcEndMain').click()); await live(page, false);
  await page.evaluate(() => window.__step(1.0)); await page.waitForTimeout(300); // the letter takes focus (50 ms timer)
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.__step(1.2));
  check('keyboard: Escape closes the letter', await page.evaluate(() => document.querySelector('.mcLetter').hidden));
  // replay resets the new state
  await live(page, true); await page.evaluate(() => document.querySelector('.mcEnd .mcBtn').click()); await live(page, false);
  await page.evaluate(() => window.__step(0.1));
  check('replay: restarts from the porch; log, ribbon, letter, envelope and attendance choice reset', await page.evaluate(() => { const p = window.__page, e = p.exp, s = e.ms.set; return e.timeline.beat === 'approachDoor' && e.diag.logShift === 0 && s.gift.ribbon === 0 && s.gift.root.getObjectByName('giftRibbon').visible && e.reveal.envelope.root.parent === s.gift.inside && e.reveal.letter.root.parent === e.reveal.envelope.root && p.rsvp.store.choice === null && s.gift.root.position.distanceTo(s.giftRest.pos) < 1e-6; }));
  // pause and hidden tab during the new animations (ribbon and unfold), then real-time pause/resume
  await page.evaluate(() => { window.__page.exp.seek('untie', 1.0); window.__page.pause.set('inspect', false); });
  await page.locator('.mcPauseBtn').click({ force: true });
  await page.waitForTimeout(400); // let the paused frame settle (the seek is posed on the next frame)
  const r0 = await page.evaluate(() => ({ t: window.__page.exp.timeline.t, pos: Array.from(window.__page.exp.ms.set.gift.root.getObjectByName('giftRibbon').geometry.attributes.position.array.slice(0, 12)) }));
  await page.waitForTimeout(1500);
  const r1 = await page.evaluate(() => ({ t: window.__page.exp.timeline.t, pos: Array.from(window.__page.exp.ms.set.gift.root.getObjectByName('giftRibbon').geometry.attributes.position.array.slice(0, 12)), overlay: !document.querySelector('.mcPaused').hidden }));
  check('pause: freezes the ribbon mid-removal (time and geometry), with the Paused overlay', r0.t === r1.t && r0.pos.every((v, i) => v === r1.pos[i]) && r1.overlay, `t ${r0.t} -> ${r1.t}`);
  await page.locator('.mcPlay').click();
  await page.waitForTimeout(2500);
  check('resume: Play continues the journey', await page.evaluate((b) => window.__page.exp.timeline.t > b + 0.02 || window.__page.exp.timeline.beat !== 'untie', r1.t) && await page.evaluate(() => document.querySelector('.mcPaused').hidden));
  await page.evaluate(() => { window.__page.exp.seek('unfold', 0.2); });
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  const th = await page.evaluate(() => window.__page.exp.timeline.t);
  await page.waitForTimeout(1500);
  check('hidden tab: the unfold pauses while the tab is hidden', await page.evaluate((t) => Math.abs(window.__page.exp.timeline.t - t) < 1e-6 && window.__page.pause.has('hidden'), th));
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(1200);
  check('visible again: the journey continues', await page.evaluate((t) => window.__page.exp.timeline.t > t || window.__page.exp.timeline.beat !== 'unfold', th));
  await page.evaluate(() => { window.__page.exp.seek('walk', 2); window.__page.frame(); });
  await page.locator('.mcTopRight .mcBtn').nth(0).click({ force: true });
  check('sound: toggles mute and shows the state', await page.evaluate(() => window.__page.audio.muted && document.querySelectorAll('.mcTopRight .mcBtn')[0].getAttribute('aria-pressed') === 'false'));
  await page.locator('.mcTopRight .mcBtn').nth(0).click({ force: true });
  await page.setViewportSize({ width: 360, height: 740 });
  await page.waitForTimeout(2000);
  check('resize: the scene follows the new viewport', await page.evaluate(() => window.__page.frameMode === 'portrait' || window.__page.exp.ms.pipeline.view.cssW === 360), await page.evaluate(() => `${window.__page.frameMode} ${JSON.stringify(window.__page.exp.ms.pipeline.view)}`));
  await live(page, false);
  const geo0 = await page.evaluate(() => window.__page.exp.ms.pipeline.renderer.info.memory.geometries);
  await page.evaluate(() => { window.__page.exp.replay(); window.__page.frame(); });
  check('replay: no growth in GPU geometry after a replay', await page.evaluate((g0) => window.__page.exp.ms.pipeline.renderer.info.memory.geometries <= g0 + 2, geo0));
  await ctx.close();
}
// ---------------------------------------------------------------------------------------------- phone fill
{
  const { ctx, page } = await open({ width: 412, height: 915 }, 2.625, '&frame=fill');
  check('phone 412x915 (emulated): the stage fills the screen; start button inside', await page.evaluate(() => { const r = document.getElementById('app').getBoundingClientRect(); return r.width === 412 && Math.abs(r.height - 915) < 2; }) && await vis(page, '.mcStartBtn'));
  await page.evaluate(() => { window.__page.start(); window.__page.exp.seek('ending', 1); window.__page.wall = 99; window.__step(0.1); document.querySelector('.mcEnd').getAnimations().forEach((a) => a.finish()); });
  const b = await page.evaluate(() => [...document.querySelectorAll('.mcEnd .mcBtn, .mcTop .mcBtn')].filter((e) => !e.hidden && getComputedStyle(e).visibility !== 'hidden').map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }));
  const clash = b.some((p, i) => b.some((q, j) => j > i && overlap(p, q)));
  check('phone 412x915: no overlapping controls at the ending; all inside the screen', !clash && b.every((r) => r.x >= 0 && r.x + r.width <= 412 && r.y >= 0 && r.y + r.height <= 915), JSON.stringify(b.map((r) => [Math.round(r.x), Math.round(r.y)])));
  await shot(page, '20-phone-ending');
  await ctx.close();
}
// ---------------------------------------------------------------------------------------------- reduced motion
{
  const { ctx, page } = await open({ width: 384, height: 832 }, 2, '&reduced=1');
  await page.evaluate(() => { window.__page.start(); window.__until('walk'); window.__step(0.1); });
  check('reduced motion: held shots joined by a fade instead of travelling; no walking motion', await page.evaluate(() => window.__page.exp.reduced && window.__page.lastInfo.fade > 0 && window.__page.exp.camera.position.y === 1.6));
  await page.evaluate(() => window.__until('awaitPickup'));
  check('reduced motion: the same interactions and destinations (seated at the gift, awaiting the tap)', await page.evaluate(() => window.__page.exp.timeline.beat === 'awaitPickup' && window.__page.exp.camera.position.y < 1.0 && window.__page.exp.diag.logShift > 0.01));
  await ctx.close();
}
// ---------------------------------------------------------------------------------------------- no WebGL
{
  const ctx = await browser.newContext({ viewport: { width: 384, height: 832 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : gc.call(this, t, ...a); }; });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`no-webgl: ${e}`));
  await page.goto(`${BASE}/merry-christmas.html?panel=0`);
  await page.waitForSelector('.mcLoadCard button', { timeout: 30000 });
  await page.locator('.mcLoadCard button').click();
  await page.waitForTimeout(1200);
  check('no WebGL: a clear message and the complete readable invitation remain available', await vis(page, '.mcPaper') && (await page.locator('.mcPaper').textContent()).includes('Christmas'));
  await ctx.close();
}
check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
writeFileSync(join(OUT, 'results-checks.json'), JSON.stringify({ date: new Date().toISOString(), browser: browser.version(), base: BASE, args: ARGS, checks, errors }, null, 2));
console.log(`${checks.filter((c) => c.pass).length}/${checks.length} pass`);
await browser.close();
