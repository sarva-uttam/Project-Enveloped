// Review screenshots for the integrated catalogue update (headless desktop Chromium, emulated viewports).
//   npm run dev, then: OUT=dir node e2e/catalogue-evidence.mjs
// The 1280 × 720 home shot uses the default localhost behaviour (portrait preview with its desktop toggle).
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://127.0.0.1:5190';
const OUT = process.env.OUT ?? 'docs/evidence/catalogue-review';
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const settle = (p) => p.evaluate(() => document.querySelectorAll('[data-reveal], [data-stagger] > *').forEach((e) => e.classList.add('is-revealed')));
const eager = (p) => p.evaluate(async () => { const l = [...document.querySelectorAll('img')]; l.forEach((i) => { i.loading = 'eager'; }); await Promise.all(l.map((i) => i.decode().catch(() => null))); });

async function shot(name, path, { w = 384, h = 832, full = false, scrollTo, before, plain = true } = {}) {
  const c = await b.newContext({ viewport: { width: w, height: h } });
  await c.addInitScript((pl) => { try { if (pl) localStorage.setItem('enveloped.dev.preview', 'desktop'); sessionStorage.setItem('enveloped.heroOpening', '1'); } catch { /* */ } }, plain);
  const p = await c.newPage();
  await p.goto(BASE + path); await p.waitForTimeout(900);
  await settle(p); await eager(p);
  if (scrollTo) { await p.locator(scrollTo).first().evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 70)); await p.waitForTimeout(500); await eager(p); }
  if (before) { await before(p); await p.waitForTimeout(500); }
  await p.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 82, fullPage: full });
  console.log(name);
  await c.close();
}

await shot('1280x720-home-default-portrait-preview', '/', { w: 1280, h: 720, plain: false });
await shot('384x832-home', '/');
await shot('384x832-home-coming-up-and-collection', '/', { scrollTo: '.upcoming' });
await shot('384x832-templates-top', '/templates');
await shot('384x832-templates-annual', '/templates', { scrollTo: '.cat-block:nth-of-type(2)' });
await shot('384x832-templates-personal', '/templates', { scrollTo: '#group-personal' });
await shot('384x832-templates-messages', '/templates?group=message');
await shot('384x832-templates-full', '/templates', { full: true });
await shot('384x832-filter-sheet', '/templates', { before: (p) => p.locator('[data-open-filter]').click() });
await shot('384x832-occasion-holi', '/templates?occasion=holi');
await shot('384x832-occasions', '/occasions');
await shot('384x832-detail-christmas-magic', '/templates/christmas-magic');
await shot('384x832-detail-raksha-bandhan', '/templates/raksha-bandhan');
await shot('384x832-detail-mauritius-independence', '/templates/mauritius-independence');
await shot('384x832-detail-proposal', '/templates/proposal');
await shot('384x832-detail-pregnancy-announcement', '/templates/pregnancy-announcement');
await shot('384x832-detail-concept-lower', '/templates/proposal', { scrollTo: '.detail__info' });
await shot('384x832-enquiry-concept', '/templates/proposal', { before: (p) => p.locator('.detail__cta [data-enquire]').click() });
await shot('384x832-enquiry-custom', '/custom', { before: (p) => p.locator('[data-enquire]').first().click() });
await shot('384x832-saved-designs', '/favourites', { before: async (p) => { await p.evaluate(() => localStorage.setItem('enveloped.favourites.v1', JSON.stringify(['christmas-magic', 'proposal', 'holi']))); await p.reload(); await p.waitForTimeout(700); } });
await shot('384x832-how-it-works-faq', '/how-it-works', { scrollTo: '#faq' });
await shot('360x740-templates', '/templates', { w: 360, h: 740, scrollTo: '.cat-block' });
await shot('412x915-templates', '/templates', { w: 412, h: 915, scrollTo: '.cat-block' });
await shot('1280x720-templates-desktop', '/templates', { w: 1280, h: 720 });
await shot('1920x1080-templates-desktop', '/templates', { w: 1920, h: 1080, scrollTo: '.cat-block' });
await shot('1920x1080-detail-desktop', '/templates/holi', { w: 1920, h: 1080 });
await b.close();
