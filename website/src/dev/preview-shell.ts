// Development-only review shell (dev server only; never in the production build).
// On a PC the site is shown inside a centred 384 × 832 portrait frame (an iframe, so media queries, sticky/fixed
// elements, dialogs and scrolling behave exactly as on a phone of that size). A labelled toggle switches to the full
// responsive desktop layout. Real phones (touch, narrow screens) never get the shell and fill the screen.

export type PreviewMode = 'mobile' | 'desktop';
const KEY = 'enveloped.dev.preview';
const FRAME_W = 384;
const FRAME_H = 832;

export const isFramed = (): boolean => window.self !== window.top;

function isDesktopScreen(): boolean {
  return matchMedia('(min-width: 700px) and (hover: hover) and (pointer: fine)').matches;
}

export function previewMode(): PreviewMode {
  const q = new URLSearchParams(location.search).get('preview');
  if (q === 'mobile' || q === 'desktop') return q;
  try { return localStorage.getItem(KEY) === 'desktop' ? 'desktop' : 'mobile'; } catch { return 'mobile'; }
}

function setMode(mode: PreviewMode): void {
  try { localStorage.setItem(KEY, mode); } catch { /* ignore */ }
  const url = new URL(location.href);
  url.searchParams.delete('preview');
  location.replace(url.toString());
}

/** Should this top-level page show the mobile frame instead of booting the site? */
export function shouldShowFrame(): boolean {
  return !isFramed() && isDesktopScreen() && previewMode() === 'mobile';
}

function toggleHtml(mode: PreviewMode): string {
  const btn = (m: PreviewMode, label: string) =>
    `<button type="button" data-preview-mode="${m}" aria-pressed="${mode === m}">${label}</button>`;
  return `<div class="dev-toggle" role="group" aria-label="Development preview (not part of the website)">
    <span class="dev-toggle__tag">Dev</span>${btn('mobile', 'Mobile preview')}${btn('desktop', 'Desktop preview')}
    <a class="dev-toggle__link" href="/account?demo=1"${mode === 'mobile' ? ' target="dev-frame"' : ''}>Account demo</a></div>`;
}

function bindToggle(root: ParentNode): void {
  root.querySelectorAll<HTMLButtonElement>('[data-preview-mode]').forEach((b) => b.addEventListener('click', () => {
    if (b.getAttribute('aria-pressed') !== 'true') setMode(b.dataset.previewMode as PreviewMode);
  }));
}

/** Replace the page with the centred phone frame showing the current address. */
export function mountFrame(): void {
  document.documentElement.classList.add('dev-shell');
  const src = new URL(location.href);
  src.searchParams.delete('preview');
  document.body.innerHTML = `<div class="dev-stage">
    ${toggleHtml('mobile')}
    <div class="dev-device" data-dev-device>
      <iframe class="dev-frame" name="dev-frame" title="Enveloped website — mobile preview (384 × 832)" src="${src.pathname}${src.search}${src.hash}" width="${FRAME_W}" height="${FRAME_H}"></iframe>
    </div>
    <p class="dev-caption" data-dev-caption></p>
  </div>`;
  bindToggle(document.body);
  const device = document.querySelector<HTMLElement>('[data-dev-device]')!;
  const caption = document.querySelector<HTMLElement>('[data-dev-caption]')!;
  const fit = () => {
    // Scale the whole frame (not the page inside it) so the full 384 × 832 viewport fits shorter screens.
    const scale = Math.min(1, (window.innerHeight - 96) / FRAME_H, (window.innerWidth - 32) / FRAME_W);
    device.style.setProperty('--dev-scale', String(scale));
    caption.textContent = `Mobile preview · 384 × 832${scale < 1 ? ` · shown at ${Math.round(scale * 100)}%` : ''}`;
  };
  fit();
  window.addEventListener('resize', fit);
}

/** Desktop preview: the normal site plus a small floating toggle. */
export function mountDesktopToggle(): void {
  if (isFramed() || !isDesktopScreen()) return;
  const wrap = document.createElement('div');
  wrap.className = 'dev-toggle-float';
  wrap.innerHTML = toggleHtml('desktop');
  document.body.append(wrap);
  bindToggle(wrap);
}

/** Inside the frame: mirror the address and title to the outer page so reloads and copied links keep the page. */
export function mirrorToParent(): void {
  if (!isFramed()) return;
  const sync = () => {
    try {
      window.parent.history.replaceState(null, '', location.pathname + location.search + location.hash);
      window.parent.document.title = document.title;
    } catch { /* not same-origin: ignore */ }
  };
  for (const k of ['pushState', 'replaceState'] as const) {
    const orig = history[k].bind(history);
    history[k] = ((...args: Parameters<History['pushState']>) => { orig(...args); sync(); }) as History['pushState'];
  }
  window.addEventListener('popstate', () => queueMicrotask(sync));
  new MutationObserver(sync).observe(document.querySelector('title')!, { childList: true });
  sync();
}

