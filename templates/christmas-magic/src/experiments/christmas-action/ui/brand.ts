// Discreet stacked Enveloped branding (Step 5): concept 09's double-E gateway emblem centred ABOVE concept 20's
// wordmark (a serif "Enveloped" with a small gold chevron tucked under the E). Redrawn as small inline vectors from
// the supplied concept board (a raster sheet), no new exploration. `light` = evergreen on ivory paper;
// `dark` = ivory with muted gold over the scene. Decorative (aria-hidden) with a text alternative on the wrapper.
export type BrandTone = 'light' | 'dark';

/** Two mirrored door panels shaped as facing E's, with a four-point star in the opening between them. */
const EMBLEM = `<svg class="enEmblem" viewBox="0 0 64 40" aria-hidden="true" focusable="false">
  <path class="enInk" d="M5 4 L19 8 V12 H24 V15 H19 V18.5 H24 V21.5 H19 V25 H24 V28 H19 V32 L5 36 Z"/>
  <path class="enInk" d="M59 4 L45 8 V12 H40 V15 H45 V18.5 H40 V21.5 H45 V25 H40 V28 H45 V32 L59 36 Z"/>
  <path class="enStar" d="M32 13.5 L33.4 18.6 L38.5 20 L33.4 21.4 L32 26.5 L30.6 21.4 L25.5 20 L30.6 18.6 Z"/>
</svg>`;

/** The wordmark: a larger initial E with a small gold chevron accent beneath its middle arm. */
const WORDMARK = '<span class="enWord" aria-hidden="true"><span class="enE">E<svg class="enTick" viewBox="0 0 10 5" focusable="false"><path d="M1 1 L5 4 L9 1"/></svg></span>nveloped</span>';

/** Markup for the stacked logo (for HTML assembled as strings, e.g. the letter). */
export function brandMarkup(tone: BrandTone, extraClass = ''): string {
  return `<div class="enBrand enBrand--${tone}${extraClass ? ` ${extraClass}` : ''}" role="img" aria-label="Enveloped">${EMBLEM}${WORDMARK}</div>`;
}

/** The stacked logo as an element. */
export function createBrandMark(tone: BrandTone, extraClass = ''): HTMLElement {
  const t = document.createElement('template');
  t.innerHTML = brandMarkup(tone, extraClass);
  return t.content.firstElementChild as HTMLElement;
}

/** A fine gold rule with a small four-point star at its centre (ornamental sheet, items 3 and 5). */
export function starDividerMarkup(extraClass = ''): string {
  return `<div class="enDivider${extraClass ? ` ${extraClass}` : ''}" aria-hidden="true"><span></span><svg viewBox="0 0 12 12" focusable="false"><path d="M6 0.5 L7.1 4.9 L11.5 6 L7.1 7.1 L6 11.5 L4.9 7.1 L0.5 6 L4.9 4.9 Z"/></svg><span></span></div>`;
}
