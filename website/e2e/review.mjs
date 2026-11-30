// NOTE (30 Nov 2026): parts of this older check still target the pre-v7 video hero (.hero-media__video) and the
// unconfigured WhatsApp state, so it is stale and not part of the current suite; see e2e/integrated-review.mjs,
// e2e/home-hero.mjs and e2e/home-refinements.mjs.
// 1 Dec 2026: the account and saved-design expectations (section 5) are current; each section now runs on its own, the
// video-hero sections are skipped (LEGACY_HERO=1 runs them), and the remaining stale public-site checks report FAIL.
// Review checks for the public website (desktop Chromium; phone sizes are emulated viewports, not physical phones).
//   CONFIGURED build:  VITE_WHATSAPP_NUMBER=10000000000 VITE_SURVEY_URL=https://docs.google.com/forms/d/e/TEST-FORM-ID/viewform \
//                      VITE_SURVEY_TEMPLATE_FIELD=entry.1000000 npx vite build && npm run preview
//                      BASE=http://127.0.0.1:4190 MODE=configured node e2e/review.mjs
//   UNCONFIGURED:      VITE_WHATSAPP_NUMBER= npm run dev (blanks the committed number in .env), then
//                      BASE=http://127.0.0.1:5190 MODE=unconfigured node e2e/review.mjs
// The test values above are placeholders, not business contacts; external links are blocked and never opened.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4190';
const MODE = process.env.MODE ?? 'configured';
const OUT = process.env.OUT ?? `e2e/out/${MODE}`;
mkdirSync(`${OUT}/shots`, { recursive: true });
const VIEWPORTS = [[360, 740], [384, 832], [412, 915], [1280, 720], [1920, 1080]];
const results = [];
const ok = (name, pass, detail) => { results.push({ name, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${detail !== undefined ? ' ' + JSON.stringify(detail).slice(0, 220) : ''}`); };

const browser = await chromium.launch();
const errors = [];
const DEV = MODE === 'unconfigured'; // dev server: has the development-only preview shell
async function ctx(opts = {}, { shell = false } = {}) {
  const c = await browser.newContext({ viewport: { width: 384, height: 832 }, ...opts });
  // The general checks exercise the site itself; on the dev server, select Desktop preview so wide viewports show the
  // responsive layout. The shell has its own checks below.
  if (DEV && !shell) await c.addInitScript(() => { try { localStorage.setItem('enveloped.dev.preview', 'desktop'); } catch {} });
  await c.route(/^https:\/\/(wa\.me|docs\.google\.com|forms\.gle)\//, (r) => r.abort());
  c.on('page', (pg) => { pg.on('pageerror', (e) => errors.push(String(e))); });
  return c;
}
const revealAll = (p) => p.evaluate(() => document.querySelectorAll('[data-reveal]').forEach((e) => e.classList.add('is-revealed')));
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const settle = (p, ms = 450) => p.waitForTimeout(ms);
// Each numbered section runs on its own: a stale section (see the note at the top) is recorded as a failure with its
// error, and the remaining sections still run.
async function section(label, fn) {
  try { await fn(); } catch (e) { ok(`section ${label} ran to completion`, false, String(e).split('\n')[0]); }
}

// 1. Layout at each viewport: screenshots + horizontal overflow on the main routes.
await section('1', async () => {
  const c = await ctx();
  const p = await c.newPage();
  for (const [w, h] of VIEWPORTS) {
    await p.setViewportSize({ width: w, height: h });
    const over = {};
    for (const [route, name] of [['/', 'home'], ['/templates', 'templates'], ['/templates/christmas-magic', 'detail'], ['/templates/red-envelope', 'concept'], ['/custom', 'custom'], ['/favourites', 'favourites'], ['/account', 'account'], ['/how-it-works', 'how'], ['/privacy', 'privacy'], ['/nope', '404']]) {
      await p.goto(BASE + route, { waitUntil: 'networkidle' });
      await settle(p, 1300);
      await revealAll(p);
      over[name] = await overflow(p);
      if (['home', 'templates', 'detail', 'concept'].includes(name) || (w === 384 && ['custom', 'favourites', 'account', '404'].includes(name))) {
        await p.screenshot({ path: `${OUT}/shots/${w}x${h}-${name}.png` });
      }
      if (name === 'home' && (w === 384 || w === 1280)) await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } document.querySelectorAll('img[loading="lazy"]').forEach((i) => { i.loading = 'eager'; }); scrollTo(0, 0); await new Promise((r) => setTimeout(r, 600)); });
      if (name === 'home' && (w === 384 || w === 1280)) await p.screenshot({ path: `${OUT}/shots/${w}x${h}-home-full.png`, fullPage: true });
    }
    const bad = Object.entries(over).filter(([, v]) => v > 0);
    ok(`no horizontal overflow at ${w}x${h}`, bad.length === 0, bad.length ? bad : undefined);
    const nav = await p.evaluate(() => ({ menuBtn: getComputedStyle(document.querySelector('.site-header__menu')).display !== 'none', nav: getComputedStyle(document.querySelector('.site-nav')).display !== 'none' }));
    ok(`header layout at ${w}x${h} (${w >= 1024 ? 'desktop nav' : 'menu button'})`, w >= 1024 ? nav.nav && !nav.menuBtn : nav.menuBtn && !nav.nav, nav);
  }
  const notFound = await p.goto(BASE + '/nope').then(() => p.locator('h1').textContent());
  ok('unknown address shows the helpful not-found page', /empty/i.test(notFound ?? ''), notFound);
  await c.close();
});

// 1b. Hero animation, story and personalisation example.
// Stale since the v7 hero (no video): skipped unless LEGACY_HERO=1; the current hero is checked by e2e/home-hero.mjs
// and e2e/home-refinements.mjs.
if (process.env.LEGACY_HERO !== '1') console.log('SKIP 1b: pre-v7 video hero checks (see e2e/home-hero.mjs)');
else {
  const c = await ctx(); const p = await c.newPage();
  for (const [w, h] of [[360, 740], [384, 832]]) {
    await p.setViewportSize({ width: w, height: h });
    await p.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('.hero a[href="/templates"]');
    const fold = await p.evaluate(() => ({ h1: document.querySelector('.hero h1').getBoundingClientRect().bottom, cta: document.querySelector('.hero a[href="/templates"]').getBoundingClientRect().bottom, h: innerHeight }));
    ok(`hero ${w}x${h}: headline and main browsing action sit above the fold`, fold.h1 < fold.h && fold.cta < fold.h, fold);
  }
  await p.setViewportSize({ width: 384, height: 832 });
  await p.goto(`${BASE}/`, { waitUntil: 'networkidle' }); await settle(p, 1500);
  const hero = await p.evaluate(() => {
    const v = document.querySelector('.hero-media__video');
    return { still: !!document.querySelector('.hero-media__still')?.complete, video: !!v, muted: v?.muted, controls: v?.controls, loop: v?.loop, playing: document.querySelector('[data-hero-media]').classList.contains('is-playing') && !v.paused,
      plays: [...document.querySelectorAll('.hero a, .hero button')].filter((e) => /play/i.test(e.textContent)).length, oldEnvelope: document.querySelectorAll('.env, .env__card').length };
  });
  ok('hero: still image in place, muted looping video without controls plays, no Play control, old CSS envelope gone', hero.still && hero.video && hero.muted && !hero.controls && hero.loop && hero.playing && hero.plays === 0 && hero.oldEnvelope === 0, hero);
  // Pauses off screen, resumes on return; pauses while the tab is hidden.
  await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await settle(p, 600);
  const offscreen = await p.evaluate(() => document.querySelector('.hero-media__video').paused);
  await p.evaluate(() => scrollTo(0, 0)); await settle(p, 600);
  const back = await p.evaluate(() => !document.querySelector('.hero-media__video').paused);
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
  await settle(p, 200);
  const hidden = await p.evaluate(() => document.querySelector('.hero-media__video').paused);
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });
  await settle(p, 300);
  const visible = await p.evaluate(() => !document.querySelector('.hero-media__video').paused);
  ok('hero video pauses off screen and in a hidden tab, and resumes', offscreen && back && hidden && visible, { offscreen, back, hidden, visible });
  // Visiting another page does not restart the entrance.
  await settle(p, 2500);
  const t0 = await p.evaluate(() => document.querySelector('.hero-media__video').currentTime);
  await p.click('.hero a[href="/templates"]'); await p.waitForURL('**/templates'); await settle(p, 400);
  await p.goBack(); await p.waitForURL(/\/$/); await settle(p, 900);
  const t1 = await p.evaluate(() => document.querySelector('.hero-media__video').currentTime);
  ok('returning home resumes the animation instead of restarting the entrance', t0 > 1.5 && t1 >= t0 - 0.2, { t0, t1 });
  await p.locator('.story').scrollIntoViewIfNeeded();
  // 30 Nov 2026: four approved illustrations (e2e/home-refinements.mjs covers them fully); here: the step and its text.
  await p.click('[data-chapter="3"]'); await settle(p, 600);
  const story = await p.evaluate(() => {
    const tab = document.querySelector('[data-chapter="3"]').getBoundingClientRect(); const img = document.querySelector('.story-shot.is-on .story-shot__img'); const txt = document.querySelector('[data-story-title]');
    return { sel: document.querySelector('[data-chapter="3"]').getAttribute('aria-selected'), loaded: img.complete && img.naturalWidth > 0, title: txt.textContent, gap: Math.round(txt.getBoundingClientRect().top - tab.bottom), inView: img.getBoundingClientRect().top < innerHeight };
  });
  ok('story: a tapped step shows its illustration with the explanation right beside it', story.sel === 'true' && story.loaded && story.title === 'Read' && story.gap < 400 && story.inView, story);
  await p.getByRole('tab', { name: 'Music' }).click();
  const part = await p.evaluate(() => ({ focus: document.querySelector('[data-persona-letter]').dataset.focus, hint: document.querySelector('.persona__hint').textContent, tag: document.querySelector('.pl__tag')?.textContent }));
  ok('personalisation example highlights the chosen part and is labelled as an example', part.focus === 'music' && /background/.test(part.hint) && /example/i.test(part.tag ?? ''), part);
  await c.close();
}

// 1b2. Hero fallback: if the video cannot load, the still image stays and nothing breaks.
// Stale since the v7 hero (no video): skipped unless LEGACY_HERO=1; the current hero is checked by e2e/home-hero.mjs
// and e2e/home-refinements.mjs.
if (process.env.LEGACY_HERO !== '1') console.log('SKIP 1b2: pre-v7 video hero checks (see e2e/home-hero.mjs)');
else {
  const c = await ctx(); await c.route(/\/media\/hero\/.*\.(mp4|webm)$/, (r) => r.abort());
  const p = await c.newPage(); await p.goto(`${BASE}/`, { waitUntil: 'networkidle' }); await settle(p, 1200);
  const fb = await p.evaluate(() => ({ still: document.querySelector('.hero-media__still').naturalWidth, playing: document.querySelector('[data-hero-media]').classList.contains('is-playing'), stillOpacity: getComputedStyle(document.querySelector('.hero-media__still')).opacity }));
  ok('hero fallback: blocked video leaves the still image showing, no controls appear', fb.still > 0 && !fb.playing && fb.stillOpacity === '1', fb);
  await c.close();
}

// 1c. Home carousel: position indicator and buttons; opening a design and Back restores page and carousel position.
await section('1c', async () => {
  const c = await ctx(); const p = await c.newPage();
  await p.goto(`${BASE}/`, { waitUntil: 'networkidle' }); await settle(p, 1200);
  await p.locator('[data-rail-nav]').scrollIntoViewIfNeeded(); await settle(p, 300);
  const before = await p.locator('[data-rail-pos]').textContent();
  await p.click('[data-rail-step="1"]'); await settle(p, 900);
  const after = await p.evaluate(() => ({ pos: document.querySelector('[data-rail-pos]').textContent, left: Math.round(document.querySelector('[data-rail]').scrollLeft) }));
  ok('carousel shows its position and the Next button moves one design', before === '1' && after.pos === '2' && after.left > 50, { before, after });
  const card = p.locator('.rail .card__link[href="/templates/festival-of-lights"]');
  await card.hover(); await settle(p, 300); // Playwright may scroll before clicking; measure where the tap happens
  const y0 = await p.evaluate(() => Math.round(scrollY));
  const named = await p.evaluate(() => { const seen = []; new MutationObserver(() => document.querySelectorAll('[data-morph-key]').forEach((e) => { if (e.style.viewTransitionName === 'template-art') seen.push(e.closest('.rail') ? 'rail' : e.closest('.detail') ? 'detail' : 'other'); })).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['style'], childList: true }); window.__morphSeen = seen; return true; });
  await card.click(); await p.waitForURL('**/festival-of-lights'); await settle(p, 700);
  const fwd = await p.evaluate(() => window.__morphSeen?.slice() ?? []);
  await p.goBack(); await p.waitForURL(/\/$/); await settle(p, 800);
  const back = await p.evaluate(() => ({ y: Math.round(scrollY), pos: document.querySelector('[data-rail-pos]').textContent, left: Math.round(document.querySelector('[data-rail]').scrollLeft) }));
  ok('carousel card morphs from the tapped copy; Back restores the page and carousel position', named && fwd[0] === 'rail' && Math.abs(back.y - y0) <= 4 && back.pos === '2' && Math.abs(back.left - after.left) <= 4, { fwd: fwd.slice(0, 2), y0, back });
  await c.close();
});

// 2. Categories, filters and the empty state (mobile).
await section('2', async () => {
  const c = await ctx(); const p = await c.newPage();
  await p.goto(`${BASE}/templates`, { waitUntil: 'networkidle' });
  const all = await p.locator('[data-results] .card:not(.card--custom)').count();
  await p.click('[data-occasion="christmas"]');
  const xmas = await p.locator('[data-results] .card').allTextContents();
  ok('Christmas category shows Christmas Magic only', xmas.length === 1 && /Christmas Magic/.test(xmas[0]), { all, xmas: xmas.length });
  ok('category is kept in the address', new URL(p.url()).searchParams.get('occasion') === 'christmas', p.url());
  await p.goto(`${BASE}/templates?occasion=ganesh-chaturthi`, { waitUntil: 'networkidle' });
  const chipsShown = await p.locator('[data-occasion]').allTextContents();
  const empty = await p.locator('.empty h2').textContent();
  ok('category without designs shows an honest empty state with a custom-request route', /No Ganesh Chaturthi designs yet/.test(empty ?? '') && await p.locator('.empty a[href="/custom"]').count() === 1, empty);
  await settle(p, 700);
  await p.screenshot({ path: `${OUT}/shots/384x832-empty-category.png` });
  ok('chips list only occasions with designs (plus the one being viewed)', !chipsShown.includes('Thaipoosam Cavadee') && chipsShown.includes('Christmas'), chipsShown);
  await p.click('[data-occasion=""]'); await settle(p, 500);
  await p.click('[data-open-filter]');
  await settle(p, 450);
  const sheetOpen = await p.evaluate(() => document.querySelector('#filter-sheet').open);
  await p.check('input[name="status"][value="concept"]', { force: true });
  const applyLabel = await p.locator('[data-filter-apply]').textContent();
  await settle(p, 400);
  await p.screenshot({ path: `${OUT}/shots/384x832-filter-sheet.png` });
  await p.click('[data-filter-apply]');
  await settle(p, 600);
  const concepts = await p.locator('[data-results] .status').allTextContents();
  ok('filter panel narrows to concepts and reports the count', sheetOpen && /Show 5 results/.test(applyLabel ?? '') && concepts.every((t) => /concept/i.test(t)) && concepts.length === 5, { applyLabel, n: concepts.length });
  await p.click('[data-open-filter]'); await settle(p, 400); await p.keyboard.press('Escape'); await settle(p, 400);
  const focusBack = await p.evaluate(() => document.activeElement?.matches('[data-open-filter]'));
  ok('Escape closes the filter panel and returns focus to its button', focusBack && !(await p.evaluate(() => document.querySelector('#filter-sheet').open)));
  await c.close();
});

// 3. Open a template and return to the same browsing position (in-page link and browser Back), plus a deep link.
await section('3', async () => {
  const c = await ctx(); const p = await c.newPage();
  await p.goto(`${BASE}/templates`, { waitUntil: 'networkidle' });
  const card = p.locator('.card__link[href="/templates/birthday-surprise"]');
  await card.scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, 120)); await settle(p);
  // Hover first: Playwright may scroll a target into view before clicking; measure the position the visitor taps from.
  await card.hover(); await settle(p, 300);
  const y0 = await p.evaluate(() => Math.round(scrollY));
  await card.click(); await p.waitForURL('**/templates/birthday-surprise'); await settle(p);
  const backText = (await p.locator('[data-back]').textContent())?.trim();
  await p.click('[data-back]'); await p.waitForURL(/\/templates$/); await settle(p, 600);
  const y1 = await p.evaluate(() => Math.round(scrollY));
  ok('"Back to templates" returns to the same scroll position', Math.abs(y1 - y0) <= 4 && backText === 'Back to templates', { y0, y1, backText });
  await card.hover(); await settle(p, 300);
  const y0b = await p.evaluate(() => Math.round(scrollY));
  await card.click(); await p.waitForURL('**/birthday-surprise'); await settle(p);
  await p.goBack(); await p.waitForURL(/\/templates$/); await settle(p, 600);
  const y2 = await p.evaluate(() => Math.round(scrollY));
  ok('browser Back returns to the same scroll position', Math.abs(y2 - y0b) <= 4 && y2 > 300, { y0b, y2 });
  await p.goForward(); await p.waitForURL('**/birthday-surprise'); await settle(p);
  ok('browser Forward reopens the template at the top', (await p.evaluate(() => scrollY)) < 5 && /Birthday Surprise/.test(await p.locator('h1').textContent()));
  // Repeated taps: rapid double activation must not break routing.
  await p.goto(`${BASE}/templates`, { waitUntil: 'networkidle' });
  await p.locator('.card__link[href="/templates/christmas-magic"]').dblclick();
  await p.waitForURL('**/christmas-magic'); await settle(p, 700);
  ok('double tap on a card opens the template once', (await p.locator('h1').count()) === 1 && /Christmas Magic/.test(await p.locator('h1').textContent()));
  await p.click('.site-header__logo'); await p.waitForURL(/\/$/); await settle(p, 700);
  await p.evaluate(() => scrollTo(0, 900)); await settle(p, 300);
  const histLen = await p.evaluate(() => history.length);
  await p.click('.site-header__logo'); await settle(p, 1200);
  ok('tapping the logo on the home page scrolls back to the top without a duplicate history entry', (await p.evaluate(() => scrollY)) < 5 && (await p.evaluate(() => history.length)) === histLen);
  // Deep link (fresh visit): the return link opens the collection rather than leaving the site.
  const d = await c.newPage();
  await d.goto(`${BASE}/templates/christmas-magic`, { waitUntil: 'networkidle' });
  await d.click('[data-back]'); await d.waitForURL(/\/templates$/);
  ok('return link on a deep-linked template opens the collection', new URL(d.url()).pathname === '/templates');
  await c.close();
});

// 4. Concepts are not mistaken for playable templates.
await section('4', async () => {
  const c = await ctx(); const p = await c.newPage();
  await p.goto(`${BASE}/templates/red-envelope`, { waitUntil: 'networkidle' });
  const info = await p.evaluate(() => ({
    badge: document.querySelector('.detail__badges .badge')?.textContent,
    hint: document.querySelector('.detail__hint')?.textContent,
    note: document.querySelector('.preview-note')?.textContent,
    cta: document.querySelector('.detail__cta [data-enquire]')?.textContent?.trim(),
  }));
  ok('concept detail is labelled Design concept / not orderable', info.badge === 'Design concept' && /not orderable/.test(info.hint) && /Concept illustration/.test(info.note) && info.cta === 'Ask about Red Envelope', info);
  await p.goto(`${BASE}/templates/christmas-magic`, { waitUntil: 'networkidle' });
  const xm = await p.evaluate(() => ({ note: document.querySelector('.preview-note')?.textContent, gallery: document.querySelectorAll('.gallery img').length }));
  ok('Christmas Magic preview is labelled as a still image', /Still image/.test(xm.note) && xm.gallery === 4, xm);
  let plays = [];
  for (const r of ['/', '/templates', '/templates/christmas-magic', '/templates/red-envelope']) {
    await p.goto(BASE + r, { waitUntil: 'networkidle' });
    plays = plays.concat(await p.evaluate(() => [...document.querySelectorAll('a,button')].map((e) => e.textContent.trim()).filter((t) => /\bplay\b/i.test(t))));
  }
  ok('no Play buttons or links anywhere', plays.length === 0, plays);
  await c.close();
});

// 5. Saved designs (device only; no account provider configured).
await section('5', async () => {
  const c = await ctx(); const p = await c.newPage();
  await p.goto(`${BASE}/favourites`, { waitUntil: 'networkidle' });
  ok('empty saved-designs state says saving is on this device', /Nothing saved yet/.test(await p.locator('main h2').first().textContent()) && /on this device/.test(await p.locator('[data-storage-info]').textContent()));
  await p.goto(`${BASE}/templates`, { waitUntil: 'networkidle' });
  await p.click('button[data-fav="christmas-magic"]');
  await settle(p, 120);
  const heartToken = await p.locator('.flying-token--heart').count();
  const toast = await p.locator('.toast p').textContent();
  ok('saving a design says it is kept on this device', /on this device/.test(toast) && !/account/i.test(toast), toast);
  ok('a small heart flies to the Saved designs link', heartToken === 1, { heartToken });
  await p.click('button[data-fav="red-envelope"]'); await p.click('button[data-fav="red-envelope"]'); await settle(p, 120);
  const toasts = await p.evaluate(() => ({ regions: document.querySelectorAll('.toast').length, lines: document.querySelectorAll('.toast p').length, text: document.querySelector('.toast p')?.textContent }));
  ok('rapid save/remove replaces the notice instead of piling up', toasts.regions === 1 && toasts.lines === 1 && /Removed Red Envelope/.test(toasts.text ?? ''), toasts);
  ok('heart reflects the saved state and header counts it', (await p.getAttribute('button[data-fav="christmas-magic"]', 'aria-pressed')) === 'true' && (await p.locator('[data-fav-count]').first().textContent()) === '1');
  await p.reload({ waitUntil: 'networkidle' });
  ok('favourite survives a reload (local storage)', (await p.getAttribute('button[data-fav="christmas-magic"]', 'aria-pressed')) === 'true');
  await p.goto(`${BASE}/favourites`, { waitUntil: 'networkidle' });
  ok('saved template appears in Saved designs', (await p.locator('.card-grid .card').count()) === 1);
  await p.screenshot({ path: `${OUT}/shots/384x832-favourites-saved.png` });
  await p.click('button[data-fav="christmas-magic"]'); await settle(p, 700);
  ok('removing the saved design returns to the empty state', /Nothing saved yet/.test(await p.locator('main h2').first().textContent()));
  await p.goto(`${BASE}/account`, { waitUntil: 'networkidle' });
  // Account studio with accounts not configured (production today): honest status, no sign-in control or form,
  // device-saved designs and their controls still reachable (Saved and Settings tabs).
  const acct = await p.evaluate(() => ({ h1: document.querySelector('h1')?.textContent, status: document.querySelector('.studio-intro__text')?.textContent, signIn: [...document.querySelectorAll('main a, main button')].filter((e) => /sign.?in|log.?in|create account/i.test(e.textContent)).length, inputs: document.querySelectorAll('main input[type="password"], main input[type="email"]').length, saved: !!document.querySelector('main a[href="/account/saved"]'), settings: !!document.querySelector('main a[href="/account/settings"]') }));
  ok('/account is its own page: honest status, no sign-in control or fake form, links to saved designs and settings', acct.h1 === 'Your invitation studio' && /Signing in is not available yet/.test(acct.status ?? '') && acct.signIn === 0 && acct.inputs === 0 && acct.saved && acct.settings, acct);
  await p.click('main a[href="/account/settings"]'); await settle(p, 500);
  ok('/account settings keeps the device controls: saving switch and confirmed clearing', await p.locator('[data-device-saving]').count() === 1 && await p.locator('[data-clear-device]').count() === 1);
  await p.goto(`${BASE}/account`, { waitUntil: 'networkidle' });
  const header = await p.evaluate(() => ({ account: document.querySelector('.site-header a[href="/account"]')?.getAttribute('aria-current'), saved: document.querySelector('.site-header [data-saved-target]')?.getAttribute('href') }));
  ok('header has separate Account and Saved designs entries', header.account === 'page' && header.saved === '/favourites', header);
  await c.close();
});

// 6. Enquiry handoffs.
await section('6', async () => {
  const c = await ctx(); const p = await c.newPage();
  await p.goto(`${BASE}/templates/christmas-magic`, { waitUntil: 'networkidle' });
  await p.click('.detail__cta [data-enquire]');
  await settle(p, 150);
  const flying = await p.locator('.flying-token--envelope').count();
  // Sample the token's path: it must stay on screen and end close to the panel's envelope once the sheet settles.
  const path = await p.evaluate(() => new Promise((res) => {
    const pts = []; const t0 = performance.now();
    const tick = () => { const el = document.querySelector('.flying-token--envelope'); if (el) { const r = el.getBoundingClientRect(); pts.push({ x: r.left + r.width / 2, y: r.top + r.height / 2 }); }
      if (performance.now() - t0 < 700 && (el || pts.length === 0)) requestAnimationFrame(tick); else res(pts); };
    tick();
  }));
  await settle(p, 300);
  const tgt = await p.evaluate(() => { const r = document.querySelector('[data-envelope-target]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, open: document.querySelector('[data-envelope-target]').classList.contains('is-open') }; });
  const last = path[path.length - 1];
  const onScreen = path.every((pt) => pt.y > -60 && pt.y < 832 + 10);
  ok('envelope token stays on screen and lands in the panel envelope, which opens', path.length > 3 && onScreen && last && Math.hypot(last.x - tgt.x, last.y - tgt.y) < 40 && tgt.open, { n: path.length, last, tgt });
  await settle(p, 300);
  await p.screenshot({ path: `${OUT}/shots/384x832-enquiry-panel.png` });
  const panel = await p.evaluate(() => ({
    open: document.querySelector('dialog.enquiry')?.open,
    about: document.querySelector('.enquiry__about')?.textContent,
    title: document.querySelector('#enquiry-title')?.textContent,
    button: document.querySelector('.detail__cta [data-enquire]')?.textContent?.trim(),
    survey: document.querySelector('[data-handoff="survey"]')?.getAttribute('href') ?? null,
    surveyTarget: document.querySelector('[data-handoff="survey"]')?.getAttribute('target') ?? null,
    wa: document.querySelector('[data-handoff="whatsapp"]')?.getAttribute('href') ?? null,
    unavailable: [...document.querySelectorAll('dialog.enquiry [data-unavailable]')].map((e) => e.dataset.unavailable),
    text: document.querySelector('dialog.enquiry')?.textContent ?? '',
  }));
  ok('enquiry panel opens for the selected template and explains the survey', panel.open && /Christmas Magic · Christmas/.test(panel.about) && /not a purchase/.test(panel.text) && /reply personally/.test(panel.text) && panel.title === 'Enquire about Christmas Magic' && panel.button === 'Enquire about Christmas Magic', { about: panel.about, title: panel.title, button: panel.button });
  ok('envelope flight runs when the panel opens', flying === 1, { flying });
  if (MODE === 'configured') {
    const s = panel.survey && new URL(panel.survey);
    ok('survey opens externally in a new tab with the template pre-filled', s && s.hostname === 'docs.google.com' && s.searchParams.get('entry.1000000') === 'Christmas Magic' && panel.surveyTarget === '_blank', panel.survey);
    ok('WhatsApp message names the selected template', panel.wa && panel.wa.startsWith('https://wa.me/10000000000?text=') && decodeURIComponent(panel.wa).includes('"Christmas Magic" template (Christmas)'), panel.wa);
    const popup = c.waitForEvent('page');
    await p.click('[data-handoff="survey"]');
    (await popup).close();
    const status = await p.locator('[data-handoff-status]').textContent();
    ok('after opening the survey nothing is claimed as received', /confirms when you submit/.test(status) && !/received|sent/i.test(status), status);
    const popup2 = c.waitForEvent('page');
    await p.click('[data-handoff="whatsapp"]');
    (await popup2).close();
    const status2 = await p.locator('[data-handoff-status]').textContent();
    ok('after opening WhatsApp it does not claim a message was sent', /sent only when you press Send/.test(status2), status2);
  } else {
    ok('unconfigured: survey and WhatsApp show an honest unavailable state (no broken links)', !panel.survey && !panel.wa && panel.unavailable.includes('survey') && panel.unavailable.includes('whatsapp'), panel.unavailable);
  }
  await p.keyboard.press('Escape'); await settle(p, 400);
  ok('Escape closes the enquiry panel', !(await p.evaluate(() => document.querySelector('dialog.enquiry').open)));
  await p.goto(`${BASE}/custom`, { waitUntil: 'networkidle' });
  await p.click('.page-head [data-enquire]'); await settle(p, 500);
  const custom = await p.evaluate(() => ({ about: document.querySelector('.enquiry__about')?.textContent, example: document.querySelector('dialog.enquiry .brief-example blockquote')?.textContent ?? '', optional: /optional/.test(document.querySelector('dialog.enquiry .brief-example')?.textContent ?? ''), survey: document.querySelector('[data-handoff="survey"]')?.getAttribute('href') ?? null }));
  ok('custom request opens its own enquiry with an example brief and says references are optional', /Custom request/.test(custom.about) && custom.example.length > 40 && custom.optional && (MODE !== 'configured' || new URL(custom.survey).searchParams.get('entry.1000000') === 'Custom request'), custom);
  await c.close();
});

// 7. Mobile menu and keyboard.
await section('7', async () => {
  const c = await ctx(); const p = await c.newPage();
  await p.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await p.keyboard.press('Tab');
  ok('first Tab reaches the skip link', await p.evaluate(() => document.activeElement?.classList.contains('skip-link')));
  await p.keyboard.press('Tab');
  await p.keyboard.press('Enter');
  await settle(p, 350);
  const inside = await p.evaluate(() => document.querySelector('#site-menu').open && document.querySelector('#site-menu').contains(document.activeElement));
  await p.screenshot({ path: `${OUT}/shots/384x832-menu.png` });
  await p.keyboard.press('Escape'); await settle(p, 400);
  const returned = await p.evaluate(() => document.activeElement?.matches('[data-open-menu]'));
  ok('menu opens from the keyboard, keeps focus inside, Escape returns focus', inside && returned, { inside, returned });
  await p.click('[data-open-menu]');
  const menuText = await p.locator('#site-menu').textContent();
  ok('menu leads with useful destinations and shows no "Soon" labels', !/\bSoon\b/.test(menuText) && /Saved designs/.test(menuText) && /Custom request/.test(menuText) && /More celebrations/.test(menuText));
  await p.click('#site-menu a[href="/templates?occasion=christmas"]');
  await p.waitForURL('**/templates?occasion=christmas'); await settle(p, 600);
  ok('menu occasion link opens the filtered collection and closes the menu', !(await p.evaluate(() => document.querySelector('#site-menu').open)) && (await p.locator('h1').textContent()) === 'Christmas templates');
  let focusStyle = 'none';
  for (let i = 0; i < 40; i++) {
    await p.keyboard.press('Tab');
    const st = await p.evaluate(() => document.activeElement?.matches('.card__link') ? getComputedStyle(document.activeElement).outlineStyle : null);
    if (st) { focusStyle = st; break; }
  }
  await p.screenshot({ path: `${OUT}/shots/384x832-keyboard-focus.png` });
  ok('keyboard focus is visible on cards', focusStyle !== 'none', focusStyle);
  await c.close();
});

// 8. Reduced motion.
await section('8', async () => {
  const c = await ctx({ reducedMotion: 'reduce' }); const p = await c.newPage();
  await p.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  const r = await p.evaluate(() => {
    const els = [...document.querySelectorAll('[data-reveal]')];
    return { attr: document.documentElement.dataset.motion, hidden: els.filter((e) => getComputedStyle(e).opacity !== '1').length, total: els.length };
  });
  await p.locator('#faq').scrollIntoViewIfNeeded();
  await p.locator('.card__link').first().click(); await settle(p, 200);
  ok('reduced motion: all content visible immediately, navigation still works', r.attr === 'reduce' && r.hidden === 0 && r.total > 10 && /\/templates\//.test(p.url()), r);
  await p.click('.detail__cta [data-enquire]'); await settle(p, 100);
  ok('reduced motion: no envelope flight', (await p.locator('.flying-token').count()) === 0);
  const media = [];
  p.on('request', (rq) => { if (/\/media\/hero\/.*\.(mp4|webm)$/.test(rq.url())) media.push(rq.url()); });
  await p.goto(`${BASE}/`, { waitUntil: 'networkidle' }); await settle(p, 800);
  const hero = await p.evaluate(() => ({ video: document.querySelectorAll('.hero-media video').length, still: document.querySelector('.hero-media__still')?.getAttribute('src') }));
  ok('reduced motion: no video is requested; the settled (open) still is shown', hero.video === 0 && media.length === 0 && /open\.webp$/.test(hero.still ?? ''), { ...hero, media });
  await c.close();
});

// 9. Resizing between phone and desktop on one page.
await section('9', async () => {
  const c = await ctx(); const p = await c.newPage();
  await p.goto(`${BASE}/templates/christmas-magic`, { waitUntil: 'networkidle' });
  const seq = [];
  for (const [w, h] of [[384, 832], [1280, 720], [1920, 1080], [360, 740]]) {
    await p.setViewportSize({ width: w, height: h }); await settle(p, 250);
    seq.push({ w, overflow: await overflow(p), actionBar: await p.evaluate(() => getComputedStyle(document.querySelector('.action-bar')).display !== 'none') });
  }
  ok('resizing keeps the layout intact (action bar only on phones)', seq.every((s) => s.overflow <= 0 && s.actionBar === (s.w < 900)), seq);
  await c.close();
});

// 10. Motion recording (phone viewport) — browse, open a template, return, favourite, enquiry envelope.
await section('10', async () => {
  const c = await ctx({ recordVideo: { dir: `${OUT}/video`, size: { width: 384, height: 832 } } });
  const p = await c.newPage();
  await p.goto(`${BASE}/`, { waitUntil: 'networkidle' }); await settle(p, 27500); // three full hero cycles (8.9 s each)
  for (let i = 0; i < 6; i++) { await p.mouse.wheel(0, 380); await settle(p, 380); }
  await p.goto(`${BASE}/templates`, { waitUntil: 'networkidle' }); await settle(p, 900);
  await p.click('[data-occasion="christmas"]'); await settle(p, 700);
  await p.click('[data-occasion=""]'); await settle(p, 700);
  await p.click('button[data-fav="red-envelope"]'); await settle(p, 900);
  await p.click('.card__link[href="/templates/christmas-magic"]'); await settle(p, 1200);
  await p.mouse.wheel(0, 500); await settle(p, 800);
  await p.click('.detail__cta [data-enquire]'); await settle(p, 1600);
  await p.keyboard.press('Escape'); await settle(p, 500);
  await p.click('[data-back]'); await settle(p, 1200);
  await p.click('[data-open-menu]'); await settle(p, 900);
  await p.keyboard.press('Escape'); await settle(p, 600);
  await c.close();
});

// 11. Development-only mobile preview shell (dev server).
if (DEV) {
  for (const [w, h] of [[1280, 720], [1920, 1080]]) {
    const c = await ctx({ viewport: { width: w, height: h } }, { shell: true });
    const p = await c.newPage();
    await p.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    await p.waitForSelector('iframe.dev-frame');
    const f = p.frameLocator('iframe.dev-frame');
    const frame = p.frames().find((fr) => fr !== p.mainFrame());
    await frame.waitForSelector('.site-header'); await settle(p, 1500);
    const box = await frame.evaluate(() => ({ w: innerWidth, h: innerHeight, overflow: document.documentElement.scrollWidth - innerWidth,
      menuBtn: getComputedStyle(document.querySelector('.site-header__menu')).display !== 'none', nav: getComputedStyle(document.querySelector('.site-nav')).display !== 'none' }));
    const outer = await p.evaluate(() => ({ scroll: document.documentElement.scrollHeight - innerHeight, overflowX: document.documentElement.scrollWidth - innerWidth,
      toggle: [...document.querySelectorAll('[data-preview-mode]')].map((b) => `${b.textContent}:${b.getAttribute('aria-pressed')}`).join(',') }));
    await p.screenshot({ path: `${OUT}/shots/${w}x${h}-mobile-preview.png` });
    ok(`${w}x${h}: defaults to a 384×832 mobile preview showing the mobile layout`, box.w === 384 && box.h === 832 && box.menuBtn && !box.nav && box.overflow <= 0 && outer.toggle === 'Mobile preview:true,Desktop preview:false', { box, outer });
    ok(`${w}x${h}: outer page does not scroll or overflow`, outer.scroll <= 0 && outer.overflowX <= 0, outer);
    if (w === 1280) {
      await frame.evaluate(() => document.querySelectorAll('[data-reveal]').forEach((e) => e.classList.add('is-revealed')));
      await f.locator('.site-footer').scrollIntoViewIfNeeded(); await settle(p, 500);
      const sc = await frame.evaluate(() => ({ y: Math.round(scrollY), max: document.documentElement.scrollHeight - innerHeight, footerTop: Math.round(document.querySelector('.site-footer__base').getBoundingClientRect().bottom) }));
      await frame.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await settle(p, 300);
      const end = await frame.evaluate(() => ({ y: Math.round(scrollY), max: document.documentElement.scrollHeight - innerHeight, baseBottom: Math.round(document.querySelector('.site-footer__base').getBoundingClientRect().bottom), h: innerHeight }));
      ok('mobile preview scrolls vertically to the end of the page without clipping', end.max > 2000 && Math.abs(end.y - end.max) <= 1 && end.baseBottom <= end.h + 1, { sc, end });
      await frame.evaluate(() => window.scrollTo(0, 0));
      await f.locator('[data-open-menu]').click(); await settle(p, 400);
      await f.locator('#site-menu a[href="/templates?occasion=christmas"]').click();
      await frame.waitForURL('**/templates?occasion=christmas'); await settle(p, 600);
      ok('menu navigation inside the preview works and the address is mirrored', new URL(p.url()).search === '?occasion=christmas' && (await f.locator('h1').textContent()) === 'Christmas templates', p.url());
      await f.locator('.card__link[href="/templates/christmas-magic"]').click(); await settle(p, 700);
      const detailUrl = new URL(p.url()).pathname;
      await f.locator('.action-bar [data-enquire]').click(); await settle(p, 600);
      const sheet = await frame.evaluate(() => { const d = document.querySelector('dialog.enquiry'); const r = d.getBoundingClientRect(); return { open: d.open, w: Math.round(r.width), bottom: Math.round(r.bottom) }; });
      await p.screenshot({ path: `${OUT}/shots/${w}x${h}-mobile-preview-enquiry.png` });
      await p.keyboard.press('Escape');
      ok('template page and bottom sheet fit the preview frame', detailUrl === '/templates/christmas-magic' && sheet.open && sheet.w === 384 && sheet.bottom === 832, { detailUrl, sheet });
      await p.goBack(); await settle(p, 700);
      ok('browser Back works inside the preview', new URL(p.url()).pathname === '/templates' && (await f.locator('h1').textContent()) === 'Christmas templates', p.url());
      await p.reload({ waitUntil: 'networkidle' }); await p.waitForSelector('iframe.dev-frame');
      const fr2 = p.frames().find((fr) => fr !== p.mainFrame()); await fr2.waitForSelector('h1');
      ok('reload keeps the current page in the preview', (await fr2.locator('h1').textContent()) === 'Christmas templates');
      await p.click('[data-preview-mode="desktop"]'); await p.waitForLoadState('networkidle'); await settle(p, 800);
      const desk = await p.evaluate(() => ({ frame: !!document.querySelector('iframe.dev-frame'), nav: getComputedStyle(document.querySelector('.site-nav')).display !== 'none', w: innerWidth, label: document.querySelector('[data-preview-mode="desktop"]')?.getAttribute('aria-pressed') }));
      await p.screenshot({ path: `${OUT}/shots/${w}x${h}-desktop-preview.png` });
      ok('toggle switches to the responsive Desktop preview (same page)', !desk.frame && desk.nav && desk.label === 'true' && new URL(p.url()).search === '?occasion=christmas', desk);
      await p.click('[data-preview-mode="mobile"]'); await p.waitForSelector('iframe.dev-frame');
      ok('toggle returns to Mobile preview', await p.locator('iframe.dev-frame').count() === 1);
    }
    await c.close();
  }
  // Real-phone emulation: no frame, the site fills the screen.
  const c = await ctx({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2.6 }, { shell: true });
  const p = await c.newPage();
  await p.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  const phone = await p.evaluate(() => ({ frame: !!document.querySelector('iframe.dev-frame'), toggle: !!document.querySelector('.dev-toggle'), w: document.querySelector('.site-header').getBoundingClientRect().width, overflow: document.documentElement.scrollWidth - innerWidth }));
  ok('on a phone (touch emulation) the site fills the screen with no frame or toggle', !phone.frame && !phone.toggle && phone.w === 412 && phone.overflow <= 0, phone);
  await c.close();
}

await browser.close();
ok('no page errors', errors.length === 0, errors);
writeFileSync(`${OUT}/results.json`, JSON.stringify({ base: BASE, mode: MODE, browser: 'Chromium (playwright-core 1.64.1), headless, desktop emulation', results, errors }, null, 2));
const failed = results.filter((r) => !r.pass).length;
console.log(`${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);

