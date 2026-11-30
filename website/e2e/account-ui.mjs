// Account SCREENS (states, layout, keyboard, reduced motion) against the development-only in-memory stand-in, so the
// interface can be reviewed without Docker. This checks presentation and flow only: security is checked against the
// real rules by tests/db-policies.test.ts (database) and e2e/account-stack.mjs (local service).
//   VITE_ACCOUNT_BACKEND=memory npx vite --host 127.0.0.1 --port 5191, then: OUT=dir node e2e/account-ui.mjs
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const BASE = process.env.BASE ?? 'http://127.0.0.1:5191';
const OUT = process.env.OUT ?? 'docs/evidence/account-infrastructure-2026-11-30/ui';
mkdirSync(`${OUT}/screens`, { recursive: true });
const results = []; const errors = [];
const ok = (name, v, detail) => { results.push({ name, pass: !!v, detail: v ? undefined : detail }); console.log((v ? 'PASS ' : 'FAIL ') + name + (v ? '' : ' ' + JSON.stringify(detail)?.slice(0, 300))); };
const fx = (n) => readFileSync(resolve('tests/fixtures/photos', n));
const b = await chromium.launch();

async function ctx(w, h, opts = {}) {
  const c = await b.newContext({ viewport: { width: w, height: h }, ...opts });
  await c.addInitScript(() => { try { localStorage.setItem('enveloped.dev.preview', 'desktop'); sessionStorage.setItem('enveloped.heroOpening', '1'); } catch { /* */ } });
  const p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e)));
  return { c, p };
}
const shot = (p, name) => p.screenshot({ path: `${OUT}/screens/${name}.png` });
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const device = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('enveloped.favourites.v1') ?? '[]'));
const account = (p, email) => p.evaluate((e) => JSON.parse(localStorage.getItem('enveloped.dev.memoryAccounts') ?? '{"users":{}}').users[e], email);
const targets = (p) => p.evaluate(() => [...document.querySelectorAll('main button, main a.btn, main .icon-btn, main input:not([type=hidden]):not(.visually-hidden):not(.switch input), main select, main .switch')]
  .filter((el) => el.checkVisibility()).map((el) => { const r = el.getBoundingClientRect(); return { t: (el.getAttribute('aria-label') || el.textContent || el.name || '').trim().slice(0, 30), h: Math.round(r.height) }; }).filter((x) => x.h < 44));

async function signIn(p, email, shots) {
  await p.goto(`${BASE}/account/sign-in`); await p.waitForTimeout(500);
  if (shots) await shot(p, `${shots}-sign-in-email`);
  await p.focus('input[name="email"]'); await p.keyboard.type(email); await p.keyboard.press('Enter');
  await p.waitForSelector('input[name="code"]:visible');
  ok(`${shots ?? 'sign-in'}: focus moves to the code field`, await p.evaluate(() => document.activeElement?.getAttribute('name') === 'code'));
  if (shots) await shot(p, `${shots}-sign-in-code`);
  const code = await p.evaluate((e) => window.__accountTest.codes[e], email);
  await p.keyboard.type(code); await p.keyboard.press('Enter');
  await p.waitForURL(/\/account(\/[a-z]+)?$/); await p.waitForSelector('[data-studio-head="profile"]'); await p.waitForTimeout(700);
}

for (const [w, h] of [[360, 740], [384, 832], [412, 915], [1280, 800]]) {
  const { c, p } = await ctx(w, h, w === 412 ? { reducedMotion: 'reduce' } : {});
  const email = `ui-${w}@example.com`;
  await p.goto(`${BASE}/`); await p.evaluate(() => localStorage.setItem('enveloped.favourites.v1', JSON.stringify(['christmas-magic', 'festival-of-lights'])));
  await p.goto(`${BASE}/account`); await p.waitForTimeout(600);
  ok(`${w}: signed out: sign-in offered, device saves kept`, /Sign in to manage your invitations and saved designs/.test(await p.locator('.studio-intro').innerText()) && (await device(p)).length === 2);
  ok(`${w}: signed out: no review demonstration banner`, await p.locator('.demo-banner').count() === 0);
  await shot(p, `${w}-signed-out`);
  await signIn(p, email, w);
  ok(`${w}: signed in: header shows the account and no demo data`, (await p.locator('.studio-id__name').innerText()) === 'Your account' && !(await p.locator('main').innerText()).includes('ui-') && await p.locator('.studio-head .studio-avatar--empty').count() === 1 && await p.locator('.demo-banner').count() === 0 && /No invitations yet/.test(await p.locator('main').innerText()));
  ok(`${w}: first sign-in merges device saves into the account`, JSON.stringify((await account(p, email)).saved.sort()) === JSON.stringify(['christmas-magic', 'festival-of-lights']));
  ok(`${w}: no sideways scrolling (studio)`, (await overflow(p)) <= 0);
  ok(`${w}: touch targets at least 44 px (studio)`, (await targets(p)).length === 0, await targets(p));
  await shot(p, `${w}-signed-in`);
  // Tabs: header stays put.
  const y0 = (await p.locator('.studio-head').boundingBox()).y;
  await p.click('[data-tab="saved"]'); await p.waitForTimeout(500);
  ok(`${w}: Saved tab swaps only the panel and says it is saved to the account`, Math.abs((await p.locator('.studio-head').boundingBox()).y - y0) < 1 && /Saved to your account/.test(await p.locator('[data-panel="saved"] [data-storage-info]').evaluate((d) => d.textContent)));
  await shot(p, `${w}-saved`);
  await p.click('[data-tab="settings"]'); await p.waitForTimeout(500);
  ok(`${w}: settings form, sign-out and honest privacy text`, await p.locator('[data-live-settings]').count() === 1 && await p.locator('[data-sign-out]').count() === 1 && /Message us and we will help/.test(await p.locator('main').innerText()) && (await p.locator('main').innerText()).includes(email));
  ok(`${w}: no sideways scrolling (settings)`, (await overflow(p)) <= 0);
  ok(`${w}: touch targets at least 44 px (settings)`, (await targets(p)).length === 0, await targets(p));
  await shot(p, `${w}-settings`);
  if (w === 412) {
    const spin = await p.evaluate(() => { const s = document.createElement('span'); s.className = 'studio-status__spinner'; document.body.append(s); const n = getComputedStyle(s).animationName; s.remove(); return n; });
    ok('reduced motion: the loading indicator does not spin', spin === 'none');
  }
  await c.close();
}

{
  const { c, p } = await ctx(384, 832);
  const email = 'flow@example.com';
  await signIn(p, email);
  // Settings persist after reload.
  await p.goto(`${BASE}/account/settings`); await p.waitForTimeout(500);
  await p.fill('input[name="email"]', 'bad'); await p.click('[data-live-settings] button[type="submit"]');
  ok('settings: an invalid contact email is explained and focused', /name@example.com/.test(await p.locator('#email-error').innerText()) && await p.evaluate(() => document.activeElement?.getAttribute('name') === 'email'));
  await p.fill('input[name="email"]', ''); await p.selectOption('select[name="language"]', 'Mauritian Creole'); await p.click('label.switch:has(input[name="preview"])');
  await p.click('[data-live-settings] button[type="submit"]'); await p.waitForTimeout(700);
  await p.reload(); await p.waitForTimeout(1200);
  ok('settings are still there after reload', (await p.inputValue('select[name="language"]')) === 'Mauritian Creole' && !(await p.isChecked('input[name="preview"]')));
  // Profile with picture through the editor.
  await p.goto(`${BASE}/account/profile`); await p.waitForTimeout(600);
  await p.fill('input[name="displayName"]', 'Asha Flow'); await p.fill('input[name="username"]', 'asha.flow');
  await p.click('[data-photo="avatar"]'); await p.waitForTimeout(300);
  ok('editor note explains only the cropped picture is uploaded', /Only the cropped picture is uploaded/.test(await p.locator('dialog.photo-sheet details.photo-help').evaluate((d) => d.textContent)));
  await p.setInputFiles('[data-photo-file]', { name: 'me.jpg', mimeType: 'image/jpeg', buffer: fx('cover-1500x500.jpg') }); await p.waitForTimeout(600);
  await p.click('[data-photo-save]'); await p.waitForTimeout(500);
  await shot(p, '384-profile-editing');
  await p.click('.profile-form button[type="submit"]'); await p.waitForURL(/\/account$/); await p.waitForTimeout(800);
  ok('profile name and picture are shown after saving', (await p.locator('.studio-id__name').innerText()) === 'Asha Flow' && (await p.locator('.studio-head .studio-avatar img').count()) === 1);
  await shot(p, '384-profile-saved');
  // A saved picture can be removed (no kept original needed).
  await p.goto(`${BASE}/account/profile`); await p.waitForTimeout(600);
  await p.click('[data-photo="avatar"]'); await p.waitForTimeout(300);
  ok('a saved picture offers Remove but not Adjust (the original is not kept)', await p.locator('[data-photo-remove]').count() === 1 && await p.locator('[data-photo-adjust]').count() === 0);
  await p.click('[data-photo-remove]'); await p.waitForTimeout(400);
  await p.click('.profile-form button[type="submit"]'); await p.waitForURL(/\/account$/); await p.waitForTimeout(600);
  ok('removing the picture returns to initials', (await p.locator('.studio-head .studio-avatar img').count()) === 0);
  // Cancel during upload.
  await p.goto(`${BASE}/account/profile`); await p.waitForTimeout(600);
  await p.evaluate(() => { window.__accountTest.delayMs = 2500; });
  await p.click('[data-photo="cover"]'); await p.waitForTimeout(300);
  await p.setInputFiles('[data-photo-file]', { name: 'c.jpg', mimeType: 'image/jpeg', buffer: fx('cover-1500x500.jpg') }); await p.waitForTimeout(600);
  await p.click('[data-photo-save]'); await p.waitForTimeout(400);
  await p.click('.profile-form button[type="submit"]'); await p.waitForTimeout(300);
  ok('Cancel upload appears while uploading', await p.locator('[data-cancel-upload]').isVisible());
  await shot(p, '384-uploading');
  await p.click('[data-cancel-upload]'); await p.waitForTimeout(400);
  ok('cancelling stops the upload and says so', /Upload cancelled/.test(await p.locator('[data-form-status]').innerText()) && !(await account(p, email)).photos.cover);
  await p.evaluate(() => { window.__accountTest.delayMs = 150; window.__accountTest.failNext(1); });
  await p.click('.profile-form button[type="submit"]'); await p.waitForTimeout(600);
  ok('a failure is explained and Save works again', /could not reach/.test(await p.locator('[data-form-status]').innerText()) && !(await p.locator('.profile-form button[type="submit"]').isDisabled()));
  await shot(p, '384-upload-error');
  await p.click('.profile-form button[type="submit"]'); await p.waitForURL(/\/account$/); await p.waitForTimeout(600);
  ok('retrying saves the cover', !!(await account(p, email)).photos.cover);
  // Heart while signed in.
  await p.goto(`${BASE}/templates`); await p.waitForTimeout(700);
  const slug = await p.locator('[data-fav]:not([aria-pressed="true"])').first().getAttribute('data-fav');
  await p.locator(`[data-fav="${slug}"]`).first().click(); await p.waitForTimeout(800);
  ok('a heart tapped while signed in is saved to the account', (await account(p, email)).saved.includes(slug));
  // Error state with retry.
  await p.goto(`${BASE}/account`); await p.waitForTimeout(500);
  await p.evaluate(() => window.__accountTest.failNext(1));
  await p.reload(); await p.waitForTimeout(1200);
  ok('error state: explained, with Try again', /We could not load your account/.test(await p.locator('main').innerText()) && await p.locator('[data-account-retry]').count() === 1);
  await shot(p, '384-error');
  await p.click('[data-account-retry]'); await p.waitForTimeout(1000);
  ok('Try again recovers', (await p.locator('.studio-id__name').innerText()).length > 0 && await p.locator('[data-account-retry]').count() === 0);
  // Session ended.
  await p.evaluate(() => window.__accountTest.expire()); await p.waitForTimeout(800);
  ok('session ended: explained, sign-in offered, device saves kept', /Your session has ended/.test(await p.locator('main').innerText()) && (await device(p)).length >= 1);
  await shot(p, '384-session-ended');
  await p.reload(); await p.waitForTimeout(1000);
  ok('after reload the ended session still says so (not a silent sign-out)', /Your session has ended/.test(await p.locator('main').innerText()));
  // Sign back in, sign out: device saves stay.
  await signIn(p, email);
  const before = await device(p);
  await p.goto(`${BASE}/account/settings`); await p.waitForTimeout(500);
  await p.click('[data-sign-out]'); await p.waitForTimeout(800);
  ok('sign-out keeps designs saved on this device and offers sign-in', JSON.stringify(await device(p)) === JSON.stringify(before) && /Sign in to manage/.test(await p.locator('main').innerText()));
  // Wrong code and change email.
  await p.goto(`${BASE}/account/sign-in`); await p.waitForTimeout(400);
  await p.fill('input[name="email"]', email); await p.click('button[type="submit"]:visible');
  await p.waitForSelector('input[name="code"]:visible');
  await p.fill('input[name="code"]', '12'); await p.click('button[type="submit"]:visible');
  ok('a short code is explained beside the field', /6 digits/.test(await p.locator('#code-error').innerText()));
  await p.fill('input[name="code"]', '000000'); await p.click('button[type="submit"]:visible'); await p.waitForTimeout(500);
  ok('a wrong code is refused with a clear message', /incorrect or has expired/.test(await p.locator('#code-error').innerText()));
  ok('Send a new code waits 60 seconds', await p.locator('[data-resend]').isDisabled());
  await shot(p, '384-sign-in-wrong-code');
  await p.click('[data-change-email]');
  ok('Use a different email returns to the email step with focus', await p.locator('input[name="email"]').isVisible() && await p.evaluate(() => document.activeElement?.getAttribute('name') === 'email'));
  // Only same-site account pages can be returned to.
  await p.goto(`${BASE}/account/sign-in?next=https://evil.example/`); await p.waitForTimeout(300);
  await p.fill('input[name="email"]', email); await p.click('button[type="submit"]:visible'); await p.waitForSelector('input[name="code"]:visible');
  await p.fill('input[name="code"]', await p.evaluate((e) => window.__accountTest.codes[e], email)); await p.click('button[type="submit"]:visible');
  await p.waitForTimeout(1200);
  ok('a foreign "next" address is ignored after sign-in', new URL(p.url()).origin === new URL(BASE).origin && new URL(p.url()).pathname === '/account');
  await c.close();
}

{
  // Owner settings: owner only, two-step first, validated values.
  const { c, p } = await ctx(384, 832);
  await signIn(p, 'customer@example.com');
  await p.goto(`${BASE}/account/owner`); await p.waitForTimeout(900);
  ok('a customer sees "Owner only" on the business settings page', /Owner only/.test(await p.locator('main').innerText()));
  await p.goto(`${BASE}/account/settings`); await p.waitForTimeout(800);
  ok('a customer has no business settings link', await p.locator('[data-owner-row]').isHidden());
  await p.click('[data-sign-out]'); await p.waitForTimeout(600);
  await signIn(p, 'owner@example.com');
  await p.evaluate(() => window.__accountTest.makeOwner('owner@example.com'));
  await p.goto(`${BASE}/account/settings`); await p.waitForTimeout(900);
  ok('the owner sees the business settings link', await p.locator('[data-owner-row]').isVisible());
  await p.goto(`${BASE}/account/owner/settings`); await p.waitForTimeout(900);
  ok('the owner is asked to set up two-step sign-in first', /Set up two-step sign-in/.test(await p.locator('main').innerText()) && await p.locator('.owner-qr').count() === 1);
  await shot(p, '384-owner-two-step');
  await p.fill('input[name="code"]', '000000'); await p.click('[data-two-step] button'); await p.waitForTimeout(500);
  ok('a wrong authenticator code is refused', /did not match/.test(await p.locator('#code-error').innerText()));
  await p.fill('input[name="code"]', '123456'); await p.click('[data-two-step] button'); await p.waitForTimeout(900);
  ok('after two-step sign-in the current values appear (email unset, WhatsApp, both forms)',
    (await p.inputValue('input[name="publicEmail"]')) === '' && (await p.inputValue('input[name="whatsappNumber"]')) === '+23058037538'
    && (await p.inputValue('input[name="quickSurveyUrl"]')) === 'https://forms.gle/yhWxfbwxGxMbo9Lv8' && (await p.inputValue('input[name="detailedSurveyUrl"]')) === 'https://forms.gle/8JgB2FGb8UYp9Fqn7');
  await shot(p, '384-owner-settings');
  await p.fill('input[name="quickSurveyUrl"]', 'https://docs.google.com/forms/d/abc/edit'); await p.click('[data-owner-form] button[type="submit"]'); await p.waitForTimeout(300);
  ok('a form editing link is refused with an explanation', /respondent link/.test(await p.locator('#quickSurveyUrl-error').innerText()));
  await p.fill('input[name="quickSurveyUrl"]', 'https://forms.gle/yhWxfbwxGxMbo9Lv8'); await p.fill('input[name="publicEmail"]', 'hello@example.com');
  await p.click('[data-owner-form] button[type="submit"]'); await p.waitForTimeout(700);
  ok('valid values are saved', /Saved/.test(await p.locator('[data-form-status]').innerText()));
  await p.click('a[href="/contact"]').catch(async () => { await p.evaluate(() => { const a = document.createElement('a'); a.href = '/contact'; document.body.append(a); a.click(); }); });
  await p.waitForTimeout(800);
  ok('the contact page shows the newly saved public email in this session', /hello@example\.com/.test(await p.locator('main').innerText()));
  ok('no sideways scrolling (owner pages)', (await overflow(p)) <= 0);
  await c.close();
}

{
  // Saving switched off on this device, and a shared device.
  const { c, p } = await ctx(384, 832);
  await p.goto(`${BASE}/`); await p.evaluate(() => localStorage.setItem('enveloped.favourites.v1', JSON.stringify(['christmas-magic', 'festival-of-lights'])));
  await signIn(p, 'person-a@example.com');
  await p.evaluate(() => localStorage.setItem('enveloped.favourites.off', '1'));
  await p.reload(); await p.waitForTimeout(1200); await p.reload(); await p.waitForTimeout(1200);
  ok('with saving switched off, reloading never removes account saves', JSON.stringify((await account(p, 'person-a@example.com')).saved.sort()) === JSON.stringify(['christmas-magic', 'festival-of-lights']));
  await p.evaluate(() => localStorage.removeItem('enveloped.favourites.off'));
  await p.goto(`${BASE}/account/settings`); await p.waitForTimeout(600);
  await p.click('[data-sign-out]'); await p.waitForTimeout(800);
  await signIn(p, 'person-b@example.com');
  ok('on a shared device, the previous person’s saves are not added to the next account', ((await account(p, 'person-b@example.com')).saved ?? []).length === 0, (await account(p, 'person-b@example.com')).saved);
  await c.close();
}

ok('no page errors', errors.length === 0, errors);
await b.close();
writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 2));
console.log(`${results.filter((r) => r.pass).length}/${results.length}`);
process.exit(results.every((r) => r.pass) ? 0 : 1);
