// Account studio review: production-honest /account plus the development-only review demonstration, at 360, 384 and
// 412 px (dev server) and desktop 1280 px (production preview). Checks icon names and touch targets, keyboard focus,
// Back navigation, saved designs, empty/error states, reduced motion, and that no sample data ships in dist/.
// Headless desktop Chromium; visual quality is judged from the screenshots, not by these checks.
//   npm run dev (5190) and npm run build && npm run preview (4190), then: OUT=dir node e2e/account-review.mjs
import { chromium } from 'playwright-core';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const DEV = process.env.BASE ?? 'http://127.0.0.1:5190';
const PROD = process.env.PROD ?? 'http://127.0.0.1:4190';
const OUT = process.env.OUT ?? 'docs/evidence/account-review';
mkdirSync(OUT, { recursive: true });
const results = []; const errors = [];
const ok = (name, v, detail) => { results.push({ name, pass: !!v, detail }); console.log((v ? 'PASS ' : 'FAIL ') + name + (v ? '' : ' ' + JSON.stringify(detail))); };
const b = await chromium.launch();

async function ctx(w, h, opts = {}) {
  const c = await b.newContext({ viewport: { width: w, height: h }, ...opts });
  await c.addInitScript(() => { try { localStorage.setItem('enveloped.dev.preview', 'desktop'); sessionStorage.setItem('enveloped.heroOpening', '1'); } catch { /* */ } });
  const p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e)));
  return { c, p };
}
const settle = (p) => p.waitForTimeout(600);
// Every visible icon-only control in main/header: accessible name and a target of at least 44 × 44.
const iconAudit = (p) => p.evaluate(() => [...document.querySelectorAll('main .icon-btn, header .icon-btn, .demo-banner a')].filter((el) => el.checkVisibility()).map((el) => {
  const r = el.getBoundingClientRect();
  const name = el.getAttribute('aria-label') || el.querySelector('input')?.getAttribute('aria-label') || el.textContent.trim();
  return { name, w: Math.round(r.width), h: Math.round(r.height) };
}));
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const DEMO_SCREENS = [['invitations', '/account?demo=1'], ['preview-project', '/account/invitations/sample-christmas'], ['guest-link', '/account/invitations/sample-birthday'], ['settings', '/account/settings'], ['profile', '/account/profile'], ['saved', '/account/saved']];

for (const [w, h] of [[360, 740], [384, 832], [412, 915]]) {
  const { c, p } = await ctx(w, h);
  await p.goto(DEV + '/account?demo=0'); await settle(p);
  ok(`${w}: production studio says sign-in is unavailable and shows an empty state`, await p.locator('main').innerText().then((t) => t.includes('Signing in is not available yet') && t.includes('No invitations here yet')));
  ok(`${w}: production studio has no edit or upload controls`, await p.locator('main [data-pick], main a[href="/account/profile"]').count() === 0);
  await p.screenshot({ path: `${OUT}/${w}-production-account.png`, fullPage: true });
  await p.evaluate(() => localStorage.setItem('enveloped.favourites.v1', JSON.stringify(['christmas-magic', 'holi'])));
  for (const [name, path] of DEMO_SCREENS) {
    await p.goto(DEV + path); await settle(p);
    ok(`${w} ${name}: demo banner visible`, await p.locator('.demo-banner').isVisible());
    ok(`${w} ${name}: no sideways overflow`, (await overflow(p)) <= 1, await overflow(p));
    const icons = await iconAudit(p);
    ok(`${w} ${name}: every icon control named and at least 44 px`, icons.every((i) => i.name && i.w >= 44 && i.h >= 44), icons.filter((i) => !i.name || i.w < 44 || i.h < 44));
    ok(`${w} ${name}: no payment percentage`, !/\b(30|40|60|70)\s?%/.test(await p.locator('main').innerText()));
    await p.screenshot({ path: `${OUT}/${w}-demo-${name}.png`, fullPage: name !== 'invitations' || w === 384 });
  }
  await c.close();
}

// Keyboard, Back, states and interactions at 384.
{
  const { c, p } = await ctx(384, 832);
  await c.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: DEV });
  await p.goto(DEV + '/account?demo=1'); await settle(p);
  const seen = [];
  for (let i = 0; i < 14; i++) {
    await p.keyboard.press('Tab');
    seen.push(await p.evaluate(() => { const a = document.activeElement; const cs = getComputedStyle(a); return { label: a.getAttribute('aria-label') || a.textContent.trim().slice(0, 30), outline: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2, tip: a.dataset.tip ? getComputedStyle(a, '::after').display : null }; }));
  }
  ok('keyboard reaches Edit cover, Edit profile, Settings and the section tabs', ['Edit cover', 'Edit profile', 'Settings', 'My invitations', 'Saved', 'Family Christmas evening'].every((l) => seen.some((s) => s.label.startsWith(l))), seen.map((s) => s.label));
  ok('focused controls show a visible outline', seen.filter((s) => s.label).every((s) => s.outline), seen.filter((s) => !s.outline));
  ok('tooltip appears on keyboard focus of icon controls', seen.filter((s) => s.tip !== null).every((s) => s.tip === 'block'), seen.filter((s) => s.tip !== null));
  await p.screenshot({ path: `${OUT}/384-keyboard-focus.png` });

  await p.goto(DEV + '/account'); await settle(p);
  await p.mouse.wheel(0, 300); await p.waitForTimeout(300);
  const y = await p.evaluate(() => scrollY);
  await p.locator('a[href="/account/invitations/sample-birthday"]').click(); await settle(p);
  ok('project card opens the invitation page', p.url().endsWith('/account/invitations/sample-birthday'));
  await p.locator('[data-copy-link]').click(); await p.waitForTimeout(300);
  ok('copy icon copies the guest link and confirms it', (await p.evaluate(() => navigator.clipboard.readText())) === 'https://example.com/i/sample-birthday' && await p.locator('body').innerText().then((t) => t.includes('Guest link copied')));
  await p.locator('.studio-back').click(); await settle(p);
  ok('back arrow returns to My invitations at the same scroll position', p.url().endsWith('/account') && Math.abs((await p.evaluate(() => scrollY)) - y) < 40, { url: p.url(), y, now: await p.evaluate(() => scrollY) });
  await p.goForward(); await settle(p); await p.goBack(); await settle(p);
  ok('browser Back also returns to My invitations', p.url().endsWith('/account'));

  await p.goto(DEV + '/account/invitations/no-such-project'); await settle(p);
  ok('unknown invitation shows an error state with a way back', await p.locator('[role="alert"]').innerText().then((t) => t.includes('isn’t available')));
  await p.goto(DEV + '/account/profile'); await settle(p);
  await p.fill('input[name="username"]', 'Not Valid'); await p.locator('button[type="submit"]').click();
  ok('invalid username shows an error and is marked invalid', await p.locator('#username-error').isVisible() && (await p.getAttribute('input[name="username"]', 'aria-invalid')) === 'true');
  await p.setInputFiles('input[data-pick="avatar"]', { name: 'a.gif', mimeType: 'image/gif', buffer: Buffer.from('GIF89a') });
  ok('unsupported picture shows an error', await p.locator('[data-image-error]').innerText().then((t) => t.includes('JPEG')));
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  await p.setInputFiles('input[data-pick="avatar"]', { name: 'a.png', mimeType: 'image/png', buffer: png });
  ok('valid picture previews locally (object URL, not uploaded)', (await p.locator('[data-avatar-preview] img').getAttribute('src'))?.startsWith('blob:'));
  await p.fill('input[name="username"]', 'new.name'); await p.fill('input[name="displayName"]', 'Renamed Sample'); await p.locator('button[type="submit"]').click(); await settle(p);
  ok('saving the demo profile returns to the studio with the new name, labelled demonstration only', p.url().endsWith('/account') && await p.locator('.studio-id__name').innerText() === 'Renamed Sample' && await p.locator('body').innerText().then((t) => t.includes('demonstration only')));
  await p.goto(DEV + '/account/settings'); await settle(p);
  await p.fill('input[name="email"]', 'not-an-email'); await p.locator('[data-settings-form] button[type="submit"]').click();
  ok('invalid email in settings shows an error', await p.locator('#email-error').isVisible());

  // Saved designs: real device saves, heart removes, empty state.
  await p.evaluate(() => localStorage.setItem('enveloped.favourites.v1', JSON.stringify(['christmas-magic'])));
  await p.goto(DEV + '/account/saved'); await settle(p);
  ok('saved tab lists the real device-saved design', await p.locator('[data-saved-body] [data-card="christmas-magic"]').count() === 1);
  await p.locator('[data-saved-body] button[data-fav="christmas-magic"]').click(); await p.waitForTimeout(700);
  ok('removing the heart empties the list with a useful empty state', await p.locator('[data-saved-body]').innerText().then((t) => t.includes('Nothing saved yet')));
  ok('device saves are untouched by the demo (storage still holds the list format)', (await p.evaluate(() => localStorage.getItem('enveloped.favourites.v1'))) === '[]');
  await p.goto(DEV + '/account?demo=0'); await settle(p);
  ok('Exit demo returns to the honest production view', await p.locator('.demo-banner').count() === 0 && await p.locator('main').innerText().then((t) => t.includes('No invitations here yet')));
  await p.goto(DEV + '/account/profile'); await settle(p);
  ok('profile editing without sign-in explains it is not available', await p.locator('main').innerText().then((t) => t.includes('Profiles arrive with sign-in')));
  await c.close();
}

// Reduced motion.
{
  const { c, p } = await ctx(384, 832, { reducedMotion: 'reduce' });
  await p.goto(DEV + '/account?demo=1'); await settle(p);
  ok('reduced motion: preference detected', (await p.evaluate(() => document.documentElement.dataset.motion)) === 'reduce');
  await p.locator('a[href="/account/invitations/sample-christmas"]').click(); await p.waitForTimeout(150);
  ok('reduced motion: page change is immediate (no view transition running)', p.url().endsWith('sample-christmas') && await p.locator('.project-head__name').isVisible());
  await c.close();
}

// Desktop on the production build: no demo, no sample data, no overflow.
{
  const { c, p } = await ctx(1280, 860);
  for (const path of ['/account', '/account/saved', '/account/settings', '/account/profile', '/account/invitations/sample-christmas', '/account?demo=1']) {
    await p.goto(PROD + path); await settle(p);
    ok(`desktop production ${path}: no demonstration, no overflow`, await p.locator('.demo-banner').count() === 0 && (await overflow(p)) <= 1 && !(await p.locator('main').innerText()).includes('Sample Customer'));
  }
  await p.goto(PROD + '/account'); await settle(p); await p.screenshot({ path: `${OUT}/1280-production-account.png`, fullPage: true });
  await p.goto(PROD + '/account/settings'); await settle(p); await p.screenshot({ path: `${OUT}/1280-production-settings.png`, fullPage: true });
  await c.close();
  const files = readdirSync('dist/assets').filter((f) => /\.(js|css)$/.test(f));
  const leaked = files.filter((f) => /Sample Customer|sample-christmas|Family Christmas evening|sample@example\.com/.test(readFileSync(`dist/assets/${f}`, 'utf8')));
  ok('production bundle contains no sample people, projects or statuses', leaked.length === 0, leaked);
}
ok('no page errors', errors.length === 0, errors);
await b.close();
writeFileSync(`${OUT}/results.json`, JSON.stringify({ passed: results.filter((r) => r.pass).length, total: results.length, results, errors }, null, 2));
console.log(`${results.filter((r) => r.pass).length}/${results.length}`);
