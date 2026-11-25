// The scroll-triggered hero entrance (prototype v3).
//
//   initial: headline + sentence, Browse templates high (just under the sentence), no envelope.
//   first scroll: a small envelope flies in from beyond the right edge on a curve, in front of the text,
//   knocks the button down to its final place (one bounce, the custom link follows), moves into the display row,
//   plays the letter story, then shrinks into the settled display: envelope on the left with the letter peeking
//   out and a silent pixel film on its paper, short wording on the right, Browse templates beneath.
//
// Rules: the button is moved only with transforms (no layout change, nothing below moves), the envelope never takes
// pointer events, the page is never scrolled or locked, and the whole performance runs once per visit. Pressing or
// focusing the button cancels the choreography at once; leaving the opening mid-way settles it.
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
const bump = (t: number, a: number, b: number) => Math.sin(Math.PI * seg(t, a, b));

// Timeline (seconds after the trigger).
const T = { hit: 0.9, stop: 0.07, toRow: 1.95, storyAt: 2.15, storyFrom: 2.7, storyTo: 13.7, toSlotA: 13.25, toSlotB: 14.15, done: 14.6 };

/** The settled state: flap open, letter peeking two-thirds out, film on the paper, everything still. */
function settledState(): SceneState {
  const s = stateAt(T.storyTo + 0.01);
  return { ...s, flap: 180, letterY: -0.33, letterOpacity: 1, world: 0, glitch: 0, bendL: 0, bendR: 0, letterRot: 0, letterX: 0, floatY: 0, floatRot: 0, shadow: 1 };
}

export interface EntranceController { state(): 'waiting' | 'playing' | 'settled'; time(): number; filmPlaying(): boolean; seek(t: number): void; start(): void; finish(): void; destroy(): void }

export function mountEntrance(hero: HTMLElement): EntranceController {
  const layer = hero.querySelector<HTMLElement>('[data-hx-layer]')!;
  const flyStage = layer.querySelector<HTMLElement>('.hs-stage')!;
  const cast = layer.querySelector<HTMLElement>('[data-hx-cast]')!;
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
  let t = 0, raf = 0, last = 0, frozen = false;
  let geo = measure();

  function measure() {
    const L = layer.getBoundingClientRect(), R = row.getBoundingClientRect(), A = actions.getBoundingClientRect(), B = button.getBoundingClientRect();
    const S = slotStage.getBoundingClientRect(), text = hero.querySelector('.hero__text')!.getBoundingClientRect();
    const cur = new DOMMatrixReadOnly(getComputedStyle(actions).transform === 'none' ? undefined : getComputedStyle(actions).transform).m42;
    const drop = R.height + 12;                    // how far the actions travel down
    const ws = Math.min(L.width * 0.4, 210);        // story envelope width
    const wf = S.width * 0.74;                      // settled envelope width (matches the slot scene's own layout)
    const bTop = B.top - cur - drop - L.top;        // button top in its raised position (layer coordinates)
    return {
      L, drop, ws, wf,
      start: { x: L.width + ws * 0.9, y: text.top - L.top + text.height * 0.35 },
      ctrl: { x: L.width * 0.62, y: text.top - L.top - ws * 0.25 },
      hit: { x: B.left - L.left + B.width * 0.62, y: bTop - ws * 0.64 * 0.72 * 0.5 + 2 },
      story: { x: R.left - L.left + R.width / 2, y: R.bottom - L.top - ws * (0.17 + 0.32) + 4 },
      slot: { x: S.left - L.left + S.width / 2, y: S.bottom - L.top - wf * (0.17 + 0.32) },
      A,
    };
  }

  const place = (x: number, y: number, scale: number, rz = 0, rx = 0, ry = 0, squash = 1) =>
    `translate3d(${(x - geo.ws / 2).toFixed(1)}px, ${(y - geo.ws * 0.32).toFixed(1)}px, 0) rotateZ(${rz.toFixed(2)}deg) rotateX(${(9 + rx).toFixed(2)}deg) rotateY(${(-13 + ry).toFixed(2)}deg) scale(${scale.toFixed(4)}) scaleY(${squash.toFixed(4)})`;

  function setActions(k: number, press: number) {
    // k: 0 raised … 1 final. Link follows a little later via its own k.
    const y = -geo.drop * (1 - k);
    button.style.transform = press ? `translateY(${(4 * press).toFixed(1)}px) scale(${(1 + 0.03 * press).toFixed(3)}, ${(1 - 0.16 * press).toFixed(3)}) rotate(${(-3 * press).toFixed(2)}deg)` : '';
    actions.style.transform = `translateY(${y.toFixed(1)}px)`;
  }
  // Button drop: starts on contact, accelerates down, one restrained bounce.
  const dropK = (tt: number) => {
    // Pressed down by the hit, the button falls with gravity-like acceleration and one restrained bounce.
    const u = seg(tt, T.hit + T.stop, T.hit + T.stop + 0.58);
    return u < 0.7 ? Math.pow(u / 0.7, 2) : 1 - Math.sin(((u - 0.7) / 0.3) * Math.PI) * 0.07;
  };
  const pressK = (tt: number) => (tt < T.hit ? 0 : tt < T.hit + T.stop ? 1 : 1 - seg(tt, T.hit + T.stop, T.hit + T.stop + 0.22));

  function render(tt: number) {
    const g = geo, ws = g.ws;
    let s: SceneState, x: number, y: number, sc: number, rz = 0, rx = 0, ry = 0, sq = 1;
    if (tt < T.hit) {
      // Flight: curve in from the right, banking towards the viewer, accelerating into the button.
      // Accelerates into the button; in the last third the nose dips down towards it (aiming).
      const u = seg(tt, 0, T.hit), p = Math.pow(u, 1.7);
      x = bez(p, g.start.x, g.ctrl.x, g.hit.x); y = bez(p, g.start.y, g.ctrl.y, g.hit.y);
      sc = 0.72; rz = lerp(-22, 9, out(u)) + 5 * Math.sin(u * Math.PI * 2) * (1 - u); rx = 14 * Math.sin(Math.PI * u); ry = lerp(-30, -4, u);
      s = { ...stateAt(0.0), visible: true, flap: 0, letterY: 0 };
    } else if (tt < T.toRow) {
      // Contact squash, then a lively hop up into the display row while growing to story size.
      // Impact: a brief hold with both objects squashed, then the envelope recoils up and back with a spin and
      // hops into the display row (follow-through), while the button falls.
      const after = T.hit + T.stop, u = seg(tt, after, T.toRow), e = out(u);
      sq = tt < after ? 0.8 : 1 - 0.2 * (1 - seg(tt, after, after + 0.14)) + 0.05 * bump(tt, after + 0.1, after + 0.3);
      x = lerp(g.hit.x, g.story.x, e) + ws * 0.12 * Math.sin(Math.PI * seg(tt, after, after + 0.4));
      y = lerp(g.hit.y + (tt < after ? ws * 0.04 : 0), g.story.y, e) - ws * 0.62 * Math.sin(Math.PI * u);
      sc = lerp(0.72, 1, e); rz = lerp(9, 0, e) - 16 * Math.sin(Math.PI * seg(tt, after, after + 0.7)); rx = 0; ry = lerp(-4, 0, e);
      s = { ...stateAt(0.0), visible: true, flap: 0, letterY: 0 };
    } else if (tt < T.toSlotA) {
      x = g.story.x; y = g.story.y; sc = 1;
      const vt = T.storyFrom + Math.max(0, tt - T.storyAt);
      s = stateAt(Math.min(vt, T.storyTo));
    } else {
      // Into the settled display: shrink and move to the left slot, letter peeks out.
      const e = inOut(seg(tt, T.toSlotA, T.toSlotB));
      x = lerp(g.story.x, g.slot.x, e); y = lerp(g.story.y, g.slot.y, e); sc = lerp(1, g.wf / ws, e);
      const base = stateAt(T.storyTo);
      s = { ...base, flap: 180, letterY: -0.33 * out(seg(tt, T.toSlotA + 0.3, T.toSlotB + 0.3)), world: 0, letterOpacity: 1, floatY: 0, floatRot: 0 };
    }
    flyStage.style.setProperty('--w', `${ws}px`); layer.style.setProperty('--cw', `${ws}px`);
    fly.render(s, ws, place(x, y, sc, rz, rx, ry, sq));
    fly.letter.style.setProperty('--film', '0');
    // Cast shadow: falls on the text during the flight, becomes a floor shadow in the row.
    const onFloor = seg(tt, T.hit, T.toRow);
    cast.style.transform = `translate3d(${(x - ws * 0.45 * sc + ws * 0.12 * (1 - onFloor)).toFixed(1)}px, ${(y + ws * 0.28 * sc + ws * 0.18 * (1 - onFloor)).toFixed(1)}px, 0) scale(${sc.toFixed(3)}, ${(sc * lerp(1.6, 0.6, onFloor)).toFixed(3)})`;
    cast.style.opacity = String(tt < T.toSlotA ? lerp(0.5, 0.8, onFloor) : 0.8 * (1 - seg(tt, T.toSlotA, T.toSlotB)));
    if (!frozen) setActions(tt < T.hit ? 0 : dropK(tt), pressK(tt));
    link.style.transform = tt < T.hit + 0.08 ? '' : `translateY(${(-geo.drop * (dropK(tt - 0.08) - dropK(tt))).toFixed(1)}px)`;
    const w = seg(tt, T.toSlotB - 0.25, T.done);
    words.style.opacity = w.toFixed(3); words.style.transform = `translateX(${(12 * (1 - w)).toFixed(1)}px)`;
  }

  function showSettled() {
    mode = 'settled'; cancelAnimationFrame(raf);
    hero.classList.remove('is-raised', 'is-playing'); hero.classList.add('is-settled');
    actions.style.transform = ''; button.style.transform = ''; link.style.transform = '';
    words.style.opacity = ''; words.style.transform = '';
    layer.hidden = true;
    slot.render(settledState(), geo.wf);
    slot.letter.style.setProperty('--film', '1');
    syncFilm();
  }

  let filmVisible = true;
  const syncFilm = () => (mode === 'settled' && filmVisible && document.visibilityState === 'visible' && !prefersReducedMotion() ? film.play() : film.pause());

  const frame = (now: number) => {
    if (mode !== 'playing') return;
    t += Math.min(0.1, (now - last) / 1000); last = now;
    if (t >= T.done) { showSettled(); return; }
    render(t);
    raf = requestAnimationFrame(frame);
  };

  function start() {
    if (mode !== 'waiting') return;
    try { sessionStorage.setItem(PLAYED_KEY, '1'); } catch { /* storage off: the entrance may play again next visit */ }
    mode = 'playing'; hero.classList.add('is-playing'); layer.hidden = false;
    geo = measure(); t = 0; last = performance.now(); render(0);
    raf = requestAnimationFrame(frame);
  }
  function finish() { if (mode !== 'settled') showSettled(); }

  // Initial state.
  let played = false;
  try { played = sessionStorage.getItem(PLAYED_KEY) === '1'; } catch { /* ignore */ }
  const offs: Array<() => void> = [];
  if (played || prefersReducedMotion()) {
    showSettled();
  } else {
    hero.classList.add('is-raised');           // button high, row empty — set only when the entrance will run
    geo = measure();
    setActions(0, 0);
    const onScroll = () => { if (window.scrollY > 2) start(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    offs.push(() => window.removeEventListener('scroll', onScroll));
    // Pressing or focusing the button never makes anyone chase it: freeze on press, settle on keyboard focus.
    const press = () => { if (mode === 'playing' || mode === 'waiting') { frozen = true; const keep = actions.style.transform; showSettled(); actions.style.transform = keep; setTimeout(() => { actions.style.transition = 'transform .35s ease'; actions.style.transform = ''; setTimeout(() => { actions.style.transition = ''; }, 400); }, 450); } };
    actions.addEventListener('pointerdown', press);
    actions.addEventListener('focusin', () => { if (mode !== 'settled') finish(); });
    offs.push(() => actions.removeEventListener('pointerdown', press));
  }
  // Leaving the opening mid-performance settles it; the film pauses off screen and in hidden tabs.
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(([e]) => { filmVisible = e.isIntersecting; if (!e.isIntersecting && mode === 'playing') finish(); syncFilm(); }, { threshold: 0 }) : null;
  io?.observe(hero);
  document.addEventListener('visibilitychange', syncFilm);
  const onResize = () => { geo = measure(); if (mode === 'settled') slot.render(settledState(), geo.wf); else if (mode === 'waiting') setActions(0, 0); };
  window.addEventListener('resize', onResize);
  hero.classList.add('is-live');

  return {
    state: () => mode, time: () => t, filmPlaying: () => film.playing(),
    seek(v) { if (mode === 'settled') return; mode = 'playing'; cancelAnimationFrame(raf); hero.classList.add('is-playing'); layer.hidden = false; geo = measure(); t = v; if (t >= T.done) showSettled(); else { render(t); mode = 'waiting'; } },
    start, finish,
    destroy() { cancelAnimationFrame(raf); film.pause(); io?.disconnect(); document.removeEventListener('visibilitychange', syncFilm); window.removeEventListener('resize', onResize); offs.forEach((f) => f()); },
  };
}
