// Quotes, customer decisions, manual payments, private previews and revision rounds against the REAL local account
// service (supabase start, all migrations applied) and the development website pointed at it (npm run dev on 5190).
// Synthetic example.com accounts; keys read from `supabase status` at run time and never written anywhere.
//   1. Public API and real storage: owner (two-step), two customers, anonymous visitor.
//   2. The website: owner issues a quote, customer accepts, owner records and reverses payments, shares previews,
//      customer requests changes and approves a later version; loading/error/retry, archived grouping, keyboard and
//      confirmation sheets; layouts at 360, 384, 412 and 1280 px.
//   OUT=dir node e2e/account-commerce.mjs
import { chromium } from 'playwright-core';
import { createClient } from '@supabase/supabase-js';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { ANON, API, makeOwner, png, signedInClient, uiOwnerVerify, uiSignIn } from './local-stack.mjs';

const BASE = process.env.BASE ?? 'http://127.0.0.1:5190';
const OUT = process.env.OUT ?? 'docs/evidence/account-commerce-2026-12-02';
mkdirSync(`${OUT}/screens`, { recursive: true });
const results = []; const errors = [];
const ok = (name, v, detail) => { results.push({ name, pass: !!v, detail: v ? undefined : detail }); console.log((v ? 'PASS ' : 'FAIL ') + name + (v ? '' : ' ' + JSON.stringify(detail)?.slice(0, 400))); };
const RUN = Date.now().toString(36);
const email = (who) => `${who}-${RUN}@example.com`;
const sql = (q) => execFileSync('docker', ['exec', 'supabase_db_enveloped', 'psql', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-c', q], { encoding: 'utf8' });

// ── 1. Public API and real storage ───────────────────────────────────────────────────────────────────────────
const O = await makeOwner(email('owner'));
const A = await signedInClient(email('customer-a')), B = await signedInClient(email('customer-b'));
const anon = createClient(API, ANON, { auth: { persistSession: false } });
const rpc = (c, fn, args) => c.rpc(fn, args);
const mkProject = async (cust, title) => (await rpc(O.c, 'owner_create_project', { p_customer: cust, p_title: title, p_template_slug: 'christmas-magic', p_stage: 'quote', p_customer_update: '', p_target_date: null, p_note: '' })).data;
const pa = await mkProject(A.user.id, 'A party'), pb = await mkProject(B.user.id, 'B party');
const draft = (proj, total, extra = {}) => rpc(O.c, 'owner_save_quote_draft', { p_project: proj, p_quote: null, p_row_version: null, p_scope: 'Personalised invitation, 50 links', p_exclusions: 'Printing', p_currency: 'MUR', p_total_minor: total, p_valid_until: null, ...extra });

const d1 = (await draft(pa.id, 1234567)).data;
ok('the owner enters a total; the database splits it 40% upfront (half up) and balance = total − upfront', d1.upfront_minor === 493827 && d1.balance_minor === 740740 && d1.upfront_minor + d1.balance_minor === 1234567, d1);
ok('a customer cannot see a draft', ((await A.c.from('quotes').select('id')).data ?? []).length === 0);
const i1 = await rpc(O.c, 'owner_issue_quote', { p_quote: d1.id, p_row_version: d1.row_version });
ok('issuing makes the exact version visible to its customer only', i1.data?.status === 'issued' && (await A.c.from('quotes').select('id')).data?.length === 1 && (await B.c.from('quotes').select('id')).data?.length === 0);
ok('a double issue is refused (duplicate action)', (await rpc(O.c, 'owner_issue_quote', { p_quote: d1.id, p_row_version: d1.row_version })).error?.code === 'PT409');
ok('issued quotes are immutable', (await rpc(O.c, 'owner_save_quote_draft', { p_project: pa.id, p_quote: d1.id, p_row_version: i1.data.row_version, p_scope: 'x', p_exclusions: '', p_currency: 'MUR', p_total_minor: 1, p_valid_until: null })).error?.code === 'PT409');
const d2 = (await draft(pa.id, 1250000)).data; await rpc(O.c, 'owner_issue_quote', { p_quote: d2.id, p_row_version: d2.row_version });
ok('a new issued version supersedes the older one; the older one cannot be accepted', (await A.c.from('quotes').select('status').eq('id', d1.id)).data?.[0]?.status === 'superseded' && (await rpc(A.c, 'customer_decide_quote', { p_quote: d1.id, p_decision: 'accepted' })).error?.code === 'PT409');
ok('another customer cannot decide this quote; a visitor cannot either', (await rpc(B.c, 'customer_decide_quote', { p_quote: d2.id, p_decision: 'accepted' })).error?.code === 'PT404' && !!(await rpc(anon, 'customer_decide_quote', { p_quote: d2.id, p_decision: 'accepted' })).error);
const acc = await rpc(A.c, 'customer_decide_quote', { p_quote: d2.id, p_decision: 'accepted' });
ok('the customer accepts the exact version (decision and time recorded)', acc.data?.decision === 'accepted' && !!acc.data?.decided_at);
ok('a repeated decision is refused and the agreement is preserved', (await rpc(A.c, 'customer_decide_quote', { p_quote: d2.id, p_decision: 'declined' })).error?.code === 'PT409' && (await A.c.from('quote_decisions').select('decision').eq('quote_id', d2.id)).data?.[0]?.decision === 'accepted');
ok('an accepted quote cannot be withdrawn', (await rpc(O.c, 'owner_withdraw_quote', { p_quote: d2.id })).error?.code === 'PT409');
ok('the customer cannot change prices', !!(await A.c.from('quotes').update({ total_minor: 1 }).eq('id', d2.id)).error);
const wq = (await draft(pb.id, 50000)).data; await rpc(O.c, 'owner_issue_quote', { p_quote: wq.id, p_row_version: wq.row_version });
await rpc(O.c, 'owner_withdraw_quote', { p_quote: wq.id });
ok('a withdrawn quote cannot be accepted', (await rpc(B.c, 'customer_decide_quote', { p_quote: wq.id, p_decision: 'accepted' })).error?.code === 'PT409');
const eq = (await draft(pb.id, 50000)).data; await rpc(O.c, 'owner_issue_quote', { p_quote: eq.id, p_row_version: eq.row_version });
sql(`alter table public.quotes disable trigger quotes_freeze; update public.quotes set valid_until = current_date - 1 where id = '${eq.id}'; alter table public.quotes enable trigger quotes_freeze;`);
ok('an expired quote cannot be accepted', /expired/.test((await rpc(B.c, 'customer_decide_quote', { p_quote: eq.id, p_decision: 'accepted' })).error?.message ?? ''));
const dq = (await draft(pb.id, 60000)).data; await rpc(O.c, 'owner_issue_quote', { p_quote: dq.id, p_row_version: dq.row_version });
ok('a customer can decline', (await rpc(B.c, 'customer_decide_quote', { p_quote: dq.id, p_decision: 'declined' })).data?.decision === 'declined');

const key = crypto.randomUUID();
const pay = (args) => rpc(O.c, 'owner_record_payment', { p_project: pa.id, p_request_key: crypto.randomUUID(), p_amount_minor: 500000, p_currency: 'MUR', p_received_on: new Date().toISOString().slice(0, 10), p_method: 'Bank transfer', p_reference: 'TEST-1', ...args });
ok('a currency mismatch is refused', /agreed currency/.test((await pay({ p_currency: 'EUR' })).error?.message ?? ''));
ok('payments before acceptance are refused', /accepted a quote/.test((await rpc(O.c, 'owner_record_payment', { p_project: pb.id, p_request_key: crypto.randomUUID(), p_amount_minor: 1, p_currency: 'MUR', p_received_on: '2026-12-01', p_method: 'Cash', p_reference: null })).error?.message ?? ''));
const p1 = await pay({ p_request_key: key }); const p1again = await pay({ p_request_key: key });
ok('the same submission twice records one payment', p1.data?.id && p1again.data?.id === p1.data.id && p1again.data.duplicate === true);
ok('customers cannot read or create payment records', !!(await A.c.from('payments').select('id')).error && !!(await A.c.from('payments').insert({ project_id: pa.id, amount_minor: 1, currency: 'MUR', received_on: '2026-12-01', method: 'Cash', request_key: crypto.randomUUID() })).error);
const m1 = (await rpc(A.c, 'project_money', { p_project: pa.id })).data;
ok('the customer sees confirmed paid and remaining amounts', m1.paid_minor === 500000 && m1.remaining_minor === 750000 && m1.agreed_minor === 1250000);
ok('another customer and a visitor cannot see the money summary', (await rpc(B.c, 'project_money', { p_project: pa.id })).error?.code === '42501' && !!(await rpc(anon, 'project_money', { p_project: pa.id })).error);
const big = await pay({ p_amount_minor: 900000 });
ok('an overpayment shows clearly as a negative remaining amount', (await rpc(O.c, 'project_money', { p_project: pa.id })).data.remaining_minor === -150000);
await rpc(O.c, 'owner_reverse_payment', { p_payment: big.data.id, p_reason: 'Typed the wrong amount' });
const c1 = (await rpc(O.c, 'owner_project_commerce', { p_project: pa.id })).data;
ok('a correction reverses the record with a reason; nothing is deleted', c1.payments.length === 2 && c1.payments.some((p) => p.reversal?.reason === 'Typed the wrong amount') && c1.money.remaining_minor === 750000);
ok('a payment cannot be reversed twice', (await rpc(O.c, 'owner_reverse_payment', { p_payment: big.data.id, p_reason: 'again' })).error?.code === 'PT409');
ok('the owner view keeps audit details free of extra personal data', !JSON.stringify(c1).includes('recorded_by') && !JSON.stringify(c1).includes('request_key'));

// Real storage.
const share = async (proj, n) => {
  const id = crypto.randomUUID(); const path = `${proj}/${id}.png`;
  const up = await O.c.storage.from('project-previews').upload(path, png(600, 900, n * 40), { contentType: 'image/png' });
  const add = await rpc(O.c, 'owner_add_preview', { p_project: proj, p_preview: id, p_storage_path: path, p_mime: 'image/png', p_note: `Version note ${n}` });
  return { id, path, up, add };
};
const v1 = await share(pa.id, 1);
ok('the owner uploads a private image preview and shares it as version 1', !v1.up.error && v1.add.data?.version === 1, v1.up.error ?? v1.add.error);
const signedA = await A.c.storage.from('project-previews').createSignedUrl(v1.path, 60);
ok('the assigned customer can open the preview', !!signedA.data?.signedUrl && (await fetch(signedA.data.signedUrl)).status === 200);
const signedB = await B.c.storage.from('project-previews').createSignedUrl(v1.path, 60);
ok('another customer cannot open it', !!signedB.error || !signedB.data?.signedUrl);
ok('an anonymous visitor cannot open it (no public address)', (await fetch(`${API}/storage/v1/object/public/project-previews/${v1.path}`)).status >= 400 && !!(await anon.storage.from('project-previews').createSignedUrl(v1.path, 60)).error);
ok('customers cannot upload previews', !!(await A.c.storage.from('project-previews').upload(`${pa.id}/${crypto.randomUUID()}.png`, png(10, 10), { contentType: 'image/png' })).error);
ok('HTML is refused by the preview store', !!(await O.c.storage.from('project-previews').upload(`${pa.id}/${crypto.randomUUID()}.png`, Buffer.from('<html><script>alert(1)</script></html>'), { contentType: 'text/html' })).error);
ok('previews cannot be overwritten', !!(await O.c.storage.from('project-previews').upload(v1.path, png(10, 10), { contentType: 'image/png', upsert: true })).error);

const ch = await rpc(A.c, 'customer_decide_preview', { p_preview: v1.id, p_kind: 'changes', p_feedback: 'Please change the date and the music.' });
ok('a consolidated change request opens the included revision round', ch.data?.round?.number === 1 && ch.data.round.included && ch.data.round.status === 'open', ch.error);
ok('a second response to the same version is refused', (await rpc(A.c, 'customer_decide_preview', { p_preview: v1.id, p_kind: 'approved', p_feedback: '' })).error?.code === 'PT409');
ok('another customer cannot respond', (await rpc(B.c, 'customer_decide_preview', { p_preview: v1.id, p_kind: 'approved', p_feedback: '' })).error?.code === 'PT404');
const v2 = await share(pa.id, 2);
const rounds = (await A.c.from('revision_rounds').select('status, fulfilled_by_preview')).data;
ok('publishing the revised preview fulfils the round', rounds?.[0]?.status === 'fulfilled' && rounds[0].fulfilled_by_preview === v2.id);
ok('the older version can no longer be approved', /newer preview/.test((await rpc(A.c, 'customer_decide_preview', { p_preview: v1.id, p_kind: 'approved', p_feedback: '' })).error?.message ?? ''));
ok('the customer approves the specific new version', (await rpc(A.c, 'customer_decide_preview', { p_preview: v2.id, p_kind: 'approved', p_feedback: '' })).data?.kind === 'approved');
const v3 = await share(pa.id, 3);
const decisions = (await A.c.from('preview_decisions').select('preview_id, kind')).data;
ok('a newer version does not inherit the approval', decisions.length === 2 && !decisions.some((d) => d.preview_id === v3.id));
const extra = await rpc(A.c, 'customer_decide_preview', { p_preview: v3.id, p_kind: 'changes', p_feedback: 'One more wording change.' });
ok('a further request is recorded but waits for a separately agreed quote', extra.data?.round?.included === false && extra.data.round.status === 'needs_quote');
const r2 = (await A.c.from('revision_rounds').select('id').eq('number', 2)).data[0].id;
ok('the owner cannot proceed with extra work without an agreed quote', /separately agreed quote/.test((await rpc(O.c, 'owner_update_round', { p_round: r2, p_kind: 'revision', p_proceed: true })).error?.message ?? ''));
ok('a genuine defect can be handled as a free correction', (await rpc(O.c, 'owner_update_round', { p_round: r2, p_kind: 'fix', p_proceed: false })).data?.kind === 'fix');
ok('the project stage is not changed by acceptance, payment or approval', (await A.c.from('projects').select('stage').eq('id', pa.id)).data?.[0]?.stage === 'quote');

// ── 2. The website ───────────────────────────────────────────────────────────────────────────────────────────
const b = await chromium.launch();
async function ctx(w = 384, h = 832) {
  const c = await b.newContext({ viewport: { width: w, height: h } });
  await c.addInitScript(() => { try { localStorage.setItem('enveloped.dev.preview', 'desktop'); sessionStorage.setItem('enveloped.heroOpening', '1'); } catch { /* */ } });
  const p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e)));
  return { c, p };
}
const shot = (p, name) => p.screenshot({ path: `${OUT}/screens/${name}.png`, fullPage: true });
const sheet = (p) => p.locator('dialog.confirm-sheet[open]');
const focusedText = (p) => p.evaluate(() => (document.activeElement?.textContent ?? '').trim());
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const settle = (p, ms = 900) => p.waitForTimeout(ms);

const custEmail = email('customer-d');
const D = await signedInClient(custEmail);
const pd = await mkProject(D.user.id, 'Family Christmas evening');

const own = await ctx();
await uiSignIn(own.p, BASE, email('owner'));
await own.p.goto(`${BASE}/account/owner/projects/${pd.id}`); await uiOwnerVerify(own.p, O.secret);
await own.p.waitForSelector('[data-new-quote]'); await settle(own.p, 500);
await own.p.click('[data-new-quote]');
await own.p.fill('[data-quote-form] textarea[name="scope"]', 'Christmas Magic personalised for the family: names, date, music and 30 guest links.');
await own.p.fill('[data-quote-form] input[name="total"]', '12,500');
ok('the quote form shows the exact upfront and balance as the owner types', /Upfront: MUR 5,000\.00 · Balance: MUR 7,500\.00/.test(await own.p.locator('[data-quote-split]').innerText()));
await own.p.click('[data-quote-form] button[type="submit"]'); await settle(own.p);
ok('saving keeps a private draft', /Draft \(private\)/.test(await own.p.locator('[data-quote-row="1"]').innerText()));
await own.p.click('[data-issue-quote]'); await settle(own.p, 400);
ok('issue sheet: focus on the safe choice; says no email is sent', (await focusedText(own.p)) === 'Cancel' && /No email is sent/.test(await sheet(own.p).innerText()));
await own.p.keyboard.press('Escape'); await settle(own.p, 400);
ok('Escape cancels and focus returns to Issue', await sheet(own.p).count() === 0 && (await focusedText(own.p)) === 'Issue' && /Draft/.test(await own.p.locator('[data-quote-row="1"]').innerText()));
await own.p.keyboard.press('Enter'); await settle(own.p, 400);
await own.p.click('dialog.confirm-sheet [data-confirm-yes]'); await settle(own.p, 1200);
ok('the quote is issued from the owner screen', /Issued/.test(await own.p.locator('[data-quote-row="1"]').innerText()));
await shot(own.p, '384-owner-quote-issued');

const cust = await ctx();
await uiSignIn(cust.p, BASE, custEmail);
await cust.p.waitForSelector('[data-project-card]'); await settle(cust.p, 600);
ok('the project card leads with View quote', /View quote/.test(await cust.p.locator('[data-project-card]').first().innerText()));
await shot(cust.p, '384-customer-card-quote');
await cust.p.click('[data-project-card]'); await cust.p.waitForSelector('[data-open-quote]'); await settle(cust.p);
const qtext = await cust.p.locator('[data-open-quote]').innerText();
ok('the customer sees exact amounts before accepting (no percentage)', /MUR 12,500\.00/.test(qtext) && /MUR 5,000\.00/.test(qtext) && /MUR 7,500\.00/.test(qtext) && !/%/.test(qtext));
await shot(cust.p, '384-customer-quote');
await cust.p.click('[data-accept-quote]'); await settle(cust.p, 400);
ok('accept sheet states the exact amounts', /MUR 12,500\.00/.test(await sheet(cust.p).innerText()) && /MUR 5,000\.00/.test(await sheet(cust.p).innerText()));
await cust.p.click('dialog.confirm-sheet .sheet__actions [data-confirm-no]'); await settle(cust.p, 300);
ok('Cancel keeps the quote open and returns focus to Accept', await cust.p.locator('[data-accept-quote]').count() === 1 && (await focusedText(cust.p)) === 'Accept quote');
await cust.p.click('[data-accept-quote]'); await settle(cust.p, 300);
await cust.p.click('dialog.confirm-sheet [data-confirm-yes]'); await settle(cust.p, 1500);
ok('accepting records the decision; the accept button is gone', await cust.p.locator('[data-accept-quote]').count() === 0 && await cust.p.locator('[data-accepted-quote]').count() === 1);
ok('acceptance does not mark the project ready to share', !/Ready to share/.test(await cust.p.locator('[data-project-status]').innerText()));

// Owner: record a payment (double tap records once), reverse a mistaken one.
await own.p.reload(); await uiOwnerVerify(own.p, O.secret); await own.p.waitForSelector('[data-payment-form]'); await settle(own.p, 500);
await own.p.fill('[data-payment-form] input[name="amount"]', '5000');
await own.p.fill('[data-payment-form] input[name="reference"]', 'BANK-123');
await own.p.locator('[data-payment-form] button[type="submit"]').dblclick(); await settle(own.p, 1500);
ok('a double-tapped payment is recorded once', await own.p.locator('[data-payment-row]').count() === 1 && /MUR 7,500\.00/.test(await own.p.locator('[data-owner-money]').innerText()));
await own.p.fill('[data-payment-form] input[name="amount"]', '9000'); await own.p.click('[data-payment-form] button[type="submit"]'); await settle(own.p, 1500);
ok('an overpayment is shown clearly to the owner', /Overpaid/.test(await own.p.locator('[data-owner-money]').innerText()));
await own.p.locator('[data-reverse-open]').first().click(); await own.p.locator('[data-reverse-form] input').first().fill('Typed the wrong amount');
await own.p.locator('[data-reverse-form] button').first().click(); await settle(own.p, 300);
await own.p.click('dialog.confirm-sheet [data-confirm-yes]'); await settle(own.p, 1500);
ok('the reversed payment stays listed with its reason', /Reversed .*Typed the wrong amount/.test(await own.p.locator('.owner-items').nth(1).innerText()) && /Remaining/.test(await own.p.locator('[data-owner-money]').innerText()));
await shot(own.p, '384-owner-payments');

// Owner shares preview v1; customer requests changes.
await own.p.setInputFiles('[data-preview-form] input[name="file"]', { name: 'preview-1.png', mimeType: 'image/png', buffer: png(600, 900, 10) });
await own.p.fill('[data-preview-form] input[name="note"]', 'First preview: names and date in place.');
await own.p.click('[data-preview-form] button[type="submit"]'); await settle(own.p, 300);
await own.p.click('dialog.confirm-sheet [data-confirm-yes]'); await own.p.waitForSelector('[data-preview-row="1"]', { timeout: 10000 }); await settle(own.p);
ok('the owner shares preview version 1', /Awaiting the customer/.test(await own.p.locator('[data-preview-row="1"]').innerText()));
await cust.p.goto(`${BASE}/account`); await cust.p.waitForSelector('[data-project-card]'); await settle(cust.p, 600);
ok('the card now leads with Review preview', /Review preview/.test(await cust.p.locator('[data-project-card]').first().innerText()));
await cust.p.click('[data-project-card]'); await cust.p.waitForSelector('[data-latest-preview] img'); await settle(cust.p, 1500);
ok('the private preview image loads for its customer', await cust.p.locator('[data-latest-preview] img').evaluate((i) => i.complete && i.naturalWidth === 600));
ok('the money summary shows confirmed paid and remaining', /Paid MUR 5,000\.00 of MUR 12,500\.00/.test(await cust.p.locator('[data-money-paid]').innerText()) && /MUR 7,500\.00/.test(await cust.p.locator('[data-money-remaining]').innerText()));
ok('viewing the preview does not approve it', /does not approve it/.test(await cust.p.locator('#preview').innerText()) && await cust.p.locator('[data-approve-preview]').count() === 1);
await shot(cust.p, '384-customer-preview-v1');
await cust.p.click('[data-open-changes]');
ok('Request changes opens the form and focuses the text box', await cust.p.evaluate(() => document.activeElement?.getAttribute('name') === 'feedback'));
await cust.p.click('[data-changes-form] button[type="submit"]'); await settle(cust.p, 300);
ok('an empty request is explained', /Describe the changes/.test(await cust.p.locator('#feedback-error').innerText()));
await cust.p.fill('[data-changes-form] textarea', 'Please use 24 December and the second music choice.');
await cust.p.click('[data-changes-form] button[type="submit"]'); await settle(cust.p, 300);
await cust.p.click('dialog.confirm-sheet [data-confirm-yes]'); await settle(cust.p, 1500);
ok('the request is recorded against version 1 and opens revision round 1', /You requested changes/.test(await cust.p.locator('#preview').innerText()) && /Revision round 1 in progress/.test(await cust.p.locator('[data-rounds]').innerText()));

// Owner replies and shares v2; customer approves v2.
await own.p.reload(); await uiOwnerVerify(own.p, O.secret); await own.p.waitForSelector('[data-respond-form]'); await settle(own.p, 500);
await own.p.fill('[data-respond-form] textarea', 'Done: date and music updated in version 2.'); await own.p.click('[data-respond-form] button'); await settle(own.p, 1200);
await own.p.setInputFiles('[data-preview-form] input[name="file"]', { name: 'preview-2.png', mimeType: 'image/png', buffer: png(600, 900, 70) });
await own.p.fill('[data-preview-form] input[name="note"]', 'Revised: 24 December and the second music choice.');
await own.p.click('[data-preview-form] button[type="submit"]'); await settle(own.p, 300);
await own.p.click('dialog.confirm-sheet [data-confirm-yes]'); await own.p.waitForSelector('[data-preview-row="2"]', { timeout: 10000 }); await settle(own.p);
ok('publishing version 2 fulfils round 1', /fulfilled/.test(await own.p.locator('[data-preview-row="1"] [data-round-label]').innerText()));
await shot(own.p, '384-owner-previews');
await cust.p.reload(); await cust.p.waitForSelector('[data-approve-preview]'); await settle(cust.p, 1200);
ok('version 2 needs its own approval; history keeps version 1 with feedback and the reply', /Approve version 2/.test(await cust.p.locator('[data-approve-preview]').innerText()) && /Earlier versions\s*\(1\)/i.test(await cust.p.locator('.preview-history summary').innerText()) && /Done: date and music updated/.test(await cust.p.locator('.preview-history').evaluate((d) => d.textContent)));
await cust.p.click('[data-approve-preview]'); await settle(cust.p, 300);
ok('approve sheet says approval applies to this version only', /this version only/.test(await sheet(cust.p).innerText()));
await cust.p.click('dialog.confirm-sheet [data-confirm-yes]'); await settle(cust.p, 1500);
ok('the customer approved version 2', /You approved this version/.test(await cust.p.locator('#preview').innerText()) && await cust.p.locator('[data-approve-preview]').count() === 0);
ok('approval does not mark the project ready to share', !/Ready to share/.test(await cust.p.locator('[data-project-status]').innerText()));
await shot(cust.p, '384-customer-approved');

// Loading error and retry on the project page.
await cust.p.route('**/rest/v1/quotes**', (r) => r.abort());
await cust.p.reload(); await cust.p.waitForSelector('[data-commerce-retry]', { timeout: 10000 });
ok('a loading failure is explained with Try again', await cust.p.locator('[data-commerce-retry]').count() === 1);
await shot(cust.p, '384-customer-commerce-error');
await cust.p.unroute('**/rest/v1/quotes**'); await cust.p.click('[data-commerce-retry]'); await cust.p.waitForSelector('#preview'); await settle(cust.p, 600);
ok('Try again recovers', await cust.p.locator('#quote').count() === 1);

// Archived grouping (not "Completed"), for customer B.
const archB = await rpc(O.c, 'owner_set_archived', { p_id: pb.id, p_version: pb.version, p_archived: true });
const bp = await ctx();
await uiSignIn(bp.p, BASE, email('customer-b'));
await bp.p.waitForSelector('[data-live-projects]:not([aria-busy])'); await settle(bp.p, 500);
ok('archived work is labelled Archived with its real stage (not Completed)', !archB.error && /Archived\s*\(1\)/i.test(await bp.p.locator('details.project-done summary').innerText()) && /Archived · Quote/.test(await bp.p.locator('details.project-done').evaluate((d) => d.textContent)) && !/Completed/.test(await bp.p.locator('main').innerText()));

// Layouts.
for (const [w, h] of [[360, 740], [412, 915], [1280, 900]]) {
  const v = await ctx(w, h);
  await uiSignIn(v.p, BASE, custEmail);
  await v.p.goto(`${BASE}/account/invitations/${pd.id}`); await v.p.waitForSelector('#preview'); await settle(v.p, 1200);
  ok(`${w} px: customer project page has no sideways scrolling`, (await overflow(v.p)) <= 0, await overflow(v.p));
  await shot(v.p, `${w}-customer-project`);
  await v.c.close();
}
for (const [w, h] of [[360, 740], [1280, 900]]) {
  const v = await ctx(w, h);
  await uiSignIn(v.p, BASE, email('owner'));
  await v.p.goto(`${BASE}/account/owner/projects/${pd.id}`); await uiOwnerVerify(v.p, O.secret); await v.p.waitForSelector('[data-preview-row="2"]'); await settle(v.p, 800);
  ok(`${w} px: owner project page has no sideways scrolling`, (await overflow(v.p)) <= 0, await overflow(v.p));
  await shot(v.p, `${w}-owner-project`);
  await v.c.close();
}

ok('no page errors', errors.length === 0, errors);
await b.close();
const passed = results.filter((r) => r.pass).length;
writeFileSync(`${OUT}/results.json`, JSON.stringify({ date: new Date().toISOString(), service: 'local Supabase (supabase start)', site: BASE, browser: 'headless Chromium (playwright-core)', accounts: 'synthetic example.com', passed, total: results.length, results }, null, 2));
console.log(`\n${passed}/${results.length} passed`);
process.exitCode = passed === results.length ? 0 : 1;
