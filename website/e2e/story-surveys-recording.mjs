// Short normal-speed 384 × 832 portrait recording of the "Inside an invitation" illustrations (Enter, Explore,
// Discover, Read, then back) and the enquiry sheet with both surveys connected and WhatsApp. Development server;
// headless desktop Chromium, software rendering. External links are blocked: no form or chat is opened or sent.
//   npm run dev, then: OUT=dir node e2e/story-surveys-recording.mjs
import { chromium } from 'playwright-core';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://127.0.0.1:5190';
const OUT = process.env.OUT ?? 'docs/evidence/story-surveys-2026-11-30';
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 384, height: 832 }, recordVideo: { dir: OUT, size: { width: 384, height: 832 } } });
await c.addInitScript(() => { try { localStorage.setItem('enveloped.dev.preview', 'desktop'); sessionStorage.setItem('enveloped.heroOpening', '1'); } catch { /* */ } });
await c.route(/^https:\/\/(wa\.me|api\.whatsapp\.com|forms\.gle|docs\.google\.com)/, (r) => r.abort());
const p = await c.newPage();
const marks = []; const t0 = Date.now(); const mark = (what) => marks.push({ s: +((Date.now() - t0) / 1000).toFixed(1), what });
const tap = async (sel) => { const l = p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await l.hover(); await p.waitForTimeout(250); await l.click(); };

await p.goto(BASE + '/'); await p.waitForTimeout(1200);
await p.evaluate(() => document.querySelector('.story').scrollIntoView({ behavior: 'smooth', block: 'start' })); await p.waitForTimeout(1200);
mark('Inside an invitation: step 1 Enter (whole artwork in the phone)'); await p.waitForTimeout(2200);
for (const [i, what] of [[1, 'step 2 Explore'], [2, 'step 3 Discover'], [3, 'step 4 Read']]) { await tap(`[data-chapter="${i}"]`); mark(what); await p.waitForTimeout(2200); }
await tap('[data-chapter="0"]'); mark('back to step 1'); await p.waitForTimeout(1800);
await p.evaluate(() => document.querySelector('.enquiry-band-wrap').scrollIntoView({ behavior: 'smooth', block: 'center' })); await p.waitForTimeout(1000);
await tap('.enquiry-band [data-enquire]'); mark('enquiry sheet: Quick enquiry, Detailed brief (one line each), WhatsApp'); await p.waitForTimeout(2500);
await p.locator('dialog .sheet__actions').scrollIntoViewIfNeeded(); await p.waitForTimeout(2500);
await p.keyboard.press('Escape'); await p.waitForTimeout(800);
const wall = (Date.now() - t0) / 1000;
const video = p.video(); await c.close();
renameSync(await video.path(), `${OUT}/384x832-story-and-surveys.webm`);
writeFileSync(`${OUT}/marks.json`, JSON.stringify({ wallClockSeconds: +wall.toFixed(1), marks, method: 'Headless desktop Chromium, software rendering, recorded at normal speed.' }, null, 2));
await b.close();
console.log('wall clock', wall.toFixed(1), 's');
