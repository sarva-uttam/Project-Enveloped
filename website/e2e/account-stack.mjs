// Account infrastructure, end to end against the LOCAL account service (supabase start) and the development server
// pointed at it (node tools/local-account-env.mjs; npm run dev). Nothing here touches a hosted service.
//   1. Access rules through the real APIs: two customers (A, B) and an anonymous visitor cannot read or change each
//      other's profile, saved designs or photos; nobody can make themselves the owner; owner-only settings need the
//      owner account with two-step sign-in; the photo function validates, cleans, replaces and removes pictures.
//   2. The website in headless Chromium: sign-in with the emailed code (read from the local mail catcher), merge of
//      designs saved before signing in, a heart tapped while signed in, profile and settings saved and still there
//      after reload, a picture uploaded through the editor, sign-out keeping device saves, session refresh, session
//      expiry, the error state with retry, keyboard use, reduced motion and layouts at 360/384/412/1280.
// Keys are read from `supabase status` at run time and never written to files.
//   OUT=dir node e2e/account-stack.mjs
import { chromium } from 'playwright-core';
import { createClient } from '@supabase/supabase-js';
import { execFileSync } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const BASE = process.env.BASE ?? 'http://127.0.0.1:5190';
const OUT = process.env.OUT ?? 'docs/evidence/account-infrastructure-2026-11-30';
mkdirSync(`${OUT}/screens`, { recursive: true });
const results = []; const errors = [];
const ok = (name, v, detail) => { results.push({ name, pass: !!v, detail: v ? undefined : detail }); console.log((v ? 'PASS ' : 'FAIL ') + name + (v ? '' : ' ' + JSON.stringify(detail)?.slice(0, 400))); };

// ── Local service ────────────────────────────────────────────────────────────────────────────────────────────
const status = execFileSync('supabase', ['status', '-o', 'env'], { cwd: resolve('..'), encoding: 'utf8' });
const env = Object.fromEntries(status.split('\n').map((l) => l.match(/^([A-Z_]+)="?(.*?)"?$/)).filter(Boolean).map((m) => [m[1], m[2]]));
const API = env.API_URL, ANON = env.PUBLISHABLE_KEY || env.ANON_KEY, SERVICE = env.SECRET_KEY || env.SERVICE_ROLE_KEY;
const MAIL = env.MAILPIT_URL || env.INBUCKET_URL || 'http://127.0.0.1:54324';
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(API ?? '')) throw new Error('Refusing to run: the API is not local.');
const admin = createClient(API, SERVICE, { auth: { persistSession: false } });
const RUN = Date.now().toString(36);
const emailA = `customer-a-${RUN}@example.com`, emailB = `customer-b-${RUN}@example.com`, emailO = `owner-${RUN}@example.com`, emailUI = `customer-ui-${RUN}@example.com`;

async function latestCode(email, after = 0) {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
      if (r.ok) {
        const j = await r.json();
        const m = (j.messages ?? []).filter((x) => Date.parse(x.Created) >= after).sort((a, b) => Date.parse(b.Created) - Date.parse(a.Created))[0];
        if (m) { const full = await (await fetch(`${MAIL}/api/v1/message/${m.ID}`)).json(); const code = (full.Text || full.HTML || '').match(/\b(\d{6})\b/); if (code) return code[1]; }
      } else {
        const box = email.split('@')[0];
        const list = await (await fetch(`${MAIL}/api/v1/mailbox/${box}`)).json();
        const m = list.filter((x) => Date.parse(x.date) >= after).at(-1);
        if (m) { const full = await (await fetch(`${MAIL}/api/v1/mailbox/${box}/${m.id}`)).json(); const code = (full.body?.text || '').match(/\b(\d{6})\b/); if (code) return code[1]; }
      }
    } catch { /* mail not there yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`No sign-in code arrived for ${email}`);
}
async function signedInClient(email) {
  const c = createClient(API, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  const t = Date.now() - 1000;
  const { error } = await c.auth.signInWithOtp({ email });
  if (error) throw error;
  const { data, error: e2 } = await c.auth.verifyOtp({ email, token: await latestCode(email, t), type: 'email' });
  if (e2) throw e2;
  return { c, user: data.user, session: data.session };
}
function totp(secret, t = Date.now()) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = ''; for (const ch of secret.replace(/=+$/, '').toUpperCase()) bits += alphabet.indexOf(ch).toString(2).padStart(5, '0');
  const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(Math.floor(t / 30000)));
  const h = createHmac('sha1', key).update(counter).digest(); const o = h[h.length - 1] & 15;
  return String(((h.readUInt32BE(o) & 0x7fffffff) % 1e6)).padStart(6, '0');
}
const fx = (n) => readFileSync(resolve('tests/fixtures/photos', n));
async function photo(session, kind, body, type = 'image/jpeg', method = 'POST') {
  const r = await fetch(`${API}/functions/v1/profile-photo?kind=${kind}`, { method, body, headers: { Authorization: `Bearer ${session.access_token}`, apikey: ANON, ...(body ? { 'Content-Type': type } : {}) } });
  return { status: r.status, json: await r.json().catch(() => ({})) };
}

// ── 1. Access rules through the real APIs ────────────────────────────────────────────────────────────────────
const A = await signedInClient(emailA), B = await signedInClient(emailB);
ok('sign-in by emailed code creates an account and a private profile', A.user?.id && (await A.c.from('profiles').select('user_id')).data?.length === 1);
ok('a customer reads only their own profile', (await A.c.from('profiles').select('user_id')).data?.every((r) => r.user_id === A.user.id) && (await A.c.from('profiles').select('*').eq('user_id', B.user.id)).data?.length === 0);
const hack = await A.c.from('profiles').update({ display_name: 'Hacked' }).eq('user_id', B.user.id).select();
ok('a customer cannot change another customer’s profile', (hack.data ?? []).length === 0 && (await admin.from('profiles').select('display_name').eq('user_id', B.user.id).single()).data.display_name === '');
ok('a customer cannot set photo paths directly', !!(await A.c.from('profiles').update({ avatar_path: `${B.user.id}/x.jpg` }).eq('user_id', A.user.id)).error);
await B.c.from('saved_designs').insert({ user_id: B.user.id, slug: 'festival-of-lights' });
ok('saved designs are private to each customer', (await A.c.from('saved_designs').select('slug')).data?.length === 0);
ok('a customer cannot save into another customer’s list', !!(await A.c.from('saved_designs').insert({ user_id: B.user.id, slug: 'christmas-magic' })).error);
const dup = await A.c.from('saved_designs').upsert([{ user_id: A.user.id, slug: 'christmas-magic' }, { user_id: A.user.id, slug: 'christmas-magic' }].slice(0, 1), { onConflict: 'user_id,slug', ignoreDuplicates: true });
await A.c.from('saved_designs').upsert([{ user_id: A.user.id, slug: 'christmas-magic' }], { onConflict: 'user_id,slug', ignoreDuplicates: true });
ok('the same design saved twice is stored once', !dup.error && (await A.c.from('saved_designs').select('slug')).data?.length === 1);
const anonC = createClient(API, ANON, { auth: { persistSession: false } });
ok('an anonymous visitor reads no profiles or saves', ((await anonC.from('profiles').select('*')).data ?? []).length === 0 && ((await anonC.from('saved_designs').select('*')).data ?? []).length === 0);
ok('visitors see the public settings with the current values', JSON.stringify((await anonC.from('public_settings').select('public_email, whatsapp_number, quick_survey_url, detailed_survey_url').single()).data) === JSON.stringify({ public_email: null, whatsapp_number: '23058037538', quick_survey_url: 'https://forms.gle/yhWxfbwxGxMbo9Lv8', detailed_survey_url: 'https://forms.gle/8JgB2FGb8UYp9Fqn7' }));

// Owner role.
ok('a customer cannot add themselves as owner', !!(await A.c.from('owner_accounts').insert({ user_id: A.user.id })).error);
await A.c.auth.updateUser({ data: { role: 'owner', is_owner: true } });
await A.c.auth.refreshSession({ refresh_token: A.session.refresh_token }).then(({ data }) => { if (data.session) A.session = data.session; });
ok('a self-chosen "owner" label in user metadata grants nothing', (await A.c.rpc('is_owner')).data === false && ((await A.c.from('public_settings').update({ public_email: 'x@example.com' }).eq('id', true).select()).data ?? []).length === 0);
const O = await signedInClient(emailO);
await admin.from('owner_accounts').insert({ user_id: O.user.id }); // the documented one-time owner setup (server key)
ok('the owner account without two-step sign-in cannot change settings', ((await O.c.from('public_settings').update({ public_email: 'hello@example.com' }).eq('id', true).select()).data ?? []).length === 0);
const enrol = await O.c.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'test' });
const ver = await O.c.auth.mfa.challengeAndVerify({ factorId: enrol.data.id, code: totp(enrol.data.totp.secret) });
ok('two-step sign-in raises the owner session to aal2', !ver.error && (await O.c.auth.mfa.getAuthenticatorAssuranceLevel()).data?.currentLevel === 'aal2', ver.error);
const saved = await O.c.from('public_settings').update({ public_email: 'hello@example.com' }).eq('id', true).select('public_email').single();
ok('the owner with two-step sign-in can change public settings', saved.data?.public_email === 'hello@example.com', saved.error);
ok('invalid public values are refused even for the owner', !!(await O.c.from('public_settings').update({ quick_survey_url: 'https://example.com/x' }).eq('id', true)).error);
await O.c.from('public_settings').update({ public_email: null }).eq('id', true);

// Photos.
const good = await photo(A.session, 'avatar', fx('avatar-512-with-metadata.jpg'));
ok('the photo function accepts the editor’s picture', good.status === 200 && good.json.path?.startsWith(`${A.user.id}/avatar-`), good);
const dl = await A.c.storage.from('profile-photos').download(good.json.path);
const bytes = Buffer.from(await dl.data.arrayBuffer());
ok('the stored picture has no camera, location or other metadata', !/Exif|GPS|TestCam|xmpmeta|private comment|TRAILING/.test(bytes.toString('latin1')) && bytes[0] === 0xff && bytes[1] === 0xd8);
ok('a wrong file type is refused', (await photo(A.session, 'avatar', fx('avatar-512.jpg'), 'image/png')).status === 422);
ok('a wrong size is refused', (await photo(A.session, 'avatar', fx('wrong-640x480.jpg'))).json.error === 'dimensions');
ok('a disguised file is refused', (await photo(A.session, 'avatar', Buffer.from('<svg onload=alert(1)>'.padEnd(500)))).json.error === 'not-jpeg');
for (const size of [2 * 1024 * 1024 + 10, 5 * 1024 * 1024]) {
  // The function reads the rest of an oversized upload and discards it (bounded), then refuses: not instant, but prompt.
  const t = Date.now(); const big = await photo(A.session, 'cover', Buffer.alloc(size, 1)); const ms = Date.now() - t;
  ok(`an oversized upload (${(size / 1048576).toFixed(1)} MB) is drained, then refused as too large within 3 s`, big.status === 413 && big.json.error === 'too-large' && ms < 3000, { status: big.status, ms });
}
ok('an upload without a valid session is refused', (await photo({ access_token: 'nope' }, 'avatar', fx('avatar-512.jpg'))).status === 401);
ok('another customer cannot open the picture', !!(await B.c.storage.from('profile-photos').createSignedUrl(good.json.path, 60)).error || !(await B.c.storage.from('profile-photos').createSignedUrl(good.json.path, 60)).data?.signedUrl);
ok('a customer cannot write to storage directly', !!(await A.c.storage.from('profile-photos').upload(`${A.user.id}/sneaky.jpg`, fx('avatar-512.jpg'), { contentType: 'image/jpeg' })).error);
ok('a customer cannot write into another customer’s folder', !!(await A.c.storage.from('profile-photos').upload(`${B.user.id}/sneaky.jpg`, fx('avatar-512.jpg'), { contentType: 'image/jpeg' })).error);
const second = await photo(A.session, 'avatar', fx('avatar-512.jpg'));
const files = (await admin.storage.from('profile-photos').list(A.user.id)).data.map((f) => f.name);
ok('replacing the picture removes the previous file', second.status === 200 && files.length === 1 && second.json.path.endsWith(files[0]), files);
const del = await photo(A.session, 'avatar', null, undefined, 'DELETE');
ok('removing the picture deletes the file and clears the profile', del.status === 200 && (await admin.storage.from('profile-photos').list(A.user.id)).data.length === 0 && (await admin.from('profiles').select('avatar_path').eq('user_id', A.user.id).single()).data.avatar_path === null);
const cover = await photo(A.session, 'cover', fx('cover-1500x500.jpg'));
ok('a cover at 1500 × 500 is accepted into its own slot', cover.status === 200 && cover.json.path.includes('/cover-'));

// ── 2. The website ───────────────────────────────────────────────────────────────────────────────────────────
const b = await chromium.launch();
async function ctx(w, h, opts = {}) {
  const c = await b.newContext({ viewport: { width: w, height: h }, ...opts });
  await c.addInitScript(() => { try { localStorage.setItem('enveloped.dev.preview', 'desktop'); sessionStorage.setItem('enveloped.heroOpening', '1'); } catch { /* */ } });
  const p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e)));
  return { c, p };
}
const shot = (p, name) => p.screenshot({ path: `${OUT}/screens/${name}.png`, fullPage: false });
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const device = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('enveloped.favourites.v1') ?? '[]'));

async function uiSignIn(p, email, w) {
  await p.goto(`${BASE}/account/sign-in`); await p.waitForTimeout(500);
  await p.focus('input[name="email"]'); await p.keyboard.type(email);
  const t = Date.now() - 1000;
  await p.keyboard.press('Enter');
  await p.waitForSelector('input[name="code"]:visible', { timeout: 10000 });
  if (w) await shot(p, `${w}-sign-in-code`);
  await p.keyboard.type(await latestCode(email, t)); await p.keyboard.press('Enter');
  await p.waitForURL(/\/account$/, { timeout: 10000 }); await p.waitForSelector('[data-studio-head]', { timeout: 10000 }); await p.waitForTimeout(600);
}

{
  // Designs saved before signing in, then sign in: merged into the account, nothing lost.
  const { c, p } = await ctx(384, 832);
  await p.goto(`${BASE}/`); await p.evaluate(() => localStorage.setItem('enveloped.favourites.v1', JSON.stringify(['christmas-magic', 'festival-of-lights'])));
  await p.goto(`${BASE}/account`); await p.waitForTimeout(700);
  ok('signed out: the studio offers sign-in and keeps device saves', /Sign in to manage your invitations and saved designs/.test(await p.locator('.studio-intro').innerText()) && (await device(p)).length === 2);
  await shot(p, '384-signed-out');
  await p.goto(`${BASE}/account/sign-in`); await p.waitForTimeout(400); await shot(p, '384-sign-in-email');
  await p.fill('input[name="email"]', 'not-an-email'); await p.click('button[type="submit"]:visible');
  ok('an invalid email is explained beside the field', /name@example.com/.test(await p.locator('#email-error').innerText()) && await p.evaluate(() => document.activeElement?.name === 'email'));
  await p.fill('input[name="email"]', emailUI); const t0 = Date.now() - 1000; await p.click('button[type="submit"]:visible');
  await p.waitForSelector('input[name="code"]:visible');
  await p.fill('input[name="code"]', '000000'); await p.click('button[type="submit"]:visible'); await p.waitForTimeout(1200);
  ok('a wrong code is refused with a clear message', /incorrect or has expired/.test(await p.locator('#code-error').innerText()));
  ok('the resend button waits before another code can be sent', await p.locator('[data-resend]').isDisabled() && /\(\d+s\)/.test(await p.locator('[data-resend]').innerText()));
  await p.fill('input[name="code"]', await latestCode(emailUI, t0)); await p.click('button[type="submit"]:visible');
  await p.waitForURL(/\/account$/); await p.waitForSelector('[data-studio-head="profile"]'); await p.waitForTimeout(1500);
  const ui = (await admin.auth.admin.listUsers()).data.users.find((u) => u.email === emailUI);
  const acct = (await admin.from('saved_designs').select('slug').eq('user_id', ui.id)).data.map((r) => r.slug).sort();
  ok('first sign-in adds every device save to the account', JSON.stringify(acct) === JSON.stringify(['christmas-magic', 'festival-of-lights']), acct);
  ok('a new account without a name shows "Your account", not a name made from the email', (await p.locator('.studio-id__name').innerText()) === 'Your account' && !(await p.locator('.studio-head').innerText()).includes('customer-ui-'));
  ok('no review demonstration appears for a genuine account', await p.locator('.demo-banner').count() === 0);
  await shot(p, '384-signed-in');
  // Heart tapped while signed in.
  await p.goto(`${BASE}/templates`); await p.waitForTimeout(800);
  const slug = await p.locator('[data-fav]:not([aria-pressed="true"])').first().getAttribute('data-fav');
  await p.locator(`[data-fav="${slug}"]`).first().click(); await p.waitForTimeout(1500);
  ok('a design saved while signed in reaches the account', (await admin.from('saved_designs').select('slug').eq('user_id', ui.id)).data.some((r) => r.slug === slug), slug);
  await p.locator(`[data-fav="${slug}"]`).first().click(); await p.waitForTimeout(1500);
  ok('removing it while signed in removes it from the account', !(await admin.from('saved_designs').select('slug').eq('user_id', ui.id)).data.some((r) => r.slug === slug));
  // A second device with different saves: merged without duplicates.
  const d2 = await ctx(412, 915);
  await d2.p.goto(`${BASE}/`); await d2.p.evaluate(() => localStorage.setItem('enveloped.favourites.v1', JSON.stringify(['christmas-magic', 'red-envelope'])));
  await uiSignIn(d2.p, emailUI);
  const after = (await admin.from('saved_designs').select('slug').eq('user_id', ui.id)).data.map((r) => r.slug).sort();
  ok('a second device merges its saves without duplicates', JSON.stringify(after) === JSON.stringify(['christmas-magic', 'festival-of-lights', 'red-envelope']), after);
  ok('the second device then shows the whole account list', (await device(d2.p)).sort().join() === after.join());
  await d2.c.close();

  // Profile: name, username, picture through the editor; persists after reload.
  await p.goto(`${BASE}/account/profile`); await p.waitForTimeout(800);
  await p.fill('input[name="displayName"]', 'Asha Test'); await p.fill('input[name="username"]', `asha.${RUN}`.slice(0, 20));
  await p.click('[data-photo="avatar"]'); await p.waitForTimeout(300);
  ok('the editor explains that only the cropped picture is uploaded', /Only the cropped picture is uploaded/.test(await p.locator('dialog.photo-sheet details.photo-help').evaluate((d) => d.textContent)));
  await p.setInputFiles('[data-photo-file]', { name: 'me.jpg', mimeType: 'image/jpeg', buffer: fx('cover-1500x500.jpg') }); await p.waitForTimeout(600);
  await p.click('[data-photo-save]'); await p.waitForTimeout(600);
  await p.click('.profile-form button[type="submit"]'); await p.waitForURL(/\/account$/, { timeout: 15000 }); await p.waitForTimeout(800);
  const prof = (await admin.from('profiles').select('display_name, username, avatar_path').eq('user_id', ui.id).single()).data;
  ok('profile name, username and picture are saved', prof.display_name === 'Asha Test' && prof.username?.startsWith('asha.') && prof.avatar_path?.startsWith(`${ui.id}/avatar-`), prof);
  await p.reload(); await p.waitForSelector('.studio-id__name'); await p.waitForTimeout(800);
  ok('after reload the studio shows the saved name and private picture', (await p.locator('.studio-id__name').innerText()) === 'Asha Test' && /\/storage\/v1\/object\/sign\//.test(await p.locator('.studio-head .studio-avatar img').getAttribute('src') ?? ''));
  await shot(p, '384-profile-saved');
  // Username already taken by another account.
  await admin.from('profiles').update({ username: `taken.${RUN}`.slice(0, 20) }).eq('user_id', B.user.id);
  await p.goto(`${BASE}/account/profile`); await p.waitForTimeout(600);
  await p.fill('input[name="username"]', `taken.${RUN}`.slice(0, 20)); await p.click('.profile-form button[type="submit"]'); await p.waitForTimeout(1200);
  ok('a username already in use is explained beside the field', /already taken/.test(await p.locator('#username-error').innerText()));
  // Cancel an upload in progress.
  await p.route('**/functions/v1/profile-photo**', async (r) => { await new Promise((res) => setTimeout(res, 3000)); await r.continue().catch(() => {}); });
  await p.fill('input[name="username"]', '');
  await p.click('[data-photo="cover"]'); await p.waitForTimeout(300);
  await p.setInputFiles('[data-photo-file]', { name: 'c.jpg', mimeType: 'image/jpeg', buffer: fx('cover-1500x500.jpg') }); await p.waitForTimeout(600);
  await p.click('[data-photo-save]'); await p.waitForTimeout(500);
  await p.click('.profile-form button[type="submit"]'); await p.waitForTimeout(400);
  await p.click('[data-cancel-upload]'); await p.waitForTimeout(600);
  ok('an upload can be cancelled and nothing else changes', /Upload cancelled/.test(await p.locator('[data-form-status]').innerText()) && (await admin.from('profiles').select('cover_path').eq('user_id', ui.id).single()).data.cover_path === null);
  await p.unroute('**/functions/v1/profile-photo**');
  // A failed upload offers another try.
  await p.route('**/functions/v1/profile-photo**', (r) => r.fulfill({ status: 502, contentType: 'application/json', body: JSON.stringify({ error: 'storage', message: 'The picture could not be stored. Please try again.' }) }));
  await p.click('.profile-form button[type="submit"]'); await p.waitForTimeout(800);
  ok('an upload failure is explained and the form stays ready to retry', /could not be stored/.test(await p.locator('[data-form-status]').innerText()) && !(await p.locator('.profile-form button[type="submit"]').isDisabled()));
  await p.unroute('**/functions/v1/profile-photo**');

  // Settings persist.
  await p.goto(`${BASE}/account/settings`); await p.waitForTimeout(700);
  await p.selectOption('select[name="language"]', 'French'); await p.click('label.switch:has(input[name="hosting"])');
  await p.click('[data-live-settings] button[type="submit"]'); await p.waitForTimeout(1000);
  await p.reload(); await p.waitForTimeout(1200);
  ok('settings are saved and still there after reload', (await p.inputValue('select[name="language"]')) === 'French' && !(await p.isChecked('input[name="hosting"]')));
  await shot(p, '384-settings');

  // Session refresh: an expired access token is renewed silently.
  const before = await p.evaluate(() => JSON.parse(localStorage.getItem('enveloped.auth')).access_token);
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('enveloped.auth')); s.expires_at = Math.floor(Date.now() / 1000) - 60; localStorage.setItem('enveloped.auth', JSON.stringify(s)); });
  await p.reload(); await p.waitForTimeout(2000);
  const afterTok = await p.evaluate(() => JSON.parse(localStorage.getItem('enveloped.auth') ?? '{}').access_token);
  ok('an expired access token is refreshed and the customer stays signed in', afterTok && afterTok !== before && await p.locator('[data-studio-head="profile"]').count() === 1);

  // Session expiry: the refresh token is revoked elsewhere, then the access token runs out.
  const tok = await p.evaluate(() => JSON.parse(localStorage.getItem('enveloped.auth')).access_token);
  await admin.auth.admin.signOut(tok, 'global');
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('enveloped.auth')); s.expires_at = Math.floor(Date.now() / 1000) - 60; localStorage.setItem('enveloped.auth', JSON.stringify(s)); });
  await p.reload(); await p.waitForTimeout(2000);
  ok('an ended session says so, offers sign-in again and keeps device saves', /Your session has ended/.test(await p.locator('main').innerText()) && (await device(p)).length >= 2);
  await shot(p, '384-session-ended');

  // Sign back in, then sign out: device saves stay.
  await uiSignIn(p, emailUI);
  const deviceBefore = await device(p);
  await p.goto(`${BASE}/account/settings`); await p.waitForTimeout(600);
  await p.click('[data-sign-out]'); await p.waitForTimeout(1200);
  ok('sign-out ends the session and leaves designs saved on this device', !(await p.evaluate(() => localStorage.getItem('enveloped.auth'))) && JSON.stringify(await device(p)) === JSON.stringify(deviceBefore) && /Sign in to manage/.test(await p.locator('main').innerText()));
  await c.close();
}

{
  // The account service unreachable: error state with retry.
  const { c, p } = await ctx(384, 832);
  await uiSignIn(p, emailUI);
  // The first profile load has a time limit per attempt and one short retry for network/server failures only
  // (src/account/short-retry.ts: 1.1 s + 0.3 s + 1.1 s at most). Each case counts the profile requests and times
  // the first request to the moment "Try again" appears; the waits below are only ceilings, not the checks.
  const profileUrl = `${API}/rest/v1/profiles**`;
  async function loadWith(handler) {
    const hits = [];
    await p.route(profileUrl, async (r) => { if (r.request().method() === 'GET') { hits.push(Date.now()); return handler(r, hits.length); } return r.continue(); });
    await p.reload();
    const shown = await p.waitForSelector('[data-account-retry], [data-studio-head="profile"]', { timeout: 8000 }).then(() => Date.now()).catch(() => null);
    await p.waitForTimeout(1500); // room for any extra request that should not happen
    const isError = await p.locator('[data-account-retry]').count() === 1;
    await p.unrouteAll({ behavior: 'ignoreErrors' });
    return { hits: hits.length, ms: shown && hits[0] ? shown - hits[0] : null, isError, profile: await p.locator('[data-studio-head="profile"]').count() === 1, text: (await p.locator('main').innerText()).slice(0, 200) };
  }
  // a) Unreachable: every request fails at once.
  const down = await loadWith((r) => r.abort('connectionrefused'));
  console.log(`  (unreachable: ${down.hits} profile requests, error after ${down.ms} ms)`);
  ok('unreachable service: one automatic retry, then the error with Try again within 3 s', down.isError && down.hits === 2 && down.ms !== null && down.ms <= 3000 && /could not reach the account service/.test(down.text), down);
  // b) Hanging: the service accepts the request but never answers; only the time limit can end it.
  const hang = await loadWith(() => new Promise(() => {}));
  console.log(`  (no answer: ${hang.hits} profile requests, error after ${hang.ms} ms)`);
  ok('a service that never answers is cut off: two time-limited attempts, error within 3 s', hang.isError && hang.hits === 2 && hang.ms !== null && hang.ms >= 2000 && hang.ms <= 3000, hang);
  // c) One brief server failure: the automatic retry recovers without showing an error.
  const blip = await loadWith((r, n) => (n === 1 ? r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"busy"}' }) : r.continue()));
  ok('one brief server failure is retried once and the studio loads normally', !blip.isError && blip.hits === 2 && blip.profile, blip);
  // d) A permission refusal is final: no automatic retry.
  const refused = await loadWith((r) => r.fulfill({ status: 403, contentType: 'application/json', body: '{"code":"42501","message":"permission denied for table profiles"}' }));
  ok('a permission refusal is not retried automatically', refused.isError && refused.hits === 1, refused);
  // e) Unreachable again, then the service returns and the customer taps Try again.
  await p.route(`${API}/rest/**`, (r) => r.abort());
  await p.reload(); await p.waitForSelector('[data-account-retry]', { timeout: 8000 }).catch(() => {});
  const errText = await p.locator('main').innerText();
  ok('when the account cannot load, the studio says so and offers Try again', /We could not load your account/.test(errText) && await p.locator('[data-account-retry]').count() === 1, errText.slice(0, 300));
  ok('device saves are kept while the account cannot load', (await device(p)).length >= 1);
  await shot(p, '384-error');
  await p.unroute(`${API}/rest/**`);
  await p.click('[data-account-retry]'); await p.waitForTimeout(2000);
  ok('Try again recovers once the service is back', await p.locator('[data-studio-head="profile"]').count() === 1);
  // Tabs stay in place for a genuine account.
  const head0 = await p.locator('.studio-head').boundingBox();
  await p.click('[data-tab="saved"]'); await p.waitForTimeout(500);
  const head1 = await p.locator('.studio-head').boundingBox();
  ok('switching tabs keeps the profile header in place (only the panel changes)', head0 && head1 && Math.abs(head0.y - head1.y) < 1 && await p.locator('[data-panel="saved"]:visible').count() === 1);
  await c.close();
}

// Layouts, keyboard and reduced motion.
for (const [w, h] of [[360, 740], [412, 915], [1280, 800]]) {
  const { c, p } = await ctx(w, h, { reducedMotion: 'reduce' });
  await p.goto(`${BASE}/account/sign-in`); await p.waitForTimeout(500);
  await shot(p, `${w}-sign-in-email`);
  ok(`${w}: sign-in page has no sideways scrolling`, (await overflow(p)) <= 0);
  await uiSignIn(p, emailUI, w);
  ok(`${w}: signed-in studio has no sideways scrolling`, (await overflow(p)) <= 0);
  const spin = await p.evaluate(() => { const el = document.querySelector('.studio-status__spinner'); return el ? getComputedStyle(el).animationName : 'none'; });
  ok(`${w}: reduced motion: no spinning animation`, spin === 'none');
  await shot(p, `${w}-signed-in`);
  await p.goto(`${BASE}/account/settings`); await p.waitForTimeout(800); await shot(p, `${w}-settings`);
  await c.close();
}

ok('no page errors', errors.length === 0, errors);
await b.close();
writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 2));
console.log(`${results.filter((r) => r.pass).length}/${results.length}`);
process.exit(results.every((r) => r.pass) ? 0 : 1);
