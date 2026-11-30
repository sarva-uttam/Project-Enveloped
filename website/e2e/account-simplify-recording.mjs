// Normal-speed 384 × 832 portrait recording of the simplified account studio (1 December 2026), against the
// development-only in-memory account stand-in: signed out with one Sign in button, signing in, the signed-in empty
// state, Saved designs, profile editing with the unsaved-change confirmation, and Settings with confirmed clearing.
// Headless desktop Chromium, software rendering; not a phone or frame-rate result. Synthetic example.com account.
//   VITE_ACCOUNT_BACKEND=memory npx vite --host 127.0.0.1 --port 5191 --strictPort
//   OUT=dir node e2e/account-simplify-recording.mjs
import { chromium } from 'playwright-core';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://127.0.0.1:5191';
const OUT = process.env.OUT ?? 'docs/evidence/account-simplify-2026-12-01/recording';
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 384, height: 832 }, recordVideo: { dir: OUT, size: { width: 384, height: 832 } } });
await c.addInitScript(() => { try { localStorage.setItem('enveloped.dev.preview', 'desktop'); sessionStorage.setItem('enveloped.heroOpening', '1'); } catch { /* */ } });
const p = await c.newPage();
const errors = []; p.on('pageerror', (e) => errors.push(String(e)));
const marks = []; const t0 = Date.now(); const mark = (what) => marks.push({ s: +((Date.now() - t0) / 1000).toFixed(1), what });
const tap = async (sel) => { const l = p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await l.hover(); await p.waitForTimeout(300); await l.click(); };
const type = (text) => p.keyboard.type(text, { delay: 70 });
const email = `recording-${Date.now()}@example.com`;

await p.goto(BASE + '/'); await p.evaluate(() => localStorage.setItem('enveloped.favourites.v1', JSON.stringify(['christmas-magic', 'festival-of-lights'])));
await p.goto(BASE + '/account'); await p.waitForTimeout(600);
mark('signed out: one heading, one line, one Sign in button'); await p.waitForTimeout(3000);

await tap('main a.btn:has-text("Sign in")'); await p.waitForTimeout(900);
mark('sign in with an email code (in-memory stand-in)');
await tap('input[name="email"]'); await type(email); await p.keyboard.press('Enter');
await p.waitForSelector('input[name="code"]:visible'); await p.waitForTimeout(700);
const code = await p.evaluate((e) => window.__accountTest.codes[e], email);
await type(code); await p.keyboard.press('Enter');
await p.waitForURL(/\/account(\/[a-z]+)?$/); await p.waitForTimeout(900);
if (!/\/account$/.test(p.url())) { await p.goto(BASE + '/account'); await p.waitForTimeout(800); }
mark('signed in, no invitations: "Your account", compact empty state, one Browse templates button'); await p.waitForTimeout(3500);

await tap('[data-tab="saved"]'); mark('Saved designs: compact cards, one label each'); await p.waitForTimeout(2200);
await tap('[data-panel="saved"] [data-storage-info] summary'); mark('storage information: saved to your account'); await p.waitForTimeout(2800);
await tap('[data-panel="saved"] [data-storage-info] summary'); await p.waitForTimeout(500);

await tap('.studio-head a[href="/account/profile"]'); await p.waitForTimeout(900);
mark('edit profile: no footer, name field empty until the customer fills it'); await p.waitForTimeout(1800);
await tap('input[name="displayName"]'); await type('Asha');
await p.waitForTimeout(600);
await tap('.studio-back'); mark('Close with unsaved changes: confirmation sheet'); await p.waitForTimeout(2600);
await tap('dialog.confirm-sheet .sheet__actions [data-confirm-no]'); mark('Keep editing: the typed name is still there'); await p.waitForTimeout(1800);
await tap('.profile-form button[type="submit"]'); await p.waitForURL(/\/account$/); await p.waitForTimeout(500);
mark('saved: the header shows the chosen name'); await p.waitForTimeout(2500);

await tap('[data-tab="settings"]'); mark('Settings: contact, notifications, device storage, security and account'); await p.waitForTimeout(1500);
for (let i = 0; i < 4; i++) { await p.mouse.wheel(0, 220); await p.waitForTimeout(450); }
await tap('[data-clear-device]'); mark('Clear saved designs: confirmation names this device and the account'); await p.waitForTimeout(2800);
await tap('dialog.confirm-sheet [data-confirm-yes]'); mark('cleared after confirming'); await p.waitForTimeout(2500);
await tap('[data-tab="saved"]'); mark('Saved is now empty'); await p.waitForTimeout(2500);

const video = p.video();
await c.close(); await b.close();
const file = `${OUT}/account-simplify-384x832.webm`;
renameSync(await video.path(), file);
writeFileSync(`${OUT}/timeline.json`, JSON.stringify({ date: new Date().toISOString(), viewport: '384x832', browser: 'headless Chromium (playwright-core), software rendering', backend: 'development in-memory stand-in', speed: 'normal (real time)', durationS: marks.at(-1).s + 2.5, errors, marks }, null, 2));
console.log(file, marks.length, 'marks; page errors:', errors.length);
