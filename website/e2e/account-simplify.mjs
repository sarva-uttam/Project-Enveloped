// Before/after screenshots and checks for the account studio simplification (1 December 2026): signed out, signed in
// (empty and with saved designs), the edit-profile screen and photo editor, and the labelled demonstration, at 360,
// 384 and 412 px and desktop 1280 px. Runs against the development-only in-memory account stand-in, so no Docker is
// needed (the real service is checked by e2e/account-stack.mjs). Headless desktop Chromium; screenshots are for the
// owner's visual review, the checks only confirm structure, keyboard access and that nothing overflows.
//   VITE_ACCOUNT_BACKEND=memory npx vite --host 127.0.0.1 --port 5191 --strictPort
//   OUT=docs/evidence/account-simplify-2026-12-01/after CHECK=1 node e2e/account-simplify.mjs
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://127.0.0.1:5191';
const OUT = process.env.OUT ?? 'docs/evidence/account-simplify-2026-12-01/after';
const CHECK = process.env.CHECK === '1';
mkdirSync(OUT, { recursive: true });
const results = []; const errors = [];
const ok = (name, v, detail) => { if (!CHECK) return; results.push({ name, pass: !!v, detail: v ? undefined : detail }); console.log((v ? 'PASS ' : 'FAIL ') + name + (v ? '' : ' ' + JSON.stringify(detail)?.slice(0, 300))); };
const b = await chromium.launch();

async function ctx(w, h) {
  const c = await b.newContext({ viewport: { width: w, height: h } });
  await c.addInitScript(() => { try { localStorage.setItem('enveloped.dev.preview', 'desktop'); sessionStorage.setItem('enveloped.heroOpening', '1'); } catch { /* */ } });
  const p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e)));
  return { c, p };
}
const shot = (p, name) => p.screenshot({ path: `${OUT}/${name}.jpg`, fullPage: true, type: 'jpeg', quality: 82 });
const go = async (p, path) => { await p.goto(BASE + path); await p.waitForTimeout(700); };
const text = (p) => p.locator('main').innerText();
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const small = (p) => p.evaluate(() => [...document.querySelectorAll('main button, main a.btn, main .icon-btn, main input:not([type=hidden]):not(.visually-hidden):not(.switch input), main select, main .switch, main summary')]
  .filter((el) => el.checkVisibility()).map((el) => { const r = el.getBoundingClientRect(); return { t: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30), h: Math.round(r.height) }; }).filter((x) => x.h < 44));
const unnamed = (p) => p.evaluate(() => [...document.querySelectorAll('main .icon-btn, main summary')].filter((el) => el.checkVisibility() && !(el.getAttribute('aria-label') || el.textContent.trim())).length);
const info = (p, sel) => p.evaluate((s) => document.querySelector(s)?.textContent ?? '', sel);
const footerShown = (p) => p.evaluate(() => { const f = document.querySelector('.site-footer'); return !!f && f.checkVisibility(); });
const SAVES = ['christmas-magic', 'festival-of-lights'];

async function signIn(p, email) {
  await go(p, '/account/sign-in');
  await p.fill('input[name="email"]', email); await p.keyboard.press('Enter');
  await p.waitForSelector('input[name="code"]:visible');
  const code = await p.evaluate((e) => window.__accountTest.codes[e], email);
  await p.fill('input[name="code"]', code); await p.keyboard.press('Enter');
  await p.waitForURL(/\/account(\/[a-z]+)?$/); await p.waitForTimeout(900);
}

for (const [w, h] of [[360, 740], [384, 832], [412, 915], [1280, 800]]) {
  // ── Signed out, with two designs saved on this device ──
  {
    const { c, p } = await ctx(w, h);
    await go(p, '/'); await p.evaluate((s) => localStorage.setItem('enveloped.favourites.v1', JSON.stringify(s)), SAVES);
    await go(p, '/account?demo=0');
    await shot(p, `${w}-signed-out-invitations`);
    const t = await text(p);
    ok(`${w} signed out: one sign-in invitation`, t.includes('Your invitation studio') && t.includes('Sign in to manage your invitations and saved designs.') && await p.locator('main a:has-text("Sign in"), main button:has-text("Sign in")').count() === 1, t.slice(0, 400));
    ok(`${w} signed out: no empty cover/avatar, no signed-in empty state`, await p.locator('.studio-cover, .studio-avatar').count() === 0 && !t.includes('No invitations yet'));
    ok(`${w} signed out: no development paragraph in the layout`, !/open the review demonstration/i.test(t));
    ok(`${w} signed out: no sideways overflow`, (await overflow(p)) <= 0, await overflow(p));
    await go(p, '/account/saved');
    await shot(p, `${w}-signed-out-saved`);
    const ts = await text(p);
    ok(`${w} signed out saved: device saves shown without signing in`, await p.locator('[data-panel="saved"] .card').count() === 2);
    ok(`${w} signed out saved: no storage banner, no repeated concept tag`, await p.locator('.studio-saved-note').count() === 0 && await p.locator('[data-panel="saved"] .card__tag').count() === 0, ts.slice(0, 300));
    ok(`${w} signed out saved: one concise label per card`, (await p.locator('[data-panel="saved"] .card .status').allInnerTexts()).every((s) => /^(Concept|Ready to personalise|In preparation)$/.test(s.trim())), await p.locator('[data-panel="saved"] .card .status').allInnerTexts());
    ok(`${w} signed out saved: storage info says "this device"`, /this device|this browser/i.test(await info(p, '[data-storage-info]')));
    await go(p, '/favourites');
    await shot(p, `${w}-signed-out-favourites-page`);
    ok(`${w} saved designs page: no banner or data panel, info control by the heading, compact cards`, await p.locator('.saved-note, .data-panel').count() === 0 && await p.locator('.page-head [data-storage-info]').count() === 1 && await p.locator('main .card--compact').count() === 2 && await p.locator('main .card__tag').count() === 0);
    await p.click('[data-clear-device]'); await p.waitForTimeout(300);
    const confirmMsg = await p.locator('dialog.confirm-sheet[open]').innerText().catch(() => '');
    ok(`${w} saved designs page: the confirmation is an in-page sheet with focus on Cancel`, await p.evaluate(() => document.activeElement?.closest('dialog.confirm-sheet') !== null && document.activeElement?.textContent === 'Cancel'));
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    ok(`${w} saved designs page: clearing asks first; cancelling keeps the designs`, /Remove 2 saved designs from this device/.test(confirmMsg) && (await p.evaluate(() => JSON.parse(localStorage.getItem('enveloped.favourites.v1') ?? '[]'))).length === 2, confirmMsg);
    await go(p, '/account/settings');
    await shot(p, `${w}-signed-out-settings`);
    const tt = await p.locator('[data-panel="settings"]').innerText();
    ok(`${w} signed out settings: device controls without another sign-in prompt`, await p.locator('[data-clear-device]').count() === 1 && !/Sign in/i.test(tt), tt.slice(0, 400));
    ok(`${w} signed out settings: saving designs is a labelled switch`, await p.locator('input[role="switch"][name="device-saving"], input[type="checkbox"][name="device-saving"]').count() === 1);
    ok(`${w} signed out: touch targets at least 44 px`, (await small(p)).length === 0, await small(p));
    await c.close();
  }
  // ── Demonstration (sample data) ──
  {
    const { c, p } = await ctx(w, h);
    await go(p, '/account?demo=1');
    await shot(p, `${w}-demo-invitations`);
    const t = await text(p);
    ok(`${w} demo: compact sample-data notice with exit`, await p.locator('.demo-banner').count() === 1 && /Demo · sample data/.test(await p.locator('.demo-banner').innerText()) && await p.locator('.demo-banner a[href*="demo=0"]').count() === 1);
    ok(`${w} demo: no stage-of-5 text, no updated dates, no progress bars on cards`, !/stage\s*\d\s*of\s*5/i.test(t) && !/updated /i.test(t) && await p.locator('.project-card .stage-track').count() === 0, t.slice(0, 500));
    ok(`${w} demo: no summary counts in the header`, !/need(s)? you|with us/.test(t));
    ok(`${w} demo: example cards read status + action`, /Family Christmas evening[\s\S]*Ready for review[\s\S]*Review preview/.test(t) && /Divali at home[\s\S]*Quote ready[\s\S]*View quote/.test(t), t.slice(0, 600));
    ok(`${w} demo: completed projects behind a disclosure`, await p.locator('details.project-done').count() === 1 && !(await p.locator('details.project-done').evaluate((d) => d.open)));
    ok(`${w} demo: header has one edit pencil and no settings gear`, await p.locator('.studio-head a[href="/account/profile"]').count() === 1 && await p.locator('.studio-head a[href="/account/settings"]').count() === 0);
    ok(`${w} demo: no "Private profile" text`, !/Private profile/.test(t));
    ok(`${w} demo: icon controls named`, (await unnamed(p)) === 0);
    ok(`${w} demo: touch targets at least 44 px`, (await small(p)).length === 0, await small(p));
    ok(`${w} demo: no sideways overflow`, (await overflow(p)) <= 0, await overflow(p));
    await go(p, '/account/invitations/sample-christmas');
    await shot(p, `${w}-demo-project`);
    ok(`${w} demo project: full timeline still inside the project`, await p.locator('.stage-list li').count() === 5);
    await go(p, '/account/settings');
    await shot(p, `${w}-demo-settings`);
    await go(p, '/account/profile');
    await shot(p, `${w}-demo-profile`);
    await c.close();
  }
  // ── Signed in (memory stand-in): empty invitations, saved, settings, edit profile, photo editor ──
  {
    const { c, p } = await ctx(w, h);
    await go(p, '/'); await p.evaluate((s) => localStorage.setItem('enveloped.favourites.v1', JSON.stringify(s)), SAVES);
    await signIn(p, `simplify-${w}@example.com`);
    await go(p, '/account');
    await shot(p, `${w}-signed-in-invitations`);
    const t = await text(p);
    ok(`${w} signed in: compact empty state with one primary action`, t.includes('No invitations yet') && t.includes('Find a design for your next celebration.') && await p.locator('[data-panel="invitations"] .btn').count() === 1 && await p.locator('[data-panel="invitations"] a.btn--primary[href="/templates"]').count() === 1, t.slice(0, 500));
    ok(`${w} signed in: header without email, private label or gear`, !/Signed in as|Private profile/.test(t) && await p.locator('.studio-head a[href="/account/settings"]').count() === 0 && await p.locator('.studio-head a[href="/account/profile"]').count() === 1);
    ok(`${w} signed in: no request-a-design button in the empty state`, await p.locator('[data-panel="invitations"] a[href="/custom"]').count() === 0);
    ok(`${w} signed in: no sideways overflow`, (await overflow(p)) <= 0, await overflow(p));
    await p.click('[data-tab="saved"]'); await p.waitForTimeout(600);
    await shot(p, `${w}-signed-in-saved`);
    ok(`${w} signed in saved: storage info says "your account"`, /account/i.test(await info(p, '[data-panel="saved"] [data-storage-info]')));
    await p.click('[data-tab="settings"]'); await p.waitForTimeout(600);
    await shot(p, `${w}-signed-in-settings`);
    const ts = await text(p);
    ok(`${w} signed in settings: email shown in Settings`, ts.includes(`simplify-${w}@example.com`));
    ok(`${w} signed in settings: touch targets at least 44 px`, (await small(p)).length === 0, await small(p));
    await go(p, '/account/profile');
    await shot(p, `${w}-signed-in-edit-profile`);
    const tp = await text(p);
    ok(`${w} edit profile: a new account's name field stays empty (no name made from the email)`, (await p.inputValue('input[name="displayName"]')) === '');
    ok(`${w} edit profile: no long photo paragraph or repeated privacy hint`, !/without camera or location details/.test(tp) && !/Private: only you/.test(tp), tp.slice(0, 400));
    ok(`${w} edit profile: no marketing footer`, !(await footerShown(p)));
    await p.click('[data-photo="avatar"]'); await p.waitForTimeout(400);
    await p.screenshot({ path: `${OUT}/${w}-signed-in-photo-editor.jpg`, type: 'jpeg', quality: 82 });
    ok(`${w} photo editor: one help disclosure with the photo-handling details`, await p.locator('dialog.photo-sheet details.photo-help').count() === 1 && /cropped picture/.test(await info(p, 'dialog.photo-sheet details.photo-help')));
    if (await p.locator('dialog.photo-sheet details.photo-help summary').count()) {
      await p.locator('dialog.photo-sheet details.photo-help summary').click(); await p.waitForTimeout(200);
      await p.screenshot({ path: `${OUT}/${w}-signed-in-photo-help-open.jpg`, type: 'jpeg', quality: 82 });
    }
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await c.close();
  }
}

// ── Behaviour at one width: unsaved-change protection, keyboard tabs, sign-in prompt from the header-less signed-out page ──
if (CHECK) {
  const { c, p } = await ctx(384, 832);
  await signIn(p, 'simplify-flow@example.com');
  await go(p, '/account/profile');
  await p.fill('input[name="displayName"]', 'Changed Name');
  await p.click('.studio-back'); await p.waitForTimeout(500);
  const asked = await p.locator('dialog.confirm-sheet[open]').innerText().catch(() => '');
  await p.click('dialog.confirm-sheet [data-confirm-no].btn'); await p.waitForTimeout(400);
  ok('unsaved changes: closing asks first and staying keeps the edit', /unsaved|discard/i.test(asked) && /\/account\/profile$/.test(p.url()) && (await p.inputValue('input[name="displayName"]')) === 'Changed Name', asked);
  await p.click('.studio-back'); await p.waitForTimeout(400);
  await p.click('dialog.confirm-sheet [data-confirm-yes]'); await p.waitForTimeout(700);
  ok('unsaved changes: confirming leaves without saving', /\/account$/.test(p.url()) && !/Changed Name/.test(await text(p)));
  await go(p, '/account/profile');
  await p.click('.studio-back'); await p.waitForTimeout(700);
  ok('no changes: closing leaves without asking', /\/account$/.test(p.url()) && await p.locator('dialog.confirm-sheet').count() === 0);
  await p.click('a[href="/account/profile"]'); await p.waitForTimeout(700);
  await p.fill('input[name="username"]', 'back.test');
  await p.goBack(); await p.waitForTimeout(600);
  ok('unsaved changes: browser Back asks too; Keep editing stays on the page', await p.locator('dialog.confirm-sheet[open]').count() === 1 && /\/account\/profile$/.test(p.url()));
  await p.click('dialog.confirm-sheet [data-confirm-no].btn'); await p.waitForTimeout(400);
  ok('after Keep editing the edit is still there', /\/account\/profile$/.test(p.url()) && (await p.inputValue('input[name="username"]')) === 'back.test');
  await p.goBack(); await p.waitForTimeout(500);
  await p.click('dialog.confirm-sheet [data-confirm-yes]'); await p.waitForTimeout(800);
  ok('Back then Discard leaves the page', /\/account$/.test(p.url()));
  await p.evaluate(() => localStorage.setItem('enveloped.favourites.v1', JSON.stringify(['christmas-magic'])));
  await go(p, '/account/settings'); await p.waitForTimeout(1200);
  const before = await p.evaluate(() => JSON.parse(localStorage.getItem('enveloped.favourites.v1') ?? '[]').length);
  await p.click('[data-clear-device]'); await p.waitForTimeout(400);
  const clearText = await p.locator('dialog.confirm-sheet[open]').innerText().catch(() => '');
  await p.click('dialog.confirm-sheet [data-confirm-yes]'); await p.waitForTimeout(600);
  ok('settings: clearing names the account when signed in and clears after confirming', before >= 1 && /from this device and your account/.test(clearText) && (await p.evaluate(() => JSON.parse(localStorage.getItem('enveloped.favourites.v1') ?? '[]').length)) === 0, clearText);
  await go(p, '/account');
  await p.focus('[data-tab="invitations"]'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  ok('keyboard: arrow + Enter opens the Saved tab', /\/account\/saved$/.test(p.url()) && await p.evaluate(() => document.activeElement?.getAttribute('data-tab')) === 'saved');
  await p.locator('[data-panel="saved"] [data-storage-info] summary').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  ok('keyboard: the storage information opens with Enter', await p.locator('[data-panel="saved"] [data-storage-info]').evaluate((d) => d.open));
  // A processed picture that cannot fit the 2 MB upload limit is explained in the editor, not sent to be refused.
  await go(p, '/account/profile');
  await p.evaluate(() => { HTMLCanvasElement.prototype.toBlob = function (cb) { cb(new Blob([new Uint8Array(3 * 1024 * 1024)], { type: 'image/jpeg' })); }; });
  await p.click('[data-photo="cover"]'); await p.waitForTimeout(300);
  await p.setInputFiles('[data-photo-file]', { name: 'c.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64') }); await p.waitForTimeout(600);
  await p.click('[data-photo-save]'); await p.waitForTimeout(400);
  ok('oversized processed picture: the editor explains it and stays open; nothing is queued for upload', /can’t be saved at the required size\. Please choose another photo\./.test(await p.locator('[data-photo-error]').innerText()) && await p.locator('dialog.photo-sheet[open]').count() === 1);
  await c.close();
  // Demo editor: Close goes Back in history when the visitor came from the studio; unsaved changes still ask.
  const dm = await ctx(384, 832);
  await go(dm.p, '/account?demo=1'); await dm.p.click('a[href="/account/profile"]'); await dm.p.waitForTimeout(700);
  await dm.p.fill('input[name="displayName"]', 'Demo Changed');
  await dm.p.click('.studio-back'); await dm.p.waitForTimeout(600);
  const askedDemo = await dm.p.locator('dialog.confirm-sheet[open]').count() === 1;
  await dm.p.click('dialog.confirm-sheet [data-confirm-no].btn'); await dm.p.waitForTimeout(400);
  ok('demo editor: Close (history Back) with unsaved changes asks; Keep editing stays', askedDemo && /\/account\/profile$/.test(dm.p.url()) && (await dm.p.inputValue('input[name="displayName"]')) === 'Demo Changed');
  await dm.c.close();
  // Privacy page: account features described, unresolved details listed as publication blockers.
  const q = await ctx(384, 832);
  await go(q.p, '/privacy');
  const pv = await text(q.p);
  ok('privacy page describes email sign-in, private profiles, synced saved designs and processed pictures', /6-digit code/.test(pv) && /Your profile is private/.test(pv) && /kept in step with the list in this browser/.test(pv) && /removes camera and location details/.test(pv) && !/has no accounts/.test(pv));
  ok('privacy page lists retention, provider/region, sender and legal review as unresolved', /How long account profiles, pictures and saved designs are kept/.test(pv) && /region where account data is stored/.test(pv) && /Sign-in email sender/.test(pv) && /not been legally reviewed/.test(pv));
  await q.p.screenshot({ path: `${OUT}/384-privacy.jpg`, fullPage: true, type: 'jpeg', quality: 82 });
  await q.c.close();
}

await b.close();
if (CHECK) {
  const passed = results.filter((r) => r.pass).length;
  writeFileSync(`${OUT}/results.json`, JSON.stringify({ date: new Date().toISOString(), base: BASE, browser: 'headless Chromium (playwright-core)', passed, total: results.length, errors, results }, null, 2));
  console.log(`\n${passed}/${results.length} passed; page errors: ${errors.length}`);
  if (errors.length) console.log(errors);
  process.exitCode = passed === results.length && !errors.length ? 0 : 1;
} else {
  console.log(`screenshots in ${OUT}; page errors: ${errors.length}`, errors);
}
