// Focused native click/touch regressions. Run against npm run dev.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
const base = process.env.BASE ?? 'http://127.0.0.1:5190';
const output = process.env.OUT ?? 'docs/evidence/usability-review';
mkdirSync(output, { recursive: true });
const browser = await chromium.launch();
const results = [];
const check = (name, pass) => { results.push({ name, pass }); if (!pass) throw new Error(name); };
try {
 for (const touch of [false, true]) {
  for (const delay of [400, 1500, 2800]) {
   const context = await browser.newContext({ viewport: { width: 384, height: 832 }, hasTouch: touch });
   const page = await context.newPage(); await page.goto(base); await page.waitForTimeout(delay);
   const button = page.getByRole('link', { name: 'Browse templates', exact: false }).first();
   if (touch) await button.tap(); else await button.click();
   await page.waitForURL('**/templates');
   check(`${touch ? 'touch' : 'mouse'} first activation at ${delay}ms navigates`, new URL(page.url()).pathname === '/templates');
   await context.close();
  }
 }
 const context = await browser.newContext({ viewport: { width: 360, height: 740 } });
 const page = await context.newPage(); await page.goto(base); await page.waitForTimeout(1400);
 const box = await page.locator('.hx7__actions .btn').boundingBox();
 await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down();
 await page.waitForTimeout(900); await page.mouse.up(); await page.waitForURL('**/templates');
 check('a held press does not lose its target during settling', new URL(page.url()).pathname === '/templates');
 await page.goto(base); await page.locator('[data-mq]').scrollIntoViewIfNeeded();
 const widths = await page.locator('[data-mq-set] .mq__chip').evaluateAll(els => els.map(e => e.getBoundingClientRect().width));
 check('every marquee chip fits a 360px viewport', widths.every(w => w <= 328.5));
 await page.goto(base + '/templates/holi');
 check('concept detail has its own title', await page.getByRole('heading', { level: 1, name: 'Colours in the Courtyard' }).isVisible());
 check('planned experience is explicitly labelled', await page.getByRole('heading', { name: 'The proposed experience' }).isVisible());
 await page.screenshot({ path: output + '/holi-detail.png', fullPage: true });
 await context.close();
} finally {
 writeFileSync(output + '/results.json', JSON.stringify(results, null, 2)); await browser.close();
}
