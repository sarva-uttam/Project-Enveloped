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
  for (const delay of [400, 900, 1500, 2800, 5000]) { // waiting, flying, just before impact, falling, settled
   const context = await browser.newContext({ viewport: { width: 384, height: 832 }, hasTouch: touch });
   const page = await context.newPage(); await page.goto(base); await page.waitForTimeout(delay);
   const button = page.getByRole('link', { name: 'Browse templates', exact: false }).first();
   if (touch) await button.tap(); else await button.click();
   await page.waitForURL('**/templates');
   check(`${touch ? 'touch' : 'mouse'} first activation at ${delay}ms navigates`, new URL(page.url()).pathname === '/templates');
   await context.close();
  }
 }
 // Very quick press (mouse down and up with no pause) before the impact.
 {
  const context = await browser.newContext({ viewport: { width: 384, height: 832 } });
  const page = await context.newPage(); await page.goto(base); await page.waitForTimeout(1200);
  const b = await page.locator('.hx7__actions .btn').boundingBox();
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2, { delay: 0 }); await page.waitForURL('**/templates');
  check('an instant mouse press before the impact navigates', new URL(page.url()).pathname === '/templates');
  await page.goBack(); await page.waitForTimeout(600);
  check('Back returns to the settled hero', new URL(page.url()).pathname === '/' && (await page.locator('[data-hx7]').evaluate((e) => e.classList.contains('is-open'))));
  await context.close();
 }
 // Held touch: raw CDP touchStart, hold 700 ms through the settling, then touchEnd.
 {
  const context = await browser.newContext({ viewport: { width: 384, height: 832 }, hasTouch: true });
  const page = await context.newPage(); await page.goto(base); await page.waitForTimeout(1000);
  const b = await page.locator('.hx7__actions .btn').boundingBox();
  const cdp = await context.newCDPSession(page); const pt = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt] }); await page.waitForTimeout(700);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForURL('**/templates');
  check('a held touch before the impact navigates on release', new URL(page.url()).pathname === '/templates');
  await context.close();
 }
 // Keyboard: Tab onto Browse templates during the entrance, then Enter.
 for (const delay of [600, 2800]) {
  const context = await browser.newContext({ viewport: { width: 384, height: 832 } });
  const page = await context.newPage(); await page.goto(base); await page.waitForTimeout(delay);
  await page.locator('.hx7__actions .btn').focus(); await page.keyboard.press('Enter'); await page.waitForURL('**/templates');
  check(`keyboard Enter on Browse templates at ${delay}ms navigates`, new URL(page.url()).pathname === '/templates');
  await context.close();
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
 const shown = (l) => l.waitFor({ state: 'visible', timeout: 5000 }).then(() => true, () => false); // isVisible() does not wait for the route to render
 check('concept detail has its own title', await shown(page.getByRole('heading', { level: 1, name: 'Colours in the Courtyard' })));
 check('planned experience is explicitly labelled', await shown(page.getByRole('heading', { name: 'The proposed experience' })));
 check('concept detail still says it is not built', await shown(page.getByText('not built yet').first()));
 await page.screenshot({ path: output + '/holi-detail.png', fullPage: true });
 await context.close();
} finally {
 writeFileSync(output + '/results.json', JSON.stringify(results, null, 2)); await browser.close();
}
