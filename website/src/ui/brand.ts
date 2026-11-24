// Stacked Enveloped logo: emblem ABOVE wordmark, the same treatment in the header, drawer and footer.
// PROVISIONAL, derived from the approved references used in the Christmas template (concept 09 "double-E gateway"
// emblem, concept 20 wordmark; templates/christmas-magic/.../ui/brand.ts). The earlier redraw used tapering
// trapezoid panels with four prongs, which read as a bow or curtains at small sizes. This cut keeps the reference's
// idea (two mirrored E's facing each other across a four-point star, like a gateway) but draws them as upright
// three-armed E letterforms with a slight door perspective, so they read as letters. Final supplied brand artwork
// is still pending; this is not a new approved brand.
const STAR = (r: number) => {
  const c = 20, i = r * 0.3;
  return `M32 ${c - r} L${32 + i} ${c - i} L${32 + r} ${c} L${32 + i} ${c + i} L32 ${c + r} L${32 - i} ${c + i} L${32 - r} ${c} L${32 - i} ${c - i} Z`;
};

/** One E facing the centre: spine on the outside (taller), three arms reaching in (slightly shorter: perspective). */
const E_LEFT = 'M6 4 L25 6.4 V12 L15 11.4 V17.2 L22.5 17.6 V22.4 L15 22.8 V28.6 L25 28 V33.6 L6 36 Z';
const E_RIGHT = 'M58 4 L39 6.4 V12 L49 11.4 V17.2 L41.5 17.6 V22.4 L49 22.8 V28.6 L39 28 V33.6 L58 36 Z';

const EMBLEM_PATHS = `<path class="brand__ink" d="${E_LEFT}"/><path class="brand__ink" d="${E_RIGHT}"/><path class="brand__star" d="${STAR(5.6)}"/>`;

const emblem = () => `<svg class="brand__emblem" viewBox="0 0 64 40" aria-hidden="true" focusable="false">${EMBLEM_PATHS}</svg>`;

const WORDMARK = '<span class="brand__word" aria-hidden="true"><span class="brand__e">E<svg class="brand__tick" viewBox="0 0 10 5" focusable="false"><path d="M1 1 L5 4 L9 1"/></svg></span>nveloped</span>';

export function brandLogo(size: 'sm' | 'lg' = 'sm', tone: 'ink' | 'light' = 'ink'): string {
  return `<span class="brand brand--${size} brand--${tone}" role="img" aria-label="Enveloped">${emblem()}${WORDMARK}</span>`;
}
