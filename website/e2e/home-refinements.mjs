// Checks for the 30 Nov 2026 homepage and contact refinements (desktop Chromium; phone sizes are emulated viewports):
// marquee (no Pause word, no Concept labels, one treatment, discreet stop, reduced motion), no "Coming up" section,
// "Inside an invitation" (four approved illustrations: order, phone presentation, fills the screen at a focal point, steps, keyboard,
// reduced motion, no video downloads), the personalisation example, the guests section, WhatsApp destinations and
// prepared messages, and horizontal overflow. Run against `npm run dev` (BASE defaults to http://127.0.0.1:5190).
// wa.me and Google Forms requests are blocked: nothing is opened or sent.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';

const base = process.env.BASE ?? 'http://127.0.0.1:5190';
const out = process.env.OUT ?? 'docs/evidence/home-refinements-2026-11-30';
mkdirSync(`${out}/screens`, { recursive: true });
const WA = 'https://wa.me/23058037538?text=';
const b = await chromium.launch();
const results = [], errors = [];
const ok = (name, pass, detail) => { results.push({ name, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${pass ? '' : ' ' + JSON.stringify(detail)}`); };
const ctx = async (o = {}) => {
  const c = await b.newContext({ viewport: { width: 384, height: 832 }, ...o });
  await c.addInitScript(() => { localStorage.setItem('enveloped.dev.preview', 'desktop'); });
  await c.route(/^https:\/\/(wa\.me|api\.whatsapp\.com|docs\.google\.com|forms\.gle)/, (r) => r.abort());
  const p = await c.newPage();
  p.on('pageerror', (e) => errors.push(String(e)));
  return { c, p };
};
const settleHero = async (p) => { await p.goto(base + '/?hx=played'); await p.waitForTimeout(1500); };

// ── Marquee and the removed "Coming up" section ──────────────────────────────────────────────────────────────────
{
  const { c, p } = await ctx();
  await settleHero(p);
  const mq = await p.evaluate(() => {
    const root = document.querySelector('[data-mq]');
    const chips = [...root.querySelectorAll('[data-mq-set] a')];
    const styles = chips.map((a) => { const s = getComputedStyle(a); return `${s.backgroundColor}|${s.borderColor}|${getComputedStyle(a.querySelector('.mq__icon')).color}`; });
    return { text: root.innerText, toggleText: root.querySelector('[data-mq-toggle]').textContent.trim(), aria: root.querySelector('[data-mq-toggle]').getAttribute('aria-label'), oneStyle: new Set(styles).size === 1, iconsDrawn: chips.every((a) => a.querySelector('.mq__icon svg')), names: chips.map((a) => a.textContent.trim()) };
  });
  ok('marquee shows no Pause word and no Concept/Ready/Custom labels', !/\b(Pause|Play|Concept|Design concept|Ready|Custom)\b/.test(mq.text) && mq.toggleText === '', mq.text);
  ok('all occasion chips share one visual treatment, each with a symbol', mq.oneStyle && mq.iconsDrawn, mq.names);
  ok('discreet stop control has an accessible name', mq.aria === 'Stop the moving occasions', mq.aria);
  const speed = await p.evaluate(async () => { const a = window.mq?.offset?.(); const t = document.querySelector('[data-mq-track]'); const x0 = new DOMMatrix(getComputedStyle(t).transform).m41; await new Promise((r) => setTimeout(r, 1000)); const x1 = new DOMMatrix(getComputedStyle(t).transform).m41; return { a, d: +(x1 - x0).toFixed(1) }; });
  ok('marquee moves a little faster than before (about 34 px/s) and to the right', (speed.d > 26 && speed.d < 45) || speed.d < -300, speed);
  await p.locator('[data-mq-toggle]').click(); await p.mouse.move(2, 2);
  const still = async () => p.evaluate(async () => { const t = document.querySelector('[data-mq-track]'); const x0 = getComputedStyle(t).transform; await new Promise((r) => setTimeout(r, 700)); return x0 === getComputedStyle(t).transform; });
  ok('stop control stops the movement', await still());
  await p.reload(); await p.waitForTimeout(1200); await p.mouse.move(2, 2);
  ok('stopping is remembered for this tab', await still() && (await p.locator('[data-mq-toggle]').getAttribute('aria-label')) === 'Start the moving occasions');
  await p.locator('[data-mq-toggle]').click(); await p.mouse.move(2, 2);
  ok('start again restores movement', !(await still()));
  await p.locator('[data-mq-toggle]').focus(); await p.keyboard.press('Tab');
  ok('keyboard focus on a chip pauses the row', await still());
  ok('the "Coming up" section is gone', (await p.locator('.upcoming, #upcoming-title').count()) === 0 && !(await p.getByText('Coming up', { exact: true }).count()));
  const gap = await p.evaluate(() => Math.round(document.querySelector('.collection').getBoundingClientRect().top - document.querySelector('[data-mq]').getBoundingClientRect().bottom));
  ok('no empty gap where the section was (collection follows the marquee directly)', gap >= 0 && gap < 8, { gap });
  await p.evaluate(() => document.querySelector('[data-mq]').scrollIntoView({ block: 'start' })); await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/screens/384-marquee-and-collection.png` });
  await c.close();
}
{
  const { c, p } = await ctx({ reducedMotion: 'reduce' });
  const media = []; p.on('request', (r) => { if (/\.(webm|mp4)(\?|$)/.test(r.url()) && r.url().includes('/story')) media.push(r.url()); });
  await p.goto(base); await p.waitForTimeout(800);
  const rm = await p.evaluate(() => ({ still: document.querySelector('[data-mq]').classList.contains('is-still'), scroll: getComputedStyle(document.querySelector('[data-mq-viewport]')).overflowX, toggle: document.querySelector('[data-mq-toggle]').hidden, copies: document.querySelectorAll('[data-mq-copy]').length }));
  ok('reduced motion: stationary, manually scrollable row without the control', rm.still && rm.scroll === 'auto' && rm.toggle && rm.copies === 0, rm);
  await p.locator('.story').scrollIntoViewIfNeeded(); await p.waitForTimeout(600);
  await p.click('[data-chapter="2"]'); await p.waitForTimeout(80);
  const st = await p.evaluate(() => { const on = document.querySelector('.story-shot.is-on'); return { shot: on.dataset.shot, opacity: getComputedStyle(on).opacity, title: document.querySelector('[data-story-title]').textContent }; });
  ok('reduced motion: the story changes picture at once (no crossfade) and nothing is played', st.shot === '2' && st.opacity === '1' && st.title === 'Discover' && media.length === 0, { ...st, media });
  await c.close();
}

// ── Inside an invitation: four approved illustrations ───────────────────────────────────────────────────────────
for (const [w, h] of [[360, 740], [384, 832], [412, 915], [1280, 800]]) {
  const { c, p } = await ctx({ viewport: { width: w, height: h } });
  const media = []; p.on('request', (r) => { if (/\.(webm|mp4)(\?|$)/.test(r.url()) && !r.url().includes('hero-letter') && !r.url().includes('/media/hero')) media.push(r.url()); });
  await settleHero(p);
  await p.locator('.story').scrollIntoViewIfNeeded(); await p.waitForTimeout(900);
  const titles = await p.locator('[data-chapter] .chapter__title').allInnerTexts();
  const geo = async () => p.evaluate(() => {
    const screen = document.querySelector('[data-story-screen]').getBoundingClientRect();
    const on = document.querySelector('.story-shot.is-on'); const img = on.querySelector('.story-shot__img');
    const r = img.getBoundingClientRect(); const ratio = img.naturalWidth / img.naturalHeight;
    // 30 Nov 2026, final round owner instruction: every picture fills the screen (cover, no letterbox, no blurred filler), never
    // stretched, cropped around its own focal point. `visible` = the source fraction shown horizontally.
    const cs = getComputedStyle(img); const fit = cs.objectFit; const fx = parseFloat(cs.objectPosition) / 100;
    const painted = { w: Math.max(r.width, r.height * ratio), h: Math.max(r.height, r.width / ratio) };
    const off = (painted.w - r.width) * fx;
    const visible = [off / painted.w, (off + r.width) / painted.w];
    const fills = Math.abs(r.left - screen.left) <= 1 && Math.abs(r.right - screen.right) <= 1 && Math.abs(r.top - screen.top) <= 1 && Math.abs(r.bottom - screen.bottom) <= 1;
    return { loaded: img.complete && img.naturalWidth > 0, fit, fills, unstretched: fit === 'cover', visible, phoneFrames: document.querySelectorAll('[data-story] .device').length, alt: img.alt, filler: document.querySelectorAll('[data-story] .story-shot__backdrop').length };
  });
  const g = [];
  for (let i = 0; i < 4; i++) { await p.click(`[data-chapter="${i}"]`); await p.waitForTimeout(700); g.push({ i, title: await p.locator('[data-story-title]').innerText(), sel: await p.locator(`[data-chapter="${i}"]`).getAttribute('aria-selected'), ...(await geo()) }); if (w === 384) await p.locator('.story').screenshot({ path: `${out}/screens/384-story-${i + 1}.png` }); }
  if (w !== 384) await p.locator('.story').screenshot({ path: `${out}/screens/${w}-story.png` });
  ok(`${w}: four steps in order (Enter, Explore, Discover, Read), each with its loaded picture and text`, titles.join() === 'Enter,Explore,Discover,Read' && g.every((x, i) => x.loaded && x.sel === 'true' && x.title === titles[i]), g.map((x) => [x.title, x.loaded]));
  ok(`${w}: every picture fills the one existing phone screen, unstretched, with no blurred filler or letterbox`, g.every((x) => x.fills && x.unstretched && x.filler === 0 && x.phoneFrames === 1 && x.alt.startsWith('Illustration')), g);
  // Key features (source-pixel spans): Enter's doorway 275–800 of 1024; Explore's tree to fireplace 160–735 of 941.
  ok(`${w}: Enter keeps the whole doorway and Explore the tree and fireplace in view`, g[0].visible[0] <= 275 / 1024 && g[0].visible[1] >= 800 / 1024 && g[1].visible[0] <= 160 / 941 && g[1].visible[1] >= 735 / 941, g.slice(0, 2).map((x) => x.visible.map((v) => +v.toFixed(3))));
  ok(`${w}: the section downloads no video`, media.length === 0, media);
  if (w === 384) {
    const credit = await p.locator('.story__credit').innerText();
    ok('credit names them as illustrations; no development narration', /Illustrations of Christmas Magic/.test(credit) && !/Still images|recording|demo|interactive/i.test(await p.locator('.story').innerText()), credit);
    await p.click('[data-chapter="0"]'); await p.waitForTimeout(100);
    const mid = await p.evaluate(() => [...document.querySelectorAll('.story-shot')].map((e) => +(+getComputedStyle(e).opacity).toFixed(2)));
    await p.waitForTimeout(700);
    const end = await p.evaluate(() => [...document.querySelectorAll('.story-shot')].map((e) => +getComputedStyle(e).opacity));
    ok('steps change with a short crossfade (no abrupt swap)', mid.some((o) => o > 0.02 && o < 0.98) && end.join() === '1,0,0,0', { mid, end });
    await p.focus('[data-chapter="0"]'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
    ok('arrow keys move through the steps', (await p.locator('[data-story-title]').innerText()) === 'Discover' && (await p.evaluate(() => document.activeElement.dataset.chapter)) === '2');
    for (const i of [3, 1, 2, 0, 3]) await p.click(`[data-chapter="${i}"]`);
    await p.waitForTimeout(700);
    ok('rapid selection ends on the last chosen step', (await p.locator('[data-story-title]').innerText()) === 'Read' && (await p.evaluate(() => document.querySelectorAll('.story-shot.is-on').length)) === 1);
  }
  await c.close();
}

// ── Made personal and For your guests ────────────────────────────────────────────────────────────────────────────
{
  const { c, p } = await ctx();
  await settleHero(p);
  await p.locator('[data-persona]').scrollIntoViewIfNeeded(); await p.waitForTimeout(400);
  const letter = () => p.locator('[data-persona-letter]').innerText();
  const before = await letter();
  await p.getByRole('radio', { name: 'Party' }).click(); await p.waitForTimeout(450);
  const party = await letter();
  ok('choosing a wording visibly changes the example (and which detail lines appear)', party !== before && /Dress code/i.test(party) && !/Dress code/i.test(before), { before, party });
  await p.getByRole('tab', { name: 'Music' }).click(); await p.waitForTimeout(200);
  ok('choosing a part highlights it on the example', (await p.locator('[data-persona-letter]').getAttribute('data-focus')) === 'music');
  await p.getByRole('radio', { name: 'Your track' }).click(); await p.waitForTimeout(450);
  ok('music choice changes the example without playing audio', /A track you supply/.test(await letter()) && (await p.locator('[data-persona] audio').count()) === 0);
  await p.getByRole('tab', { name: 'Replies' }).click();
  ok('WhatsApp reply is shown as available; the built-in form is labelled Planned', /Reply on WhatsApp/.test(await letter()) && /Planned/i.test(await p.locator('[data-persona-options]').innerText()));
  await p.getByRole('radio', { name: /^Form/ }).click(); await p.waitForTimeout(450);
  ok('the planned reply form is labelled locally on the example', /Planned/i.test(await letter()) && /Will you join us/.test(await letter()));
  await p.getByRole('tab', { name: 'Music' }).focus(); await p.keyboard.press('ArrowRight');
  ok('parts work with arrow keys', (await p.evaluate(() => document.activeElement.textContent)) === 'Replies');
  const persona = await p.locator('[data-persona]').innerText();
  ok('no section-wide development disclaimer and no editor promise', !/not an editor|disclaimer|demo|edit it yourself/i.test(persona), persona.slice(0, 200));
  await p.locator('[data-persona]').screenshot({ path: `${out}/screens/384-made-personal.png` });
  const g = await p.locator('.guestx').innerText();
  ok('guests section: four short benefits with symbols and the honest device line', (await p.locator('.guestx__step svg').count()) === 4 && /Open through a link/.test(g) && /Reply easily/.test(g) && /still to come/.test(g) && !/every phone|any device|all devices|works everywhere/i.test(g), g);
  await p.locator('.guestx').screenshot({ path: `${out}/screens/384-for-your-guests.png` });
  await c.close();
}

// ── WhatsApp destinations and prepared messages ──────────────────────────────────────────────────────────────────
{
  const { c, p } = await ctx();
  const msg = (href) => decodeURIComponent(href.slice(WA.length));
  await settleHero(p);
  const band = await p.locator('.enquiry-band a[data-handoff-inline="whatsapp"]').getAttribute('href');
  ok('homepage WhatsApp opens wa.me/23058037538 with a general prepared message', band.startsWith(WA) && /know more about your interactive invitations/.test(msg(band)), band);
  await p.goto(base + '/templates/christmas-magic'); await p.waitForTimeout(500);
  const det = await p.locator('a[data-handoff-inline="whatsapp"]').first().getAttribute('href');
  ok('template page message names the chosen template', det.startsWith(WA) && /"Christmas Magic" template/.test(msg(det)), msg(det));
  await p.goto(base + '/templates/holi'); await p.waitForTimeout(500);
  const con = await p.locator('a[data-handoff-inline="whatsapp"]').first().getAttribute('href');
  ok('concept page message names the design (not a template)', con.startsWith(WA) && /design/.test(msg(con)) && !/template/.test(msg(con)), msg(con));
  await p.goto(base + '/custom'); await p.waitForTimeout(500);
  const cus = await p.locator('a[data-handoff-inline="whatsapp"]').first().getAttribute('href');
  ok('custom request message carries the custom context', cus.startsWith(WA) && /custom interactive invitation/.test(msg(cus)), msg(cus));
  await p.goto(base + '/contact'); await p.waitForTimeout(500);
  const contact = await p.locator('main').innerText();
  ok('contact page: WhatsApp connected with its symbol and number; email still honestly unpublished', /\+230 5803 7538/.test(contact) && /Business email not published yet/.test(contact) && (await p.locator('a[data-handoff-inline="whatsapp"] svg').count()) === 1, contact.slice(0, 400));
  await p.screenshot({ path: `${out}/screens/384-contact.png`, fullPage: true });
  await p.goto(base + '/templates/christmas-magic'); await p.waitForTimeout(500);
  await p.locator('[data-enquire]').first().click(); await p.waitForTimeout(700);
  const QUICK = 'https://forms.gle/yhWxfbwxGxMbo9Lv8', DETAILED = 'https://forms.gle/8JgB2FGb8UYp9Fqn7';
  const sheet = await p.evaluate(() => { const d = document.querySelector('dialog.enquiry'); const a = (sel) => d.querySelector(sel); const note = (sel) => a(sel)?.closest('.enquiry-choice')?.querySelector('.enquiry-choice__note')?.textContent ?? null; return { quick: a('[data-survey="quick"]')?.getAttribute('href'), quickLabel: a('[data-survey="quick"]')?.textContent.trim(), quickNote: note('[data-survey="quick"]'), detailed: a('[data-survey="detailed"]')?.getAttribute('href'), detailedLabel: a('[data-survey="detailed"]')?.textContent.trim(), detailedNote: note('[data-survey="detailed"]'), wa: a('[data-handoff="whatsapp"]')?.getAttribute('href'), text: d.innerText, blank: [...d.querySelectorAll('[data-handoff="survey"]')].every((x) => x.target === '_blank' && /noopener/.test(x.rel)) }; });
  ok('Quick enquiry opens the exact short survey, with a one-line explanation', sheet.quick === QUICK && /^Quick enquiry/.test(sheet.quickLabel) && /simple invitation, greeting or wish/.test(sheet.quickNote ?? ''), sheet);
  ok('Detailed brief opens the exact detailed survey, with a one-line explanation', sheet.detailed === DETAILED && /^Detailed brief/.test(sheet.detailedLabel) && /personalised or custom project/.test(sheet.detailedNote ?? ''), sheet);
  ok('WhatsApp stays available as an alternative, with the design named', sheet.wa?.startsWith(WA) && /"Christmas Magic" template/.test(msg(sheet.wa)), sheet.wa);
  ok('no "Not connected yet" remains; no invented pre-fill (the panel asks to mention the design)', !/Not connected yet/i.test(sheet.text) && !/entry\./.test(sheet.quick + sheet.detailed) && /Please mention “Christmas Magic” in the form/.test(sheet.text) && sheet.blank, sheet.text.slice(0, 400));
  const [form] = await Promise.all([c.waitForEvent('page').catch(() => null), p.locator('dialog [data-survey="quick"]').click()]);
  await form?.close().catch(() => {});
  const fstatus = await p.locator('[data-handoff-status]').innerText();
  ok('opening a form never claims it was submitted or received', /opened in a new tab/.test(fstatus) && /confirms when you submit/.test(fstatus) && !/(received|thank you|sent)/i.test(fstatus), fstatus);
  const [popup] = await Promise.all([c.waitForEvent('page').catch(() => null), p.locator('dialog [data-handoff="whatsapp"]').click()]);
  await popup?.close().catch(() => {});
  const status = await p.locator('[data-handoff-status]').innerText();
  ok('after tapping, the site says the message is sent only when the visitor presses Send', /sent only when you press Send/.test(status), status);
  await p.screenshot({ path: `${out}/screens/384-enquiry-sheet.png` });
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.goto(base + '/custom'); await p.waitForTimeout(500);
  await p.locator('[data-enquire]').first().click(); await p.waitForTimeout(700);
  const cs = await p.evaluate(() => { const d = document.querySelector('dialog.enquiry'); return { quick: !!d.querySelector('[data-survey="quick"]'), detailed: d.querySelector('[data-survey="detailed"]')?.getAttribute('href'), wa: !!d.querySelector('[data-handoff="whatsapp"]') }; });
  ok('custom request offers the Detailed brief (and WhatsApp), not the quick form', !cs.quick && cs.detailed === DETAILED && cs.wa, cs);
  await p.keyboard.press('Escape');
  let notConnected = 0; // WhatsApp and both surveys are connected
  for (const path of ['/', '/contact', '/custom', '/templates/christmas-magic', '/how-it-works']) { await p.goto(base + path); await p.waitForTimeout(300); notConnected += await p.getByText(/not connected/i).count(); }
  ok('no page says WhatsApp or a form is not connected', notConnected === 0, notConnected);
  await c.close();
}

// ── Layout at phone widths and desktop ───────────────────────────────────────────────────────────────────────────
{
  const { c, p } = await ctx();
  for (const [w, h] of [[360, 740], [384, 832], [412, 915], [1280, 800]]) {
    await p.setViewportSize({ width: w, height: h });
    for (const path of ['/', '/how-it-works', '/contact', '/custom']) {
      await p.goto(base + path + (path === '/' ? '?hx=played' : '')); await p.waitForTimeout(400);
      const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      ok(`${w} ${path} no horizontal overflow`, o <= 1, o);
    }
    for (const sel of ['.story', '[data-persona]', '.guestx']) {
      await p.goto(base + '/?hx=played'); await p.waitForTimeout(600);
      await p.locator(sel).scrollIntoViewIfNeeded(); await p.waitForTimeout(sel === '.story' ? 1800 : 500);
      if (w !== 384) await p.locator(sel).screenshot({ path: `${out}/screens/${w}-${sel.replace(/\W/g, '')}.png` });
    }
  }
  await c.close();
}

await b.close();
ok('no page errors', errors.length === 0, errors);
writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 2));
const passed = results.filter((r) => r.pass).length;
console.log(`${passed}/${results.length}`);
process.exit(passed === results.length ? 0 : 1);
