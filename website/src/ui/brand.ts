// The approved supplied envelope/wordmark; no substitute font or double-E emblem.
export function brandLogo(size: 'sm' | 'lg' = 'sm', tone: 'ink' | 'light' = 'ink'): string {
  return `<span class="brand brand--${size} brand--${tone}"><img class="brand__approved" src="/images/brand/logo-stacked-${tone === 'light' ? 'light' : 'colour'}.svg" alt="Enveloped" width="917" height="426"></span>`;
}
