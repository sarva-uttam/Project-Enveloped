// Development-only review page: the isolated scene at a large size with play/pause, a scrubber, speed and a
// reduced-motion still, beside the phone placement (384 × 832) and a link to the desktop placement.
import '../styles/tokens.css';
import '../styles/base.css';
import '../hero-scene/scene.css';
import { sceneHtml, mountScene } from '../hero-scene/scene';
import { LOOP, PHASES, STILL_TIME } from '../hero-scene/timeline';

const app = document.getElementById('app')!;
app.innerHTML = `<style>
  body { margin: 0; padding: 24px; display: grid; gap: 24px; grid-template-columns: minmax(320px, 620px) auto; align-items: start; justify-content: center; }
  .rv h1 { font-size: 1.4rem; margin: 0 0 4px; } .rv p { margin: 0 0 12px; color: var(--ink-2); font-size: .95rem; }
  .rv__scene { border-radius: 16px; outline: 1px dashed var(--line-2); }
  .rv__bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 12px; font: 600 .9rem var(--sans); }
  .rv__bar button, .rv__bar select { min-height: 40px; padding: 0 14px; border-radius: 999px; border: 1px solid var(--line-2); background: var(--card); }
  .rv__bar input { flex: 1 1 100%; accent-color: #c8381a; }
  .rv__phase { color: var(--red); } .phone { width: 384px; height: 832px; border: 0; border-radius: 28px; box-shadow: 0 0 0 10px #241815, 0 30px 60px -20px #0006; background: #fff; }
  .rv__phases { columns: 2; font-size: .85rem; color: var(--ink-2); padding-left: 1.2em; list-style: decimal; }
</style>
<section class="rv">
  <h1>Hero prototype · The Runaway Invitation</h1>
  <p>Review build, development only. The scene is built from page layers (no video). The site still shows the current video hero.</p>
  <div class="rv__scene">${sceneHtml()}</div>
  <div class="rv__bar">
    <button type="button" data-play>Pause</button>
    <select data-speed><option value="1">Normal speed</option><option value="0.5">Half speed</option><option value="0.25">Quarter speed</option></select>
    <button type="button" data-still>Reduced-motion still</button>
    <span data-time>0.0 s</span> · <span class="rv__phase" data-phase></span>
    <input type="range" min="0" max="${LOOP}" step="0.01" value="0" data-scrub aria-label="Timeline">
  </div>
  <ol class="rv__phases">${PHASES.map(([t, n]) => `<li><a href="#" data-seek="${t}">${t.toFixed(1)} s — ${n}</a></li>`).join('')}</ol>
  <p><a href="/prototype/hero-mobile.html" target="_blank">Open the placement at full width (desktop layout)</a></p>
</section>
<iframe class="phone" src="/prototype/hero-mobile.html" title="Phone placement, 384 × 832"></iframe>`;

const c = mountScene(app.querySelector<HTMLElement>('[data-hero-scene]')!);
c.play();
const playBtn = app.querySelector<HTMLButtonElement>('[data-play]')!;
const scrub = app.querySelector<HTMLInputElement>('[data-scrub]')!;
const timeEl = app.querySelector<HTMLElement>('[data-time]')!;
const phaseEl = app.querySelector<HTMLElement>('[data-phase]')!;
playBtn.onclick = () => { if (c.playing()) c.pause(); else c.play(); playBtn.textContent = c.playing() ? 'Pause' : 'Play'; };
app.querySelector<HTMLSelectElement>('[data-speed]')!.onchange = (e) => c.setSpeed(Number((e.target as HTMLSelectElement).value));
app.querySelector<HTMLButtonElement>('[data-still]')!.onclick = () => { c.pause(); c.seek(STILL_TIME); playBtn.textContent = 'Play'; };
scrub.oninput = () => { c.pause(); c.seek(Number(scrub.value)); playBtn.textContent = 'Play'; };
app.querySelectorAll<HTMLAnchorElement>('[data-seek]').forEach((a) => a.onclick = (e) => { e.preventDefault(); c.pause(); c.seek(Number(a.dataset.seek)); playBtn.textContent = 'Play'; });
const tick = () => { const t = c.time(); timeEl.textContent = `${t.toFixed(1)} s`; phaseEl.textContent = [...PHASES].reverse().find(([s]) => t >= s)?.[1] ?? ''; if (document.activeElement !== scrub) scrub.value = String(t); requestAnimationFrame(tick); };
tick();
(window as unknown as { heroScene: unknown }).heroScene = c;

