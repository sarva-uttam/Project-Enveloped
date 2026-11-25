// Hero opening (prototype v7): a scroll-triggered entrance, then a quiet repeating envelope cycle.
//
//   before:   large headline, Browse templates sits high (just under it), no envelope, no caption.
//   entrance: the envelope arrives from beyond the left edge, small and far, growing on a curved path with a
//             controlled turn, a partial flip and a small shimmy, its roll following the direction of travel. Its
//             lowest corner strikes the top edge of Browse templates: a short burst of warm sparks, a small recoil, and
//             the button reacts from the struck side (off-centre tip, release, accelerating fall with the tilt carried
//             through, one restrained landing, level). The custom link glides into place separately. The envelope
//             recoils and descends along a turning curve to its resting place on the right; its ground shadow forms as
//             it nears the surface. The caption appears; the envelope levitates gently.
//   cycle:    open → letter rises → video plays through (silent) → letter lowers inside → flap closes → short closed
//             pause (video reset while hidden) → repeat. The envelope stays in place; the flight, sparks and fall never
//             repeat.
//
// Rules: only transforms move (layout never changes, so nothing below shifts), the decorative stage never takes
// input, the page is never scrolled or locked, the entrance plays once per visit. Pressing a button during the
// entrance navigates at once and settles everything; focus settles it; leaving the opening settles it. Off screen or
// in a hidden tab the cycle, float and video pause.
import { prefersReducedMotion } from '../lib/dom';
import { createEnvelope, LETTER_VIDEO } from './envelope';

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
/** Entrance timeline, seconds after the trigger. */
export const T = { hit: 1.6, home: 2.95, capA: 2.55, capB: 3.15, done: 3.2 };
/** Button fall, seconds after contact. */
const FALL = { tip: 0.13, release: 0.07, land: 0.7, settle: 0.98, tilt: 3.6, bounce: 0.03 };
/** The custom link's own timing (seconds after contact). */
const LINK = { out: 0.08, inA: 0.8, inB: 1.15 };
/** Settled levitation. */
const FLOAT = { period: 4.8, amp: 0.03 };
/** Repeating cycle phase lengths (the play phase lasts until the clip ends). */
const CYCLE = { open: 0.85, rise: 1.05, lower: 1.05, close: 0.8, hold: 1.8, failedPlay: 6, maxPlay: 14 };
type Phase = 'open' | 'rise' | 'play' | 'lower' | 'close' | 'hold';

export interface OpeningController {
  state(): 'waiting' | 'playing' | 'settled'; time(): number; phase(): Phase | 'still' | 'idle'; cycles(): number;
  videoPlaying(): boolean; floating(): boolean; seek(t: number): void; start(): void; finish(): void; destroy(): void;
}

export function mountOpening(hero: HTMLElement): OpeningController {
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
  const video = env.video;
  const reduced = prefersReducedMotion();

  let mode: 'waiting' | 'playing' | 'settled' = 'waiting';
  let t = 0, raf = 0, last = 0, frozen = false, sparked = false, landed = false;
  let inView = true;

  // ---- geometry (all offsets are relative to the envelope's resting place; transforms never change layout) ----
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
    // Where the lowest corner sits in the contact pose, with no offset.
    env.el.style.transform = css(0, 0, CONTACT.s, CONTACT.rz, CONTACT.rx, CONTACT.ry);
    const low = env.corners().reduce((a, b) => (b.y > a.y ? b : a));
    env.el.style.transform = prev;
    const heroR = hero.getBoundingClientRect(), tR = title.getBoundingClientRect();
    // The button's final place comes from the layout (offsets ignore its transform; the actions box never moves).
    const A = actions.getBoundingClientRect();
    const B = { left: A.left + button.offsetLeft, width: button.offsetWidth };
    const finalTop = A.top + button.offsetTop;
    const raisedTop = tR.bottom + Math.max(18, w * 0.2);
    const drop = Math.max(0, finalTop - raisedTop);
    const target = { x: B.left + B.width * 0.63, y: raisedTop };
    const contact = { x: target.x - low.x, y: target.y - low.y };
    const sStart = 0.24;
    const start = { x: heroR.left - home.x - w * 0.62 * sStart - 12, y: tR.top + tR.height * 0.42 - home.y };
    return {
      w, drop, contact, start, spark: target,
      p1: { x: start.x + (contact.x - start.x) * 0.42, y: start.y - w * 0.12 },
      p2: { x: contact.x - w * 0.5, y: contact.y - w * 0.42 },
            sStart,
    };
  }

  // ---- button fall (seconds after contact) ----
  function fallAt(dt: number): { k: number; rot: number } {
    if (dt <= 0) return { k: 0, rot: 0 };
    const tip = out(seg(dt, 0, FALL.tip));
    const u = seg(dt, FALL.release, FALL.land);
    let k = u * u;                                            // released, then a readable build in speed
    let rot = FALL.tilt * tip * (1 - 0.3 * u);                // off-centre tip, carried through the fall
    if (dt > FALL.land) {
      const b = seg(dt, FALL.land, FALL.settle);
      k = 1 - FALL.bounce * Math.sin(Math.PI * Math.min(1, b * 1.6)) * (1 - b);   // one restrained landing response
      rot = FALL.tilt * 0.7 * (1 - out(seg(dt, FALL.land, FALL.land + 0.16))) - 0.7 * Math.sin(Math.PI * seg(dt, FALL.land + 0.08, FALL.settle)); // lands struck side first, settles level
    }
    return { k, rot };
  }
  function setActions(dt: number) {
    const { k, rot } = fallAt(dt);
    button.style.transform = `translateY(${(-geo.drop * (1 - k)).toFixed(1)}px)${rot ? ` rotate(${rot.toFixed(2)}deg)` : ''}`;
    // The link does not take the hit: it fades out of the button's way at contact and settles into its own place just
    // after the button lands, with a short glide of its own.
    if (dt <= 0) { link.style.opacity = ''; link.style.transform = `translateY(${(-geo.drop).toFixed(1)}px)`; }
    else if (dt < LINK.inA) { const f = seg(dt, 0, LINK.out); link.style.opacity = (1 - f).toFixed(3); link.style.transform = `translateY(${(-geo.drop + geo.w * 0.1 * out(f)).toFixed(1)}px)`; }
    else { const f = seg(dt, LINK.inA, LINK.inB); link.style.opacity = f.toFixed(3); link.style.transform = f >= 1 ? '' : `translateY(${(-6 * (1 - out(f))).toFixed(1)}px)`; }
    if (dt >= FALL.land && !landed) { landed = true; pulseLanding(); }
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

  function render(tt: number) {
    renderEntrance(Math.min(tt, T.home));
    if (tt >= T.hit) burst();                         // contact frame: sparks and the button's reaction start together
    if (!frozen) setActions(tt - T.hit);
    const c = seg(tt, T.capA, T.capB);
    caption.style.opacity = c.toFixed(3);
    caption.style.transform = `translateY(${(6 * (1 - c)).toFixed(1)}px)`;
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

  let phase: Phase | 'still' | 'idle' = 'idle', pt = 0, cycleCount = 0, videoFailed = false, prepared = false;
  function prepareVideo() {
    if (prepared || reduced) return;
    prepared = true;
    video.poster = LETTER_VIDEO.first;
    video.style.backgroundImage = `url('${LETTER_VIDEO.first}')`;
    video.preload = 'auto';
    video.addEventListener('error', () => { videoFailed = true; }, true);
    try { video.load(); } catch { videoFailed = true; }
  }
  const active = () => inView && document.visibilityState === 'visible';
  function playVideo() {
    if (videoFailed || !active()) return;
    const p = video.play();
    if (p && typeof p.catch === 'function') p.catch(() => { videoFailed = true; });
  }
  function enter(next: Phase) {
    phase = next; pt = 0;
    if (next === 'rise') { if (!videoFailed) { try { video.currentTime = 0; } catch { /* not loaded */ } } playVideo(); }
    if (next === 'hold') { video.pause(); try { video.currentTime = 0; } catch { /* not loaded */ } cycleCount++; } // reset while concealed
  }
  function stepCycle(dt: number) {
    pt += dt;
    switch (phase) {
      case 'open': env.set(180 * inOut(seg(pt, 0, CYCLE.open)), 0); if (pt >= CYCLE.open) enter('rise'); break;
      case 'rise': env.set(180, out(seg(pt, 0, CYCLE.rise))); if (pt >= CYCLE.rise) enter('play'); break;
      case 'play': {
        env.set(180, 1);
        const done = videoFailed ? pt >= CYCLE.failedPlay : video.ended || pt >= CYCLE.maxPlay;
        if (done) enter('lower');
        break;
      }
      case 'lower': env.set(180, 1 - inOut(seg(pt, 0, CYCLE.lower))); if (pt >= CYCLE.lower) enter('close'); break;
      case 'close': env.set(180 * (1 - inOut(seg(pt, 0, CYCLE.close))), 0); if (pt >= CYCLE.close) enter('hold'); break;
      case 'hold': env.set(0, 0); if (pt >= CYCLE.hold && (videoFailed || !video.seeking)) enter('open'); break;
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
    if (phase === 'rise' || (phase === 'play' && !video.ended)) playVideo();
    sraf = requestAnimationFrame(settledFrame);
  }
  function stopSettled() { cancelAnimationFrame(sraf); sraf = 0; floatOn = false; if (!video.paused) video.pause(); }
  const sync = () => (mode === 'settled' && active() ? runSettled() : stopSettled());

  function showSettled(opts: { fromEntrance?: boolean } = {}) {
    mode = 'settled'; cancelAnimationFrame(raf);
    hero.classList.remove('is-raised', 'is-playing'); hero.classList.add('is-settled');
    if (!frozen) { button.style.transform = ''; link.style.transform = ''; link.style.opacity = ''; }
    caption.style.opacity = ''; caption.style.transform = '';
    env.el.style.opacity = ''; env.el.style.filter = '';
    floatT = opts.fromEntrance ? t - T.home : 0;
    floatAt(floatT);
    if (reduced) { phase = 'still'; env.set(180, 1); return; }
    prepareVideo();
    if (opts.fromEntrance) { phase = 'hold'; pt = CYCLE.hold - 0.25; env.set(0, 0); }  // first opening shortly after landing
    else { phase = 'open'; pt = 0; env.set(0, 0); }
    sync();
  }

  const frame = (now: number) => {
    if (mode !== 'playing') return;
    t += Math.min(0.1, (now - last) / 1000); last = now;
    if (t >= T.done) { render(T.done); showSettled({ fromEntrance: true }); return; }
    render(t);
    raf = requestAnimationFrame(frame);
  };

  function start() {
    if (mode !== 'waiting') return;
    try { sessionStorage.setItem(PLAYED_KEY, '1'); } catch { /* storage off: may play again next visit */ }
    mode = 'playing'; hero.classList.add('is-playing');
    geo = measure(); t = 0; last = performance.now(); render(0);
    prepareVideo();
    raf = requestAnimationFrame(frame);
  }
  function finish() { if (mode !== 'settled') { frozen = false; showSettled(); } }

  let played = false;
  try { played = sessionStorage.getItem(PLAYED_KEY) === '1'; } catch { /* ignore */ }
  const offs: Array<() => void> = [];
  if (played || reduced) {
    showSettled();
  } else {
    hero.classList.add('is-raised');
    geo = measure();
    setActions(0);
    caption.style.opacity = '0';
    env.el.style.opacity = '0';
    setShadow(Infinity, 0);
    const onScroll = () => { if (window.scrollY > 2) start(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    offs.push(() => window.removeEventListener('scroll', onScroll));
    // Pressing a button mid-entrance: it stays put under the finger (the click lands and navigates); everything else
    // settles, and the buttons glide to their places a moment later if the page is still here.
    const press = () => {
      if (mode === 'settled') return;
      frozen = true; showSettled();
      setTimeout(() => {
        for (const el of [button, link]) { el.style.transition = 'transform .35s ease, opacity .35s ease'; el.style.transform = ''; }
        link.style.opacity = '';
        setTimeout(() => { button.style.transition = ''; link.style.transition = ''; frozen = false; }, 400);
      }, 450);
    };
    actions.addEventListener('pointerdown', press);
    const focus = () => { if (mode !== 'settled') finish(); };
    actions.addEventListener('focusin', focus);
    offs.push(() => { actions.removeEventListener('pointerdown', press); actions.removeEventListener('focusin', focus); });
  }

  const io = 'IntersectionObserver' in window ? new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (!inView && mode === 'playing') finish(); sync(); }, { threshold: 0 }) : null;
  io?.observe(hero);
  document.addEventListener('visibilitychange', sync);
  // Returning with Back from another page (restored from the back/forward cache): show the settled layout.
  const onShow = (e: PageTransitionEvent) => { if (e.persisted) { if (mode !== 'settled') finish(); else sync(); } };
  window.addEventListener('pageshow', onShow);
  const onResize = () => { geo = measure(); if (mode === 'waiting') setActions(0); else if (mode === 'settled') floatAt(floatT); };
  window.addEventListener('resize', onResize);
  // Re-measure once the display font has arrived (the headline's height changes the button's raised place).
  document.fonts?.ready.then(onResize).catch(() => { /* keep the first measurement */ });
  hero.classList.add('is-live');

  return {
    state: () => mode, time: () => t, phase: () => phase, cycles: () => cycleCount,
    videoPlaying: () => !video.paused && !video.ended, floating: () => floatOn,
    seek(v) { if (mode === 'settled') return; cancelAnimationFrame(raf); hero.classList.add('is-playing'); geo = measure(); t = v; sparked = v > T.hit + 0.6 ? true : sparked; mode = 'waiting'; render(Math.min(t, T.done)); },
    start, finish,
    destroy() { cancelAnimationFrame(raf); stopSettled(); io?.disconnect(); document.removeEventListener('visibilitychange', sync); window.removeEventListener('pageshow', onShow); window.removeEventListener('resize', onResize); offs.forEach((f) => f()); },
  };
}
