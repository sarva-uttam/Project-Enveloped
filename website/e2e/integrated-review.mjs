import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
const base=process.env.BASE??'http://127.0.0.1:5190';
const out='docs/evidence/integrated-local-review';mkdirSync(out,{recursive:true});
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
ok('quick enquiry honest missing state',await p.locator('dialog[open]').innerText().then(t=>t.includes('Quick enquiry')&&t.includes('Not connected yet')));
ok('no invented contact links',await p.locator('dialog[open] a[href*="forms.gle"],dialog[open] a[href*="wa.me"]').count()===0);
await p.screenshot({path:`${out}/384x832-enquiry.png`});await p.keyboard.press('Escape');
await p.goto(base+'/terms');ok('approved deposit and revision visible',await p.locator('main').innerText().then(t=>t.includes('40%')&&t.includes('60%')&&t.includes('one revision round')));
await p.goto(base+'/refunds');ok('policy remains visibly draft',await p.locator('.draft-note').innerText().then(t=>t.includes('Draft for review')));
await p.goto(base+'/templates?occasion=graduation');ok('unbuilt occasion has honest empty state',await p.locator('main').innerText().then(t=>/no .*graduation.*designs/i.test(t)&&/custom/i.test(t)));
await c.close();
const reduced=await b.newContext({viewport:{width:384,height:832},reducedMotion:'reduce'});const rp=await reduced.newPage();await rp.goto(base+'/?preview=desktop');await rp.waitForTimeout(500);
ok('reduced motion shows settled hero',await rp.locator('[data-hx7]').evaluate(el=>el.classList.contains('is-open')));
ok('reduced motion does not load hero videos',await rp.locator('[data-e7] video source').count()===0);
await reduced.close();
const pc=await b.newContext({viewport:{width:1280,height:720}});const pp=await pc.newPage();await pp.goto(base);await pp.waitForTimeout(5500);
ok('desktop defaults to portrait preview',await pp.locator('iframe').count()>0);await pp.screenshot({path:`${out}/1280x720-mobile-preview.png`});await pc.close();
ok('no page errors',errors.length===0,errors);ok('no failing asset requests',failed.length===0,failed);
writeFileSync(`${out}/results.json`,JSON.stringify({results,errors,failed,method:'Headless desktop Chromium; emulated viewports; no physical-device tests'},null,2));
await b.close();if(results.some(r=>!r.pass))process.exitCode=1;
