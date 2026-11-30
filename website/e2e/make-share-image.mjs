// Renders the site-wide share preview (1200x630) from local assets. Run once after changing branding:
//   npm run dev  (another terminal)  &&  node e2e/make-share-image.mjs
import { chromium } from 'playwright-core';
const BASE = process.env.BASE ?? 'http://127.0.0.1:5190';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto(`${BASE}/robots.txt`);
await p.setContent(`<!doctype html><html><head><base href="${BASE}/"><style>
body{margin:0;width:1200px;height:630px;display:grid;grid-template-columns:1.25fr 1fr;align-items:center;font-family:system-ui,sans-serif;
background:radial-gradient(70% 80% at 100% 0%,#fdd2bb 0%,transparent 60%),#fff8f3;color:#2b1d1a;overflow:hidden}
.t{padding:0 0 0 80px}.e{font:600 18px system-ui;letter-spacing:.14em;text-transform:uppercase;color:#c8381a;margin:28px 0 14px}
h1{font:600 60px/1.08 "Iowan Old Style",Palatino,Georgia,serif;margin:0 0 22px}h1 span{color:#c8381a}p{font-size:24px;color:#5c4842;margin:0}
.m{display:grid;place-items:center}.c{width:300px;aspect-ratio:5/7;border:8px solid #fff;border-radius:16px;overflow:hidden;box-shadow:0 30px 60px rgb(120 40 20/25%);transform:rotate(4deg)}
.c img{width:100%;height:100%;object-fit:cover}.logo img{width:64px}</style></head><body>
<div class="t"><div class="logo"><img src="favicon.svg" alt=""></div><div class="e">Enveloped</div>
<h1>Personalised <span>3D invitations</span> and wishes your guests open through a link</h1><p>For festivals and family celebrations in Mauritius</p></div>
<div class="m"><div class="c"><img src="images/templates/christmas-magic-card-800.webp" alt=""></div></div></body></html>`);
await p.waitForLoadState('networkidle');
await p.screenshot({ path: 'public/images/share/enveloped-share.png' });
await b.close();
console.log('wrote public/images/share/enveloped-share.png');

