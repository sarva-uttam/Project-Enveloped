// Viewport framing. This is a phone product: on a phone the stage fills the visible viewport (safe areas
// and changing browser height included); on a desktop the stage keeps the reference phone portrait
// (REFERENCE, CSS px) and is scaled as a whole to fit the window, so the layout, tap targets and camera
// framing are exactly those of the phone viewport. The canvas renders at the scaled size (dpr x scale),
// so scaling up does not blur it.
//   ?frame=portrait  force the portrait frame     ?frame=fill  fill the window (phones default)
//   ?frame=wide      development route only: fill the desktop window for wider inspection
export const REFERENCE = { width: 384, height: 832 } as const; // Stage 1 S24 Ultra emulation (CSS px)
const MARGIN = 24;

export type FrameMode = 'portrait' | 'fill';

export function detectFrameMode(dev: boolean): FrameMode {
  const q = new URLSearchParams(location.search).get('frame');
  if (q === 'portrait') return 'portrait';
  if (q === 'fill' || (dev && q === 'wide')) return 'fill';
  const phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 600;
  return phone ? 'fill' : 'portrait';
}

/** Applies the frame to #app; returns the current scale (1 when filling). Call again on window resize. */
export function applyFrame(root: HTMLElement, mode: FrameMode): number {
  document.body.classList.toggle('framed', mode === 'portrait');
  if (mode !== 'portrait') { root.style.removeProperty('--frame-scale'); return 1; }
  const s = Math.min((window.innerHeight - MARGIN * 2) / REFERENCE.height, (window.innerWidth - MARGIN * 2) / REFERENCE.width);
  const scale = Math.max(0.25, s);
  root.style.setProperty('--frame-scale', String(scale));
  return scale;
}
