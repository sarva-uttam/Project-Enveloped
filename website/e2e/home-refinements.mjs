// Checks for the 30 Nov 2026 homepage and contact refinements (desktop Chromium; phone sizes are emulated viewports):
// marquee (no Pause word, no Concept labels, one treatment, discreet stop, reduced motion), no "Coming up" section,
// the silent story recording (load on approach, fast-forward and settle, rapid and backward selection, off-screen
// pause, media failure, reduced motion), the personalisation example, the guests section, WhatsApp destinations and
// prepared messages, and horizontal overflow. Run against `npm run dev` (BASE defaults to http://127.0.0.1:5190).
// wa.me and Google Forms requests are blocked: nothing is opened or sent.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';

const base = process.env.BASE ?? 'http://127.0.0.1:5190';
const out = process.env.OUT ?? 'docs/evidence/home-refinements-2026-11-30';
mkdirSync(`${out}/screens`, { recursive: true });
const WA = 'https://wa.me/23058037538?text=';
const b = await chromium.launch();
const results = [], errors = [];
const ok = (name, pass, detail) => { results.push({ name, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${pass ? '' : ' ' + JSON.stringify(detail)}`); };
const ctx = async (o = {}) => {
  const c = await b.newContext({ viewport: { width: 384, height: 832 }, ...o });
  await c.addInitScript(() => { localStorage.setItem('enveloped.dev.preview', 'desktop'); });
  await c.route(/^https:\/\/(wa\.me|api\.whatsapp\.com|docs\.google\.com|forms\.gle)/, (r) => r.abort());
  const p = await c.newPage();
  p.on('pageerror', (e) => errors.push(String(e)));
  return { c, p };
};
const settleHero = async (p) => { await p.goto(base + '/?hx=played'); await p.waitForTimeout(1500); };

// ── Marquee and the removed "Coming up" section ──────────────────────────────────────────────────────────────────
{
  const { c, p } = await ctx();
  await settleHero(p);
  const mq = await p.evaluate(() => {
    const root = document.querySelector('[data-mq]');
    const chips = [...root.querySelectorAll('[data-mq-set] a')];
    const styles = chips.map((a) => { const s = getComputedStyle(a); return `${s.backgroundColor}|${s.borderColor}|${getComputedStyle(a.querySelector('.mq__icon')).color}`; });
    return { text: root.innerText, toggleText: root.querySelector('[data-mq-toggle]').textContent.trim(), aria: root.querySelector('[data-mq-toggle]').getAttribute('aria-label'), oneStyle: new Set(styles).size === 1, iconsDrawn: chips.every((a) => a.querySelector('.mq__icon svg')), names: chips.map((a) => a.textContent.trim()) };
  });
  ok('marquee shows no Pause word and no Concept/Ready/Custom labels', !/\b(Pause|Play|Concept|Design concept|Ready|Custom)\b/.test(mq.text) && mq.toggleText === '', mq.text);
  ok('all occasion chips share one visual treatment, each with a symbol', mq.oneStyle && mq.iconsDrawn, mq.names);
  ok('discreet stop control has an accessible name', mq.aria === 'Stop the moving occasions', mq.aria);
  const speed = await p.evaluate(async () => { const a = window.mq?.offset?.(); const t = document.querySelector('[data-mq-track]'); const x0 = new DOMMatrix(getComputedStyle(t).transform).m41; await new Promise((r) => setTimeout(r, 1000)); const x1 = new DOMMatrix(getComputedStyle(t).transform).m41; return { a, d: +(x1 - x0).toFixed(1) }; });
  ok('marquee moves a little faster than before (about 34 px/s) and to the right', (speed.d > 26 && speed.d < 45) || speed.d < -300, speed);
  await p.locator('[data-mq-toggle]').click(); await p.mouse.move(2, 2);
  const still = async () => p.evaluate(async () => { const t = document.querySelector('[data-mq-track]'); const x0 = getComputedStyle(t).transform; await new Promise((r) => setTimeout(r, 700)); return x0 === getComputedStyle(t).transform; });
  ok('stop control stops the movement', await still());
  await p.reload(); await p.waitForTimeout(1200); await p.mouse.move(2, 2);
  ok('stopping is remembered for this tab', await still() && (await p.locator('[data-mq-toggle]').getAttribute('aria-label')) === 'Start the moving occasions');
  await p.locator('[data-mq-toggle]').click(); await p.mouse.move(2, 2);
  ok('start again restores movement', !(await still()));
  await p.locator('[data-mq-toggle]').focus(); await p.keyboard.press('Tab');
  ok('keyboard focus on a chip pauses the row', await still());
  ok('the "Coming up" section is gone', (await p.locator('.upcoming, #upcoming-title').count()) === 0 && !(await p.getByText('Coming up', { exact: true }).count()));
  const gap = await p.evaluate(() => Math.round(document.querySelector('.collection').getBoundingClientRect().top - document.querySelector('[data-mq]').getBoundingClientRect().bottom));
  ok('no empty gap where the section was (collection follows the marquee directly)', gap >= 0 && gap < 8, { gap });
  await p.evaluate(() => document.querySelector('[data-mq]').scrollIntoView({ block: 'start' })); await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/screens/384-marquee-and-collection.png` });
  await c.close();
}
{
  const { c, p } = await ctx({ reducedMotion: 'reduce' });
  const vids = []; p.on('request', (r) => { if (r.url().includes('/media/story/') && r.url().endsWith('.webm')) vids.push(r.url()); });
  await p.goto(base); await p.waitForTimeout(800);
  const rm = await p.evaluate(() => ({ still: document.querySelector('[data-mq]').classList.contains('is-still'), scroll: getComputedStyle(document.querySelector('[data-mq-viewport]')).overflowX, toggle: document.querySelector('[data-mq-toggle]').hidden, copies: document.querySelectorAll('[data-mq-copy]').length }));
  ok('reduced motion: stationary, manually scrollable row without the control', rm.still && rm.scroll === 'auto' && rm.toggle && rm.copies === 0, rm);
  await p.locator('.story').scrollIntoViewIfNeeded(); await p.waitForTimeout(600);
  await p.click('[data-chapter="2"]'); await p.waitForTimeout(300);
  const st = await p.evaluate(() => ({ state: document.querySelector('[data-story-screen]').dataset.state, img: document.querySelector('[data-story-still]').getAttribute('src'), title: document.querySelector('[data-story-title]').textContent }));
  ok('reduced motion: story switches straight to the matching still and downloads no video', st.state === 'stills' && st.img.endsWith('chapter-3.jpg') && st.title === 'Hands reach in' && vids.length === 0, { ...st, vids });
  await c.close();
}

// ── Story recording ──────────────────────────────────────────────────────────────────────────────────────────────
const storyState = (p) => p.evaluate(() => { const v = document.querySelector('[data-story-video]'); return { state: document.querySelector('[data-story-screen]').dataset.state, t: +v.currentTime.toFixed(2), paused: v.paused, rate: v.playbackRate, n: document.querySelector('[data-story-n]').textContent, title: document.querySelector('[data-story-title]').textContent, src: v.getAttribute('src'), sel: document.querySelector('[data-chapter][aria-selected="true"]').dataset.chapter }; });
{
  const { c, p } = await ctx();
  const vids = []; p.on('request', (r) => { if (r.url().endsWith('christmas-journey.webm')) vids.push(r.url()); });
  await settleHero(p);
  ok('story video is not requested while far from the section', vids.length === 0 && !(await storyState(p)).src);
  const credit = await p.locator('.story__credit').innerText();
  ok('no development narration; accurate credit that does not promise a live demo', !/Still images|demo|interactive/i.test(await p.locator('.story').innerText()) && /Silent recording of Christmas Magic/.test(credit), credit);
  await p.locator('.story').scrollIntoViewIfNeeded();
  await p.waitForFunction(() => document.querySelector('[data-story-screen]').dataset.state === 'ready', null, { timeout: 15000 }).catch(() => {});
  const times = await p.evaluate(async () => (await import('/src/content/story-timeline.json')).default.chapters);
  const s0 = await storyState(p);
  ok('the recording loads near the section and rests on step 1', s0.state === 'ready' && Math.abs(s0.t - times[0]) < 0.1 && s0.paused, s0);
  await p.screenshot({ path: `${out}/screens/384-story-step1.png` });
  // Forward one step: fast-forward through the footage, then settle on the step's moment.
  const seen = new Set(); let moving = false, maxRate = 0;
  await p.click('[data-chapter="2"]');
  for (let i = 0; i < 60; i++) { const s = await storyState(p); seen.add(s.title); if (s.state === 'moving') { moving = true; maxRate = Math.max(maxRate, s.rate); } if (s.state === 'ready' && !s.paused === false && i > 2) break; await p.waitForTimeout(100); }
  const s2 = await storyState(p);
  ok('next step plays the footage in between at a faster rate, then settles on its moment', moving && maxRate >= 1.5 && maxRate <= 4 && s2.paused && Math.abs(s2.t - times[2]) < 0.1, { moving, maxRate, s2 });
  ok('step text follows the moment on screen (passes step 2 on the way to step 3)', seen.has('Guided inside') && s2.title === 'Hands reach in' && s2.n === '3', [...seen]);
  await p.screenshot({ path: `${out}/screens/384-story-step3.png` });
  // Back: fade and jump, never reverse playback.
  await p.click('[data-chapter="0"]'); await p.waitForTimeout(700);
  const sb = await storyState(p);
  ok('previous step jumps back to its moment', sb.paused && Math.abs(sb.t - times[0]) < 0.1 && sb.title === 'Open the link', sb);
  // Rapid selection: the last choice wins and nothing is left half-way.
  for (const i of [3, 1, 4, 2, 4]) { await p.click(`[data-chapter="${i}"]`); await p.waitForTimeout(60); }
  await p.waitForFunction(() => document.querySelector('[data-story-screen]').dataset.state === 'ready' && document.querySelector('[data-story-video]').paused, null, { timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(300);
  const sr = await storyState(p);
  ok('rapid selection ends exactly on the last chosen step', sr.sel === '4' && sr.paused && Math.abs(sr.t - times[4]) < 0.1 && sr.title === 'Your message', sr);
  await p.screenshot({ path: `${out}/screens/384-story-step5.png` });
  // A multi-step move never cuts: any skip in the footage happens under the short fade.
  await p.click('[data-chapter="0"]'); await p.waitForTimeout(700);
  await p.evaluate(() => { window.__samples = []; const v = document.querySelector('[data-story-video]'), sc = document.querySelector('[data-story-screen]'); const tick = () => { window.__samples.push([+v.currentTime.toFixed(2), sc.classList.contains('is-jumping') || getComputedStyle(v).opacity < 0.5]); if (window.__samples.length < 400) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  await p.click('[data-chapter="4"]');
  await p.waitForFunction((t5) => document.querySelector('[data-story-screen]').dataset.state === 'ready' && document.querySelector('[data-story-video]').paused && Math.abs(document.querySelector('[data-story-video]').currentTime - t5) < 0.2, times[4], { timeout: 8000 }).catch(() => {});
  const cuts = await p.evaluate(() => { const s = window.__samples, out = []; for (let i = 1; i < s.length; i++) if (s[i][0] - s[i - 1][0] > 1.5 && !(s[i][1] || s[i - 1][1])) out.push([s[i - 1], s[i]]); return { cuts: out, faded: s.some((x) => x[1]), n: s.length }; });
  ok('a multi-step move (1 → 5) never cuts: the skip ahead happens under a short fade', cuts.cuts.length === 0 && cuts.faded, cuts);
  // Hidden tab during a move: playback stops on the chosen moment.
  await p.click('[data-chapter="0"]'); await p.waitForTimeout(700); await p.click('[data-chapter="1"]'); await p.waitForTimeout(150);
  const busy0 = await storyState(p);
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await p.waitForTimeout(300);
  const hid = await storyState(p);
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  ok('a hidden tab stops playback on the chosen moment', busy0.state === 'moving' && hid.paused && Math.abs(hid.t - times[1]) < 0.1, { busy0, hid });
  // Browsing stays responsive during a move: a tap on a link still navigates.
  await p.click('[data-chapter="0"]'); await p.waitForTimeout(500); await p.click('[data-chapter="4"]');
  await p.waitForTimeout(150);
  const busy = await storyState(p);
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(600);
  const away = await storyState(p);
  ok('scrolling away during a move stops playback on the chosen moment', busy.state === 'moving' && away.paused && Math.abs(away.t - times[4]) < 0.1, { busy, away });
  await p.evaluate(() => document.querySelector('.story').scrollIntoView()); await p.waitForTimeout(300);
  await p.click('[data-chapter="0"]'); await p.waitForTimeout(500); await p.click('[data-chapter="2"]'); await p.waitForTimeout(120);
  const t0 = Date.now(); await p.click('.story__credit a'); await p.waitForURL('**/templates/christmas-magic'); const navMs = Date.now() - t0;
  ok('a link tapped during a move responds at once', navMs < 1500, { navMs });
  await p.goBack(); await p.waitForTimeout(800);
  ok('Back returns to the homepage with the story usable', (await p.locator('[data-story]').count()) === 1 && errors.length === 0, errors);
  await c.close();
}
{
  const { c, p } = await ctx();
  await c.route('**/media/story/christmas-journey.webm', (r) => r.abort());
  await settleHero(p);
  await p.locator('.story').scrollIntoViewIfNeeded(); await p.waitForTimeout(2500);
  await p.click('[data-chapter="3"]'); await p.waitForTimeout(400);
  const f = await p.evaluate(() => ({ state: document.querySelector('[data-story-screen]').dataset.state, fail: !document.querySelector('[data-story-fail]').hidden, img: document.querySelector('[data-story-still]').getAttribute('src'), loaded: document.querySelector('[data-story-still]').naturalWidth > 0, title: document.querySelector('[data-story-title]').textContent }));
  ok('media failure: the matching still appears, with a quiet note, and steps keep working', f.state === 'stills' && f.fail && f.img.endsWith('chapter-4.jpg') && f.title === 'The gift opens', f);
  await p.locator('.story').screenshot({ path: `${out}/screens/384-story-media-failure.png` });
  await c.close();
}

// ── Made personal and For your guests ────────────────────────────────────────────────────────────────────────────
{
  const { c, p } = await ctx();
  await settleHero(p);
  await p.locator('[data-persona]').scrollIntoViewIfNeeded(); await p.waitForTimeout(400);
  const letter = () => p.locator('[data-persona-letter]').innerText();
  const before = await letter();
  await p.getByRole('radio', { name: 'Party' }).click(); await p.waitForTimeout(450);
  const party = await letter();
  ok('choosing a wording visibly changes the example (and which detail lines appear)', party !== before && /Dress code/i.test(party) && !/Dress code/i.test(before), { before, party });
  await p.getByRole('tab', { name: 'Music' }).click(); await p.waitForTimeout(200);
  ok('choosing a part highlights it on the example', (await p.locator('[data-persona-letter]').getAttribute('data-focus')) === 'music');
  await p.getByRole('radio', { name: 'Your track' }).click(); await p.waitForTimeout(450);
  ok('music choice changes the example without playing audio', /A track you supply/.test(await letter()) && (await p.locator('[data-persona] audio').count()) === 0);
  await p.getByRole('tab', { name: 'Replies' }).click();
  ok('WhatsApp reply is shown as available; the built-in form is labelled Planned', /Reply on WhatsApp/.test(await letter()) && /Planned/i.test(await p.locator('[data-persona-options]').innerText()));
  await p.getByRole('radio', { name: /^Form/ }).click(); await p.waitForTimeout(450);
  ok('the planned reply form is labelled locally on the example', /Planned/i.test(await letter()) && /Will you join us/.test(await letter()));
  await p.getByRole('tab', { name: 'Music' }).focus(); await p.keyboard.press('ArrowRight');
  ok('parts work with arrow keys', (await p.evaluate(() => document.activeElement.textContent)) === 'Replies');
  const persona = await p.locator('[data-persona]').innerText();
  ok('no section-wide development disclaimer and no editor promise', !/not an editor|disclaimer|demo|edit it yourself/i.test(persona), persona.slice(0, 200));
  await p.locator('[data-persona]').screenshot({ path: `${out}/screens/384-made-personal.png` });
  const g = await p.locator('.guestx').innerText();
  ok('guests section: four short benefits with symbols and the honest device line', (await p.locator('.guestx__step svg').count()) === 4 && /Open through a link/.test(g) && /Reply easily/.test(g) && /still to come/.test(g) && !/every phone|any device|all devices|works everywhere/i.test(g), g);
  await p.locator('.guestx').screenshot({ path: `${out}/screens/384-for-your-guests.png` });
  await c.close();
}

// ── WhatsApp destinations and prepared messages ──────────────────────────────────────────────────────────────────
{
  const { c, p } = await ctx();
  const msg = (href) => decodeURIComponent(href.slice(WA.length));
  await settleHero(p);
  const band = await p.locator('.enquiry-band a[data-handoff-inline="whatsapp"]').getAttribute('href');
  ok('homepage WhatsApp opens wa.me/23058037538 with a general prepared message', band.startsWith(WA) && /know more about your interactive invitations/.test(msg(band)), band);
  await p.goto(base + '/templates/christmas-magic'); await p.waitForTimeout(500);
  const det = await p.locator('a[data-handoff-inline="whatsapp"]').first().getAttribute('href');
  ok('template page message names the chosen template', det.startsWith(WA) && /"Christmas Magic" template/.test(msg(det)), msg(det));
  await p.goto(base + '/templates/holi'); await p.waitForTimeout(500);
  const con = await p.locator('a[data-handoff-inline="whatsapp"]').first().getAttribute('href');
  ok('concept page message names the design (not a template)', con.startsWith(WA) && /design/.test(msg(con)) && !/template/.test(msg(con)), msg(con));
  await p.goto(base + '/custom'); await p.waitForTimeout(500);
  const cus = await p.locator('a[data-handoff-inline="whatsapp"]').first().getAttribute('href');
  ok('custom request message carries the custom context', cus.startsWith(WA) && /custom interactive invitation/.test(msg(cus)), msg(cus));
  await p.goto(base + '/contact'); await p.waitForTimeout(500);
  const contact = await p.locator('main').innerText();
  ok('contact page: WhatsApp connected with its symbol and number; email still honestly unpublished', /\+230 5803 7538/.test(contact) && /Business email not published yet/.test(contact) && (await p.locator('a[data-handoff-inline="whatsapp"] svg').count()) === 1, contact.slice(0, 400));
  await p.screenshot({ path: `${out}/screens/384-contact.png`, fullPage: true });
  await p.goto(base + '/templates/christmas-magic'); await p.waitForTimeout(500);
  await p.locator('[data-enquire]').first().click(); await p.waitForTimeout(700);
  const sheet = await p.evaluate(() => { const d = document.querySelector('dialog.enquiry'); const acts = [...d.querySelectorAll('.sheet__actions > *')].map((e) => e.dataset.handoff ?? e.dataset.unavailable ?? e.className); return { acts, wa: d.querySelector('[data-handoff="whatsapp"]')?.getAttribute('href'), text: d.innerText }; });
  ok('enquiry sheet: WhatsApp is the first, working action while the forms are not connected', sheet.acts[0] === 'whatsapp' && sheet.wa.startsWith(WA) && /"Christmas Magic" template/.test(msg(sheet.wa)), sheet.acts);
  ok('forms keep an accurate "Not connected yet" state; WhatsApp no longer does', /Not connected yet/.test(sheet.text) && !/WhatsApp\s*Not connected/i.test(sheet.text), sheet.text.slice(0, 300));
  const [popup] = await Promise.all([c.waitForEvent('page').catch(() => null), p.locator('dialog [data-handoff="whatsapp"]').click()]);
  await popup?.close().catch(() => {});
  const status = await p.locator('[data-handoff-status]').innerText();
  ok('after tapping, the site says the message is sent only when the visitor presses Send', /sent only when you press Send/.test(status), status);
  await p.screenshot({ path: `${out}/screens/384-enquiry-sheet.png` });
  await p.keyboard.press('Escape');
  let notConnected = 0;
  for (const path of ['/', '/contact', '/custom', '/templates/christmas-magic', '/how-it-works']) { await p.goto(base + path); await p.waitForTimeout(300); notConnected += await p.getByText(/WhatsApp not connected/i).count(); }
  ok('no page says WhatsApp is not connected', notConnected === 0, notConnected);
  await c.close();
}

// ── Layout at phone widths and desktop ───────────────────────────────────────────────────────────────────────────
{
  const { c, p } = await ctx();
  for (const [w, h] of [[360, 740], [384, 832], [412, 915], [1280, 800]]) {
    await p.setViewportSize({ width: w, height: h });
    for (const path of ['/', '/how-it-works', '/contact', '/custom']) {
      await p.goto(base + path + (path === '/' ? '?hx=played' : '')); await p.waitForTimeout(400);
      const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      ok(`${w} ${path} no horizontal overflow`, o <= 1, o);
    }
    for (const sel of ['.story', '[data-persona]', '.guestx']) {
      await p.goto(base + '/?hx=played'); await p.waitForTimeout(600);
      await p.locator(sel).scrollIntoViewIfNeeded(); await p.waitForTimeout(sel === '.story' ? 1800 : 500);
      if (w !== 384) await p.locator(sel).screenshot({ path: `${out}/screens/${w}-${sel.replace(/\W/g, '')}.png` });
    }
  }
  await c.close();
}

await b.close();
ok('no page errors', errors.length === 0, errors);
writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 2));
const passed = results.filter((r) => r.pass).length;
console.log(`${passed}/${results.length}`);
process.exit(passed === results.length ? 0 : 1);
