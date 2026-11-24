// Stacked Enveloped logo: emblem ABOVE wordmark, one identity on light and dark backgrounds.
// PROVISIONAL: redrawn from the concept 09 double-E emblem / concept 20 wordmark vectors used in the Christmas template
// (templates/christmas-magic/.../ui/brand.ts). Final supplied brand artwork is still pending.
//  - `full` keeps the four-prong emblem for large placements (footer).
//  - `compact` is an optical small-size cut of the same emblem: two bolder prongs per side and a larger star, so it
//    stays recognisable at header size instead of turning into hairlines.
const STAR = (r: number) => {
  const c = 20, i = r * 0.3;
  return `M32 ${c - r} L${32 + i} ${c - i} L${32 + r} ${c} L${32 + i} ${c + i} L32 ${c + r} L${32 - i} ${c + i} L${32 - r} ${c} L${32 - i} ${c - i} Z`;
};

const FULL = `<path class="brand__ink" d="M5 4 L19 8 V12 H24 V15 H19 V18.5 H24 V21.5 H19 V25 H24 V28 H19 V32 L5 36 Z"/>
  <path class="brand__ink" d="M59 4 L45 8 V12 H40 V15 H45 V18.5 H40 V21.5 H45 V25 H40 V28 H45 V32 L59 36 Z"/>
  <path class="brand__star" d="${STAR(6.5)}"/>`;

const COMPACT = `<path class="brand__ink" d="M3 3.5 L21 8 V12.5 H27.5 V17 H21 V23 H27.5 V27.5 H21 V32 L3 36.5 Z"/>
  <path class="brand__ink" d="M61 3.5 L43 8 V12.5 H36.5 V17 H43 V23 H36.5 V27.5 H43 V32 L61 36.5 Z"/>
  <path class="brand__star" d="${STAR(7.5)}"/>`;

const emblem = (cut: 'full' | 'compact') =>
  `<svg class="brand__emblem" viewBox="0 0 64 40" aria-hidden="true" focusable="false">${cut === 'full' ? FULL : COMPACT}</svg>`;

const WORDMARK = '<span class="brand__word" aria-hidden="true"><span class="brand__e">E<svg class="brand__tick" viewBox="0 0 10 5" focusable="false"><path d="M1 1 L5 4 L9 1"/></svg></span>nveloped</span>';

export function brandLogo(size: 'sm' | 'lg' = 'sm', tone: 'ink' | 'light' = 'ink'): string {
  const cut = size === 'lg' ? 'full' : 'compact';
  return `<span class="brand brand--${size} brand--${tone}" role="img" aria-label="Enveloped">${emblem(cut)}${WORDMARK}</span>`;
}
