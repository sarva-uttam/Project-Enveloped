import { chromium } from 'playwright-core';
const BASE = process.env.BASE ?? 'http://127.0.0.1:5173/';
const browser = await chromium.launch({ executablePath: chromium.executablePath(), args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 384, height: 832 }, deviceScaleFactor: 2 })).newPage();
page.on('pageerror', (e) => console.log('ERR', e.message));
await page.goto(`${BASE}kit.html?view=${process.env.VIEW ?? 'vignette'}&panel=0`);
await page.waitForFunction(() => window.__kit?.built && document.querySelector('.overlay')?.hidden, null, { timeout: 240000 });
const r = await page.evaluate(() => {
  const k = window.__kit, rows = {};
  k.scene.traverse((o) => {
    if (!o.isMesh && !o.isPoints) return;
    const g = o.geometry; const tri = (g.index ? g.index.count : g.attributes.position.count) / 3;
    const n = o.isInstancedMesh ? o.count : 1;
    const key = o.name || o.type;
    rows[key] = rows[key] || { meshes: 0, inst: 0, tris: 0, per: tri };
    rows[key].meshes++; rows[key].inst += n; rows[key].tris += tri * n;
  });
  return { stats: k.stats(), rows: Object.entries(rows).sort((a, b) => b[1].tris - a[1].tris).slice(0, 40) };
});
console.log(JSON.stringify(r.stats));
let tot = 0; for (const [, v] of r.rows) tot += v.tris;
for (const [k, v] of r.rows) console.log(k.padEnd(28), String(v.meshes).padStart(4), String(v.inst).padStart(6), String(Math.round(v.per)).padStart(6), String(Math.round(v.tris)).padStart(8));
await browser.close();
