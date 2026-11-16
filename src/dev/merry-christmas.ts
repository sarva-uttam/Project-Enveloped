// Merry Christmas template review route (merry-christmas.html; built only by `npm run build:review`).
// The guest page as guests would see it, plus a development panel beside the portrait:
//   ?view=<beat>[&t=<s>]  open paused at a beat            ?speed=0.5   slow motion
//   ?panel=0              no panel (clean captures)         ?reduced=1   reduced motion
//   ?content=long         long-content reading check        ?stops=1     the set viewer (checkpoint 1)
// Orbit inspection is separate from the experience and pauses the journey.
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import * as THREE from 'three';
import { MerryPage } from '../templates/merry-christmas/page';
import { BEAT_ORDER, MERRY_BEATS, type Beat } from '../templates/merry-christmas/timeline';

const q = new URLSearchParams(location.search);
if (q.get('stops') === '1') { void import('./merry-stops'); }
else {
  const page = new MerryPage(document.getElementById('app')!, { dev: true });
  const w = window as unknown as { __page: MerryPage; __THREE: typeof THREE };
  w.__page = page; w.__THREE = THREE;
  page.timeScale = Number(q.get('speed') ?? 1) || 1;

  /** Seek to a beat (seconds into it) and pause there. */
  const goto = (beat: Beat, t = 0): void => {
    const exp = page.exp; if (!exp) return;
    if (beat !== 'intro' && exp.timeline.beat === 'intro') page.start();
    exp.seek(beat, t);
    page.pause.set('inspect', true);
    page.frame();
  };
  (w as unknown as { __goto: typeof goto }).__goto = goto;
  const wait = setInterval(() => {
    if (!page.exp) return;
    clearInterval(wait);
    const v = q.get('view') as Beat | null;
    if (v && BEAT_ORDER.includes(v)) goto(v, q.get('t') !== null ? Number(q.get('t')) : MERRY_BEATS[v] * 0.5);
  }, 100);

  if (q.get('panel') !== '0') {
    const p = document.createElement('div'); p.className = 'mcReview';
    const h = (t: string): void => { const d = document.createElement('div'); d.className = 't'; d.textContent = t; p.append(d); };
    const btn = (label: string, fn: () => void): void => { const b = document.createElement('button'); b.textContent = label; b.addEventListener('click', fn); p.append(b); };
    h('Beats (paused at the middle)');
    for (const b of BEAT_ORDER) btn(b, () => goto(b, MERRY_BEATS[b] * 0.5));
    h('Playback');
    btn('resume', () => { page.pause.set('inspect', false); page.pause.set('user', false); });
    for (const s of [1, 0.5, 0.25]) btn(`${s}x`, () => { page.timeScale = s; });
    let orbit: OrbitControls | null = null;
    btn('orbit', () => {
      const exp = page.exp; if (!exp) return;
      if (orbit) { orbit.dispose(); orbit = null; exp.inspect = false; page.pause.set('inspect', false); return; }
      exp.inspect = true; page.pause.set('inspect', true);
      orbit = new OrbitControls(exp.camera, page.canvas); orbit.target.copy(exp.lastCam.look); orbit.update();
      orbit.addEventListener('change', () => page.frame());
    });
    const out = document.createElement('pre'); p.append(out);
    (page.frameMode === 'portrait' ? document.body : document.getElementById('app')!).append(p);
    setInterval(() => {
      const exp = page.exp; if (!exp) { out.textContent = 'loading…'; return; }
      const f = [...page.frameTimes].sort((a, b) => a - b), p50 = f[Math.floor(f.length / 2)] ?? 0;
      const s = exp.stats(), c = exp.timeline.counts;
      out.textContent = `${s.beat} t=${s.t}\nrender ${s.renderW}x${s.renderH} x${s.scale}\ncalls ${s.calls} tris ${s.triangles}\ngeo ${s.geometries} tex ${s.textures} prog ${s.programs}\nframe p50 ${p50.toFixed(1)} ms (software timings are comparative only)\ntaps ${c.taps} ignored ${c.ignoredTaps} pickups ${c.pickups} reveals ${c.reveals}\naudio ${page.audio?.state ?? '-'}${page.audio?.muted ? ' muted' : ''} pause [${page.pause.list()}]`;
    }, 400);
  }
}
