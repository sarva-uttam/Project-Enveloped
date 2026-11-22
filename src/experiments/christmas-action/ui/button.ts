// Reusable screen-control button: a smooth circular medallion (owner's medallion reference sheets) — a polished
// gold rim, a fine cranberry ring, an evergreen face with a faint laurel wreath and soft top light, and an ivory
// symbol with a soft shadow. One inline SVG per button; the gradients are shared once per document. Disabled
// buttons swap to the sheets' silver medallion in CSS (ui.css). Smooth on purpose over the Crisp Pixel room.
// Symbol only: the accessible name is on the <button>; the SVG is decorative.
import { iconMarkup, type IconName } from './icons';

export type ButtonSize = 'main' | 'side' | 'top';

const DEFS_ID = 'xcMedallionDefs';

/** Shared gradients (gold and silver sets) for every medallion on the page. */
function ensureDefs(): void {
  if (document.getElementById(DEFS_ID)) return;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.id = DEFS_ID;
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  const stops = (s: [number, string][]): string => s.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');
  svg.innerHTML = `<defs>
    <linearGradient id="xcRimGold" x1="0.15" y1="0" x2="0.85" y2="1">${stops([[0, '#fff1bf'], [0.22, '#e9c26a'], [0.5, '#b98328'], [0.72, '#f0cf78'], [1, '#8e5f1b']])}</linearGradient>
    <linearGradient id="xcRimGoldIn" x1="0.85" y1="1" x2="0.15" y2="0">${stops([[0, '#ffe7a3'], [0.5, '#a8721f'], [1, '#6e4612']])}</linearGradient>
    <radialGradient id="xcCran" cx="0.5" cy="0.4" r="0.6">${stops([[0, '#d42a46'], [1, '#8d0a24']])}</radialGradient>
    <radialGradient id="xcFace" cx="0.5" cy="0.38" r="0.68">${stops([[0, '#22703c'], [0.55, '#0f4823'], [1, '#062a13']])}</radialGradient>
    <linearGradient id="xcIvory" x1="0" y1="0" x2="0" y2="1">${stops([[0, '#fffbf1'], [1, '#eadcbd']])}</linearGradient>
    <linearGradient id="xcRimSilver" x1="0.15" y1="0" x2="0.85" y2="1">${stops([[0, '#ffffff'], [0.25, '#dcdcdc'], [0.52, '#a2a2a2'], [0.75, '#ececec'], [1, '#7b7b7b']])}</linearGradient>
    <linearGradient id="xcRimSilverIn" x1="0.85" y1="1" x2="0.15" y2="0">${stops([[0, '#f4f4f4'], [0.5, '#9a9a9a'], [1, '#6d6d6d']])}</linearGradient>
    <radialGradient id="xcFaceSilver" cx="0.5" cy="0.38" r="0.7">${stops([[0, '#e6e6e6'], [0.6, '#c3c3c3'], [1, '#9f9f9f']])}</radialGradient>
  </defs>`;
  document.body.prepend(svg);
}

/** A faint laurel wreath: two branches of leaves rising from the bottom of the face to the top. */
const LAUREL = (() => {
  const leaves: string[] = [];
  for (const side of [-1, 1]) {
    for (let j = 0; j < 9; j++) {
      const deg = 104 + j * 17, a = (deg * Math.PI) / 180;
      const r = 30 + (j % 2 ? 2.2 : -2.2);
      const x = 50 + side * -Math.cos(a) * r * -1, y = 50 + Math.sin(a) * r;
      const rot = (side > 0 ? 180 - deg : deg) + 90 + side * 28;
      leaves.push(`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5.2" ry="2.1" transform="rotate(${rot.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`);
    }
  }
  return leaves.join('');
})();

const FACE =
  '<circle class="mShadow" cx="50" cy="52.5" r="47.5"/>' +
  '<circle class="mRim" cx="50" cy="50" r="47"/>' +
  '<circle class="mRimIn" cx="50" cy="50" r="41.2"/>' +
  '<circle class="mRing" cx="50" cy="50" r="39.6"/>' +
  '<circle class="mFace" cx="50" cy="50" r="36.4"/>' +
  `<g class="mLaurel">${LAUREL}</g>` +
  '<ellipse class="mGloss" cx="50" cy="31" rx="27" ry="12.5"/>' +
  '<circle class="mHi" cx="50" cy="50" r="46" />';

export interface IconButton {
  readonly el: HTMLButtonElement;
  setIcon(icon: IconName): void;
  setLabel(label: string): void;
}

export function createIconButton(opts: { id: string; label: string; icon: IconName; size: ButtonSize }): IconButton {
  ensureDefs();
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `xcBtn xcBtn--${opts.size}`;
  el.dataset.control = opts.id;
  const svg = (icon: IconName): string =>
    `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${FACE}<g class="mIconShadow" transform="translate(0 1.8)">${iconMarkup(icon)}</g><g class="mIcon">${iconMarkup(icon)}</g></svg>`;
  const setIcon = (icon: IconName): void => { el.innerHTML = svg(icon); el.dataset.icon = icon; };
  const setLabel = (label: string): void => el.setAttribute('aria-label', label);
  setIcon(opts.icon); setLabel(opts.label);
  return { el, setIcon, setLabel };
}
