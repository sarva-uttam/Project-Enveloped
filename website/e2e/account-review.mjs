// Account studio review: production-honest /account plus the development-only review demonstration, at 360, 384 and
// 412 px (dev server) and desktop 1280 px (production preview). Checks icon names and touch targets, keyboard focus,
// Back navigation, saved designs, empty/error states, reduced motion, studio tabs (in-place panel switching), the photo
// editor (gallery, camera granted/denied/unavailable, crop, cancel, remove), and that no sample data ships in dist/.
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
// A real w×h PNG (solid colour) built with zlib, so the browser can decode and crop it.
import { deflateSync } from 'node:zlib';
function PNG(w, h) {
  const crc = (buf) => { let c, k = -1; for (const byte of buf) { c = (k ^ byte) & 0xff; for (let i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; k = (k >>> 8) ^ c; } return (k ^ -1) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td)); return Buffer.concat([len, td, cr]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const rows = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * (w * 3 + 1) + 1 + x * 3; rows[o] = x * 4; rows[o + 1] = 120; rows[o + 2] = y * 4; }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}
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
  ok(`${w}: production studio says sign-in is unavailable and shows an empty state`, await p.locator('main').innerText().then((t) => t.includes('Signing in is not available yet') && !t.includes('No invitations yet') && !/Sign in\b/.test(t.replace('Signing in', ''))));
  ok(`${w}: production studio has no edit or upload controls`, await p.locator('main [data-photo], main a[href="/account/profile"]').count() === 0);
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
  ok('keyboard reaches the demo notice, the one Edit profile pencil, the section tabs and the projects', ['Demo · sample data', 'Exit demo', 'Edit profile', 'My invitations', 'Saved', 'Family Christmas evening', 'Completed'].every((l) => seen.some((s) => s.label.startsWith(l))) && seen.filter((s) => s.label === 'Edit profile').length === 1 && !seen.some((s) => s.label === 'Edit cover'), seen.map((s) => s.label));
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
  // Photo editor (detailed checks below): a valid picture previews locally as an object URL.
  await p.click('[data-photo="avatar"]'); await p.waitForTimeout(300);
  await p.setInputFiles('[data-photo-file]', { name: 'a.png', mimeType: 'image/png', buffer: PNG(64, 48) }); await p.waitForTimeout(500);
  await p.click('[data-photo-save]'); await p.waitForTimeout(600);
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
  ok('Exit demo returns to the honest production view', await p.locator('.demo-banner').count() === 0 && await p.locator('main').innerText().then((t) => t.includes('Your invitation studio') && !t.includes('Sample Customer')));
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


// Studio tabs: one studio, only the panel changes.
{
  const { c, p } = await ctx(384, 832);
  await p.goto(DEV + '/account?demo=1'); await settle(p);
  await p.evaluate(() => { document.querySelector('[data-studio-head]').__kept = true; window.scrollTo(0, 140); }); await p.waitForTimeout(200);
  const ink0 = await p.locator('[data-tab-ink]').evaluate((e) => e.style.transform);
  await p.click('[data-tab="saved"]'); await p.waitForTimeout(450);
  const t1 = await p.evaluate(() => ({ url: location.pathname, kept: document.querySelector('[data-studio-head]').__kept === true, y: scrollY, focus: document.activeElement.dataset.tab, visible: [...document.querySelectorAll('[data-panel]')].filter((e) => !e.hidden).map((e) => e.dataset.panel), sel: document.querySelector('[role="tab"][aria-selected="true"]').dataset.tab, ink: document.querySelector('[data-tab-ink]').style.transform, title: document.title, panelRole: document.querySelector('[data-panel="saved"]').getAttribute('role'), labelled: document.querySelector('[data-panel="saved"]').getAttribute('aria-labelledby') }));
  ok('tab switch keeps the header, cover, avatar and profile (same elements, not rebuilt)', t1.kept && t1.url === '/account/saved', t1);
  ok('only the panel under the tabs changes', t1.visible.length === 1 && t1.visible[0] === 'saved' && t1.panelRole === 'tabpanel' && t1.labelled === 'tab-saved', t1);
  ok('no jump to the top: the scroll position is kept', Math.abs(t1.y - 140) < 4, t1.y);
  ok('the underline slides to the selected tab; focus stays on the tab; the title updates', t1.ink !== ink0 && t1.sel === 'saved' && t1.focus === 'saved' && t1.title.startsWith('Saved designs'), t1);
  // Panel state survives switching back (a half-typed settings field).
  await p.click('[data-tab="settings"]'); await p.waitForTimeout(300);
  await p.fill('input[name="email"]', 'kept@example.com');
  await p.click('[data-tab="invitations"]'); await p.waitForTimeout(300);
  await p.click('[data-tab="settings"]'); await p.waitForTimeout(300);
  ok('a panel keeps its state when you come back to it', (await p.inputValue('input[name="email"]')) === 'kept@example.com' && (await p.evaluate(() => document.querySelector('[data-studio-head]').__kept === true)));
  // Browser Back and Forward move between tabs in place.
  await p.goBack(); await p.waitForTimeout(350);
  const back = await p.evaluate(() => ({ url: location.pathname, kept: document.querySelector('[data-studio-head]').__kept === true, sel: document.querySelector('[role="tab"][aria-selected="true"]').dataset.tab }));
  await p.goForward(); await p.waitForTimeout(350);
  const fwd = await p.evaluate(() => ({ url: location.pathname, sel: document.querySelector('[role="tab"][aria-selected="true"]').dataset.tab }));
  ok('browser Back and Forward step through tabs without rebuilding the studio', back.url === '/account' && back.sel === 'invitations' && back.kept && fwd.url === '/account/settings' && fwd.sel === 'settings', { back, fwd });
  // Keyboard: arrows move focus only; Enter opens.
  await p.focus('[data-tab="settings"]'); await p.keyboard.press('ArrowLeft');
  const k1 = await p.evaluate(() => ({ focus: document.activeElement.dataset.tab, url: location.pathname }));
  await p.keyboard.press('Enter'); await p.waitForTimeout(350);
  const k2 = await p.evaluate(() => ({ url: location.pathname, sel: document.querySelector('[role="tab"][aria-selected="true"]').dataset.tab, kept: document.querySelector('[data-studio-head]').__kept === true }));
  ok('keyboard: arrow keys move between tabs without opening them; Enter opens the focused tab', k1.focus === 'saved' && k1.url === '/account/settings' && k2.url === '/account/saved' && k2.sel === 'saved' && k2.kept, { k1, k2 });
  // Settings is reached through its tab only (the duplicate gear in the profile strip was removed on 1 December 2026).
  ok('the profile strip has no second Settings control', await p.locator('.studio-head a[href="/account/settings"]').count() === 0);
  // Direct link to a tab.
  await p.goto(DEV + '/account/settings'); await settle(p);
  ok('a direct link opens the right tab', (await p.locator('[role="tab"][aria-selected="true"]').getAttribute('data-tab')) === 'settings' && (await p.locator('[data-panel="settings"]').isVisible()));
  // Navigation names stay visible words.
  ok('tab names stay visible words', (await p.locator('[role="tab"]').allInnerTexts()).join('|') === 'My invitations|Saved|Settings');
  await p.screenshot({ path: `${OUT}/384-tabs-settings.png` });
  await c.close();
}
{
  const { c, p } = await ctx(384, 832, { reducedMotion: 'reduce' });
  await p.goto(DEV + '/account?demo=1'); await settle(p);
  await p.click('[data-tab="saved"]'); await p.waitForTimeout(100);
  const rm = await p.evaluate(() => ({ anim: getComputedStyle(document.querySelector('[data-panel="saved"]')).animationName, ink: getComputedStyle(document.querySelector('[data-tab-ink]')).transitionDuration }));
  ok('reduced motion: tab changes without panel animation or sliding', rm.anim === 'none' && parseFloat(rm.ink) < 0.01, rm); // the global reduced-motion rule sets durations to a near-zero value
  await c.close();
}

// Photo editor (demonstration only).
{
  const { c, p } = await ctx(384, 832);
  const sheetText = () => p.locator('dialog.photo-sheet').innerText();
  await p.goto(DEV + '/account?demo=1'); await settle(p);
  await p.goto(DEV + '/account/profile'); await settle(p);
  const label0 = await p.getAttribute('[data-photo="avatar"]', 'aria-label');
  await p.click('[data-photo="avatar"]'); await p.waitForTimeout(300);
  const menu0 = await sheetText();
  ok('adding a photo: the sheet offers gallery/files and camera, and says it is a local preview', label0 === 'Add profile picture' && /Choose from gallery or files/.test(menu0) && /Take a photo/.test(menu0) && /nothing is uploaded/.test(await p.locator('dialog.photo-sheet details.photo-help').evaluate((d) => d.textContent)) && !/Remove photo/.test(menu0), { label0, menu0 });
  await p.setInputFiles('[data-photo-file]', { name: 'big.png', mimeType: 'image/png', buffer: Buffer.alloc(5 * 1024 * 1024 + 10) });
  ok('oversized image is explained', /smaller than 5 MB/.test(await sheetText()));
  await p.setInputFiles('[data-photo-file]', { name: 'a.heic', mimeType: 'image/heic', buffer: Buffer.from('x') });
  ok('unsupported format is explained', /JPEG, PNG or WebP image/.test(await p.locator('[data-photo-error]').innerText()));
  await p.setInputFiles('[data-photo-file]', []);
  ok('a cancelled selection leaves the sheet on its choices', await p.locator('[data-photo-file]').count() === 1 && await p.locator('dialog.photo-sheet[open]').count() === 1);
  await p.setInputFiles('[data-photo-file]', { name: 'wide.png', mimeType: 'image/png', buffer: PNG(200, 100) }); await p.waitForTimeout(500);
  const crop0 = await p.evaluate(() => { const f = document.querySelector('[data-photo-frame]'); const r = f.getBoundingClientRect(); return { round: getComputedStyle(f).borderRadius, w: Math.round(r.width), h: Math.round(r.height), t: document.querySelector('[data-photo-img]').style.transform }; });
  ok('crop shows a circle for the profile picture', crop0.round === '50%' && crop0.w === crop0.h, crop0);
  const box = await p.locator('[data-photo-frame]').boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down(); await p.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2, { steps: 4 }); await p.mouse.up();
  const crop1 = await p.locator('[data-photo-img]').evaluate((e) => e.style.transform);
  await p.locator('[data-photo-zoom]').fill('2'); await p.waitForTimeout(100);
  const zoomW = await p.locator('[data-photo-img]').evaluate((e) => parseFloat(e.style.width));
  await p.focus('[data-photo-frame]'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown');
  const crop2 = await p.locator('[data-photo-img]').evaluate((e) => e.style.transform);
  ok('drag, zoom and arrow keys reposition the photo', crop1 !== crop0.t && zoomW > crop0.w * 1.5 && crop2 !== crop1, { crop0, crop1, zoomW, crop2 });
  await p.click('[data-photo-cancel]'); await p.waitForTimeout(200);
  ok('cancel returns to the choices and keeps the current picture', /Choose from gallery or files/.test(await sheetText()) && (await p.locator('[data-avatar-preview] img').count()) === 0);
  await p.setInputFiles('[data-photo-file]', { name: 'wide.png', mimeType: 'image/png', buffer: PNG(200, 100) }); await p.waitForTimeout(500);
  const original = await p.getAttribute('[data-photo-img]', 'src');
  await p.click('[data-photo-save]'); await p.waitForTimeout(600);
  const saved = await p.getAttribute('[data-avatar-preview] img', 'src');
  ok('Use photo shows the cropped picture (a new local image, not the original)', saved?.startsWith('blob:') && saved !== original && (await p.getAttribute('[data-photo="avatar"]', 'aria-label')) === 'Change profile picture');
  await p.click('[data-photo="avatar"]'); await p.waitForTimeout(300);
  ok('changing a photo offers a new photo, the camera, adjusting and removing', /Choose a new photo/.test(await sheetText()) && /Adjust position/.test(await sheetText()) && /Remove photo/.test(await sheetText()));
  await p.click('[data-photo-adjust]'); await p.waitForTimeout(400);
  ok('adjusting again starts from the original image', (await p.getAttribute('[data-photo-img]', 'src')) === original);
  await p.click('[data-photo-cancel]'); await p.click('[data-photo-remove]'); await p.waitForTimeout(400);
  ok('remove photo restores the default initials', (await p.locator('[data-avatar-preview] img').count()) === 0 && /SC/.test(await p.locator('[data-avatar-preview]').innerText()));
  await p.click('[data-photo="cover"]'); await p.waitForTimeout(300);
  await p.setInputFiles('[data-photo-file]', { name: 'tall.png', mimeType: 'image/png', buffer: PNG(60, 120) }); await p.waitForTimeout(500);
  const cov = await p.locator('[data-photo-frame]').boundingBox();
  ok('cover crop is a wide 3 : 1 band', Math.abs(cov.width / cov.height - 3) < 0.05, cov);
  await p.screenshot({ path: `${OUT}/384-photo-cover-crop.png` });
  await p.click('[data-photo-save]'); await p.waitForTimeout(600);
  ok('the cover preview updates', await p.locator('[data-cover-preview]').evaluate((e) => e.classList.contains('has-image') && e.style.backgroundImage.includes('blob:')));
  await p.click('[data-photo="avatar"]'); await p.waitForTimeout(200);
  await p.locator('[data-photo-close]').click(); await p.waitForTimeout(400);
  ok('the × closes the sheet', await p.locator('dialog.photo-sheet').count() === 0);
  await p.locator('button[type="submit"]').click(); await settle(p);
  ok('saving shows the new cover in the studio header (in memory only)', await p.locator('.studio-head .studio-cover').evaluate((e) => e.style.backgroundImage.includes('blob:')));
  await c.close();
}
{
  // Camera granted (Chromium's fake camera): take a photo, then crop; the camera is released afterwards.
  const b2 = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const c = await b2.newContext({ viewport: { width: 384, height: 832 }, permissions: ['camera'] });
  await c.addInitScript(() => {
    localStorage.setItem('enveloped.dev.preview', 'desktop');
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    window.__camCalls = 0;
    navigator.mediaDevices.getUserMedia = async (cons) => { window.__camCalls++; const s = await real(cons); window.__stream = s; return s; };
  });
  const p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e)));
  await p.goto(DEV + '/account?demo=1'); await settle(p); await p.goto(DEV + '/account/profile'); await settle(p);
  await p.click('[data-photo="avatar"]'); await p.waitForTimeout(300);
  ok('the camera is not requested until "Take a photo" is chosen', (await p.evaluate(() => window.__camCalls)) === 0);
  await p.click('[data-photo-camera]'); await p.waitForTimeout(1500);
  await p.screenshot({ path: `${OUT}/384-photo-camera.png` });
  await p.click('[data-photo-shoot]'); await p.waitForTimeout(700);
  const cam = await p.evaluate(() => ({ calls: window.__camCalls, crop: !!document.querySelector('[data-photo-frame]'), ended: window.__stream.getTracks().every((t) => t.readyState === 'ended') }));
  ok('camera granted: the photo goes to the crop step and the camera is switched off', cam.calls === 1 && cam.crop && cam.ended, cam);
  await p.click('[data-photo-cancel]'); await p.click('[data-photo-camera]'); await p.waitForTimeout(1200);
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  ok('closing the sheet while the camera is on switches it off', await p.evaluate(() => window.__stream.getTracks().every((t) => t.readyState === 'ended')));
  await b2.close();
}
for (const [name, stub, expect] of [
  ['denied', "navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('denied', 'NotAllowedError'));", /not allowed/],
  ['no camera', "navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('none', 'NotFoundError'));", /No camera was found/],
]) {
  const { c, p } = await ctx(384, 832);
  await c.addInitScript(stub);
  await p.goto(DEV + '/account?demo=1'); await settle(p); await p.goto(DEV + '/account/profile'); await settle(p);
  await p.click('[data-photo="avatar"]'); await p.waitForTimeout(300); await p.click('[data-photo-camera]'); await p.waitForTimeout(500);
  const t = await p.locator('dialog.photo-sheet').innerText();
  ok(`camera ${name}: a plain explanation and the gallery/files choice remain`, expect.test(t) && /Choose from gallery or files/.test(t), t);
  if (name === 'denied') await p.screenshot({ path: `${OUT}/384-photo-camera-denied.png` });
  await c.close();
}
{
  const { c, p } = await ctx(384, 832);
  await c.addInitScript(() => { Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true }); });
  await p.goto(DEV + '/account?demo=1'); await settle(p); await p.goto(DEV + '/account/profile'); await settle(p);
  await p.click('[data-photo="avatar"]'); await p.waitForTimeout(300);
  ok('no camera support in the browser: "Take a photo" is not offered; gallery/files still is', !/Take a photo/.test(await p.locator('dialog.photo-sheet').innerText()) && await p.locator('[data-photo-file]').count() === 1);
  await c.close();
}

// Tabs for real visitors (no demonstration), on the dev server and the production build.
for (const [label, base, w, h] of [['dev, no demo', DEV, 384, 832], ['production 1280', PROD, 1280, 860]]) {
  const { c, p } = await ctx(w, h);
  await p.goto(base + '/account?demo=0'); await settle(p);
  await p.evaluate(() => { document.querySelector('[data-studio-head]').__kept = true; });
  await p.click('[data-tab="saved"]'); await p.waitForTimeout(400);
  await p.click('[data-tab="settings"]'); await p.waitForTimeout(400);
  const r = await p.evaluate(() => ({ url: location.pathname, kept: document.querySelector('[data-studio-head]').__kept === true, sel: document.querySelector('[role="tab"][aria-selected="true"]').dataset.tab, visible: [...document.querySelectorAll('[data-panel]')].filter((e) => !e.hidden).map((e) => e.dataset.panel), demo: !!document.querySelector('.demo-banner') }));
  await p.goBack(); await p.waitForTimeout(400);
  const back = await p.evaluate(() => ({ url: location.pathname, kept: document.querySelector('[data-studio-head]').__kept === true }));
  ok(`${label}: production tabs switch in place, Back stays in place`, r.url === '/account/settings' && r.kept && r.sel === 'settings' && r.visible.join() === 'settings' && !r.demo && back.url === '/account/saved' && back.kept, { r, back });
  await c.close();
}
// Photo sheet at other widths (it becomes a centred dialog on wide screens).
for (const [w, h] of [[360, 740], [412, 915], [1280, 860]]) {
  const { c, p } = await ctx(w, h);
  await p.goto(DEV + '/account?demo=1'); await settle(p); await p.goto(DEV + '/account/profile'); await settle(p);
  await p.click('[data-photo="cover"]'); await p.waitForTimeout(400);
  const menuOk = await p.evaluate(() => { const d = document.querySelector('dialog.photo-sheet'); const r = d.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && document.documentElement.scrollWidth - innerWidth <= 1; });
  await p.setInputFiles('[data-photo-file]', { name: 'p.png', mimeType: 'image/png', buffer: PNG(300, 200) }); await p.waitForTimeout(500);
  const crop = await p.evaluate(() => { const f = document.querySelector('[data-photo-frame]').getBoundingClientRect(); const d = document.querySelector('dialog.photo-sheet').getBoundingClientRect(); const a = [...document.querySelectorAll('.sheet__actions .btn')].map((b) => b.getBoundingClientRect()); return { ratio: +(f.width / f.height).toFixed(2), inside: f.left >= d.left && f.right <= d.right, actionsVisible: a.every((x) => x.bottom <= innerHeight + 1 && x.height >= 44) }; });
  ok(`${w}: photo sheet fits, cover crop stays 3 : 1, actions reachable`, menuOk && Math.abs(crop.ratio - 3) < 0.05 && crop.inside && crop.actionsVisible, { menuOk, crop });
  await p.screenshot({ path: `${OUT}/${w}-photo-cover-crop.png` });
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
