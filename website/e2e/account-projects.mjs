// Owner-managed customer projects against the REAL local account service (supabase start, migrations applied) and the
// development website pointed at it (node tools/local-account-env.mjs; npm run dev on 5190). Synthetic example.com
// accounts only; keys are read from `supabase status` at run time and never written anywhere.
//   1. Access rules through the public API: two customers, the owner (before and after two-step sign-in) and an
//      anonymous visitor: assignment, customer-visible fields only, no internal notes, no customer writes, stage
//      history with who and when, stale edits refused, archiving without deletion, a new account's empty list.
//   2. The website (headless Chromium, 384 × 832): the owner creates and edits a project through the owner screens,
//      the assigned customer sees it in My invitations and on its page, archiving moves it to the Archived group (keeping its stage), a stale edit
//      in a second tab is refused and offers the latest version, and the in-page confirmation sheets are checked for
//      cancel, confirm, Escape, focus return and keyboard use.
//   OUT=dir node e2e/account-projects.mjs
import { chromium } from 'playwright-core';
import { createClient } from '@supabase/supabase-js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { ANON, API, admin, freshTotp, signedInClient, uiOwnerVerify, uiSignIn } from './local-stack.mjs';

const BASE = process.env.BASE ?? 'http://127.0.0.1:5190';
const OUT = process.env.OUT ?? 'docs/evidence/account-projects-2026-12-01';
mkdirSync(`${OUT}/screens`, { recursive: true });
const results = []; const errors = [];
const ok = (name, v, detail) => { results.push({ name, pass: !!v, detail: v ? undefined : detail }); console.log((v ? 'PASS ' : 'FAIL ') + name + (v ? '' : ' ' + JSON.stringify(detail)?.slice(0, 400))); };
const RUN = Date.now().toString(36);
const email = (who) => `${who}-${RUN}@example.com`;

// ── 1. Access rules through the public API ───────────────────────────────────────────────────────────────────
const A = await signedInClient(email('customer-a')), B = await signedInClient(email('customer-b')), C = await signedInClient(email('customer-new'));
const anon = createClient(API, ANON, { auth: { persistSession: false } });
const O0 = await signedInClient(email('owner'));
await admin.from('owner_accounts').insert({ user_id: O0.user.id });
const weak = await O0.c.rpc('owner_create_project', { p_customer: A.user.id, p_title: 'x', p_template_slug: null, p_stage: 'brief', p_customer_update: '', p_target_date: null, p_note: '' });
ok('the owner account without two-step sign-in cannot create projects', weak.error?.code === '42501', weak.error);
const enrol = await O0.c.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'test' });
await O0.c.auth.mfa.challengeAndVerify({ factorId: enrol.data.id, code: await freshTotp(enrol.data.totp.secret) });
const O = { ...O0, secret: enrol.data.totp.secret };
ok('two-step sign-in raises the owner session to aal2', (await O.c.auth.mfa.getAuthenticatorAssuranceLevel()).data?.currentLevel === 'aal2');

const found = await O.c.rpc('owner_find_customer', { p_email: email('customer-a').toUpperCase() });
ok('the owner finds a customer account by exact email only', found.data?.id === A.user.id && (await O.c.rpc('owner_find_customer', { p_email: 'example.com' })).data === null);
ok('a customer cannot look up accounts', (await A.c.rpc('owner_find_customer', { p_email: email('customer-b') })).error?.code === '42501');
const mk = (cust, title, extra = {}) => O.c.rpc('owner_create_project', { p_customer: cust, p_title: title, p_template_slug: 'christmas-magic', p_stage: 'brief', p_customer_update: 'We are reading your brief.', p_target_date: '2026-12-20', p_note: 'INTERNAL: deposit pending', ...extra });
const pa = (await mk(A.user.id, 'Family Christmas evening')).data;
const pb = (await mk(B.user.id, 'Divali at home', { p_template_slug: null })).data;
ok('the owner creates projects for existing accounts (catalogue design and custom)', pa?.customer_id === A.user.id && pa.template_slug === 'christmas-magic' && pb?.template_slug === null && pa.version === 1);
ok('creating records the first stage with who and when', pa.history.length === 1 && pa.history[0].stage === 'brief' && pa.history[0].changed_by_email === email('owner'));

const colsA = await A.c.from('projects').select('id, title, stage, customer_update, target_date, archived_at');
ok('customer A sees only their own project', colsA.data?.length === 1 && colsA.data[0].id === pa.id, colsA);
ok('customer B sees only their own project', (await B.c.from('projects').select('id')).data?.map((r) => r.id).join() === pb.id);
ok('a customer cannot select internal or owner-only columns', !!(await A.c.from('projects').select('version, created_by, updated_by')).error && !!(await A.c.from('projects').select('*')).error);
ok('a customer cannot read internal notes in any way', !!(await A.c.from('project_notes').select('body')).error && (await A.c.rpc('owner_get_project', { p_id: pa.id })).error?.code === '42501');
const custRow = JSON.stringify(colsA.data);
ok('nothing a customer can read contains the internal note', !custRow.includes('INTERNAL'));
ok('a customer cannot read another customer’s project by id', (await A.c.from('projects').select('id').eq('id', pb.id)).data?.length === 0);
const sneak = await A.c.from('projects').update({ stage: 'ready' }).eq('id', pa.id).select();
ok('a customer cannot change the stage', !!sneak.error || (sneak.data ?? []).length === 0);
ok('a customer cannot reassign ownership or insert projects', !!(await A.c.from('projects').update({ customer_id: B.user.id }).eq('id', pa.id)).error && !!(await A.c.from('projects').insert({ customer_id: A.user.id, title: 'mine' })).error);
ok('a customer cannot add history or call owner functions', !!(await A.c.from('project_stage_history').insert({ project_id: pa.id, stage: 'ready' })).error && (await A.c.rpc('owner_update_project', { p_id: pa.id, p_version: 1, p_title: 'x', p_template_slug: null, p_stage: 'ready', p_customer_update: '', p_target_date: null, p_note: '' })).error?.code === '42501');
ok('an anonymous visitor reads no projects or history', ((await anon.from('projects').select('id')).data ?? []).length === 0 && ((await anon.from('project_stage_history').select('stage')).data ?? []).length === 0);
ok('a new account has no projects (real empty state, nothing invented)', (await C.c.from('projects').select('id')).data?.length === 0);

const upd = (version, stage, update = 'Your quote is on its way.') => O.c.rpc('owner_update_project', { p_id: pa.id, p_version: version, p_title: 'Family Christmas evening', p_template_slug: 'christmas-magic', p_stage: stage, p_customer_update: update, p_target_date: '2026-12-20', p_note: 'INTERNAL: quote sent' });
const u1 = await upd(1, 'quote');
ok('a stage change is recorded with who and when', u1.data?.version === 2 && u1.data.history.map((h) => h.stage).join() === 'brief,quote' && u1.data.history[1].changed_by_email === email('owner'));
const hist = await A.c.from('project_stage_history').select('stage, changed_at').eq('project_id', pa.id).order('changed_at');
ok('the customer sees their stage history (stage and time)', hist.data?.map((h) => h.stage).join() === 'brief,quote');
ok('the customer cannot see who made a change', !!(await A.c.from('project_stage_history').select('changed_by')).error);
const stale = await upd(1, 'creation', 'Old tab');
const now = (await O.c.rpc('owner_get_project', { p_id: pa.id })).data;
ok('a stale edit is refused and does not overwrite the newer change', stale.error?.code === 'PT409' && now.stage === 'quote' && now.version === 2 && now.customer_update === 'Your quote is on its way.', stale.error);
ok('a stale archive is refused too', (await O.c.rpc('owner_set_archived', { p_id: pb.id, p_version: 9, p_archived: true })).error?.code === 'PT409');
const arch = await O.c.rpc('owner_set_archived', { p_id: pb.id, p_version: pb.version, p_archived: true });
ok('archiving keeps the project (no deletion) and the customer still sees it as archived', !!arch.data?.archived_at && (await B.c.from('projects').select('archived_at').eq('id', pb.id)).data?.[0]?.archived_at);
const activeList = (await O.c.rpc('owner_list_projects', { p_include_archived: false })).data.map((p) => p.id);
const allList = (await O.c.rpc('owner_list_projects', { p_include_archived: true })).data.map((p) => p.id);
ok('the owner’s list hides archived projects unless asked', !activeList.includes(pb.id) && allList.includes(pb.id) && activeList.includes(pa.id));
ok('invalid stages and over-long updates are refused even for the owner', (await upd(2, 'paid')).error?.code === '23514' && (await upd(2, 'quote', 'u'.repeat(281))).error?.code === '23514');

// ── 2. The website ───────────────────────────────────────────────────────────────────────────────────────────
const b = await chromium.launch();
async function ctx() {
  const c = await b.newContext({ viewport: { width: 384, height: 832 } });
  await c.addInitScript(() => { try { localStorage.setItem('enveloped.dev.preview', 'desktop'); sessionStorage.setItem('enveloped.heroOpening', '1'); } catch { /* */ } });
  const p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e)));
  return { c, p };
}
const shot = (p, name) => p.screenshot({ path: `${OUT}/screens/${name}.png`, fullPage: true });
const sheet = (p) => p.locator('dialog.confirm-sheet[open]');
const focusedText = (p) => p.evaluate(() => (document.activeElement?.textContent ?? '').trim());
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);

const custD = email('customer-d');
await signedInClient(custD); // the customer has signed in once (an existing account to assign)

const own = await ctx();
await uiSignIn(own.p, BASE, email('owner'));
await own.p.goto(`${BASE}/account/owner`); await uiOwnerVerify(own.p, O.secret); await own.p.waitForTimeout(500);
ok('owner tools: project list after two-step confirmation', await own.p.locator('[data-owner-list], [data-owner-empty]').count() === 1 && await own.p.locator('a[href="/account/owner/projects/new"]').count() === 1);
await shot(own.p, '384-owner-projects');
await own.p.click('a[href="/account/owner/projects/new"]'); await uiOwnerVerify(own.p, O.secret);
await own.p.fill('input[name="customerEmail"]', 'nobody@example.com'); await own.p.click('[data-find-customer]'); await own.p.waitForTimeout(600);
ok('an unknown email is explained (no account is invented)', /No account uses this email/.test(await own.p.locator('#customerEmail-error').innerText()));
await own.p.fill('input[name="customerEmail"]', custD); await own.p.click('[data-find-customer]'); await own.p.waitForTimeout(600);
ok('an existing customer account is found by email', /Found:/.test(await own.p.locator('[data-customer-hint]').innerText()));
await own.p.click('[data-project-form] button[type="submit"]'); await own.p.waitForTimeout(300);
ok('a missing title is explained and focused', /Enter a project title/.test(await own.p.locator('#title-error').innerText()) && await own.p.evaluate(() => document.activeElement?.getAttribute('name') === 'title'));
await own.p.fill('input[name="title"]', 'Wedding wishes for Asha');
await own.p.selectOption('select[name="design"]', 'garden-vows').catch(() => own.p.selectOption('select[name="design"]', { index: 2 }));
await own.p.fill('textarea[name="update"]', 'We have your brief and will send a quote soon.');
await own.p.fill('input[name="targetDate"]', '2027-02-14');
await own.p.fill('textarea[name="note"]', 'INTERNAL: prefers WhatsApp after 6 pm');
await shot(own.p, '384-owner-new-project');
await own.p.click('[data-project-form] button[type="submit"]');
await own.p.waitForURL(/\/account\/owner\/projects\/[0-9a-f-]{36}$/, { timeout: 10000 }); await own.p.waitForTimeout(800);
const projUrl = own.p.url();
ok('creating opens the saved project with its first stage in the history', /Brief/.test(await own.p.locator('.owner-history').innerText()) && (await own.p.inputValue('input[name="title"]')) === 'Wedding wishes for Asha');

// Unsaved-change sheet on the owner editor: cancel (Keep editing), Escape, focus return, then a real save.
await own.p.selectOption('select[name="stage"]', 'quote');
await own.p.fill('textarea[name="update"]', 'Your quote is ready. We have emailed it to you.');
await own.p.click('.studio-back'); await own.p.waitForTimeout(400);
ok('owner editor: leaving with unsaved changes opens the sheet with focus on the safe choice', await sheet(own.p).count() === 1 && (await focusedText(own.p)) === 'Keep editing');
await own.p.keyboard.press('Tab'); const tabbed = await focusedText(own.p);
await own.p.keyboard.press('Escape'); await own.p.waitForTimeout(400);
ok('keyboard: Tab moves within the sheet; Escape cancels and keeps the edits', tabbed === 'Discard' && await sheet(own.p).count() === 0 && own.p.url() === projUrl && (await own.p.inputValue('select[name="stage"]')) === 'quote');
await own.p.click('[data-project-form] button[type="submit"]'); await own.p.waitForTimeout(1200);
ok('saving a new stage records it in the history', /Quote/.test(await own.p.locator('.owner-history').innerText()) && /Saved/.test(await own.p.locator('[data-form-status]').innerText()));
await shot(own.p, '384-owner-edit-project');

// Customer D sees the project.
const cust = await ctx();
await uiSignIn(cust.p, BASE, custD);
await cust.p.waitForSelector('[data-project-card]', { timeout: 10000 });
const cardText = await cust.p.locator('[data-project-card]').first().innerText();
ok('My invitations: the assigned project with one status and one action', /Wedding wishes for Asha/.test(cardText) && /Quote/.test(cardText) && /View update/.test(cardText) && !/stage \d of/i.test(cardText));
ok('My invitations: no demo-only actions (preview approval, quotes, guest links)', !/Approve|Request changes|Share invitation|guest link/i.test(await cust.p.locator('main').innerText()));
ok('no sideways scrolling (customer studio)', (await overflow(cust.p)) <= 0);
await cust.p.waitForTimeout(600); await shot(cust.p, '384-customer-invitations');
await cust.p.click('[data-project-card]'); await cust.p.waitForSelector('[data-project-update]');
const page = await cust.p.locator('main').innerText();
ok('the project page shows the current update, target date and stage changes', /Your quote is ready/.test(page) && /Target date: 14 Feb 2027/.test(page) && (await cust.p.locator('[data-project-history] li').count()) === 2);
ok('the customer never sees the internal note', !/INTERNAL|prefers WhatsApp/.test(page));
await cust.p.waitForTimeout(900); await shot(cust.p, '384-customer-project');
await cust.p.goto(`${BASE}/account/invitations/${pa.id}`); await cust.p.waitForTimeout(1200);
ok('another customer’s project link reads as not available', /isn’t available/.test(await cust.p.locator('main').innerText()) && !/Family Christmas evening/.test(await cust.p.locator('main').innerText()));

// Stale edit in a second owner tab.
const tab2 = await own.c.newPage(); tab2.on('pageerror', (e) => errors.push(String(e)));
await tab2.goto(projUrl); await uiOwnerVerify(tab2, O.secret); await tab2.waitForTimeout(600);
await own.p.fill('textarea[name="update"]', 'We are creating your invitation.'); await own.p.selectOption('select[name="stage"]', 'creation');
await own.p.click('[data-project-form] button[type="submit"]'); await own.p.waitForTimeout(1200);
await tab2.fill('input[name="title"]', 'Old tab title'); await tab2.click('[data-project-form] button[type="submit"]'); await tab2.waitForTimeout(1200);
ok('a stale save in another tab is refused and explained', /changed elsewhere/.test(await tab2.locator('[data-form-status]').innerText()) && await tab2.locator('[data-load-latest]').count() === 1);
await shot(tab2, '384-owner-stale-edit');
await tab2.click('[data-load-latest]'); await tab2.waitForTimeout(300);
await tab2.click('dialog.confirm-sheet [data-confirm-yes]'); await tab2.waitForTimeout(1200);
ok('Load the latest version shows the newer change (nothing was overwritten)', (await tab2.inputValue('input[name="title"]')) === 'Wedding wishes for Asha' && (await tab2.inputValue('select[name="stage"]')) === 'creation');
await tab2.close();

// Archive with the confirmation sheet: cancel returns focus to the button; confirm archives.
await own.p.click('[data-archive]'); await own.p.waitForTimeout(400);
await own.p.click('dialog.confirm-sheet .sheet__actions [data-confirm-no]'); await own.p.waitForTimeout(400);
ok('archive sheet: Cancel closes it, nothing changes, focus returns to the Archive button', await sheet(own.p).count() === 0 && (await focusedText(own.p)) === 'Archive project');
await own.p.keyboard.press('Enter'); await own.p.waitForTimeout(400);
ok('keyboard: Enter on the focused button reopens the sheet', await sheet(own.p).count() === 1);
await own.p.click('dialog.confirm-sheet [data-confirm-yes]'); await own.p.waitForTimeout(1000);
ok('confirming archives the project (Restore is offered)', /Archived/.test(await own.p.locator('main').innerText()) && await own.p.locator('[data-archive]').innerText() === 'Restore project');
await cust.p.goto(`${BASE}/account`); await cust.p.waitForSelector('[data-live-projects]:not([aria-busy])'); await cust.p.waitForTimeout(500);
const doneInfo = { n: await cust.p.locator('details.project-done').count(), label: await cust.p.locator('details.project-done summary').innerText().catch(() => null) };
ok('the customer sees archived work in a compact Archived group (not Completed)', doneInfo.n === 1 && /Archived\s*\(1\)/i.test(doneInfo.label ?? ''), doneInfo);
await shot(cust.p, '384-customer-completed');

// A brand-new customer: the real empty state.
const fresh = await ctx();
await uiSignIn(fresh.p, BASE, email('customer-new'));
await fresh.p.waitForSelector('[data-live-projects]:not([aria-busy])', { timeout: 10000 });
ok('a customer with no projects sees the real empty state', /No invitations yet/.test(await fresh.p.locator('main').innerText()) && await fresh.p.locator('[data-project-card]').count() === 0);

// Confirmation sheets on the customer side against the real service: clear saved designs (Escape, then confirm).
await fresh.p.evaluate(() => localStorage.setItem('enveloped.favourites.v1', JSON.stringify(['christmas-magic'])));
await fresh.p.goto(`${BASE}/account/settings`); await fresh.p.waitForTimeout(1500);
await fresh.p.click('[data-clear-device]'); await fresh.p.waitForTimeout(400);
await fresh.p.keyboard.press('Escape'); await fresh.p.waitForTimeout(400);
ok('clear sheet: Escape cancels and focus returns to Clear saved designs', await sheet(fresh.p).count() === 0 && (await focusedText(fresh.p)) === 'Clear saved designs');
await fresh.p.click('[data-clear-device]'); await fresh.p.waitForTimeout(300);
await fresh.p.click('dialog.confirm-sheet [data-confirm-yes]'); await fresh.p.waitForTimeout(1500);
const remaining = await fresh.p.evaluate(() => JSON.parse(localStorage.getItem('enveloped.favourites.v1') ?? '[]').length);
ok('clear sheet: confirming clears saved designs on this device and the account', remaining === 0 && ((await (await signedInClient(email('customer-new'))).c.from('saved_designs').select('slug')).data ?? []).length === 0);
// Profile unsaved-change sheet against the real service: Keep editing, then Discard.
await fresh.p.goto(`${BASE}/account/profile`); await fresh.p.waitForTimeout(900);
await fresh.p.fill('input[name="displayName"]', 'Unsaved Name');
await fresh.p.click('.studio-back'); await fresh.p.waitForTimeout(400);
await fresh.p.click('dialog.confirm-sheet .sheet__actions [data-confirm-no]'); await fresh.p.waitForTimeout(300);
ok('profile sheet: Keep editing stays with the edit', /\/account\/profile$/.test(fresh.p.url()) && (await fresh.p.inputValue('input[name="displayName"]')) === 'Unsaved Name');
await fresh.p.click('.studio-back'); await fresh.p.waitForTimeout(300);
await fresh.p.click('dialog.confirm-sheet [data-confirm-yes]'); await fresh.p.waitForTimeout(900);
ok('profile sheet: Discard leaves without saving', /\/account$/.test(fresh.p.url()) && (await fresh.p.locator('.studio-id__name').innerText()) === 'Your account');

ok('no page errors', errors.length === 0, errors);
await b.close();
const passed = results.filter((r) => r.pass).length;
writeFileSync(`${OUT}/results.json`, JSON.stringify({ date: new Date().toISOString(), service: 'local Supabase (supabase start)', site: BASE, browser: 'headless Chromium (playwright-core), 384 × 832', accounts: 'synthetic example.com', passed, total: results.length, results }, null, 2));
console.log(`\n${passed}/${results.length} passed`);
process.exitCode = passed === results.length ? 0 : 1;
