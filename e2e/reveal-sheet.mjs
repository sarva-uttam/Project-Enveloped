// Labelled portrait sheets of the invitation reveal beats (composed from e2e/christmas.mjs captures).
//
//   node e2e/reveal-sheet.mjs [dir]     (default docs/reviews/christmas-kit/invitation-reveal)
// Reads <dir>/beats-crisp/beat-*.jpg and <dir>/beats-detailed/beat-*.jpg; writes <dir>/sheet-*.jpg.
import { chromium } from 'playwright-core';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const DIR = process.argv[2] ?? 'docs/reviews/christmas-kit/invitation-reveal';
const LABELS = { lookaround: 'Room look-around', reach: 'Reach', contact: 'Palm contact', hold: 'Supported hold', emerging: 'Card emerging', midflip: 'Mid-flip', reading: 'Reading view', placement: 'Return and placement', opening: 'Opening', arrival: 'Arrival', approach: 'Approach', closing: 'Closing' };
const ORDER = ['opening', 'arrival', 'lookaround', 'approach', 'reach', 'contact', 'hold', 'emerging', 'midflip', 'reading', 'placement', 'closing'];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath() });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });

async function sheet(file, title, panes) {
  const cols = Math.min(4, panes.length), w = 360, h = Math.round(w * 832 / 384);
  const html = `<body style="margin:0;background:#141016;font:600 15px system-ui;color:#f2e9dc"><div style="padding:14px 16px 4px;font-size:18px">${title}</div><div style="display:grid;grid-template-columns:repeat(${cols},${w}px);gap:12px;padding:10px 16px 16px">${panes.map((p) => `<figure style="margin:0"><figcaption style="padding:0 0 6px">${p.label}</figcaption><img style="width:${w}px;height:${h}px;display:block;border-radius:10px" src="data:image/jpeg;base64,${readFileSync(p.path).toString('base64')}"></figure>`).join('')}</div></body>`;
  await page.setContent(html);
  await page.waitForLoadState('load');
  const el = await page.$('body');
  await el.screenshot({ path: join(DIR, file), type: 'jpeg', quality: 84 });
  console.log('wrote', file);
}

const beats = (style) => ORDER.map((v, i) => ({ v, path: join(DIR, `beats-${style}`, `beat-${i + 1}-${v}.jpg`) })).filter((b) => existsSync(b.path));
for (const style of ['crisp', 'detailed']) {
  const b = beats(style), name = style === 'crisp' ? 'Crisp Pixel' : 'Detailed 3D';
  if (!b.length) continue;
  const pick = (vs) => b.filter((x) => vs.includes(x.v)).map((x) => ({ label: LABELS[x.v], path: x.path }));
  await sheet(`sheet-${style}-hold.jpg`, `${name}: reach, palm contact, supported hold, return and placement`, pick(['reach', 'contact', 'hold', 'placement']));
  await sheet(`sheet-${style}-reveal.jpg`, `${name}: card emerging, mid-flip, reading view`, pick(['emerging', 'midflip', 'reading']));
  await sheet(`sheet-${style}-arrival.jpg`, `${name}: opening, arrival, room look-around, approach`, pick(['opening', 'arrival', 'lookaround', 'approach']));
}
// both treatments side by side at the reading view and the supported hold
const both = ['hold', 'reading'].flatMap((v) => ['detailed', 'crisp'].map((s) => ({ label: `${LABELS[v]} · ${s === 'crisp' ? 'Crisp Pixel' : 'Detailed 3D'}`, path: join(DIR, `beats-${s}`, `beat-${ORDER.indexOf(v) + 1}-${v}.jpg`) }))).filter((p) => existsSync(p.path));
if (both.length) await sheet('sheet-treatments.jpg', 'Supported hold and reading view in both treatments', both);
await browser.close();
