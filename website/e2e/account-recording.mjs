// Normal-speed 384 × 832 portrait recording of the account studio on the development server: the honest production
// view, then the labelled review demonstration (invitations, one project, Back, Saved, Settings, Edit profile).
// Headless desktop Chromium, software rendering; not a phone or frame-rate result.
//   npm run dev, then: OUT=dir node e2e/account-recording.mjs
import { chromium } from 'playwright-core';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://127.0.0.1:5190';
const OUT = process.env.OUT ?? 'docs/evidence/account-recording';
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 384, height: 832 }, recordVideo: { dir: OUT, size: { width: 384, height: 832 } } });
await c.addInitScript(() => { try { localStorage.setItem('enveloped.dev.preview', 'desktop'); localStorage.setItem('enveloped.favourites.v1', JSON.stringify(['christmas-magic', 'holi'])); } catch { /* */ } });
const p = await c.newPage();
const marks = []; const t0 = Date.now(); const mark = (what) => marks.push({ s: +((Date.now() - t0) / 1000).toFixed(1), what });
const tap = async (sel) => { const l = p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await l.hover(); await p.waitForTimeout(250); await l.click(); };

await p.goto(BASE + '/account?demo=0'); mark('production view: sign-in not available, empty state'); await p.waitForTimeout(2500);
await p.mouse.wheel(0, 400); await p.waitForTimeout(1500);
await p.goto(BASE + '/account?demo=1'); mark('review demonstration: My invitations'); await p.waitForTimeout(2500);
for (let i = 0; i < 3; i++) { await p.mouse.wheel(0, 220); await p.waitForTimeout(500); }
await p.mouse.wheel(0, -660); await p.waitForTimeout(600);
await tap('a[href="/account/invitations/sample-christmas"]'); mark('project: preview review'); await p.waitForTimeout(2000);
for (let i = 0; i < 4; i++) { await p.mouse.wheel(0, 250); await p.waitForTimeout(500); }
await p.mouse.wheel(0, -1000); await p.waitForTimeout(500);
await tap('.studio-back'); mark('Back to My invitations'); await p.waitForTimeout(1200);
await tap('a[href="/account/invitations/sample-birthday"]'); mark('project: guest link with copy and share icons'); await p.waitForTimeout(2200);
await tap('.studio-back'); await p.waitForTimeout(1000);
await tap('.studio-tabs a[href="/account/saved"]'); mark('Saved: real device-saved designs'); await p.waitForTimeout(2000);
await tap('.studio-tabs a[href="/account/settings"]'); mark('Settings'); await p.waitForTimeout(1500);
for (let i = 0; i < 3; i++) { await p.mouse.wheel(0, 260); await p.waitForTimeout(500); }
await p.goto(BASE + '/account'); await p.waitForTimeout(800);
await tap('.studio-id__actions a[href="/account/profile"]'); mark('Edit profile'); await p.waitForTimeout(2500);
const wall = (Date.now() - t0) / 1000;
const video = p.video(); await c.close();
renameSync(await video.path(), `${OUT}/384x832-account-studio.webm`);
writeFileSync(`${OUT}/marks.json`, JSON.stringify({ wallClockSeconds: +wall.toFixed(1), marks, method: 'Headless desktop Chromium, software rendering, recorded at normal speed.' }, null, 2));
await b.close();
console.log('wall clock', wall.toFixed(1), 's');
