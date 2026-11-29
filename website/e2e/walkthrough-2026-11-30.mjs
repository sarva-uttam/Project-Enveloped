// Normal-speed 384 × 832 portrait walkthrough of the 30 Nov 2026 refinements on the development server: the homepage
// (marquee and its stop control, the story recording stepping forward and back, Made personal, For your guests, the
// WhatsApp enquiry sheet) and the account studio (tabs switching in place, the photo editor with gallery, crop and
// camera). Headless desktop Chromium, software rendering, Chromium's fake camera: not a phone or frame-rate result.
// wa.me is blocked: nothing is opened or sent.
//   npm run dev, then: OUT=dir node e2e/walkthrough-2026-11-30.mjs
import { chromium } from 'playwright-core';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BASE = process.env.BASE ?? 'http://127.0.0.1:5190';
const OUT = process.env.OUT ?? 'docs/evidence/walkthrough-2026-11-30';
mkdirSync(OUT, { recursive: true });
function PNG(w, h) { // a simple gradient picture to crop
  const crc = (buf) => { let c, k = -1; for (const byte of buf) { c = (k ^ byte) & 0xff; for (let i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; k = (k >>> 8) ^ c; } return (k ^ -1) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td)); return Buffer.concat([len, td, cr]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const rows = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * (w * 3 + 1) + 1 + x * 3; rows[o] = 200 + (x % 55); rows[o + 1] = 60 + (y % 140); rows[o + 2] = 40 + ((x + y) % 80); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}

const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const c = await b.newContext({ viewport: { width: 384, height: 832 }, permissions: ['camera'], recordVideo: { dir: OUT, size: { width: 384, height: 832 } } });
await c.addInitScript(() => { try { localStorage.setItem('enveloped.dev.preview', 'desktop'); localStorage.setItem('enveloped.favourites.v1', JSON.stringify(['christmas-magic', 'holi'])); } catch { /* */ } });
await c.route(/^https:\/\/(wa\.me|api\.whatsapp\.com)/, (r) => r.abort());
const p = await c.newPage();
const marks = []; const t0 = Date.now(); const mark = (what) => marks.push({ s: +((Date.now() - t0) / 1000).toFixed(1), what });
const tap = async (sel) => { const l = p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await l.hover(); await p.waitForTimeout(250); await l.click(); };
const to = async (sel) => { await p.evaluate((s) => document.querySelector(s).scrollIntoView({ behavior: 'smooth', block: 'start' }), sel); await p.waitForTimeout(900); };

await p.goto(BASE + '/'); mark('homepage: approved hero entrance (unchanged)'); await p.waitForTimeout(6500);
await to('[data-mq]'); mark('marquee: one chip style, no labels, faster, discreet stop control'); await p.waitForTimeout(2500);
await tap('[data-mq-toggle]'); await p.mouse.move(2, 2); mark('stop control: movement stopped'); await p.waitForTimeout(1500);
await tap('[data-mq-toggle]'); await p.mouse.move(2, 2); mark('start again'); await p.waitForTimeout(1500);
await to('.story'); mark('Inside an invitation: silent recording, step 1'); await p.waitForTimeout(2500);
await tap('[data-chapter="1"]'); mark('step 2: fast-forward, then settle'); await p.waitForTimeout(3000);
await tap('[data-chapter="2"]'); mark('step 3'); await p.waitForTimeout(3200);
await tap('[data-chapter="4"]'); mark('step 5 (multi-step)'); await p.waitForTimeout(3500);
await tap('[data-chapter="0"]'); mark('back to step 1: fade and jump'); await p.waitForTimeout(2000);
await to('[data-persona]'); mark('Made personal'); await p.waitForTimeout(1500);
await tap('[data-persona] [data-choice="party"]'); mark('choice: Party wording and details'); await p.waitForTimeout(1800);
await tap('[data-persona] [data-part="music"]'); await p.waitForTimeout(800); await tap('[data-persona] [data-choice="own"]'); mark('music: your track'); await p.waitForTimeout(1600);
await tap('[data-persona] [data-part="reply"]'); await p.waitForTimeout(800); await tap('[data-persona] [data-choice="form"]'); mark('replies: planned form labelled'); await p.waitForTimeout(1800);
await to('.guestx'); mark('For your guests'); await p.waitForTimeout(2500);
await to('.enquiry-band-wrap'); await p.waitForTimeout(600);
await tap('.enquiry-band [data-enquire]'); mark('enquiry sheet: WhatsApp first, forms not connected yet'); await p.waitForTimeout(2600);
await p.keyboard.press('Escape'); await p.waitForTimeout(700);

await p.goto(BASE + '/account?demo=1'); mark('account studio (review demonstration)'); await p.waitForTimeout(2200);
await tap('[data-tab="saved"]'); mark('tab: Saved (header stays, underline slides)'); await p.waitForTimeout(1800);
await tap('[data-tab="settings"]'); mark('tab: Settings'); await p.waitForTimeout(1800);
await tap('[data-tab="invitations"]'); mark('tab: My invitations'); await p.waitForTimeout(1500);
await p.goBack(); mark('browser Back: previous tab, in place'); await p.waitForTimeout(1500);
await tap('.studio-id__actions a[href="/account/profile"]'); mark('Edit profile'); await p.waitForTimeout(1500);
await tap('[data-photo="avatar"]'); mark('photo sheet: gallery, camera'); await p.waitForTimeout(1500);
await p.setInputFiles('[data-photo-file]', { name: 'photo.png', mimeType: 'image/png', buffer: PNG(480, 320) }); mark('crop: circle'); await p.waitForTimeout(1200);
const box = await p.locator('[data-photo-frame]').boundingBox();
await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down(); await p.mouse.move(box.x + box.width / 2 + 50, box.y + box.height / 2, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(600);
for (const z of ['1.4', '1.8']) { await p.locator('[data-photo-zoom]').fill(z); await p.waitForTimeout(400); }
await tap('[data-photo-save]'); mark('picture preview (local only)'); await p.waitForTimeout(1500);
await tap('[data-photo="cover"]'); await p.waitForTimeout(800);
await tap('[data-photo-camera]'); mark('take a photo (fake camera)'); await p.waitForTimeout(2200);
await tap('[data-photo-shoot]'); mark('cover crop: wide band'); await p.waitForTimeout(1500);
await tap('[data-photo-save]'); await p.waitForTimeout(1200);
await tap('[data-photo="avatar"]'); await p.waitForTimeout(800); await tap('[data-photo-remove]'); mark('remove photo: default restored'); await p.waitForTimeout(1600);
const wall = (Date.now() - t0) / 1000;
const video = p.video(); await c.close();
renameSync(await video.path(), `${OUT}/384x832-walkthrough.webm`);
writeFileSync(`${OUT}/marks.json`, JSON.stringify({ wallClockSeconds: +wall.toFixed(1), marks, method: 'Headless desktop Chromium, software rendering, fake camera, recorded at normal speed.' }, null, 2));
await b.close();
console.log('wall clock', wall.toFixed(1), 's');
