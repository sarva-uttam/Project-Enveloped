import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
const base=process.env.BASE??'http://127.0.0.1:5190';
const out=process.env.OUT??'docs/evidence/integrated-local-review';mkdirSync(out,{recursive:true});
const b=await chromium.launch({args:['--no-sandbox']});
const results=[],errors=[],failed=[];const ok=(name,v,detail)=>{results.push({name,pass:!!v,detail});console.log((v?'PASS ':'FAIL ')+name+(v?'':' '+JSON.stringify(detail)));};
const c=await b.newContext({viewport:{width:384,height:832}});
await c.addInitScript(()=>localStorage.setItem('enveloped.dev.preview','desktop'));
await c.route(/^https:\/\/(wa\.me|docs\.google\.com|forms\.gle)/,r=>r.abort());
const p=await c.newPage();p.on('pageerror',e=>errors.push(String(e)));p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))failed.push(r.url());});
await p.goto(base);await p.waitForTimeout(700);
ok('compact opening before automatic entrance',await p.locator('[data-hx7]').evaluate(el=>!el.classList.contains('is-open')));
await p.waitForTimeout(4700);
ok('approved hero opens automatically',await p.locator('[data-hx7]').evaluate(el=>el.classList.contains('is-open')));
ok('letter video exists in approved hero',await p.locator('[data-e7] video').count()===2);
ok('old video hero removed from home',await p.locator('.hero-media__video').count()===0);
ok('selected envelope logo is in header',await p.locator('.site-header img.brand__approved').getAttribute('src').then(x=>x?.includes('logo-stacked-colour')));
await p.screenshot({path:`${out}/384x832-home.png`});
await p.getByRole('link',{name:/Browse templates/}).click();await p.waitForTimeout(700);
ok('Browse navigates after cascade',new URL(p.url()).pathname==='/templates');
await p.goBack();await p.waitForTimeout(800);ok('Back shows settled hero',await p.locator('[data-hx7]').evaluate(el=>el.classList.contains('is-open')));
for(const [w,h] of [[360,740],[384,832],[412,915],[1280,720],[1920,1080]]){
 await p.setViewportSize({width:w,height:h});
 for(const path of ['/','/templates','/templates/christmas-magic','/occasions','/custom','/terms','/refunds','/account','/no-such-page']){
  await p.goto(base+path);await p.waitForTimeout(220);
  const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  ok(`${w} ${path} no horizontal overflow`,overflow<=1,overflow);
 }
 if(w===384){await p.goto(base+'/occasions');await p.waitForTimeout(300);await p.screenshot({path:`${out}/384x832-occasions.png`});}
}
await p.setViewportSize({width:384,height:832});
await p.goto(base+'/templates/christmas-magic');await p.waitForTimeout(400);
ok('Christmas uses approved cover',await p.locator('img[src*="christmas-magic-cover"]').count()>0);
await p.locator('[data-enquire]').first().click();await p.waitForTimeout(300);
// 30 Nov 2026: both survey respondent links were supplied and verified, so the forms are now connected.
ok('quick enquiry and detailed brief are connected (no missing state)',await p.locator('dialog[open]').innerText().then(t=>t.includes('Quick enquiry')&&t.includes('Detailed brief')&&!t.includes('Not connected yet')));
// 30 Nov 2026: the owner supplied the WhatsApp number and both survey links; only those exact destinations may appear.
{const wa=await p.locator('dialog[open] a[href*="wa.me"]').evaluateAll(as=>as.map(a=>a.getAttribute('href')));
const forms=await p.locator('dialog[open] a[href*="forms.gle"],dialog[open] a[href*="docs.google.com"]').evaluateAll(as=>as.map(a=>a.getAttribute('href')).sort());
ok('no invented contact links (only the approved WhatsApp number and the two supplied survey links)',forms.join()==='https://forms.gle/8JgB2FGb8UYp9Fqn7,https://forms.gle/yhWxfbwxGxMbo9Lv8'&&wa.length===1&&wa.every(h=>h.startsWith('https://wa.me/23058037538?text=')),{wa,forms});}
await p.screenshot({path:`${out}/384x832-enquiry.png`});await p.keyboard.press('Escape');
// Owner decision 29 Nov 2026: the 40%/60% split stays internal. Public pages describe an upfront payment and a remaining
// balance (exact amounts in each quote); this check was inverted on that instruction, not relaxed.
await p.goto(base+'/terms');ok('terms describe upfront payment, balance and one revision round without percentages',await p.locator('main').innerText().then(t=>t.includes('small upfront payment')&&t.includes('remaining balance')&&t.includes('one revision round')&&!/\b(30|40|60|70)\s?%/.test(t)));
for(const path of ['/','/how-it-works','/templates/christmas-magic','/templates/holi','/refunds','/custom','/contact']){await p.goto(base+path);await p.waitForTimeout(250);const t=await p.locator('main').innerText();ok(`no payment percentage on ${path}`,!/\b(30|40|60|70)\s?%/.test(t));}
await p.goto(base+'/refunds');ok('policy remains visibly draft',await p.locator('.draft-note').innerText().then(t=>t.includes('Draft for review')));
await p.goto(base+'/templates?occasion=graduation');ok('occasion concept is labelled Design concept, never ready',await p.locator('[data-card="graduation"]').innerText().then(t=>t.includes('Design concept')&&!t.includes('Ready to personalise')));
// Complete collection: grouped order, every approved cover connected and loading, concept honesty.
await p.goto(base+'/templates');await p.waitForTimeout(500);
ok('catalogue lists all 54 designs',await p.locator('[data-results] [data-card]').count()===54,await p.locator('[data-results] [data-card]').count());
ok('groups in approved order',await p.locator('.cat-group__title').allInnerTexts().then(t=>JSON.stringify(t)===JSON.stringify(['Annual celebrations','Personal and family occasions','General messages'])));
ok('exactly one ready template, 53 concepts',await p.evaluate(()=>[document.querySelectorAll('[data-results] .card--available').length,document.querySelectorAll('[data-results] .card--concept').length].join())==='1,53');
ok('every concept card carries the Design concept tag',await p.locator('[data-results] .card--concept .card__tag').count()===53);
const imgs=await p.evaluate(async()=>{const list=[...document.querySelectorAll('[data-results] [data-card] img.card__img')];for(const i of list){i.loading='eager';}await Promise.all(list.map(i=>i.decode().catch(()=>null)));return list.map(i=>({src:i.currentSrc,w:i.naturalWidth,h:i.naturalHeight}));});
ok('all 54 card images load at 2:3',imgs.length===54&&imgs.every(i=>i.w>0&&Math.abs(i.w/i.h-2/3)<0.01),imgs.filter(i=>!(i.w>0&&Math.abs(i.w/i.h-2/3)<0.01)));
ok('frames do not crop portrait art',await p.evaluate(()=>[...document.querySelectorAll('[data-results] .card__frame')].every(f=>{const r=f.getBoundingClientRect();return Math.abs(r.width/r.height-2/3)<0.01;})));
ok('corrected covers connected',await p.evaluate(()=>['raksha-bandhan','mauritius-independence','proposal','pregnancy-announcement'].every(s=>document.querySelector(`[data-card="${s}"] img`)?.getAttribute('src')?.includes(`/images/covers/${s}-`))));
await p.locator('[data-group="message"]').click();await p.waitForTimeout(400);
ok('Messages chip shows five wishes and updates the address',(await p.locator('[data-results] [data-card]').count())===5&&p.url().includes('group=message'));
await p.locator('[data-open-filter]').click();await p.waitForTimeout(250);await p.locator('select[name="occasion"]').selectOption('holi');await p.locator('[data-filter-apply]').click();await p.waitForTimeout(500);
ok('filter sheet narrows to an occasion and shows its category',p.url().includes('occasion=holi')&&await p.locator('[data-card="holi"]').count()===1&&await p.locator('.cat-block--more [data-card]').count()===8);
// Back from deep in the list returns to the same place.
await p.goto(base+'/templates');await p.waitForTimeout(400);
await p.locator('[data-card="welcome-home"]').scrollIntoViewIfNeeded();await p.waitForTimeout(300);
// Record the position at the moment of the click (Playwright may nudge the page to clear the sticky bar first).
await p.evaluate(()=>document.addEventListener('click',()=>{window.__clickY=scrollY;},{capture:true,once:true}));
await p.locator('[data-card="welcome-home"] .card__link').click();const y0=await p.evaluate(()=>window.__clickY);await p.waitForTimeout(700);
ok('deep card opens its detail page',new URL(p.url()).pathname==='/templates/welcome-home');
ok('concept detail is honest',await p.locator('main').innerText().then(t=>t.includes('Design concept')&&t.includes('not built yet')&&!t.includes('Ready to personalise')));
// Concepts carry their own titles (1fad9be): the page title names the design once, then its occasion once.
ok('concept detail title names the design and its occasion once',await p.title().then(t=>t.startsWith('Back Where You Belong — Welcome-home celebration')&&t.split('Welcome-home').length===2),await p.title());
await p.locator('[data-back]').click();await p.waitForTimeout(900);const y1=await p.evaluate(()=>scrollY);
ok('Back restores the browsing position',new URL(p.url()).pathname==='/templates'&&Math.abs(y1-y0)<40,{y0,y1});
// Saved designs.
await p.goto(base+'/templates/proposal');await p.waitForTimeout(400);await p.locator('.detail__heart').click();await p.waitForTimeout(300);
await p.goto(base+'/favourites');await p.waitForTimeout(400);ok('saved concept appears in Saved designs',await p.locator('[data-card="proposal"]').count()===1);
// Enquiry routing: concepts use "design" wording; custom requests skip the quick form.
await p.goto(base+'/templates/proposal');await p.waitForTimeout(300);await p.locator('.detail__cta [data-enquire]').click();await p.waitForTimeout(300);
ok('concept enquiry is titled honestly',await p.locator('#enquiry-title').innerText().then(t=>t==='Ask about the One Small Question concept'));await p.keyboard.press('Escape');
await p.goto(base+'/custom');await p.waitForTimeout(300);await p.locator('[data-enquire]').first().click();await p.waitForTimeout(300);
// 30 Nov 2026: the owner renamed the detailed option "Detailed brief".
ok('custom request offers only the detailed form',await p.locator('dialog[open]').innerText().then(t=>t.includes('Detailed brief')&&!t.includes('Quick enquiry')));await p.keyboard.press('Escape');
await c.close();
const reduced=await b.newContext({viewport:{width:384,height:832},reducedMotion:'reduce'});const rp=await reduced.newPage();const rmMedia=[];rp.on('request',r=>{if(/\.(mp4|webm)(\?|$)/.test(r.url()))rmMedia.push(r.url());});await rp.goto(base+'/?preview=desktop');await rp.waitForTimeout(1500);
ok('reduced motion shows settled hero',await rp.locator('[data-hx7]').evaluate(el=>el.classList.contains('is-open')));
// The <source> tags stay in the markup with preload="none"; what matters is that no video is downloaded.
ok('reduced motion does not download hero videos',rmMedia.length===0,rmMedia);
await reduced.close();
const pc=await b.newContext({viewport:{width:1280,height:720}});const pp=await pc.newPage();await pp.goto(base);await pp.waitForTimeout(5500);
ok('desktop defaults to portrait preview',await pp.locator('iframe').count()>0);await pp.screenshot({path:`${out}/1280x720-mobile-preview.png`});await pc.close();
ok('no page errors',errors.length===0,errors);ok('no failing asset requests',failed.length===0,failed);
writeFileSync(`${out}/results.json`,JSON.stringify({results,errors,failed,method:'Headless desktop Chromium; emulated viewports; no physical-device tests'},null,2));
await b.close();if(results.some(r=>!r.pass))process.exitCode=1;
