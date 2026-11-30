// Layout sweep: every page reached from the homepage, plus the open states (menu drawer, filter sheet, enquiry
// panels, Saved designs with entries), at 360 × 740, 384 × 832 and 412 × 915. Headless desktop Chromium with emulated
// phone viewports; it finds measurable faults and does not judge how the page looks.
//   npm run dev, then: OUT=dir node e2e/layout-sweep.mjs
// Checks: (1) page wider than the screen; (2) text spilling past a box that clips it; (3) button or chip labels that
// wrap onto two lines; (4) two controls overlapping (intentional overlays excluded: card hearts, fixed bars, marquee).
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://127.0.0.1:5190';
const OUT = process.env.OUT ?? 'docs/evidence/layout-sweep';
mkdirSync(OUT, { recursive: true });
const SIZES = [[360, 740], [384, 832], [412, 915]];
const b = await chromium.launch();

async function context(w, h) {
  const c = await b.newContext({ viewport: { width: w, height: h } });
  await c.addInitScript(() => { try { sessionStorage.setItem('enveloped.heroOpening', '1'); localStorage.setItem('enveloped.dev.preview', 'desktop'); } catch { /* */ } });
  return c;
}

// Runs inside the page: returns a list of faults.
function inspect() {
  const faults = [];
  const vw = innerWidth;
  // With a menu, filter sheet or enquiry panel open (all <dialog>), the page behind is inert: inspect only the overlay.
  const scope = document.querySelector('dialog[open]') ?? document.body;
  // Content clipped away by a collapsed section (footer accordions) is not visible either.
  const clippedOut = (el, r) => { for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a); if (/(hidden|clip)/.test(cs.overflow + cs.overflowY)) { const q = a.getBoundingClientRect(); if (Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) < 2) return true; } } return false; };
  // checkVisibility(): false inside closed <details> (footer groups), whose content still reports stale boxes.
  // Off-screen or inert content (the closed menu drawer) is not on the page for a visitor.
  const visible = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && r.right > 0 && r.left < vw && el.checkVisibility() && !clippedOut(el, r) && cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('[aria-hidden="true"], .visually-hidden, [hidden], [inert], dialog:not([open])'); };
  const name = (el) => `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''} "${(el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`;
  const overflow = document.documentElement.scrollWidth - vw;
  if (overflow > 1) faults.push({ kind: 'page wider than screen', px: overflow });
  // (2) Text that extends past its nearest clipping ancestor (scrolling rows such as the chip strip are excluded).
  for (const el of scope.querySelectorAll('*')) {
    if (!el.childNodes.length || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    if (!visible(el) || el.closest('[data-mq], .visually-hidden')) continue;
    const r = el.getBoundingClientRect();
    let a = el.parentElement, scrolls = false;
    while (a && a !== document.body) {
      const cs = getComputedStyle(a);
      if (/(auto|scroll)/.test(cs.overflowX)) { scrolls = true; break; } // a row that scrolls sideways on purpose
      if (/(hidden|clip)/.test(cs.overflowX) || /(hidden|clip)/.test(cs.overflow)) break;
      a = a.parentElement;
    }
    if (scrolls) continue;
    if (!a || a === document.body) { if (r.right > vw + 1) faults.push({ kind: 'text past screen edge', el: name(el), px: Math.round(r.right - vw) }); continue; }
    const ar = a.getBoundingClientRect();
    const spill = Math.max(r.right - ar.right, ar.left - r.left);
    if (spill > 1.5 && (el.scrollWidth > el.clientWidth + 1 || r.width > ar.width)) faults.push({ kind: 'text clipped by its box', el: name(el), box: name(a), px: Math.round(spill) });
  }
  // (3) Labels of buttons and chips that wrap onto a second line.
  for (const el of scope.querySelectorAll('.btn, .chip, button, .action-bar__go')) {
    // Chapter tabs stack a number over a title that may take two lines by design.
    if (!visible(el) || el.closest('[data-mq]') || el.matches('.chapter')) continue;
    // Per text run, so a number stacked above its title (separate elements, by design) is not counted as wrapping.
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim()) continue;
      const range = document.createRange(); range.selectNodeContents(n);
      const tops = new Set([...range.getClientRects()].filter((q) => q.width > 2).map((q) => Math.round(q.top)));
      if (tops.size > 1) { faults.push({ kind: 'label wraps to two lines', el: name(el) }); break; }
    }
  }
  // (4) Overlapping controls, excluding nesting and intentional overlays.
  const fixedish = (el) => { for (let n = el; n && n !== document.body; n = n.parentElement) { const p = getComputedStyle(n).position; if (p === 'fixed' || p === 'sticky') return true; } return false; };
  const ctrls = [...scope.querySelectorAll('a[href], button')].filter((el) => visible(el) && !el.closest('[data-mq]') && !fixedish(el) && !el.matches('.card__heart, .detail__heart, .card__link'));
  for (let i = 0; i < ctrls.length; i++) for (let j = i + 1; j < ctrls.length; j++) {
    const A = ctrls[i], B = ctrls[j];
    if (A.contains(B) || B.contains(A)) continue;
    // Line boxes, not the outer box: an inline link wrapping across two lines spans the paragraph but overlaps nothing.
    let worst = null;
    for (const ra of A.getClientRects()) for (const rb of B.getClientRects()) {
      const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (ox > 2 && oy > 2) worst = [Math.round(ox), Math.round(oy)];
    }
    if (worst) faults.push({ kind: 'controls overlap', a: name(A), b: name(B), px: worst });
  }
  return faults;
}

async function settle(p) {
  await p.waitForTimeout(700);
  await p.evaluate(() => document.querySelectorAll('[data-reveal], [data-stagger] > *').forEach((e) => e.classList.add('is-revealed')));
  await p.waitForTimeout(150);
}

// Discover pages from the homepage at 384.
const seen = new Set(['/']); const queue = ['/'];
{
  const c = await context(384, 832); const p = await c.newPage();
  while (queue.length && seen.size < 200) {
    const path = queue.shift();
    await p.goto(BASE + path); await p.waitForTimeout(450);
    const links = await p.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')));
    for (const h of links) {
      if (!h || !h.startsWith('/') || h.startsWith('//')) continue;
      const u = new URL(h, 'http://x'); const key = u.pathname + u.search;
      if (/\.(webp|png|jpg|svg|mp4|ico|xml|txt)$/.test(u.pathname) || seen.has(key)) continue;
      seen.add(key); queue.push(key);
    }
  }
  await c.close();
}
const pages = [...seen].sort();

const demo = async (p) => { await p.evaluate(() => sessionStorage.setItem('enveloped.dev.accountDemo', '1')); await p.reload(); };
const states = [
  ['menu drawer', '/', async (p) => { await p.locator('header button[aria-controls], [data-drawer-open], .header__menu').first().click(); }],
  ['filter sheet', '/templates', async (p) => { await p.locator('[data-open-filter]').click(); }],
  ['concept enquiry', '/templates/proposal', async (p) => { await p.locator('.detail__cta [data-enquire]').click(); }],
  ['ready-template enquiry', '/templates/christmas-magic', async (p) => { await p.locator('.detail__cta [data-enquire]').click(); }],
  ['custom enquiry', '/custom', async (p) => { await p.locator('[data-enquire]').first().click(); }],
  // Account studio review demonstration (development server only): every demo screen, set deterministically.
  ['studio demo invitations', '/account?demo=1', async () => {}],
  ['studio demo preview project', '/account/invitations/sample-christmas', demo],
  ['studio demo guest link', '/account/invitations/sample-birthday', demo],
  ['studio demo settings', '/account/settings', demo],
  ['studio demo profile', '/account/profile', demo],
  ['studio saved with entries', '/account/saved', async (p) => { await p.evaluate(() => localStorage.setItem('enveloped.favourites.v1', JSON.stringify(['christmas-magic', 'proposal', 'holi']))); await p.reload(); }],
  ['saved designs with entries', '/favourites', async (p) => { await p.evaluate(() => localStorage.setItem('enveloped.favourites.v1', JSON.stringify(['christmas-magic', 'proposal', 'holi', 'welcome-home']))); await p.reload(); }],
];

const report = { pages: pages.length, sizes: SIZES.map(([w, h]) => `${w}x${h}`), faults: [] };
for (const [w, h] of SIZES) {
  const c = await context(w, h); const p = await c.newPage();
  for (const path of pages) {
    await p.goto(BASE + path); await settle(p);
    for (const f of await p.evaluate(inspect)) report.faults.push({ size: `${w}x${h}`, page: path, ...f });
  }
  for (const [label, path, open] of states) {
    await p.goto(BASE + path); await settle(p);
    try { await open(p); } catch (e) { report.faults.push({ size: `${w}x${h}`, page: path, kind: 'could not open state', state: label, error: String(e).split('\n')[0] }); continue; }
    await settle(p);
    for (const f of await p.evaluate(inspect)) report.faults.push({ size: `${w}x${h}`, page: path, state: label, ...f });
    if (w === 360) await p.screenshot({ path: `${OUT}/360x740-${label.replace(/\s+/g, '-')}.png` });
  }
  await c.close();
}
await b.close();
writeFileSync(`${OUT}/results.json`, JSON.stringify(report, null, 2));
const byKind = report.faults.reduce((m, f) => ((m[f.kind] = (m[f.kind] ?? 0) + 1), m), {});
console.log(`${report.pages} pages × ${SIZES.length} sizes + ${states.length} open states: ${report.faults.length} faults`, JSON.stringify(byKind));
if (report.faults.length) process.exitCode = 1;
