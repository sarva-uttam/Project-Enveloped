// Normal-speed 384 × 832 portrait walkthrough against the REAL local account service: owner issues a quote → customer
// accepts → owner records a payment → owner shares a preview → customer requests changes → owner shares the revised
// preview → customer approves. Synthetic example.com accounts. Both people sign in once before recording (email code,
// plus the authenticator code for the owner); during the recording the page switches between their saved sessions, and
// a small "Owner view / Customer view" label (added for the recording only, not part of the website) says whose
// screen is shown. Headless desktop Chromium, software rendering; not a phone or frame-rate result.
//   npm run dev (5190, pointed at the local service), then: OUT=dir node e2e/account-commerce-recording.mjs
import { chromium } from 'playwright-core';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { makeOwner, png, signedInClient, uiOwnerVerify, uiSignIn } from './local-stack.mjs';

const BASE = process.env.BASE ?? 'http://127.0.0.1:5190';
const OUT = process.env.OUT ?? 'docs/evidence/account-commerce-2026-12-02/recording';
mkdirSync(OUT, { recursive: true });
const RUN = Date.now().toString(36);
const ownerEmail = `owner-walk-${RUN}@example.com`, customerEmail = `customer-walk-${RUN}@example.com`;
const owner = await makeOwner(ownerEmail);
const cust = await signedInClient(customerEmail);
const project = (await owner.c.rpc('owner_create_project', { p_customer: cust.user.id, p_title: 'Family Christmas evening', p_template_slug: 'christmas-magic', p_stage: 'quote', p_customer_update: 'We have your brief; your quote is being prepared.', p_target_date: '2026-12-20', p_note: '' })).data;
await new Promise((r) => setTimeout(r, 30000 - (Date.now() % 30000) + 300)); // a fresh authenticator window

const b = await chromium.launch();
const prep = async (email, isOwner) => {
  const c = await b.newContext({ viewport: { width: 384, height: 832 } });
  await c.addInitScript(() => { try { localStorage.setItem('enveloped.dev.preview', 'desktop'); sessionStorage.setItem('enveloped.heroOpening', '1'); } catch { /* */ } });
  const p = await c.newPage();
  await uiSignIn(p, BASE, email);
  if (isOwner) { await p.goto(`${BASE}/account/owner`); await uiOwnerVerify(p, owner.secret); await p.waitForTimeout(800); }
  const auth = await p.evaluate(() => localStorage.getItem('enveloped.auth'));
  await c.close();
  return auth;
};
const sessions = { owner: await prep(ownerEmail, true), customer: await prep(customerEmail, false) };

const c = await b.newContext({ viewport: { width: 384, height: 832 }, recordVideo: { dir: OUT, size: { width: 384, height: 832 } } });
await c.addInitScript(() => {
  try { localStorage.setItem('enveloped.dev.preview', 'desktop'); sessionStorage.setItem('enveloped.heroOpening', '1'); } catch { /* */ }
  const role = sessionStorage.getItem('rec.role');
  if (role) addEventListener('DOMContentLoaded', () => {
    const tag = document.createElement('div');
    tag.textContent = role === 'owner' ? 'Owner view' : 'Customer view';
    tag.setAttribute('aria-hidden', 'true');
    tag.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:2147483647;padding:4px 10px;border-radius:999px;font:600 12px/1.4 system-ui,sans-serif;color:#fff;background:' + (role === 'owner' ? '#2b1d1a' : '#a8231b') + ';opacity:.92;pointer-events:none';
    document.body.append(tag);
  });
});
const p = await c.newPage();
const errors = []; p.on('pageerror', (e) => errors.push(String(e)));
const marks = []; const t0 = Date.now(); const mark = (what) => marks.push({ s: +((Date.now() - t0) / 1000).toFixed(1), what });
const tap = async (sel) => { const l = p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await l.hover(); await p.waitForTimeout(250); await l.click(); };
const type = async (sel, text) => { await tap(sel); await p.keyboard.type(text, { delay: 35 }); };
const confirm = async () => { await p.waitForSelector('dialog.confirm-sheet[open]'); await p.waitForTimeout(1300); await tap('dialog.confirm-sheet [data-confirm-yes]'); };
async function become(role, path) {
  await p.goto(`${BASE}/`); // same origin, so the saved session can be placed
  await p.evaluate(([r, auth]) => { sessionStorage.setItem('rec.role', r); localStorage.setItem('enveloped.auth', auth); }, [role, sessions[role]]);
  await p.goto(`${BASE}${path}`); await p.waitForTimeout(1200);
}
const editor = `/account/owner/projects/${project.id}`;

await become('owner', editor); await p.waitForSelector('[data-new-quote]');
mark('owner: project editor, New quote');
await tap('[data-new-quote]');
await type('[data-quote-form] textarea[name="scope"]', 'Christmas Magic personalised: names, date, music and 30 guest links.');
await type('[data-quote-form] input[name="total"]', '12500');
await p.waitForTimeout(1200);
mark('owner: final total entered; exact upfront and balance shown');
await tap('[data-quote-form] button[type="submit"]'); await p.waitForSelector('[data-issue-quote]'); await p.waitForTimeout(800);
await tap('[data-issue-quote]'); await confirm(); await p.waitForTimeout(1500);
mark('owner: quote version 1 issued');

await become('customer', '/account'); await p.waitForSelector('[data-project-card]'); await p.waitForTimeout(1500);
mark('customer: card leads with View quote');
await tap('[data-project-card]'); await p.waitForSelector('[data-open-quote]'); await p.waitForTimeout(2200);
await tap('[data-accept-quote]'); await confirm(); await p.waitForTimeout(1800);
mark('customer: quote accepted');

await become('owner', editor); await p.waitForSelector('[data-payment-form]');
await p.locator('[data-payment-form]').scrollIntoViewIfNeeded(); await p.waitForTimeout(600);
await type('[data-payment-form] input[name="amount"]', '5000');
await type('[data-payment-form] input[name="reference"]', 'BANK-REF');
await tap('[data-payment-form] button[type="submit"]'); await p.waitForTimeout(1800);
mark('owner: upfront payment recorded');
await p.setInputFiles('[data-preview-form] input[name="file"]', { name: 'preview-1.png', mimeType: 'image/png', buffer: png(600, 900, 10) });
await type('[data-preview-form] input[name="note"]', 'First preview: names and date in place.');
await tap('[data-preview-form] button[type="submit"]'); await confirm(); await p.waitForSelector('[data-preview-row="1"]'); await p.waitForTimeout(1500);
mark('owner: preview version 1 shared');

await become('customer', '/account'); await p.waitForSelector('[data-project-card]'); await p.waitForTimeout(1200);
await tap('[data-project-card]'); await p.waitForSelector('[data-latest-preview] img'); await p.waitForTimeout(2500);
mark('customer: payment summary and preview version 1');
await tap('[data-open-changes]');
await p.keyboard.type('Please use 24 December and the second music choice.', { delay: 30 });
await tap('[data-changes-form] button[type="submit"]'); await confirm(); await p.waitForTimeout(2000);
mark('customer: one consolidated change request (revision round 1)');

await become('owner', editor); await p.waitForSelector('[data-respond-form]');
await type('[data-respond-form] textarea', 'Done in version 2.'); await tap('[data-respond-form] button'); await p.waitForTimeout(1200);
await p.setInputFiles('[data-preview-form] input[name="file"]', { name: 'preview-2.png', mimeType: 'image/png', buffer: png(600, 900, 70) });
await type('[data-preview-form] input[name="note"]', 'Revised: 24 December, second music choice.');
await tap('[data-preview-form] button[type="submit"]'); await confirm(); await p.waitForSelector('[data-preview-row="2"]'); await p.waitForTimeout(1500);
mark('owner: revised preview version 2 shared (round 1 fulfilled)');

await become('customer', `/account/invitations/${project.id}#preview`); await p.waitForSelector('[data-approve-preview]'); await p.waitForTimeout(2200);
await tap('[data-approve-preview]'); await confirm(); await p.waitForTimeout(2200);
mark('customer: version 2 approved (this version only)');
await p.waitForTimeout(1500);

const video = p.video();
await c.close(); await b.close();
const file = `${OUT}/account-commerce-384x832.webm`;
renameSync(await video.path(), file);
writeFileSync(`${OUT}/timeline.json`, JSON.stringify({ date: new Date().toISOString(), viewport: '384x832', browser: 'headless Chromium (playwright-core), software rendering', service: 'local Supabase', accounts: 'synthetic example.com', speed: 'normal (real time)', note: 'The Owner view / Customer view label is added by this recording script only.', durationS: +((Date.now() - t0) / 1000).toFixed(1), errors, marks }, null, 2));
console.log(file, marks.length, 'marks; page errors:', errors.length);
