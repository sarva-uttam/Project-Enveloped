// The hero scene: an ivory envelope with a mischievous letter, built from layered page elements (no video, no WebGL,
// no dependencies). Occlusion is real layering: the letter sits between the back panel and the front pocket, so
// anything inside the envelope is hidden by the paper in front of it. The letter is cut into vertical strips so it can
// bend; the invitation design and the Christmas Magic image live on every strip, so both follow the bend and never
// leave the paper's edges. The glitch is drawn inside the letter only.
import { LOOP, STILL_TIME, stateAt, type SceneState } from './timeline';

const STRIPS = 14;
const WORLD_IMG = '/images/templates/christmas-magic-card-800.webp';

function face(i: number): string {
  return `<div class="hs-face" style="--i:${i}">
    <div class="hs-paper">
      <svg class="hs-paper__frame" viewBox="0 0 88 60" preserveAspectRatio="none" aria-hidden="true"><rect x="3" y="3" width="82" height="54" rx="1.2"/><rect x="4.6" y="4.6" width="78.8" height="50.8" rx=".8"/></svg>
      <svg class="hs-paper__flourish" viewBox="0 0 60 10" aria-hidden="true"><path d="M2 5 H22 M38 5 H58 M30 1.2 L31.4 4 L34.2 5 L31.4 6 L30 8.8 L28.6 6 L25.8 5 L28.6 4 Z"/></svg>
      <p class="hs-paper__title">You are invited</p>
      <span class="hs-paper__line hs-paper__line--a"></span><span class="hs-paper__line hs-paper__line--b"></span><span class="hs-paper__line hs-paper__line--c"></span>
    </div>
    <div class="hs-world" style="background-image:url('${WORLD_IMG}')"></div>
    <div class="hs-glitch">${'<i></i>'.repeat(6)}</div>
  </div>`;
}

export function sceneHtml(opts: { film?: boolean; cls?: string; plain?: boolean } = {}): string {
  // `plain`: a neutral sheet with no invitation artwork, frame or sample text (used by the hero entrance).
  const strips = Array.from({ length: STRIPS }, (_, i) => `<div class="hs-strip" style="--i:${i}">${opts.plain ? '<div class="hs-face"><div class="hs-paper hs-paper--plain"></div></div>' : face(i)}</div>`).join('');
  return `<div class="hs-stage${opts.cls ? ` ${opts.cls}` : ''}" data-hero-scene aria-hidden="true">
    <div class="hs-shadow"></div>
    <div class="hs-tilt">
      <div class="hs-env">
        <div class="hs-thick"></div>
        <svg class="hs-back" viewBox="0 0 100 64" preserveAspectRatio="none"><defs><linearGradient id="hsBack" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9dcc6"/><stop offset="1" stop-color="#f3eadb"/></linearGradient></defs><rect width="100" height="64" rx="1.6" fill="url(#hsBack)"/></svg>
        <div class="hs-flap hs-flap--behind"><svg class="hs-flap__in" viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M0 0 H100 L53 37.6 Q50 40 47 37.6 Z" fill="#eadcc4"/><path class="hs-gold hs-gold--fine" d="M6 3 L49 35 M94 3 L51 35"/></svg></div>
        <div class="hs-letter">${strips}${opts.film ? '<div class="hs-film"><canvas></canvas></div>' : ''}</div>
        <svg class="hs-pocket" viewBox="0 0 100 64" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="hsSide" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fbf6ec"/><stop offset="1" stop-color="#f1e7d6"/></linearGradient>
            <linearGradient id="hsSideR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#f8f1e4"/><stop offset="1" stop-color="#eee3d0"/></linearGradient>
            <linearGradient id="hsBottom" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf1"/><stop offset="1" stop-color="#f4ebdc"/></linearGradient>
            <filter id="hsSoft" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx="0" dy="-.5" stdDeviation=".6" flood-color="#6b4a2a" flood-opacity=".22"/></filter>
          </defs>
          <path d="M0 1.6 Q0 0 1.4 .4 L49 30.5 Q50 31.4 49 32.4 L1.4 63.6 Q0 64 0 62.4 Z" fill="url(#hsSide)" filter="url(#hsSoft)"/>
          <path d="M100 1.6 Q100 0 98.6 .4 L51 30.5 Q50 31.4 51 32.4 L98.6 63.6 Q100 64 100 62.4 Z" fill="url(#hsSideR)" filter="url(#hsSoft)"/>
          <path d="M0 64 L0 62 L47.6 27.6 Q50 26 52.4 27.6 L100 62 L100 64 Z" fill="url(#hsBottom)" filter="url(#hsSoft)"/>
          <g class="hs-gold"><path d="M1.6 62.4 L48 28.9 Q50 27.5 52 28.9 L98.4 62.4"/><path d="M3 5 L46 31"/><path d="M97 5 L54 31"/></g>
          <path class="hs-gold hs-gold--fine" d="M40 57 Q45 54 50 56.4 Q55 54 60 57 M50 54.2 L50.9 55.6 L50 57 L49.1 55.6 Z"/>
        </svg>
        <div class="hs-flap hs-flap--front">
          <svg class="hs-flap__out" viewBox="0 0 100 40" preserveAspectRatio="none"><defs><linearGradient id="hsFlap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbf3"/><stop offset="1" stop-color="#f3e9d8"/></linearGradient></defs><path d="M0 0 H100 L53 37.6 Q50 40 47 37.6 Z" fill="url(#hsFlap)"/><path class="hs-gold" d="M2.4 1.2 L48.6 36.2 Q50 37.4 51.4 36.2 L97.6 1.2"/><path class="hs-gold hs-gold--fine" d="M30 6 Q40 12 50 9 Q60 12 70 6"/></svg>
          <svg class="hs-flap__in" viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M0 0 H100 L53 37.6 Q50 40 47 37.6 Z" fill="#ece0cc"/><path class="hs-gold hs-gold--fine" d="M6 3 L49 35 M94 3 L51 35"/></svg>
          <svg class="hs-seal" viewBox="0 0 40 40"><defs><radialGradient id="hsWax" cx=".38" cy=".34" r=".7"><stop offset="0" stop-color="#9b2b2f"/><stop offset=".6" stop-color="#6e1620"/><stop offset="1" stop-color="#4f0e16"/></radialGradient></defs><path d="M20 2.5 C24 2 25.5 4.5 28.8 4.9 C32.6 5.4 34.4 8.6 35 11.6 C35.6 14.8 38 16.5 37.6 20.2 C37.2 23.8 35 25 34.6 28.4 C34.1 32 30.6 34 27.4 34.8 C24.4 35.6 23.2 37.8 19.8 37.5 C16.4 37.2 15 35 11.8 34.4 C8.2 33.7 6 30.8 5.4 27.6 C4.8 24.4 2.4 23 2.6 19.6 C2.8 16 5.2 14.6 5.8 11.6 C6.4 8.4 9.4 5.6 12.6 4.9 C15.4 4.3 16.4 2.9 20 2.5 Z" fill="url(#hsWax)"/><circle cx="20" cy="20" r="11.5" fill="none" stroke="#3f0a11" stroke-opacity=".5" stroke-width="1.2"/><circle cx="20" cy="20" r="10.4" fill="none" stroke="#c9775f" stroke-opacity=".35" stroke-width=".6"/><path d="M20 12.6 L21.7 18.3 L27.4 20 L21.7 21.7 L20 27.4 L18.3 21.7 L12.6 20 L18.3 18.3 Z" fill="#4a0c14" fill-opacity=".55"/><path d="M20 13.4 L21.4 18.6 L26.6 20 L21.4 21.4 L20 26.6 L18.6 21.4 L13.4 20 L18.6 18.6 Z" fill="#d79a7e" fill-opacity=".28" transform="translate(-.4 -.4)"/></svg>
        </div>
      </div>
    </div>
  </div>`;
}

const rand = (n: number) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };

export interface SceneController { play(): void; pause(): void; seek(t: number): void; time(): number; playing(): boolean; setSpeed(s: number): void; destroy(): void }

/**
 * Applies a scene state to the markup. `w` is the envelope width in px. `tiltTransform`, when given, replaces the
 * default envelope placement (used by layouts that move the envelope around a page region).
 */
export function createRenderer(stage: HTMLElement) {
  const env = stage.querySelector<HTMLElement>('.hs-env')!;
  const letter = stage.querySelector<HTMLElement>('.hs-letter')!;
  const strips = Array.from(stage.querySelectorAll<HTMLElement>('.hs-strip'));
  const flapFront = stage.querySelector<HTMLElement>('.hs-flap--front')!;
  const flapBehind = stage.querySelector<HTMLElement>('.hs-flap--behind')!;
  const shadow = stage.querySelector<HTMLElement>('.hs-shadow')!;
  const tilt = stage.querySelector<HTMLElement>('.hs-tilt')!;
  const seal = stage.querySelector<SVGElement>('.hs-seal')!;
  const render = (s: SceneState, w: number, tiltTransform?: string) => {
    stage.classList.add('is-live');
    tilt.style.visibility = s.visible ? 'visible' : 'hidden';
    tilt.style.transform = tiltTransform ?? `translate3d(${(s.envX * w).toFixed(2)}px, ${(s.envY * w).toFixed(2)}px, 0) rotateZ(${s.envRotZ.toFixed(3)}deg) rotateX(${(9 + s.envRotX).toFixed(3)}deg) rotateY(${(-13 + s.envRotY).toFixed(3)}deg) scale(${s.envScale.toFixed(4)}) scaleY(${s.envSquash.toFixed(4)})`;
    env.style.transform = `translate3d(0, ${(s.floatY * w).toFixed(2)}px, 0) rotate(${s.floatRot.toFixed(3)}deg)`;
    shadow.style.opacity = s.shadow.toFixed(3);
    seal.style.transform = `translateX(-50%) scale(${s.sealScale.toFixed(3)})`;
    // Flap: the front copy is used until it passes upright; then the open flap lies behind the letter.
    const open = s.flap > 90;
    flapFront.style.visibility = open ? 'hidden' : 'visible';
    flapBehind.style.visibility = open ? 'visible' : 'hidden';
    (open ? flapBehind : flapFront).style.transform = `perspective(${(w * 2.6).toFixed(0)}px) rotateX(${s.flap.toFixed(2)}deg)`;
    // Letter as a whole.
    letter.style.opacity = String(s.letterOpacity);
    const jitter = s.glitch > 0 ? (rand(s.glitchStep) - 0.5) * 6 * s.glitch : 0;
    letter.style.transform = `translate3d(${(s.letterX * w + jitter).toFixed(2)}px, ${(s.letterY * w).toFixed(2)}px, 0) rotate(${s.letterRot.toFixed(3)}deg) scaleY(${s.letterScaleY.toFixed(3)})`;
    letter.style.setProperty('--world', s.world.toFixed(3));
    letter.style.setProperty('--zoom', s.worldZoom.toFixed(3));
    letter.style.setProperty('--glitch', s.glitch.toFixed(3));
    letter.classList.toggle('is-glitching', s.glitch > 0.02);
    if (s.glitch > 0.02) {
      for (let b = 0; b < 6; b++) {
        const r = rand(s.glitchStep * 7 + b * 13);
        letter.style.setProperty(`--g${b}y`, `${(rand(s.glitchStep * 3 + b) * 92).toFixed(1)}%`);
        letter.style.setProperty(`--g${b}h`, `${(2 + rand(s.glitchStep + b * 5) * 9).toFixed(1)}%`);
        letter.style.setProperty(`--g${b}x`, `${((r - 0.5) * 24 * s.glitch).toFixed(1)}px`);
        letter.style.setProperty(`--g${b}o`, r > 0.35 ? '1' : '0');
      }
    }
    // Bend: each half curls from the centre outward, strips hinged edge to edge.
    const sw = (0.88 * w) / STRIPS, half = STRIPS / 2;
    const place = (side: 1 | -1, k: number) => {
      let x = 0, z = 0;
      for (let j = 0; j < half; j++) {
        const theta = k * Math.pow((j + 1) / half, 1.6);
        const idx = side === 1 ? half + j : half - 1 - j;
        const flat = j * sw; // distance of this strip's inner edge from the centre when flat
        const tx = side * (x - flat);
        strips[idx].style.transform = k === 0 ? '' : `translate3d(${tx.toFixed(2)}px, 0, ${z.toFixed(2)}px) rotateY(${(-side * theta).toFixed(4)}rad)`;
        x += sw * Math.cos(theta); z += sw * Math.sin(theta);
      }
    };
    place(1, s.bendR); place(-1, s.bendL);
  };

  return { render, tilt, letter, env };
}

/** Mounts the renderer. `still` renders one composed frame and never animates (reduced motion). */
export function mountScene(stage: HTMLElement, opts: { still?: boolean; startAt?: number } = {}): SceneController {
  const r = createRenderer(stage);
  let w = 300, t = opts.startAt ?? 0, speed = 1, running = false, raf = 0, last = 0;

  const measure = () => {
    const W = stage.clientWidth;
    w = W * 0.74;
    stage.style.setProperty('--w', `${w}px`);
  };
  const render = (st: SceneState) => r.render(st, w);

  const frame = (now: number) => {
    if (!running) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    t = (t + dt * speed) % LOOP;
    render(stateAt(t));
    raf = requestAnimationFrame(frame);
  };
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { measure(); render(stateAt(opts.still ? STILL_TIME : t)); }) : null;
  ro?.observe(stage);
  measure();
  render(stateAt(opts.still ? STILL_TIME : t));

  return {
    play() { if (running || opts.still) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); },
    pause() { running = false; cancelAnimationFrame(raf); },
    seek(v) { t = ((v % LOOP) + LOOP) % LOOP; render(stateAt(t)); },
    time: () => t,
    playing: () => running,
    setSpeed(v) { speed = v; },
    destroy() { running = false; cancelAnimationFrame(raf); ro?.disconnect(); },
  };
}

