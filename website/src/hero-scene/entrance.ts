// The scroll-triggered hero entrance (prototype v5).
//
//   initial: headline + sentence, Browse templates high (just under the sentence), no envelope.
//   first scroll: a small envelope appears far away on the right and approaches through depth on a curve
//   (growing, perspective easing out, gentle banking), strikes Browse templates — a short local burst of warm
//   sparks — knocking it down to its final place (compression, one bounce; the custom link follows), then banks
//   into its permanent place on the left. The flap opens and a neutral letter rises two-thirds out with a silent
//   pixel film on its paper; the lower part stays hidden inside the envelope. Wording sits on the right.
//
// Rules: the button moves only by transform (nothing else moves), decorative layers never take input, the page is
// never scrolled or locked, the entrance plays once per visit. Pressing the button navigates at once and cancels
// the choreography; keyboard focus settles it; leaving the opening mid-way settles it.
import { prefersReducedMotion } from '../lib/dom';
import { createRenderer } from './scene';
import { stateAt, type SceneState } from './timeline';
import { mountFilm } from './pixel-film';

const PLAYED_KEY = 'enveloped.heroEntrance';
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const out = (x: number) => 1 - Math.pow(1 - x, 3);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const bez = (p: number, a: number, b: number, c: number) => (1 - p) * (1 - p) * a + 2 * (1 - p) * p * b + p * p * c;

// Timeline (seconds after the trigger).
const T = { hit: 1.15, stop: 0.07, slot: 2.05, openA: 2.15, openB: 2.85, riseA: 2.7, riseB: 3.55, done: 3.65 };
const PEEK = -0.33; // letter two-thirds out (letter height 0.5 envelope widths)

/** A still envelope pose: closed unless told otherwise, letter inside, nothing moving. */
function pose(flap: number, letterY: number): SceneState {
  return { ...stateAt(0), visible: true, envX: 0, envY: 0, envRotZ: 0, envRotX: 0, envRotY: 0, envScale: 1, envSquash: 1, flap, letterY, letterOpacity: 1, world: 0, glitch: 0, glitchStep: 0, bendL: 0, bendR: 0, letterRot: 0, letterX: 0, letterScaleY: 1, floatY: 0, floatRot: 0, shadow: 1, sealScale: 1 };
}

export interface EntranceController { state(): 'waiting' | 'playing' | 'settled'; time(): number; filmPlaying(): boolean; seek(t: number): void; start(): void; finish(): void; destroy(): void }

export function mountEntrance(hero: HTMLElement): EntranceController {
  const layer = hero.querySelector<HTMLElement>('[data-hx-layer]')!;
  const flyStage = layer.querySelector<HTMLElement>('.hs-stage')!;
  const cast = layer.querySelector<HTMLElement>('[data-hx-cast]')!;
  const sparks = layer.querySelector<HTMLElement>('[data-hx-sparks]')!;
  const slotStage = hero.querySelector<HTMLElement>('[data-hx-slot] .hs-stage')!;
  const words = hero.querySelector<HTMLElement>('[data-hx-words]')!;
  const actions = hero.querySelector<HTMLElement>('[data-hx-actions]')!;
  const button = actions.querySelector<HTMLElement>('.btn')!;
  const link = actions.querySelector<HTMLElement>('.hero__alt')!;
  const row = hero.querySelector<HTMLElement>('[data-hx-row]')!;
  const fly = createRenderer(flyStage);
  const slot = createRenderer(slotStage);
  const film = mountFilm(slotStage.querySelector('canvas')!);

  let mode: 'waiting' | 'playing' | 'settled' = 'waiting';
  let t = 0, raf = 0, last = 0, frozen = false, sparked = false;
  let geo = measure();

  function measure() {
    const L = layer.getBoundingClientRect(), R = row.getBoundingClientRect(), B = button.getBoundingClientRect();
    const S = slotStage.getBoundingClientRect(), text = hero.querySelector('.hero__text')!.getBoundingClientRect();
    const tr = getComputedStyle(actions).transform;
    const cur = tr === 'none' ? 0 : new DOMMatrixReadOnly(tr).m42;
    const drop = R.height + 12;
    const wf = S.width * 0.74;                 // settled envelope width (the slot scene's own layout)
    const ws = wf / 0.8;                       // reference size for the flight (impact at 0.8 → settles at wf)
    const bTop = B.top - cur - drop - L.top;   // button top in its raised position (layer coordinates)
    const hitScale = 0.8;
    return {
      drop, ws, wf,
      start: { x: L.width * 0.86, y: text.top - L.top + text.height * 0.18 },
      ctrl: { x: L.width * 0.98, y: text.top - L.top + text.height * 0.75 },
      hit: { x: B.left - L.left + B.width * 0.64, y: bTop - ws * 0.64 * hitScale * 0.5 + 2 },
      slot: { x: S.left - L.left + S.width / 2, y: S.bottom - L.top - wf * (0.17 + 0.32) },
      hitScale,
    };
  }

  const place = (x: number, y: number, scale: number, rz = 0, rx = 0, ry = 0, squash = 1) =>
    `translate3d(${(x - geo.ws / 2).toFixed(1)}px, ${(y - geo.ws * 0.32).toFixed(1)}px, 0) rotateZ(${rz.toFixed(2)}deg) rotateX(${(9 + rx).toFixed(2)}deg) rotateY(${(-13 + ry).toFixed(2)}deg) scale(${scale.toFixed(4)}) scaleY(${squash.toFixed(4)})`;

  function setActions(k: number, press: number) {
    actions.style.transform = `translateY(${(-geo.drop * (1 - k)).toFixed(1)}px)`;
    button.style.transform = press ? `translateY(${(4 * press).toFixed(1)}px) scale(${(1 + 0.03 * press).toFixed(3)}, ${(1 - 0.16 * press).toFixed(3)}) rotate(${(-3 * press).toFixed(2)}deg)` : '';
  }
  const dropK = (tt: number) => {
    const u = seg(tt, T.hit + T.stop, T.hit + T.stop + 0.58);
    return u < 0.7 ? Math.pow(u / 0.7, 2) : 1 - Math.sin(((u - 0.7) / 0.3) * Math.PI) * 0.07;
  };
  const pressK = (tt: number) => (tt < T.hit ? 0 : tt < T.hit + T.stop ? 1 : 1 - seg(tt, T.hit + T.stop, T.hit + T.stop + 0.22));

  /** A short, local burst of warm sparks at the contact point (Web Animations; no lingering particles). */
  function burst(x: number, y: number) {
    if (sparked || prefersReducedMotion()) return;
    sparked = true;
    sparks.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    const colours = ['#ffd27a', '#f6a23c', '#f08a24', '#ffe6a8', '#e9692c'];
    sparks.querySelectorAll<HTMLElement>('i').forEach((el, i, all) => {
      const a = Math.PI * (1.05 + (i / (all.length - 1)) * 0.9) + (Math.sin(i * 7.1) * 0.12); // fan upwards
      const d = geo.ws * (0.16 + ((i * 37) % 10) / 10 * 0.14);
      const dx = Math.cos(a) * d, dy = Math.sin(a) * d;
      el.style.background = colours[i % colours.length];
      el.animate([
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: `translate(${(dx * 0.7).toFixed(1)}px, ${(dy * 0.7).toFixed(1)}px) scale(.9)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${dx.toFixed(1)}px, ${(dy + geo.ws * 0.07).toFixed(1)}px) scale(.3)`, opacity: 0 },
      ], { duration: 380 + (i % 4) * 40, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'none' });
    });
  }

  function renderFlight(tt: number) {
    const g = geo, ws = g.ws;
    let x: number, y: number, sc: number, rz: number, rx: number, ry: number, sq = 1;
    if (tt < T.hit) {
      // Far away on the right, approaching on a curve: grows, turns towards the viewer, banks, fades in.
      const u = seg(tt, 0, T.hit), p = Math.pow(u, 1.55);
      x = bez(p, g.start.x, g.ctrl.x, g.hit.x); y = bez(p, g.start.y, g.ctrl.y, g.hit.y);
      sc = lerp(0.16, g.hitScale, Math.pow(u, 1.8));
      ry = lerp(-58, -4, out(u)); rx = lerp(26, 2, u) + 6 * Math.sin(Math.PI * u);
      rz = 18 * Math.sin(Math.PI * u * 1.1) - 6 * u + 8 * seg(tt, T.hit - 0.25, T.hit); // banks, then aims down
      flyStage.style.opacity = seg(tt, 0, 0.22).toFixed(3);
      flyStage.style.filter = u < 0.35 ? `blur(${((1 - u / 0.35) * 1.2).toFixed(2)}px)` : '';
    } else {
      // Impact hold, then a gentle bank into the permanent place on the left.
      const after = T.hit + T.stop, u = seg(tt, after, T.slot), e = inOut(u);
      sq = tt < after ? 0.82 : 1 - 0.18 * (1 - seg(tt, after, after + 0.14));
      x = lerp(g.hit.x, g.slot.x, e); y = lerp(g.hit.y + (tt < after ? ws * 0.03 : 0), g.slot.y, e) - ws * 0.35 * Math.sin(Math.PI * u);
      sc = lerp(g.hitScale, g.wf / ws, e);
      rz = lerp(8, 0, e) - 12 * Math.sin(Math.PI * u); rx = 2 * (1 - e); ry = lerp(-4, 0, e);
      flyStage.style.opacity = '1'; flyStage.style.filter = '';
      if (tt >= T.hit) burst(g.hit.x - ws * 0.05, g.hit.y + ws * 0.64 * g.hitScale * 0.5);
    }
    flyStage.style.setProperty('--w', `${ws}px`); layer.style.setProperty('--cw', `${ws}px`);
    fly.render(pose(0, 0), ws, place(x, y, sc, rz, rx, ry, sq));
    const ground = seg(tt, T.hit, T.slot);
    cast.style.transform = `translate3d(${(x - ws * 0.45 * sc + ws * 0.14 * (1 - ground)).toFixed(1)}px, ${(y + ws * 0.3 * sc + ws * 0.2 * (1 - ground) * sc).toFixed(1)}px, 0) scale(${sc.toFixed(3)}, ${(sc * lerp(1.5, 0.6, ground)).toFixed(3)})`;
    cast.style.opacity = (tt < T.hit ? 0.55 * seg(tt, 0.2, 0.6) : 0.7).toFixed(3);
  }

  function renderSlot(tt: number) {
    const flap = 180 * inOut(seg(tt, T.openA, T.openB));
    const ly = PEEK * out(seg(tt, T.riseA, T.riseB));
    slot.render(pose(flap, ly), geo.wf);
    slot.letter.style.setProperty('--film', seg(tt, T.riseA + 0.1, T.riseB).toFixed(3));
  }

  function render(tt: number) {
    if (tt < T.slot) {
      layer.hidden = false; hero.classList.add('is-flying');
      renderFlight(tt);
    } else {
      layer.hidden = true; hero.classList.remove('is-flying');
      renderSlot(tt);
      if (tt >= T.riseA) syncFilm();
    }
    if (!frozen) setActions(tt < T.hit ? 0 : dropK(tt), pressK(tt));
    link.style.transform = tt < T.hit + 0.08 ? '' : `translateY(${(-geo.drop * (dropK(tt - 0.08) - dropK(tt))).toFixed(1)}px)`;
    const w = seg(tt, T.slot + 0.2, T.done);
    words.style.opacity = w.toFixed(3); words.style.transform = `translateX(${(12 * (1 - w)).toFixed(1)}px)`;
  }

  function showSettled() {
    mode = 'settled'; cancelAnimationFrame(raf);
    hero.classList.remove('is-raised', 'is-playing', 'is-flying'); hero.classList.add('is-settled');
    actions.style.transform = ''; button.style.transform = ''; link.style.transform = '';
    words.style.opacity = ''; words.style.transform = '';
    layer.hidden = true;
    renderSlot(T.done + 1);
    syncFilm();
  }

  let inView = true;
  const syncFilm = () => ((mode === 'settled' || t >= T.riseA) && inView && document.visibilityState === 'visible' && !prefersReducedMotion() ? film.play() : film.pause());

  const frame = (now: number) => {
    if (mode !== 'playing') return;
    t += Math.min(0.1, (now - last) / 1000); last = now;
    if (t >= T.done) { showSettled(); return; }
    render(t);
    raf = requestAnimationFrame(frame);
  };

  function start() {
    if (mode !== 'waiting') return;
    try { sessionStorage.setItem(PLAYED_KEY, '1'); } catch { /* storage off: may play again next visit */ }
    mode = 'playing'; hero.classList.add('is-playing');
    geo = measure(); t = 0; last = performance.now(); render(0);
    raf = requestAnimationFrame(frame);
  }
  function finish() { if (mode !== 'settled') showSettled(); }

  let played = false;
  try { played = sessionStorage.getItem(PLAYED_KEY) === '1'; } catch { /* ignore */ }
  const offs: Array<() => void> = [];
  if (played || prefersReducedMotion()) {
    showSettled();
  } else {
    hero.classList.add('is-raised');
    geo = measure();
    setActions(0, 0);
    const onScroll = () => { if (window.scrollY > 2) start(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    offs.push(() => window.removeEventListener('scroll', onScroll));
    // Pressing the button: freeze it where it is (the click lands and navigates), settle everything else.
    const press = () => {
      if (mode === 'settled') return;
      frozen = true; const keep = actions.style.transform; showSettled(); actions.style.transform = keep;
      setTimeout(() => { actions.style.transition = 'transform .35s ease'; actions.style.transform = ''; setTimeout(() => { actions.style.transition = ''; }, 400); }, 450);
    };
    actions.addEventListener('pointerdown', press);
    const focus = () => { if (mode !== 'settled') finish(); };
    actions.addEventListener('focusin', focus);
    offs.push(() => { actions.removeEventListener('pointerdown', press); actions.removeEventListener('focusin', focus); });
  }
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (!e.isIntersecting && mode === 'playing') finish(); syncFilm(); }, { threshold: 0 }) : null;
  io?.observe(hero);
  document.addEventListener('visibilitychange', syncFilm);
  const onResize = () => { geo = measure(); if (mode === 'settled') renderSlot(T.done + 1); else if (mode === 'waiting') setActions(0, 0); };
  window.addEventListener('resize', onResize);
  hero.classList.add('is-live');

  return {
    state: () => mode, time: () => t, filmPlaying: () => film.playing(),
    seek(v) { if (mode === 'settled') return; cancelAnimationFrame(raf); hero.classList.add('is-playing'); geo = measure(); t = v; if (t >= T.done) showSettled(); else { mode = 'waiting'; render(t); } },
    start, finish,
    destroy() { cancelAnimationFrame(raf); film.pause(); io?.disconnect(); document.removeEventListener('visibilitychange', syncFilm); window.removeEventListener('resize', onResize); offs.forEach((f) => f()); },
  };
}
