// Stacked Enveloped logo: emblem ABOVE wordmark. Adapted from the Christmas template's redrawn concept vectors
// (templates/christmas-magic/.../ui/brand.ts). Provisional: final supplied brand artwork is still pending.
const EMBLEM = `<svg class="brand__emblem" viewBox="0 0 64 40" aria-hidden="true" focusable="false">
  <path class="brand__ink" d="M5 4 L19 8 V12 H24 V15 H19 V18.5 H24 V21.5 H19 V25 H24 V28 H19 V32 L5 36 Z"/>
  <path class="brand__ink" d="M59 4 L45 8 V12 H40 V15 H45 V18.5 H40 V21.5 H45 V25 H40 V28 H45 V32 L59 36 Z"/>
  <path class="brand__star" d="M32 13.5 L33.4 18.6 L38.5 20 L33.4 21.4 L32 26.5 L30.6 21.4 L25.5 20 L30.6 18.6 Z"/>
</svg>`;

const WORDMARK = '<span class="brand__word" aria-hidden="true"><span class="brand__e">E<svg class="brand__tick" viewBox="0 0 10 5" focusable="false"><path d="M1 1 L5 4 L9 1"/></svg></span>nveloped</span>';

export function brandLogo(size: 'sm' | 'lg' = 'sm', tone: 'ink' | 'light' = 'ink'): string {
  return `<span class="brand brand--${size} brand--${tone}" role="img" aria-label="Enveloped">${EMBLEM}${WORDMARK}</span>`;
}
