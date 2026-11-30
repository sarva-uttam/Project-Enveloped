// Hero opening (prototype v7, revision 2): a compact page, an automatic entrance, an impact cascade, then a quiet
// repeating envelope cycle with a playlist of illustrative clips.
//
//   before:   compact page — large headline, Browse templates right below, then the custom link, the occasions and the
//             rest with normal spacing. No space is reserved for the envelope.
//   entrance: starts by itself one second after the page is shown (it does not wait for scrolling or for video). The
//             envelope arrives from beyond the left edge through depth (curve, turn, partial flip, small shimmy, roll
//             following the travel) and strikes the top edge of Browse templates: sparks at the contact point.
//   impact:   the final layout (envelope space + caption) is applied in that frame; Browse templates, the custom link
//             and each section below are drawn back at their old places and fall into their real places in a short,
//             staggered, brick-like cascade (cascade.ts). The header and headline never move. The envelope rebounds and
//             descends into the space the impact opened; its shadow forms; the caption appears.
//   cycle:    open → letter rises → clip plays (silent) → letter lowers → flap closes → closed pause, during which the
//             next playlist clip is switched in if it is ready (letter-playlist.ts) → repeat.
//
// Interaction wins: scrolling, a key press, focus moving into the page or a pointer press settles everything at once
// (the block under the finger stays put so its click lands; Browse templates navigates immediately). Decorative layers
// never take input. A visit that already saw the entrance, reduced motion, or Back shows the settled page directly.
// Without the script the page stays compact and usable (no envelope). Off screen or hidden, cycle, float and video pause.
import { prefersReducedMotion } from '../lib/dom';
import { createEnvelope } from './envelope';
import { createCascade, type CascadeBlock } from './cascade';
import { createLetterPlayer, LETTER_PLAYLIST } from './letter-playlist';

const PLAYED_KEY = 'enveloped.heroOpening';
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const out = (x: number) => 1 - Math.pow(1 - x, 3);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
type P = { x: number; y: number };
const cubic = (p: number, a: P, b: P, c: P, d: P): P => {
  const q = 1 - p;
  return { x: q * q * q * a.x + 3 * q * q * p * b.x + 3 * q * p * p * c.x + p * p * p * d.x, y: q * q * q * a.y + 3 * q * q * p * b.y + 3 * q * p * p * c.y + p * p * p * d.y };
};
const cubicD = (p: number, a: P, b: P, c: P, d: P): P => {
  const q = 1 - p;
  return { x: 3 * q * q * (b.x - a.x) + 6 * q * p * (c.x - b.x) + 3 * p * p * (d.x - c.x), y: 3 * q * q * (b.y - a.y) + 6 * q * p * (c.y - b.y) + 3 * p * p * (d.y - c.y) };
};

/** Resting pose: a slight three-quarter angle (degrees). Must match the CSS default in opening.css. */
const HOME = { rz: 11, rx: 10, ry: -22 };
/** Pose at the moment of contact (its lowest corner meets the button's top edge). */
const CONTACT = { rz: 17, rx: 4, ry: -10, s: 0.66 };
/** Entrance timeline, seconds after the automatic start. */
export const T = { hit: 1.6, home: 2.95, capA: 2.55, capB: 3.15 };
/** Delay before the entrance, after the page is shown. */
export const START_DELAY = 1000;
/** Settled levitation. */
const FLOAT = { period: 4.8, amp: 0.03 };
/** Repeating cycle phase lengths (the play phase lasts until the clip ends). */
const CYCLE = { open: 0.85, rise: 1.05, lower: 1.05, close: 0.8, hold: 1.8, failedPlay: 6, maxPlay: 14 };
type Phase = 'open' | 'rise' | 'play' | 'lower' | 'close' | 'hold';

export interface OpeningController {
  state(): 'waiting' | 'playing' | 'settled'; time(): number; phase(): Phase | 'still' | 'idle'; cycles(): number;
  videoPlaying(): boolean; floating(): boolean; clip(): string; requestedClips(): string[]; opened(): boolean;
  blocks(): HTMLElement[]; deltas(): number[]; seek(t: number): void; start(): void; finish(): void; destroy(): void;
}

/** `below`: the page sections after the hero, each falling as one block. */
export function mountOpening(hero: HTMLElement, opts: { below?: HTMLElement[] } = {}): OpeningController {
  const stage = hero.querySelector<HTMLElement>('[data-hx7-stage]')!;
  const env = createEnvelope(stage.querySelector<HTMLElement>('[data-e7]')!);
  const shadow = stage.querySelector<HTMLElement>('[data-hx7-shadow]')!;
  const sparks = stage.querySelector<HTMLElement>('[data-hx7-sparks]')!;
  const caption = hero.querySelector<HTMLElement>('[data-hx7-caption]')!;
  const actions = hero.querySelector<HTMLElement>('[data-hx7-actions]')!;
  const button = actions.querySelector<HTMLElement>('.btn')!;
  const link = actions.querySelector<HTMLElement>('.hero__alt')!;
  const landing = actions.querySelector<HTMLElement>('[data-hx7-landing]')!;
  const title = hero.querySelector<HTMLElement>('.hero__title')!;
  const player = createLetterPlayer(env.videos, LETTER_PLAYLIST);
  const reduced = prefersReducedMotion();
  const below = opts.below ?? [];
  // Blocks, in order: struck button (tips about its left end), link, then each section, alternating tilt.
  const blocks: CascadeBlock[] = [
    { el: button, delay: 0, tilt: 3.6, origin: '4% 50%' },
    { el: link, delay: 0.05, tilt: 1.6, origin: '0 50%' },
    ...below.map((el, i) => ({ el, delay: 0.09 + i * 0.05, tilt: (i % 2 ? 0.7 : -0.9) * (i < 2 ? 1 : 0.6), origin: i % 2 ? '0 0' : '100% 0' })),
  ];
  const cascade = createCascade(blocks);
  button.addEventListener('hx7:landed', () => pulseLanding());

  let disposed = false;
  let mode: 'waiting' | 'playing' | 'settled' = 'waiting';
  let t = 0, raf = 0, last = 0, sparked = false, opened = false, frozenEl: HTMLElement | null = null;
  let inView = true, startTimer = 0, ignoreScroll = false;
  let releaseHeld = () => {};
  let heldTimer = 0;

  // ---- geometry (offsets are relative to the envelope's resting place, which is the same in both layouts: the stage
  // starts right under the headline) ----
  const persp = () => env.el.offsetWidth * 4;
  const css = (x: number, y: number, s: number, rz: number, rx: number, ry: number) =>
    `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${s.toFixed(4)}) perspective(${persp().toFixed(0)}px) rotateZ(${rz.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;

  let geo = measure();
  function measure() {
    const w = env.el.offsetWidth;
    const prev = env.el.style.transform;
    env.el.style.transform = css(0, 0, 1, HOME.rz, HOME.rx, HOME.ry);
    const homeR = env.el.getBoundingClientRect();
    const home = { x: (homeR.left + homeR.right) / 2, y: (homeR.top + homeR.bottom) / 2 };
    env.el.style.transform = css(0, 0, CONTACT.s, CONTACT.rz, CONTACT.rx, CONTACT.ry);
    const low = env.corners().reduce((a, b) => (b.y > a.y ? b : a));
    env.el.style.transform = prev;
    const heroR = hero.getBoundingClientRect(), tR = title.getBoundingClientRect();
    // Contact on the button's top edge in the compact layout (offsets ignore any transform on it).
    const A = actions.getBoundingClientRect();
    const target = { x: A.left + button.offsetLeft + button.offsetWidth * 0.63, y: A.top + button.offsetTop };
    const contact = { x: target.x - low.x, y: target.y - low.y };
    const sStart = 0.24;
    const start = { x: heroR.left - home.x - w * 0.62 * sStart - 12, y: tR.top + tR.height * 0.42 - home.y };
    return {
      w, contact, start, spark: target, sStart,
      p1: { x: start.x + (contact.x - start.x) * 0.42, y: start.y - w * 0.12 },
      p2: { x: contact.x - w * 0.5, y: contact.y - w * 0.42 },
    };
  }

  function pulseLanding() {
    if (reduced) return;
    landing.animate([{ opacity: 0, transform: 'scaleX(.7)' }, { opacity: 1, transform: 'scaleX(1.06)', offset: 0.25 }, { opacity: 0, transform: 'scaleX(1)' }], { duration: 420, easing: 'ease-out' });
  }

  /** A short, local burst of warm sparks at the contact point. */
  function burst() {
    if (sparked || reduced) return;
    sparked = true;
    const S = stage.getBoundingClientRect();
    sparks.style.transform = `translate(${(geo.spark.x - S.left).toFixed(1)}px, ${(geo.spark.y - S.top).toFixed(1)}px)`;
    const colours = ['#ffd27a', '#f6a23c', '#ffb347', '#ffe6a8', '#f08a24', '#ffc861'];
    sparks.querySelectorAll<HTMLElement>('i').forEach((el, i, all) => {
      const a = Math.PI * (1.02 + (i / (all.length - 1)) * 0.96) + Math.sin(i * 7.1) * 0.12; // upwards and sideways
      const d = geo.w * (0.16 + (((i * 37) % 10) / 10) * 0.2);
      const dx = Math.cos(a) * d, dy = Math.sin(a) * d;
      el.style.background = colours[i % colours.length];
      el.animate([
        { transform: 'translate(0, 0) scale(1.1)', opacity: 1 },
        { transform: `translate(${(dx * 0.72).toFixed(1)}px, ${(dy * 0.72).toFixed(1)}px) scale(.85)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${dx.toFixed(1)}px, ${(dy + geo.w * 0.08).toFixed(1)}px) scale(.25)`, opacity: 0 },
      ], { duration: 380 + (i % 4) * 50, easing: 'cubic-bezier(.12,.75,.3,1)', fill: 'none' });
    });
  }

  // ---- shadow: forms as the envelope nears its resting height; responds to levitation ----
  function setShadow(height: number, visible: number) {
    const near = clamp01(1 - height / (geo.w * 0.9));        // 0 high above … 1 at rest
    const o = visible * Math.pow(near, 1.6);
    shadow.style.opacity = o.toFixed(3);
    shadow.style.transform = `translateX(-50%) scale(${lerp(0.62, 1, near).toFixed(3)}, ${lerp(0.5, 1, near).toFixed(3)})`;
    shadow.style.filter = `blur(${lerp(16, 5, near).toFixed(1)}px)`;
  }

  // ---- entrance ----
  function renderEntrance(tt: number) {
    const g = geo;
    let x: number, y: number, s: number, rz: number, rx: number, ry: number;
    if (tt < T.hit) {
      const u = seg(tt, 0, T.hit);
      const p = Math.pow(u, 1.35);                              // steady, quickening into a clear final move
      const pos = cubic(p, g.start, g.p1, g.p2, g.contact), v = cubicD(p, g.start, g.p1, g.p2, g.contact);
      const heading = (Math.atan2(v.y, v.x) * 180) / Math.PI;    // roll follows the direction of travel
      const toContact = inOut(seg(u, 0.72, 1));
      const shimmy = 4.5 * Math.sin(2 * Math.PI * 2.1 * u) * Math.sin(Math.PI * u) * (1 - toContact);
      x = pos.x; y = pos.y;
      s = lerp(g.sStart, CONTACT.s, Math.pow(u, 1.7));
      rz = lerp(heading * 0.42, CONTACT.rz, toContact) + shimmy;
      ry = lerp(68, CONTACT.ry, out(u));                         // controlled turn towards the viewer
      rx = lerp(-48, CONTACT.rx, inOut(u)) + 10 * Math.sin(Math.PI * u) * (1 - u); // partial flip
      env.el.style.opacity = seg(tt, 0, 0.22).toFixed(3);
      env.el.style.filter = u < 0.3 ? `blur(${((1 - u / 0.3) * 1.4).toFixed(2)}px)` : '';
      setShadow(Infinity, 0);
    } else {
      // One continuous move from the hit to the resting place: the curve leaves the contact point backwards and up (the
      // recoil, at the speed of the rebound), turns, and descends to the right, slowing as it lands — blended with the
      // button's fall, never pausing between stages.
      const u = seg(tt, T.hit, T.home), p = 1 - Math.pow(1 - u, 2.1);
      const C = g.contact, w = g.w;
      const pos = cubic(p, C, { x: C.x - w * 0.16, y: C.y - w * 0.34 }, { x: w * 0.34, y: -w * 0.62 }, { x: 0, y: 0 });
      env.el.style.opacity = '1'; env.el.style.filter = '';
      x = pos.x; y = pos.y;
      const e = inOut(u);
      s = lerp(CONTACT.s, 1, e);
      rz = lerp(CONTACT.rz, HOME.rz, e) - 10 * Math.sin(Math.PI * Math.min(1, u * 2.4)) * (1 - u);  // knocked counter-roll
      ry = lerp(CONTACT.ry, HOME.ry, e) + 16 * Math.sin(Math.PI * u);                               // the turn through the curve
      rx = lerp(CONTACT.rx, HOME.rx, e);
      setShadow(Math.hypot(x * 0.6, y), seg(tt, T.hit + 0.25, T.hit + 0.6));
    }
    env.el.style.transform = css(x, y, s, rz, rx, ry);
    env.set(0, 0);
  }

  // ---- the impact opens the final layout once; the cascade only animates from the old places to zero ----
  function openLayout(keepContext: boolean) {
    if (opened) return;
    opened = true;
    // Keep what the visitor is looking at in place when they had already scrolled (settling after an interruption).
    const anchor = keepContext && window.scrollY > 0 ? blocks.map((b) => b.el).find((el) => el.getBoundingClientRect().bottom > 0) : undefined;
    const anchorTop = anchor?.getBoundingClientRect().top ?? 0;
    const before = cascade.before();
    hero.classList.add('is-open');
    cascade.after(before);
    if (anchor) { const d = anchor.getBoundingClientRect().top - anchorTop; if (Math.abs(d) > 0.5) { ignoreScroll = true; window.scrollBy(0, d); requestAnimationFrame(() => { ignoreScroll = false; }); } }
  }

  function render(tt: number) {
    renderEntrance(Math.min(tt, T.home));
    if (tt >= T.hit) {                                   // contact frame: sparks, layout opens, the cascade starts
      if (!opened) { openLayout(false); caption.style.opacity = '0'; }
      burst();
      cascade.render(tt - T.hit, frozenEl);
    }
    if (opened) {
      const c = seg(tt, T.capA, T.capB);
      caption.style.opacity = c.toFixed(3);
      caption.style.transform = `translateY(${(6 * (1 - c)).toFixed(1)}px)`;
    }
    if (tt >= T.home) floatAt(tt - T.home);
  }

  // ---- settled: levitation + cycle ----
  let floatOn = false, floatT = 0;
  function floatAt(ft: number) {
    const lift = reduced ? 0 : (1 - Math.cos((ft / FLOAT.period) * Math.PI * 2)) / 2;
    env.el.style.transform = css(0, -FLOAT.amp * geo.w * lift, 1, HOME.rz, HOME.rx, HOME.ry);
    shadow.style.opacity = (1 - 0.32 * lift).toFixed(3);
    shadow.style.transform = `translateX(-50%) scale(${(1 - 0.12 * lift).toFixed(3)}, ${(1 - 0.18 * lift).toFixed(3)})`;
    shadow.style.filter = `blur(${(5 + 2.5 * lift).toFixed(1)}px)`;
  }

  let phase: Phase | 'still' | 'idle' = 'idle', pt = 0, cycleCount = 0;
  const active = () => inView && document.visibilityState === 'visible';
  const playVideo = () => { if (active()) player.play(); };
  function enter(next: Phase) {
    phase = next; pt = 0;
    if (next === 'rise') { if (!player.failed()) { try { player.active().currentTime = 0; } catch { /* not loaded */ } } playVideo(); }
    if (next === 'play') player.prepareNext();                     // prepare (only) the next clip while this one plays
    if (next === 'hold') { player.concealed(); cycleCount++; }      // envelope closed, letter inside: switch or rewind
  }
  function stepCycle(dt: number) {
    pt += dt;
    switch (phase) {
      case 'open': env.set(180 * inOut(seg(pt, 0, CYCLE.open)), 0); if (pt >= CYCLE.open) enter('rise'); break;
      case 'rise': env.set(180, out(seg(pt, 0, CYCLE.rise))); if (pt >= CYCLE.rise) enter('play'); break;
      case 'play': {
        env.set(180, 1);
        const done = player.failed() ? pt >= CYCLE.failedPlay : player.ended() || pt >= CYCLE.maxPlay;
        if (done) enter('lower');
        break;
      }
      case 'lower': env.set(180, 1 - inOut(seg(pt, 0, CYCLE.lower))); if (pt >= CYCLE.lower) enter('close'); break;
      case 'close': env.set(180 * (1 - inOut(seg(pt, 0, CYCLE.close))), 0); if (pt >= CYCLE.close) enter('hold'); break;
      case 'hold': env.set(0, 0); if (pt >= CYCLE.hold && (player.failed() || player.ready())) enter('open'); break;
      default: break;
    }
  }

  let sraf = 0, slast = 0;
  function settledFrame(now: number) {
    const dt = Math.min(0.1, (now - slast) / 1000); slast = now;
    floatT += dt; floatAt(floatT);
    stepCycle(dt);
    sraf = requestAnimationFrame(settledFrame);
  }
  function runSettled() {
    if (sraf || mode !== 'settled' || reduced || !active()) return;
    floatOn = true; slast = performance.now();
    if (phase === 'rise' || (phase === 'play' && !player.ended())) playVideo();
    sraf = requestAnimationFrame(settledFrame);
  }
  function stopSettled() { cancelAnimationFrame(sraf); sraf = 0; floatOn = false; player.pause(); }
  const sync = () => (mode === 'settled' && active() ? runSettled() : stopSettled());

  function showSettled(opts: { fromEntrance?: boolean } = {}) {
    clearTimeout(startTimer);
    const wasPlaying = mode === 'playing';
    mode = 'settled'; cancelAnimationFrame(raf);
    openLayout(!opts.fromEntrance);
    cascade.clear(frozenEl);
    hero.classList.remove('is-playing'); hero.classList.add('is-settled');
    caption.style.opacity = ''; caption.style.transform = '';
    env.el.style.opacity = ''; env.el.style.filter = '';
    for (const i of sparks.querySelectorAll('i')) i.getAnimations().forEach((a) => { if (!wasPlaying || !opts.fromEntrance) a.cancel(); });
    floatT = opts.fromEntrance ? t - T.home : 0;
    floatAt(floatT);
    removeInterrupts();
    if (reduced) { phase = 'still'; env.set(180, 1); return; }
    player.load();
    if (opts.fromEntrance) { phase = 'hold'; pt = CYCLE.hold - 0.25; env.set(0, 0); }  // first opening shortly after landing
    else { phase = 'open'; pt = 0; env.set(0, 0); }
    sync();
  }

  const frame = (now: number) => {
    if (mode !== 'playing') return;
    t += Math.min(0.1, (now - last) / 1000); last = now;
    const end = Math.max(T.capB, T.home);
    if (t >= end && cascade.done(t - T.hit)) { render(end); showSettled({ fromEntrance: true }); return; }
    render(t);
    raf = requestAnimationFrame(frame);
  };

  function start() {
    if (disposed || mode !== 'waiting') return;
    if (!active()) { startTimer = window.setTimeout(start, 300); return; }   // wait until the page is actually seen
    try { sessionStorage.setItem(PLAYED_KEY, '1'); } catch { /* storage off: may play again next visit */ }
    mode = 'playing'; hero.classList.add('is-playing');
    geo = measure(); t = 0; last = performance.now(); render(0);
    player.load();                                                    // starts loading; the entrance never waits for it
    raf = requestAnimationFrame(frame);
  }
  function finish() { if (mode !== 'settled') showSettled(); }

  // ---- interruption: the visitor always wins ----
  const offs: Array<() => void> = [];
  const removeInterrupts = () => { offs.splice(0).forEach((f) => f()); };
  function listen(target: EventTarget, type: string, fn: (e: Event) => void, o: AddEventListenerOptions = { passive: true }) { target.addEventListener(type, fn, o); offs.push(() => target.removeEventListener(type, fn, o)); }
  function interrupts() {
    const settleNow = () => finish();
    listen(window, 'scroll', () => { if (!ignoreScroll) settleNow(); });
    listen(window, 'wheel', settleNow);
    listen(window, 'keydown', settleNow);
    listen(document, 'focusin', (e) => { if (!(e.target as HTMLElement).closest?.('header')) settleNow(); });
    // A press: the block under the finger stays where it is so the tap lands (Browse templates navigates at once);
    // everything else settles; the held block glides to its place a moment later if the page is still here.
    listen(document, 'pointerdown', (e) => {
      if (mode === 'settled') return;
      const held = blocks.find((b) => b.el.contains(e.target as Node))?.el ?? null;
      const before = held?.getBoundingClientRect();
      const transform = held?.style.transform ?? '';
      frozenEl = held; finish();
      if (held && before) {
        // Layout may open before impact, when the held block has no transform yet.
        // Preserve its actual screen position through pointer-up and native click dispatch.
        const after = held.getBoundingClientRect();
        // No transition while pinned: the button's own .09s transform transition would otherwise slide it from its new
        // place back under the finger, so a quick tap would release over empty space and the click would be lost.
        held.style.transition = 'none';
        held.style.transform =`translate3d(${before.left - after.left}px, ${before.top - after.top}px, 0) ${transform}`;
        const pointerId = (e as PointerEvent).pointerId;
        const release = (event: Event) => {
          if ((event as PointerEvent).pointerId !== pointerId) return;
          releaseHeld();
          heldTimer = window.setTimeout(() => {
            if (disposed || !held.isConnected) return;
            held.style.transition = 'transform .35s ease'; held.style.transform = '';
            heldTimer = window.setTimeout(() => { held.style.transition = ''; held.style.transformOrigin = ''; frozenEl = null; }, 400);
          }, 0);
        };
        releaseHeld = () => { document.removeEventListener('pointerup', release); document.removeEventListener('pointercancel', release); };
        document.addEventListener('pointerup', release);
        document.addEventListener('pointercancel', release);
      }
    });
  }

  let played = false;
  try { played = sessionStorage.getItem(PLAYED_KEY) === '1'; } catch { /* ignore */ }
  hero.classList.add('is-live');
  if (played || reduced) {
    showSettled();
  } else {
    caption.style.opacity = '0';
    env.el.style.opacity = '0';
    setShadow(Infinity, 0);
    interrupts();
    // One second after the page is shown (after the first frame has been painted).
    requestAnimationFrame(() => { if (!disposed) startTimer = window.setTimeout(start, START_DELAY); });
  }

  const io = 'IntersectionObserver' in window ? new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (!inView && mode === 'playing') finish(); sync(); }, { threshold: 0 }) : null;
  io?.observe(hero);
  document.addEventListener('visibilitychange', sync);
  const onShow = (e: PageTransitionEvent) => { if (e.persisted) { if (mode !== 'settled') finish(); else sync(); } };
  window.addEventListener('pageshow', onShow);
  const onResize = () => { if (disposed || !hero.isConnected) return; geo = measure(); if (mode === 'settled') floatAt(floatT); };
  window.addEventListener('resize', onResize);
  document.fonts?.ready.then(onResize).catch(() => { /* keep the first measurement */ });

  return {
    state: () => mode, time: () => t, phase: () => phase, cycles: () => cycleCount,
    videoPlaying: () => player.playing(), floating: () => floatOn, clip: () => player.activeClip().id, requestedClips: () => player.requested(),
    opened: () => opened, blocks: () => blocks.map((b) => b.el), deltas: () => cascade.deltas(),
    // For checks: pose the entrance at a time without running it.
    seek(v) { if (mode === 'settled') return; clearTimeout(startTimer); cancelAnimationFrame(raf); mode = 'playing'; hero.classList.add('is-playing'); if (!opened) geo = measure(); t = v; sparked = v > T.hit + 0.6 ? true : sparked; render(t); },
    start, finish,
    destroy() { disposed = true; releaseHeld(); clearTimeout(heldTimer); clearTimeout(startTimer); cancelAnimationFrame(raf); stopSettled(); removeInterrupts(); io?.disconnect(); document.removeEventListener('visibilitychange', sync); window.removeEventListener('pageshow', onShow); window.removeEventListener('resize', onResize); },
  };
}

