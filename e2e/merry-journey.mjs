// Merry Christmas template: the complete journey checked in headless Chromium on emulated phone screens.
// Time is stepped deterministically (software WebGL renders a frame in ~1 s, so real-time playback is not
// practical); the page renders at each checkpoint. Run: node e2e/merry-journey.mjs (dev server running).
//   BASE (default http://127.0.0.1:5173)   OUT (docs/reviews/merry-christmas/journey)
// Writes results-checks.json { date, browser, base, args, checks: [{ name, pass, detail }], errors }.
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
  });
  return { ctx, page };
}
const shot = (page, name) => page.screenshot({ path: join(OUT, `${name}.jpg`), type: 'jpeg', quality: 80 });
const vis = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e || e.hidden) return false; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.05; }, sel);
const live = (page, on) => page.evaluate((v) => window.__page.pause.set('inspect', !v), on);
const targetPx = (page, W, H) => page.evaluate(([w, h]) => { const t = window.__page.lastInfo.target; return { x: (t.x * 0.5 + 0.5) * w, y: (1 - (t.y * 0.5 + 0.5)) * h }; }, [W, H]);

// ---------------------------------------------------------------------------------------------- main run
{
  const W = 384, H = 832;
  const { ctx, page } = await open({ width: W, height: H }, 2);
  check('opening: greeting and "Step inside"; controls hidden before the start', await vis(page, '.mcGreeting') && await vis(page, '.mcStartBtn') && await page.evaluate(() => document.querySelector('.mcTop').classList.contains('pre')));
  const sb = await page.locator('.mcStartBtn').boundingBox();
  check('opening: the start button sits low on the screen, at the doormat', sb.y > H * 0.65, `y=${Math.round(sb.y)}`);
  check('opening: door closed, gift on its present, poker on its stand', await page.evaluate(() => { const s = window.__page.exp.ms.set; return s.gift.root.position.distanceTo(s.giftRest.pos) < 1e-6 && s.poker.position.distanceTo(s.pokerRest.pos) < 1e-6 && Math.abs(s.door.leaf.parent.rotation.y) < 1e-6; }));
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
  await page.evaluate(() => window.__until('push'));
  await page.evaluate(() => window.__step(1.2));
  check('door: the right hand pushes the door, which swings inward', await page.evaluate(() => window.__page.exp.handsVisible.R && !window.__page.exp.handsVisible.L && window.__page.exp.ms.set.door.leaf.parent.rotation.y > 0.05));
  await shot(page, '02-push');
  await page.evaluate(() => window.__until('enter'));
  check('door: fully open before the camera reaches the doorway, and stays open', await page.evaluate(() => window.__page.exp.ms.set.door.leaf.parent.rotation.y > 1.6 && window.__page.exp.camera.position.z > 2.3));
  await page.evaluate(() => window.__until('sit'));
  await shot(page, '03-approach-fire');
  check('audio: door and footstep effects during the entrance and walk', await page.evaluate(() => { const p = window.__page.audio.requested; return p.includes('door') && p.filter((x) => x === 'step').length >= 8; }), await page.evaluate(() => `${window.__page.audio.requested.filter((x) => x === 'step').length} steps`));
  await page.evaluate(() => window.__until('watch'));
  check('sit: seated eye height at the fireside cushion, facing the fire', await page.evaluate(() => { const c = window.__page.exp.camera, d = new window.__THREE.Vector3(); c.getWorldDirection(d); return c.position.y < 1.0 && c.position.y > 0.8 && d.z < -0.6; }), await page.evaluate(() => `eye ${window.__page.exp.camera.position.y.toFixed(3)} m`));
  await shot(page, '04-seated');
  await page.evaluate(() => window.__until('poke'));
  await page.evaluate(() => window.__step(1.8)); // during the second push
  check('poker: the right hand holds it, the tip is in the firebox, the fire stirs', await page.evaluate(() => { const e = window.__page.exp, s = e.ms.set, tip = s.poker.getObjectByName('pokerTip').getWorldPosition(new window.__THREE.Vector3()); return e.handsVisible.R && tip.z < -1.7 && tip.y < 0.5 && s.fire.stir > 0.05; }));
  await shot(page, '05-poke');
  await page.evaluate(() => window.__until('twinkle'));
  check('poker: lowered out of view, not returned to its stand (laid beside the cushion off screen)', await page.evaluate(() => { const s = window.__page.exp.ms.set; return s.poker.position.distanceTo(s.pokerRest.pos) > 0.3 && s.poker.position.y < 0.1 && !window.__page.exp.handsVisible.R; }));
  await page.evaluate(() => window.__step(1.0));
  check('gift: twinkles only now, while the guest looks left at the presents', await page.evaluate(() => window.__page.exp.ms.set.gift.root.getObjectByName('giftTwinkle').visible));
  await shot(page, '06-twinkle');
  await page.evaluate(() => window.__until('awaitPickup'));
  check('pickup: waits at the gift with a "Tap the gift" prompt', await vis(page, '.mcPrompt') && (await page.locator('.mcPrompt').textContent()).includes('gift'));
  await shot(page, '07-await-pickup');
  await live(page, true); await page.touchscreen.tap(30, H - 40); await live(page, false);
  check('pickup: a tap far from the gift is ignored', await page.evaluate(() => window.__page.exp.timeline.beat === 'awaitPickup'));
  const g = await targetPx(page, W, H);
  await live(page, true); for (let i = 0; i < 8; i++) await page.touchscreen.tap(g.x, g.y); await live(page, false);
  await page.evaluate(() => window.__until('lift'));
  check('pickup: eight taps on the gift give one pickup', await page.evaluate(() => window.__page.exp.timeline.counts.pickups === 1));
  check('pickup: the gift is still closed when the hands grip it', await page.evaluate(() => window.__page.exp.ms.set.gift.lidOpen === 0 && window.__page.exp.ms.set.gift.ribbon === 0));
  await page.evaluate(() => window.__step(2.3));
  check('lift: both hands hold the closed box at chest height in front of the viewer', await page.evaluate(() => { const e = window.__page.exp, p = e.ms.set.gift.root.getWorldPosition(new window.__THREE.Vector3()), c = e.camera.position; return e.handsVisible.R && e.handsVisible.L && p.y < c.y - 0.25 && p.y > c.y - 0.8 && p.distanceTo(c) < 0.75 && e.ms.set.gift.lidOpen === 0; }));
  await shot(page, '08-hold');
  await page.evaluate(() => window.__until('openLid'));
  await page.evaluate(() => window.__step(0.8));
  await shot(page, '09-open');
  await page.evaluate(() => window.__until('awaitEnvelope'));
  check('box: ribbon loosened and lid off automatically; envelope visible; "Tap the envelope" prompt', await page.evaluate(() => { const s = window.__page.exp.ms.set; return s.gift.ribbon >= 1 && s.gift.lidOpen >= 1 && s.gift.inside.visible; }) && (await page.locator('.mcPrompt').textContent()).includes('envelope'));
  check('audio: ribbon, lid and confetti effects', await page.evaluate(() => ['ribbon', 'lid', 'confetti'].every((x) => window.__page.audio.requested.includes(x))));
  await shot(page, '10-await-envelope');
  const e2 = await targetPx(page, W, H);
  await live(page, true); for (let i = 0; i < 6; i++) await page.touchscreen.tap(e2.x, e2.y); await live(page, false);
  check('envelope: taps launch the flight exactly once', await page.evaluate(() => window.__page.exp.timeline.counts.reveals === 1));
  await page.evaluate(() => window.__step(0.5));
  check('flight: the camera startles upward', await page.evaluate(() => window.__page.exp.lastCam.look.y > window.__page.exp.camera.position.y - 0.25));
  await page.evaluate(() => window.__step(1.0));
  await shot(page, '11-flight');
  check('flight: hands hidden and the box out of the frame once the envelope escapes', await page.evaluate(() => { const e = window.__page.exp, p = e.ms.set.gift.root.getWorldPosition(new window.__THREE.Vector3()).project(e.camera); return !e.handsVisible.R && !e.handsVisible.L && (Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || p.z > 1); }));
  await page.evaluate(() => window.__until('card'));
  await page.evaluate(() => window.__step(1.5));
  const al = await page.evaluate(() => {
    const e = window.__page.exp, T = window.__THREE, face = e.envelope.card.getObjectByName('cardFace');
    face.updateWorldMatrix(true, false);
    const c = [[-0.5, -0.5], [0.5, 0.5]].map(([x, y]) => new T.Vector3(x * 0.15, y * 0.104, 0).applyMatrix4(face.matrixWorld).project(e.camera));
    const r = e.readingRect;
    return { w: Math.abs(c[1].x - c[0].x), rw: r.w, cx: (c[0].x + c[1].x) / 2, rcx: r.cx, cy: (c[0].y + c[1].y) / 2, rcy: r.cy };
  });
  check('card: the 3D card lands on the reading view’s card head (within 6 %)', Math.abs(al.w - al.rw) / al.rw < 0.06 && Math.abs(al.cx - al.rcx) < 0.06 && Math.abs(al.cy - al.rcy) < 0.08, JSON.stringify(Object.fromEntries(Object.entries(al).map(([k, v]) => [k, +v.toFixed(3)]))));
  await page.evaluate(() => window.__until('reading'));
  await page.evaluate(() => window.__step(0.3));
  const paper = await page.locator('.mcPaper').boundingBox();
  check('reading: the letter is about 85-90 % of the screen width with space above', paper.width / W > 0.82 && paper.width / W < 0.92 && paper.y > 40, `${((paper.width / W) * 100).toFixed(1)} % wide, top ${Math.round(paper.y)} px`);
  const x = await page.locator('.mcX').boundingBox();
  check('reading: the X sits at the top right of the invitation, not the screen', x.x + x.width <= paper.x + paper.width + 14 && x.x > paper.x + paper.width * 0.7 && x.y < paper.y + 40, `X ${Math.round(x.x)},${Math.round(x.y)}`);
  check('reading: the room is dimmed behind; the scene is inert; Pause hidden; "V" hint shown', await page.evaluate(() => Number(getComputedStyle(document.querySelector('.mcDim')).opacity) > 0.4 && document.querySelector('#stage').inert === true && getComputedStyle(document.querySelector('.mcPauseBtn')).visibility === 'hidden') && await vis(page, '.mcMore'));
  await shot(page, '12-reading');
  const scrolled = await page.evaluate(async () => { const s = document.querySelector('.mcScroll'); s.scrollTop = 420; await new Promise((r) => setTimeout(r, 100)); return s.scrollTop; });
  check('reading: the whole letter scrolls (content continues below the screen)', scrolled > 300, `scrollTop ${scrolled}`);
  await shot(page, '13-reading-scrolled');
  await page.evaluate(() => { const s = document.querySelector('.mcScroll'); s.scrollTop = s.scrollHeight; });
  await page.evaluate(() => window.__step(0.05));
  const hintGone = await page.evaluate(() => document.querySelector('.mcMore').classList.contains('gone'));
  check('reading: the "V" hint disappears at the end of the letter', hintGone);
  await page.evaluate(async () => { const s = document.querySelector('.mcScroll'); s.scrollTop = 520; await new Promise((r) => setTimeout(r, 60)); });
  await live(page, true); for (let i = 0; i < 5; i++) await page.locator('.mcX').click({ force: true, timeout: 1500 }).catch(() => undefined); await live(page, false);
  check('close: X lowers the letter; rapid clicks close once', await page.evaluate(() => window.__page.exp.timeline.counts.closes === 1 && ['lower', 'toSeat'].includes(window.__page.exp.timeline.beat)));
  await page.evaluate(() => window.__step(0.45));
  await shot(page, '14-lowering');
  await page.evaluate(() => window.__until('ending'));
  await page.evaluate(() => window.__step(1.0));
  check('ending: seated facing the flames; letter, box and hands below the frame', await page.evaluate(() => window.__page.exp.camera.position.y < 1.0 && !window.__page.exp.handsVisible.R && document.querySelector('.mcLetter').hidden));
  await page.evaluate(() => document.querySelector('.mcEnd').getAnimations().forEach((a) => a.finish())); // its entrance animation runs in real time
  const eb = await page.locator('.mcEnd').boundingBox();
  check('ending: Replay, Eye and RSVP in the bottom third; Sound and Share top right; Pause absent', await vis(page, '.mcEnd') && eb.y > H * 0.6 && await page.evaluate(() => getComputedStyle(document.querySelector('.mcPauseBtn')).visibility === 'hidden') && await vis(page, '.mcTopRight'), `end bar y ${Math.round(eb.y)}`);
  await page.evaluate(() => window.__step(8));
  check('ending: stays alive with occasional right-hand fire tending', await page.evaluate(() => window.__page.exp.handsVisible.R));
  await shot(page, '15-ending');
  await live(page, true); await page.evaluate(() => document.querySelectorAll('.mcEnd .mcBtn')[1].click()); await live(page, false);
  await page.evaluate(() => window.__step(1.0)); await page.waitForTimeout(250);
  const eyeScroll = await page.evaluate(() => document.querySelector('.mcScroll').scrollTop);
  check('Eye: raises the letter again at the previous scroll position', Math.abs(eyeScroll - 520) < 30 && await vis(page, '.mcPaper'), `scrollTop ${eyeScroll}`);
  await live(page, true); await page.locator('.mcX').click({ force: true }); await live(page, false);
  await page.evaluate(() => window.__step(1.2));
  check('Eye: closing lowers it again; the ending continues', await page.evaluate(() => document.querySelector('.mcLetter').hidden && window.__page.exp.timeline.beat === 'ending'));
  await live(page, true); await page.evaluate(() => document.querySelectorAll('.mcEnd .mcBtn')[2].click()); await live(page, false);
  await page.evaluate(() => window.__step(1.0)); await page.waitForTimeout(250);
  check('RSVP: shows the RSVP section of the invitation (display only; replies are not collected)', await page.evaluate(() => { const s = document.querySelector('.mcScroll'), r = document.querySelector('[data-sec="rsvp"]'); const top = r.getBoundingClientRect().top - s.getBoundingClientRect().top; return !!r && (Math.abs(top - 24) < 40 || s.scrollTop + s.clientHeight >= s.scrollHeight - 2); }), await page.evaluate(() => { const s = document.querySelector('.mcScroll'), r = document.querySelector('[data-sec="rsvp"]'); return `section top ${Math.round(r.getBoundingClientRect().top - s.getBoundingClientRect().top)} scrollTop ${Math.round(s.scrollTop)} of ${s.scrollHeight - s.clientHeight} mode ${window.__page.reader.mode}`; }));
  await shot(page, '16-rsvp');
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.__step(1.2));
  check('keyboard: Escape closes the letter', await page.evaluate(() => document.querySelector('.mcLetter').hidden));
  // pause, resume, hidden tab (real time)
  await page.evaluate(() => { window.__page.exp.replay(); window.__page.exp.tap(); window.__step(4); });
  await live(page, true);
  await page.waitForTimeout(400);
  const before = await page.evaluate(() => window.__page.exp.timeline.t);
  await page.locator('.mcPauseBtn').click();
  const atPause = await page.evaluate(() => window.__page.exp.timeline.t);
  await page.waitForTimeout(1500);
  const paused = await page.evaluate(() => ({ t: window.__page.exp.timeline.t, overlay: !document.querySelector('.mcPaused').hidden }));
  check('pause: freezes the journey and dims with a central Play and "Paused"', Math.abs(paused.t - atPause) < 1e-6 && paused.overlay, JSON.stringify({ before, ...paused }));
  await page.locator('.mcPlay').click();
  await page.waitForTimeout(2500);
  check('resume: Play continues the journey', await page.evaluate((b) => window.__page.exp.timeline.t > b + 0.02 && document.querySelector('.mcPaused').hidden, paused.t));
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  const th = await page.evaluate(() => window.__page.exp.timeline.t);
  await page.waitForTimeout(1500);
  check('hidden tab: the journey pauses while the tab is hidden', await page.evaluate((t) => Math.abs(window.__page.exp.timeline.t - t) < 1e-6 && window.__page.pause.has('hidden'), th));
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(4000);
  check('visible again: the journey continues', await page.evaluate((t) => window.__page.exp.timeline.t > t || window.__page.exp.timeline.beat !== 'approachDoor', th), await page.evaluate((t) => `t ${t.toFixed(2)} -> ${window.__page.exp.timeline.t.toFixed(2)} ${window.__page.exp.timeline.beat} pause [${window.__page.pause.list()}]`, th));
  await page.locator('.mcTopRight .mcBtn').nth(0).click();
  check('sound: toggles mute and shows the state', await page.evaluate(() => window.__page.audio.muted && document.querySelectorAll('.mcTopRight .mcBtn')[0].getAttribute('aria-pressed') === 'false'));
  await page.locator('.mcTopRight .mcBtn').nth(0).click();
  await page.setViewportSize({ width: 360, height: 740 });
  await page.waitForTimeout(2000);
  check('resize: the scene follows the new viewport', await page.evaluate(() => window.__page.frameMode === 'portrait' || window.__page.exp.ms.pipeline.view.cssW === 360), await page.evaluate(() => `${window.__page.frameMode} ${JSON.stringify(window.__page.exp.ms.pipeline.view)}`));
  await live(page, false);
  await page.evaluate(() => window.__until('awaitEnvelope', 400));
  const geo0 = await page.evaluate(() => window.__page.exp.ms.pipeline.renderer.info.memory.geometries);
  await page.evaluate(() => { window.__page.exp.replay(); window.__page.frame(); });
  check('replay: door closed, gift closed on its present, poker on its stand, envelope inside the box', await page.evaluate(() => { const s = window.__page.exp.ms.set; return s.gift.root.position.distanceTo(s.giftRest.pos) < 1e-6 && s.gift.lidOpen === 0 && s.poker.position.distanceTo(s.pokerRest.pos) < 1e-6 && window.__page.exp.envelope.root.parent === s.gift.inside && window.__page.exp.timeline.beat === 'intro'; }));
  check('replay: no growth in GPU geometry after a replay', await page.evaluate((g0) => window.__page.exp.ms.pipeline.renderer.info.memory.geometries <= g0 + 2, geo0));
  await ctx.close();
}
// ---------------------------------------------------------------------------------------------- phone fill
{
  const { ctx, page } = await open({ width: 412, height: 915 }, 2.625, '&frame=fill');
  check('phone 412x915 (emulated): the stage fills the screen; start button inside', await page.evaluate(() => { const r = document.getElementById('app').getBoundingClientRect(); return r.width === 412 && Math.abs(r.height - 915) < 2; }) && await vis(page, '.mcStartBtn'));
  await shot(page, '20-phone-opening');
  await ctx.close();
}
// ---------------------------------------------------------------------------------------------- reduced motion
{
  const { ctx, page } = await open({ width: 384, height: 832 }, 2, '&reduced=1');
  await page.evaluate(() => { window.__page.start(); window.__until('enter'); window.__step(0.1); });
  check('reduced motion: held shots joined by a fade instead of travelling', await page.evaluate(() => window.__page.exp.reduced && window.__page.lastInfo.fade > 0));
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
  check('no WebGL: a clear message and the readable invitation remain available', await vis(page, '.mcPaper') && (await page.locator('.mcPaper').textContent()).includes('Christmas'));
  await ctx.close();
}
check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
writeFileSync(join(OUT, 'results-checks.json'), JSON.stringify({ date: new Date().toISOString(), browser: browser.version(), base: BASE, args: ARGS, checks, errors }, null, 2));
console.log(`${checks.filter((c) => c.pass).length}/${checks.length} pass`);
await browser.close();
