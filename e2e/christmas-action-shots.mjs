// Christmas main action: contact-pose stills at 384x832 (deterministic: jumps to action times).
//   SHOTS="name:t,name:t"  OUT=dir  URL=base   (t in seconds; 'open' = opening frame; 'end@s' = s seconds after closing)
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
const base = process.env.URL ?? 'http://127.0.0.1:5185/christmas-action.html';
const out = process.env.OUT ?? 'docs/experiments/christmas-action/shots';
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 384, height: 832 }, deviceScaleFactor: 1 });
const errors = [];
p.on('pageerror', (e) => errors.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await p.goto(base + (base.includes('?') ? '&' : '?') + 'frame=fill', { waitUntil: 'load' });
await p.waitForFunction(() => window.__ca?.ready, null, { timeout: 60000 });
await p.evaluate(() => window.__ca.stop());
const shots = (process.env.SHOTS ?? 'open:open').split(',').map((s) => s.split(':'));
const info = {};
for (const [name, t] of shots) {
  if (t === 'open') { await p.evaluate(() => { window.__ca.replay(); window.__ca.step(0.1); }); }
  else if (t.startsWith('close+')) await p.evaluate((x) => { const a = window.__ca; a.setPaused(false); a.jump(a.action.duration); a.closeInvitation(); a.step(x); }, Number(t.slice(6)));
  else if (t.startsWith('end@')) await p.evaluate((x) => { const a = window.__ca; a.setPaused(false); a.jumpClose(x); }, Number(t.slice(4)));
  else if (t === 'reading') await p.evaluate(() => { const a = window.__ca; a.jump(a.action.duration); a.step(0.6); });
  else await p.evaluate((x) => { window.__ca.jump(x); window.__ca.setPaused(true); window.__ca.step(1 / 60); }, Number(t));
  await p.waitForTimeout(t === 'open' || /^[0-9.]+$/.test(t) ? 150 : t === 'close+5' ? 1600 : 800);
  info[name] = await p.evaluate(() => { const a = window.__ca; const h = a.hands.reports; return { phase: a.phase(), t: a.t(), stage: a.action.stageAt(a.t()), reach: h ? { L: +h.L.reach?.toFixed?.(3) || h.L, R: +h.R.reach?.toFixed?.(3) || h.R } : null, cam: a.room.camera.position.toArray().map((v) => +v.toFixed(3)) }; });
  await p.screenshot({ path: `${out}/${name}.png` });
}
writeFileSync(`${out}/shots.json`, JSON.stringify({ info, errors }, null, 2));
console.log(JSON.stringify({ info, errors }, null, 1).slice(0, 3000));
await b.close();
