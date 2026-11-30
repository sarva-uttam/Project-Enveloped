// Dimensional ivory envelope for the hero (prototype v7). A layered paper object (occlusion by order: paper edge, back
// panel, open flap, letter, front pocket, closed flap), posed in 3D as one plane. The paper's thickness is a darker
// edge offset behind it (a true 3D box clipped the raised letter in Chromium, so it is not used). The outer pose (position, three-quarter angle, scale) is set by the caller on the root element;
// sizes derive from --w (envelope width). The letter carries the silent video on its paper; it is clipped at the
// envelope's lower edge, and the front pocket hides its lower part, so the covered video is never seen.
export const LETTER_VIDEO = { webm: '/media/hero-letter/letter.webm', mp4: '/media/hero-letter/letter.mp4', poster: '/media/hero-letter/letter-poster.webp', first: '/media/hero-letter/letter-first.webp' };
// `poster` (the invitation sign) is the meaningful still for reduced motion, no script or a failed video. While the
// cycle runs, the first frame is used instead, so the clip's start never jumps from the still.

/** How far the letter rises at full height, in envelope widths. */
export const RISE = 0.34;

const FLAP_PATH = 'M0 0 H100 L53.2 48.4 Q50 51 46.8 48.4 Z';

export function envelopeHtml(): string {
  return `<div class="e7" data-e7 aria-hidden="true">
  <div class="e7__body">
    <div class="e7__thick"></div>
    <svg class="e7__back" viewBox="0 0 100 64" preserveAspectRatio="none">
      <defs>
        <linearGradient id="e7Back" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2d1b3"/><stop offset=".35" stop-color="#ecdfc8"/><stop offset="1" stop-color="#f4ead9"/></linearGradient>
      </defs>
      <rect width="100" height="64" rx="1.8" fill="url(#e7Back)"/>
      <path class="e7__gold e7__gold--fine" d="M2 1.2 H98"/>
    </svg>
    <div class="e7__flap e7__flap--open"><svg viewBox="0 0 100 51" preserveAspectRatio="none">
      <defs><linearGradient id="e7FlapIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9dbc2"/><stop offset="1" stop-color="#f2e7d4"/></linearGradient></defs>
      <path d="${FLAP_PATH}" fill="url(#e7FlapIn)"/><path class="e7__gold" d="M2.2 1 L48.4 47.4 Q50 48.7 51.6 47.4 L97.8 1"/></svg></div>
    <div class="e7__clip"><div class="e7__letter">
      <div class="e7__sheet">
        <video class="e7__video" muted playsinline disablepictureinpicture disableremoteplayback preload="none" poster="${LETTER_VIDEO.poster}" tabindex="-1">
          <source src="${LETTER_VIDEO.webm}" type="video/webm"><source src="${LETTER_VIDEO.mp4}" type="video/mp4">
        </video>
        <video class="e7__video e7__video--standby" muted playsinline disablepictureinpicture disableremoteplayback preload="none" tabindex="-1"></video>
      </div>
    </div></div>
    <svg class="e7__front" viewBox="0 0 100 64" preserveAspectRatio="none">
      <defs>
        <linearGradient id="e7L" x1="0" y1="0" x2="1" y2=".6"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#f3e8d5"/></linearGradient>
        <linearGradient id="e7R" x1="1" y1="0" x2="0" y2=".6"><stop offset="0" stop-color="#efe3ce"/><stop offset="1" stop-color="#f6ecdc"/></linearGradient>
        <linearGradient id="e7B" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#fffcf5"/><stop offset=".55" stop-color="#f8efe0"/><stop offset="1" stop-color="#eee2cc"/></linearGradient>
        <radialGradient id="e7Glow" cx=".34" cy=".3" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
        <filter id="e7Lift" x="-6%" y="-10%" width="112%" height="120%"><feDropShadow dx=".2" dy="-.4" stdDeviation=".7" flood-color="#6b4a2a" flood-opacity=".2"/></filter>
      </defs>
      <path d="M0 1.8 Q0 0 1.6 .6 L48.6 29.4 Q50 30.4 48.6 31.6 L1.6 63.4 Q0 64 0 62.2 Z" fill="url(#e7L)" filter="url(#e7Lift)"/>
      <path d="M100 1.8 Q100 0 98.4 .6 L51.4 29.4 Q50 30.4 51.4 31.6 L98.4 63.4 Q100 64 100 62.2 Z" fill="url(#e7R)" filter="url(#e7Lift)"/>
      <path d="M0 64 V61.6 L47.4 29.6 Q50 27.8 52.6 29.6 L100 61.6 V64 Z" fill="url(#e7B)" filter="url(#e7Lift)"/>
      <path d="M0 64 V61.6 L47.4 29.6 Q50 27.8 52.6 29.6 L100 61.6 V64 Z" fill="url(#e7Glow)"/>
      <g class="e7__gold"><path d="M1.4 61.8 L47.6 30.6 Q50 29 52.4 30.6 L98.6 61.8"/><path d="M2.4 2.2 L47 29.4"/><path d="M97.6 2.2 L53 29.4"/></g>
      <path class="e7__gold e7__gold--fine" d="M41.5 56.6 Q45.5 53.6 50 55.8 Q54.5 53.6 58.5 56.6 M50 53.4 L50.8 54.8 L50 56.2 L49.2 54.8 Z"/>
    </svg>
    <div class="e7__flap e7__flap--closed"><svg viewBox="0 0 100 51" preserveAspectRatio="none">
      <defs><linearGradient id="e7Flap" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#fffcf6"/><stop offset="1" stop-color="#f1e6d2"/></linearGradient></defs>
      <path d="${FLAP_PATH}" fill="url(#e7Flap)"/><path class="e7__gold" d="M2.2 1 L48.4 47.4 Q50 48.7 51.6 47.4 L97.8 1"/></svg></div>
    <i class="e7__pt" data-pt="0"></i><i class="e7__pt" data-pt="1"></i><i class="e7__pt" data-pt="2"></i><i class="e7__pt" data-pt="3"></i>
  </div>
</div>`;
}

export interface Envelope { el: HTMLElement; videos: [HTMLVideoElement, HTMLVideoElement]; set(flap: number, rise: number): void; corners(): DOMPoint[] }

/** Flap angle in degrees (0 closed … 180 fully open behind the letter); rise 0 (inside) … 1 (raised). */
export function createEnvelope(el: HTMLElement): Envelope {
  const closed = el.querySelector<HTMLElement>('.e7__flap--closed')!;
  const open = el.querySelector<HTMLElement>('.e7__flap--open')!;
  const letter = el.querySelector<HTMLElement>('.e7__letter')!;
  const [v1, v2] = Array.from(el.querySelectorAll<HTMLVideoElement>('video'));
  const pts = Array.from(el.querySelectorAll<HTMLElement>('.e7__pt'));
  return {
    el, videos: [v1, v2],
    set(flap, rise) {
      el.classList.add('is-live');
      const isOpen = flap > 90;
      // Opacity, not visibility: inner parts must not override it.
      closed.style.opacity = isOpen ? '0' : '1';
      open.style.opacity = isOpen ? '1' : '0';
      (isOpen ? open : closed).style.transform = `perspective(calc(var(--w) * 2.4)) rotateX(${flap.toFixed(2)}deg)`;
      letter.style.transform = `translateY(calc(var(--w) * ${(-rise * RISE).toFixed(4)}))`;
    },
    corners: () => pts.map((p) => { const r = p.getBoundingClientRect(); return new DOMPoint(r.left, r.top); }),
  };
}

