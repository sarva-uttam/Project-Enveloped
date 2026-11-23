// Step 5 (fades, branding, response card) focused checks: music levels, branding placement, response card presets in
// the page, retained entries, close focus and narrow fit. Screenshots: opening, response card, finale only.
// Needs VITE_RSVP_WHATSAPP set in .env.local before `npm run build:review` (any valid test number).
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';

const URL = process.env.URL ?? 'http://127.0.0.1:4174/index.html';
const OUT = process.env.OUT ?? 'e2e/out/step5';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const results = { browser: `Chromium ${browser.version()} headless, SwiftShader (software WebGL)`, checks: {}, errors: [] };
const ok = (name, pass, detail) => { results.checks[name] = { pass: !!pass, ...(detail === undefined ? {} : { detail }) }; console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 260)}`); };

async function open(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); p.setDefaultTimeout(120000);
  p.on('pageerror', (e) => results.errors.push(String(e)));
  await p.goto(`${URL}?frame=fill`, { waitUntil: 'load' });
  await p.waitForFunction(() => window.__ca?.ready);
  await p.evaluate(() => {
    window.__ca.stop(); window.__ca.step(0.05);
    window.__opened = []; window.open = (u) => { window.__opened.push(u); return null; };
    window.__brands = () => [...document.querySelectorAll('.enBrand')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && !e.closest('[hidden]') && getComputedStyle(e).visibility !== 'hidden' && +(getComputedStyle(e).opacity) > 0.05 && r.bottom > 0 && r.top < innerHeight && !(e.closest('.caRead') && window.__ca.invitation.root.style.opacity === '0'); }).map((e) => ({ where: e.closest('.xcRsvp') ? 'card' : e.closest('.caRead') ? 'letter' : 'scene', ...JSON.parse(JSON.stringify(e.getBoundingClientRect())) }));
  });
  return p;
}
const vol = (p) => p.evaluate(() => +window.__ca.music.volume.toFixed(4));

const p = await open(384, 832);
// ---- opening branding
const o = await p.evaluate(() => { const s = getComputedStyle(document.getElementById('app')); const r = [...document.querySelectorAll('.xcRow .xcBtn')].map((b) => b.getBoundingClientRect()); return { brands: window.__brands(), foBottom: parseFloat(s.getPropertyValue('--fo-bottom')), h: innerHeight, rowBottom: Math.max(...r.map((x) => x.bottom)) }; });
const ob = o.brands[0];
ok('opening: one scene signature, bottom-centre inside the frame opening, clear of the buttons', o.brands.length === 1 && ob.where === 'scene' && ob.bottom <= o.h - o.foBottom && ob.top > o.rowBottom + 40 && Math.abs(ob.x + ob.width / 2 - 192) < 2, o);
await p.screenshot({ path: `${OUT}/01-opening.png` });
// ---- music: initial fade, pause and mute during the fade
await p.evaluate(() => window.__ca.controls.centre.el.click());
const v0 = await vol(p); await p.evaluate(() => window.__ca.step(1)); const v1 = await vol(p);
await p.evaluate(() => window.__ca.music.toggleMute());
await p.click('[data-control="pause"]'); await p.evaluate(() => window.__ca.step(1));
const paused = await p.evaluate(() => ({ v: +window.__ca.music.volume.toFixed(4), playing: window.__ca.music.playing, muted: window.__ca.music.muted }));
await p.click('[data-control="pause"]'); await p.evaluate(() => window.__ca.step(1.2));
const after = await p.evaluate(() => ({ v: +window.__ca.music.volume.toFixed(4), muted: window.__ca.music.muted, journeyBrand: window.__brands().length }));
await p.evaluate(() => window.__ca.music.toggleMute());
ok('music: Play fades in from silence (2 s to 25%); Pause freezes the fade and keeps audio paused; mute stays muted through the fade', v0 < 0.01 && Math.abs(v1 - 0.125) < 0.01 && Math.abs(paused.v - v1) < 0.001 && !paused.playing && paused.muted && after.muted && after.v === 0.25, { v0, v1, paused, after });
ok('branding hidden during the journey', after.journeyBrand === 0, after);
// ---- reading: fade to half, one signature (letter)
await p.evaluate(() => { const a = window.__ca; a.jump(a.action.duration); a.step(0.75); });
const rMid = await vol(p); await p.evaluate(() => window.__ca.step(1)); const rEnd = await vol(p);
await p.evaluate(() => { const i = window.__ca.invitation; i.nudge(1e6); window.__ca.step(2); });
const rb = await p.evaluate(() => ({ brands: window.__brands(), sig: !!document.querySelector('.caSig .enDivider + .enBrand') }));
ok('reading: music fades to 12.5% over 1.5 s; letter ends with a fine divider and one small signature, no scene brand', Math.abs(rMid - 0.1875) < 0.01 && Math.abs(rEnd - 0.125) < 0.001 && rb.sig && rb.brands.length === 1 && rb.brands[0].where === 'letter', { rMid, rEnd, rb });
// ---- finale
await p.evaluate(() => { const a = window.__ca; a.jumpClose(a.action.closeDuration + 0.05); a.step(2.5); });
const f = await p.evaluate(() => ({ phase: window.__ca.phase(), brands: window.__brands(), v: +window.__ca.music.volume.toFixed(4) }));
ok('finale: quieter level kept; one scene signature bottom-centre', f.phase === 'ending' && f.v === 0.125 && f.brands.length === 1 && f.brands[0].where === 'scene', f);
await p.screenshot({ path: `${OUT}/03-finale.png` });
// ---- response card
await p.click('[data-control="rsvp"]');
const c = await p.evaluate(() => { const d = document.querySelector('.xcRsvpPanel'); return { h: d.querySelector('h2').textContent, divider: !!d.querySelector('h2 + .enDivider'), pressed: [...d.querySelectorAll('.xcRsvpChoices button')].map((b) => [b.textContent, b.getAttribute('aria-pressed')]), partyHidden: d.querySelector('input[type=number]').closest('label').hidden, helper: d.querySelector('.xcRsvpHelper').textContent, brands: window.__brands().map((b) => b.where), v: +window.__ca.music.volume.toFixed(4), border: getComputedStyle(d, '::before').borderImageSource.slice(0, 30) }; });
ok('card: "Will you join us?" + star divider; no preselected answer; party hidden until accepting; helper text; only the card signature; music still 12.5%', c.h === 'Will you join us?' && c.divider && c.pressed.every(([, v]) => v === 'false') && c.pressed[0][0] === 'Joyfully accept' && c.partyHidden && /Press Send there/.test(c.helper) && c.brands.join() === 'card' && c.v === 0.125 && /svg/.test(c.border), c);
await p.fill('.xcRsvpField input[type=text]', 'Zoë & Raj');
await p.click('.xcRsvpChoices button >> nth=0');
const party = await p.evaluate(() => { const i = document.querySelector('.xcRsvpPanel input[type=number]'); return { shown: !i.closest('label').hidden, value: i.value, max: i.max }; });
await p.fill('.xcRsvpPanel input[type=number]', '21'); await p.click('.xcRsvpGo');
const over = await p.evaluate(() => ({ status: document.querySelector('.xcRsvpStatus').textContent, opened: window.__opened.length }));
await p.fill('.xcRsvpPanel input[type=number]', '3');
await p.screenshot({ path: `${OUT}/02-response-card.png` });
await p.click('.xcRsvpGo');
const sent = await p.evaluate(() => ({ url: window.__opened[0], status: document.querySelector('.xcRsvpStatus').textContent }));
const text = sent.url ? decodeURIComponent(sent.url.split('?text=')[1]) : '';
ok('card: accepting shows number attending (default 1, max 20); over the allowance is refused; WhatsApp link to the host with the encoded reply; no sent/saved claim', party.shown && party.value === '1' && party.max === '20' && /1 to 20/.test(over.status) && over.opened === 0 && /^https:\/\/wa\.me\/\d{8,15}\?text=/.test(sent.url) && text === 'RSVP: A Christmas invitation\nName: Zoë & Raj\nAttending: yes, party of 3 (including me)' && /not delivered until you press Send/.test(sent.status), { party, over, text, status: sent.status });
// close focus ring and clearance, then retention
await p.focus('.xcRsvpField input[type=text]'); await p.keyboard.press('Shift+Tab');
const cl = await p.evaluate(() => { const b = document.activeElement, cs = getComputedStyle(b), r = b.getBoundingClientRect(), pr = b.closest('.xcRsvpPanel').getBoundingClientRect(), h = document.querySelector('#xcRsvpTitle').getBoundingClientRect(); return { isClose: b.classList.contains('xcRsvpClose'), outline: cs.outlineStyle, ow: cs.outlineWidth, insetTop: r.top - pr.top, insetRight: pr.right - r.right, clearOfHeading: r.left >= h.right - 1 || r.bottom <= h.top, w: r.width }; });
ok('close ×: keyboard focus shows a visible ring; inside the inner border, clear of the heading; reachable (38 px)', cl.isClose && cl.outline === 'solid' && parseFloat(cl.ow) >= 2 && cl.insetTop >= 10 && cl.insetRight >= 10 && cl.clearOfHeading && cl.w >= 36, cl);
await p.keyboard.press('Enter');
await p.click('[data-control="rsvp"]');
const kept = await p.evaluate(() => ({ name: document.querySelector('.xcRsvpField input[type=text]').value, party: document.querySelector('.xcRsvpPanel input[type=number]').value, pressed: document.querySelector('.xcRsvpChoices button').getAttribute('aria-pressed'), stored: Object.keys(localStorage).filter((k) => k !== 'xc.muted') }));
ok('card: entries kept in memory after close and reopen; nothing stored', kept.name === 'Zoë & Raj' && kept.party === '3' && kept.pressed === 'true' && kept.stored.length === 0, kept);
await p.keyboard.press('Escape');
// ---- replay restarts the fade from silence
await p.click('[data-control="replay"]'); await p.evaluate(() => window.__ca.step(0.5));
const rp = await p.evaluate(() => ({ phase: window.__ca.phase(), v: +window.__ca.music.volume.toFixed(4), t: +window.__ca.music.time.toFixed(2) }));
await p.evaluate(() => window.__ca.step(1)); const rp2 = await vol(p);
ok('Replay: track restarts and fades in again from silence', rp.phase === 'explore' && rp.v < 0.1 && rp2 > rp.v && rp2 < 0.25, { rp, rp2 });
await p.context().close();

// ---- narrow screen: card fits
const n = await open(320, 568);
await n.evaluate(() => { const a = window.__ca; a.begin(); a.jumpClose(a.action.closeDuration + 0.05); a.step(2.5); });
await n.click('[data-control="rsvp"]'); await n.click('.xcRsvpChoices button >> nth=0');
const fit = await n.evaluate(() => { const r = document.querySelector('.xcRsvpPanel').getBoundingClientRect(), d = document.querySelector('.xcRsvpPanel'); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: innerWidth, h: innerHeight, scrolls: d.scrollHeight > d.clientHeight }; });
ok('narrow 320x568: the card fits the screen (scrolls inside if needed)', fit.l >= 0 && fit.r <= fit.w && fit.t >= 0 && fit.b <= fit.h, fit);
await n.context().close();
await browser.close();
ok('no page errors', results.errors.length === 0, results.errors);
writeFileSync(`${OUT}/checks.json`, JSON.stringify(results, null, 2));
process.exit(Object.values(results.checks).every((c) => c.pass) ? 0 : 1);
