// Reusable screen-control button: a rounded-square pixel face (dark outline, gold rim with a lighter top edge,
// cranberry inner line, evergreen face) and an ivory symbol, drawn as one inline SVG on a 32-unit grid. Colours
// come from CSS custom properties (ui.css), so disabled and theme variants are palette swaps. Symbol only: the
// accessible name is on the <button>; the SVG is decorative.
import { iconMarkup, type IconName } from './icons';

export type ButtonSize = 'main' | 'side' | 'top';

const GRID = 32;

/** A stepped (pixel-rounded) rectangle inset by `i`; `indents[k]` is the horizontal indent of the k-th row
 *  from the top and bottom edges. */
function stepped(i: number, indents: readonly number[]): string {
  const x0 = i, x1 = GRID - i, y0 = i, y1 = GRID - i, pts: string[] = [];
  const indentAt = (y: number): number => indents[Math.min(y - y0, y1 - 1 - y)] ?? 0;
  for (let y = y0; y < y1; y++) { const d = indentAt(y); pts.push(`${x1 - d},${y}`, `${x1 - d},${y + 1}`); }
  for (let y = y1 - 1; y >= y0; y--) { const d = indentAt(y); pts.push(`${x0 + d},${y + 1}`, `${x0 + d},${y}`); }
  return `<polygon points="${pts.join(' ')}"/>`;
}

const FACE =
  `<g class="bOut">${stepped(0, [4, 2, 1, 1])}</g>` +
  `<g class="bGold">${stepped(1, [3, 1, 1])}</g>` +
  `<rect class="bHi" x="4" y="1" width="24" height="1"/><rect class="bLo" x="4" y="30" width="24" height="1"/>` +
  `<g class="bCran">${stepped(3, [2, 1])}</g>` +
  `<g class="bFill">${stepped(4, [1])}</g>`;

export interface IconButton {
  readonly el: HTMLButtonElement;
  setIcon(icon: IconName): void;
  setLabel(label: string): void;
}

export function createIconButton(opts: { id: string; label: string; icon: IconName; size: ButtonSize }): IconButton {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `xcBtn xcBtn--${opts.size}`;
  el.dataset.control = opts.id;
  const svg = (icon: IconName): string =>
    `<svg viewBox="0 0 ${GRID} ${GRID}" aria-hidden="true" focusable="false" shape-rendering="crispEdges">${FACE}<g class="bIcon" transform="translate(4 4)">${iconMarkup(icon)}</g></svg>`;
  const setIcon = (icon: IconName): void => { el.innerHTML = svg(icon); el.dataset.icon = icon; };
  const setLabel = (label: string): void => el.setAttribute('aria-label', label);
  setIcon(opts.icon); setLabel(opts.label);
  return { el, setIcon, setLabel };
}
