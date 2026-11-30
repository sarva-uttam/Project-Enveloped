// Normal-speed 384 × 832 portrait recording against the REAL local account service: the owner signs in (emailed code,
// then the authenticator code), creates a project for an existing customer account, moves it to Quote with an update,
// signs out; the customer signs in and sees the project, its update and its stage changes. Synthetic example.com
// accounts. Headless desktop Chromium, software rendering; not a phone or frame-rate result.
//   npm run dev (5190, pointed at the local service), then: OUT=dir node e2e/account-projects-recording.mjs
import { chromium } from 'playwright-core';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { freshTotp, latestCode, makeOwner, signedInClient } from './local-stack.mjs';

const BASE = process.env.BASE ?? 'http://127.0.0.1:5190';
const OUT = process.env.OUT ?? 'docs/evidence/account-projects-2026-12-01/recording';
mkdirSync(OUT, { recursive: true });
const RUN = Date.now().toString(36);
const ownerEmail = `owner-rec-${RUN}@example.com`, customerEmail = `customer-rec-${RUN}@example.com`;
const owner = await makeOwner(ownerEmail);
await signedInClient(customerEmail); // the customer has an account (signed in once)
// Start in a fresh authenticator window, so the code typed on camera is not the one used for setup (no waiting on screen).
await new Promise((r) => setTimeout(r, 30000 - (Date.now() % 30000) + 300));

const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 384, height: 832 }, recordVideo: { dir: OUT, size: { width: 384, height: 832 } } });
await c.addInitScript(() => { try { localStorage.setItem('enveloped.dev.preview', 'desktop'); sessionStorage.setItem('enveloped.heroOpening', '1'); } catch { /* */ } });
const p = await c.newPage();
const errors = []; p.on('pageerror', (e) => errors.push(String(e)));
const marks = []; const t0 = Date.now(); const mark = (what) => marks.push({ s: +((Date.now() - t0) / 1000).toFixed(1), what });
const tap = async (sel) => { const l = p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await l.hover(); await p.waitForTimeout(250); await l.click(); };
const type = async (sel, text) => { await tap(sel); await p.keyboard.type(text, { delay: 45 }); };
async function signIn(email) {
  await p.goto(`${BASE}/account/sign-in`); await p.waitForTimeout(700);
  await type('input[name="email"]', email);
  const t = Date.now() - 1000; await p.keyboard.press('Enter');
  await p.waitForSelector('input[name="code"]:visible'); await p.waitForTimeout(500);
  await p.keyboard.type(await latestCode(email, t), { delay: 60 }); await p.keyboard.press('Enter');
  await p.waitForURL(/\/account$/); await p.waitForTimeout(1200);
}

mark('owner signs in with the emailed code');
await signIn(ownerEmail);
await tap('[data-tab="settings"]'); await p.waitForTimeout(900);
await tap('[data-owner-row] a'); await p.waitForSelector('[data-two-step]'); await p.waitForTimeout(600);
mark('owner tools ask for the authenticator code');
await p.keyboard.type(await freshTotp(owner.secret), { delay: 60 }); await p.keyboard.press('Enter');
await p.waitForSelector('a[href="/account/owner/projects/new"]'); await p.waitForTimeout(1500);
mark('project list; New project');
await tap('a[href="/account/owner/projects/new"]'); await p.waitForSelector('[data-project-form]'); await p.waitForTimeout(700);
await type('input[name="customerEmail"]', customerEmail); await tap('[data-find-customer]'); await p.waitForTimeout(1200);
mark('customer found by account email (manual assignment)');
await type('input[name="title"]', 'Family Christmas evening');
await p.selectOption('select[name="design"]', 'christmas-magic'); await p.waitForTimeout(500);
await type('textarea[name="update"]', 'We have your brief and will prepare your quote.');
await p.fill('input[name="targetDate"]', '2026-12-20'); await p.waitForTimeout(400);
await type('textarea[name="note"]', 'Internal: call after 6 pm.');
await p.waitForTimeout(600);
await tap('[data-project-form] button[type="submit"]'); await p.waitForURL(/\/account\/owner\/projects\/[0-9a-f-]{36}$/); await p.waitForTimeout(1500);
mark('project created; first stage in the history');
await p.selectOption('select[name="stage"]', 'quote'); await p.waitForTimeout(600);
await tap('textarea[name="update"]'); await p.keyboard.press('Control+A'); await p.keyboard.type('Your quote is ready. We have emailed it to you.', { delay: 40 });
await tap('[data-project-form] button[type="submit"]'); await p.waitForTimeout(1500);
mark('stage moved to Quote with a new customer update');
await p.locator('.owner-history').scrollIntoViewIfNeeded(); await p.waitForTimeout(2200);

await p.goto(`${BASE}/account/settings`); await p.waitForTimeout(1000);
await tap('[data-sign-out]'); await p.waitForTimeout(1500);
mark('owner signs out; the customer signs in');
await signIn(customerEmail);
await p.waitForSelector('[data-project-card]'); await p.waitForTimeout(2200);
mark('My invitations: the assigned project, one status, one action');
await tap('[data-project-card]'); await p.waitForSelector('[data-project-update]'); await p.waitForTimeout(2500);
mark('project page: current update, target date, stage changes (no internal note)');
await p.mouse.wheel(0, 300); await p.waitForTimeout(2500);

const video = p.video();
await c.close(); await b.close();
const file = `${OUT}/account-projects-384x832.webm`;
renameSync(await video.path(), file);
writeFileSync(`${OUT}/timeline.json`, JSON.stringify({ date: new Date().toISOString(), viewport: '384x832', browser: 'headless Chromium (playwright-core), software rendering', service: 'local Supabase', accounts: 'synthetic example.com', speed: 'normal (real time)', durationS: +((Date.now() - t0) / 1000).toFixed(1), errors, marks }, null, 2));
console.log(file, marks.length, 'marks; page errors:', errors.length);
