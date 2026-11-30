// Small History API router. Responsibilities:
// - intercept internal links, keep browser Back/Forward working;
// - remember each history entry's scroll position so returning from a template restores the browsing position;
// - run page changes through the View Transitions API when available (card image -> detail image, shallow paper
//   slide), falling back to an instant swap. Navigation never waits for decoration to finish.
import { prefersReducedMotion } from './dom';

export interface View {
  title: string;
  description: string;
  html: string;
  /** Called after the HTML is in the page. May return a cleanup function, or a cleanup plus an in-place updater. */
  mount?: (root: HTMLElement) => void | (() => void) | Mounted;
  /**
   * Views of the same family (for example the account studio's tabs) are not rebuilt when moving between them: the
   * mounted view's `update` receives the new route and changes only what differs. No page transition, scroll reset or
   * heading focus happens, so a tab switch keeps the header, the scroll position and the focused tab.
   */
  family?: string;
  /** A focused task screen (for example editing the profile): the site footer is hidden while it is shown. */
  focused?: boolean;
}

export interface Mounted {
  destroy?: () => void;
  update?: (ctx: RouteContext) => void;
}

export interface RouteContext {
  path: string;
  params: Record<string, string>;
  query: URLSearchParams;
}

export interface Route {
  pattern: RegExp;
  keys?: string[];
  view: (ctx: RouteContext) => View;
}

interface EntryState { idx: number; scroll: number; from?: string }

type ViewTransitionLike = { finished: Promise<void>; updateCallbackDone: Promise<void>; ready?: Promise<void> };
type DocWithVT = Document & { startViewTransition?: (cb: () => void) => ViewTransitionLike };

export interface RouterOptions {
  root: HTMLElement;
  routes: Route[];
  notFound: (ctx: RouteContext) => View;
  /** Called after each render (header state, dialogs, reveals). */
  afterRender?: (ctx: RouteContext) => void;
  /** Called before each render (close dialogs, etc.). */
  beforeRender?: () => void;
}

export class Router {
  private cleanup: (() => void) | null = null;
  private family: string | null = null;
  private quiet = false;
  private updater: ((ctx: RouteContext) => void) | null = null;
  private idx = 0;
  private morphKey: string | null = null;
  /** The image inside the tapped link, so a page with two copies of a design morphs from the one that was tapped. */
  private morphSource: HTMLElement | null = null;
  private rendering = Promise.resolve();
  private firstRender = true;
  /** Asked before leaving the current page; returns false to stay (see setLeaveGuard). */
  private leaveGuard: (() => boolean | Promise<boolean>) | null = null;
  private restoring = false;
  private asking = false;

  constructor(private readonly opts: RouterOptions) {}

  start(): void {
    history.scrollRestoration = 'manual';
    const st = history.state as EntryState | null;
    this.idx = typeof st?.idx === 'number' ? st.idx : 0;
    history.replaceState({ idx: this.idx, scroll: st?.scroll ?? 0 } satisfies EntryState, '');
    document.addEventListener('click', (e) => this.onClick(e));
    window.addEventListener('popstate', (e) => {
      const next = (e.state as EntryState | null) ?? { idx: 0, scroll: 0 };
      // Back/Forward away from a page with unsaved changes: step back to it at once, ask, and go on only if the
      // visitor chooses to leave.
      if (this.restoring) { this.restoring = false; return; }
      if (this.leaveGuard) {
        const delta = next.idx - this.idx;
        this.restoring = true;
        history.go(-delta);
        void this.mayLeave().then((leave) => { if (leave) history.go(delta); });
        return;
      }
      const dir = next.idx < this.idx ? 'back' : 'forward';
      this.idx = next.idx;
      this.render(dir, next.scroll);
    });
    // Keep the current entry's scroll position up to date (also covers reloads and leaving the site).
    let t = 0;
    window.addEventListener('scroll', () => {
      clearTimeout(t);
      t = window.setTimeout(() => this.saveScroll(), 120);
    }, { passive: true });
    this.render('none', st?.scroll ?? 0);
  }

  /** The in-site page (path + query) this entry was opened from, or null for a fresh visit or reload. */
  cameFrom(): string | null {
    const st = history.state as EntryState | null;
    return this.idx > 0 && st?.from ? st.from : null;
  }

  /**
   * A page with unsaved changes registers a guard; links, Back/Forward and in-site navigation ask it first (and the
   * browser asks before a reload or leaving the site). The guard is cleared on every page change.
   */
  setLeaveGuard(guard: (() => boolean | Promise<boolean>) | null): void { this.leaveGuard = guard; }

  private async mayLeave(): Promise<boolean> {
    if (!this.leaveGuard) return true;
    if (this.asking) return false;
    this.asking = true;
    try {
      const leave = await this.leaveGuard();
      if (leave) this.leaveGuard = null;
      return leave;
    } finally {
      this.asking = false;
    }
  }

  /** Mark an element key (data-morph-key) that should visually continue into the next page. */
  setMorph(key: string | null): void { this.morphKey = key; }

  /**
   * Rebuilds the current page in place when something it shows has changed (for example the account state): no
   * transition, the scroll position is kept and focus is not moved to the heading.
   */
  refresh(): void {
    this.rendering = this.rendering.then(() => { this.family = null; this.quiet = true; });
    this.render('none', window.scrollY);
  }

  navigate(href: string, opts: { replace?: boolean } = {}): void {
    const url = new URL(href, location.href);
    if (url.origin !== location.origin) { location.href = href; return; }
    const samePage = url.pathname === location.pathname && url.search === location.search;
    // A second tap on the link of the page already shown (or a rapid double tap) must not stack a duplicate entry
    // or start a second transition.
    if (samePage && !url.hash && !opts.replace) {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
      return;
    }
    if (!samePage && this.leaveGuard) {
      void this.mayLeave().then((leave) => { if (leave) this.navigate(href, opts); });
      return;
    }
    if (samePage && url.hash) {
      history.pushState({ idx: ++this.idx, scroll: window.scrollY } satisfies EntryState, '', url);
      this.scrollToHash(url.hash, true);
      return;
    }
    this.saveScroll();
    const from = location.pathname + location.search;
    if (opts.replace) history.replaceState({ idx: this.idx, scroll: 0, from } satisfies EntryState, '', url);
    else history.pushState({ idx: ++this.idx, scroll: 0, from } satisfies EntryState, '', url);
    this.render('forward', 0);
  }

  private saveScroll(): void {
    const st = (history.state as EntryState | null) ?? { idx: this.idx, scroll: 0 };
    history.replaceState({ ...st, scroll: window.scrollY }, '');
  }

  private onClick(e: MouseEvent): void {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.('a');
    if (!a || a.target || a.hasAttribute('download') || a.dataset.external !== undefined) return;
    const href = a.getAttribute('href');
    if (!href || !href.startsWith('/')) return;
    e.preventDefault();
    const key = a.dataset.morph ?? null;
    if (key) {
      this.setMorph(key);
      this.morphSource = a.querySelector<HTMLElement>(`[data-morph-key="${CSS.escape(key)}"]`);
    }
    this.navigate(href);
  }

  private match(path: string): { route: Route | null; params: Record<string, string> } {
    for (const route of this.opts.routes) {
      const m = route.pattern.exec(path);
      if (!m) continue;
      const params: Record<string, string> = {};
      (route.keys ?? []).forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1] ?? ''); });
      return { route, params };
    }
    return { route: null, params: {} };
  }

  private render(direction: 'forward' | 'back' | 'none', scroll: number): void {
    // Serialise renders so rapid taps/back presses cannot interleave two DOM swaps.
    this.rendering = this.rendering.then(() => this.doRender(direction, scroll)).catch((err) => {
      console.error('Page render failed', err);
      this.opts.root.innerHTML = '<section class="container page-error"><h1 tabindex="-1">Something went wrong</h1><p>This page could not be shown. Please <a href="/">return to the homepage</a>.</p></section>';
    });
  }

  private async doRender(direction: 'forward' | 'back' | 'none', scroll: number): Promise<void> {
    const path = location.pathname.replace(/\/+$/, '') || '/';
    const ctx: RouteContext = { path, params: {}, query: new URLSearchParams(location.search) };
    const { route, params } = this.match(path);
    ctx.params = params;
    const view = route ? route.view(ctx) : this.opts.notFound(ctx);
    this.opts.beforeRender?.();

    // Same family (e.g. studio tabs): update in place.
    if (this.updater && view.family && view.family === this.family) {
      this.applyHead(view);
      this.updater(ctx);
      this.opts.afterRender?.(ctx);
      return;
    }

    const root = this.opts.root;
    const doc = document as DocWithVT;
    const animate = direction !== 'none' && !prefersReducedMotion() && typeof doc.startViewTransition === 'function';
    const key = this.morphKey ?? this.currentMorphKey();
    const source = this.morphSource;
    this.morphKey = null;
    this.morphSource = null;

    const swap = async () => {
      this.cleanup?.();
      this.cleanup = null;
      this.leaveGuard = null;
      document.documentElement.classList.toggle('is-focused-task', !!view.focused);
      root.innerHTML = view.html;
      this.applyHead(view);
      const c = view.mount?.(root);
      this.cleanup = typeof c === 'function' ? c : c?.destroy ?? null;
      this.updater = c && typeof c === 'object' ? c.update ?? null : null;
      this.family = view.family ?? null;
      this.opts.afterRender?.(ctx);
      if (location.hash) this.scrollToHash(location.hash, false);
      else window.scrollTo({ top: scroll, left: 0, behavior: 'instant' });
      // Name the new page's target after scrolling, so a page with several copies picks the one in view.
      if (animate && key) nameMorph(root, key, null, true);
      if (!this.firstRender && !this.quiet) focusHeading(root);
      this.firstRender = false;
      this.quiet = false;
      // Returning to a list: make sure the morph target has pixels before the new snapshot is taken.
      if (animate && key) await decodeSoon(root.querySelector<HTMLImageElement>(`img[data-morph-key="${CSS.escape(key)}"]`));
    };

    if (!animate) {
      void swap();
      if (direction !== 'none' && !prefersReducedMotion()) {
        root.classList.remove('page-enter');
        void root.offsetWidth;
        root.classList.add('page-enter');
      }
      return;
    }
    document.documentElement.dataset.nav = direction;
    if (key) nameMorph(root, key, source && source.isConnected ? source : null, true);
    const vt = doc.startViewTransition!(swap);
    // A newer navigation can skip this transition; that is expected, not an error (the page itself still swaps).
    vt.ready?.catch(() => {});
    await vt.updateCallbackDone;
    vt.finished.finally(() => {
      clearMorph();
      delete document.documentElement.dataset.nav;
    });
  }

  private applyHead(view: View): void {
    document.title = view.title ? `${view.title} · Enveloped` : 'Enveloped — personalised 3D invitations and wishes';
    setMeta('description', view.description);
    setMeta('og:title', document.title, 'property');
    setMeta('og:description', view.description, 'property');
  }

  /** When leaving a template page, its main image continues into the matching card. */
  private currentMorphKey(): string | null {
    const el = this.opts.root.querySelector<HTMLElement>('[data-morph-key][data-morph-primary]');
    return el?.dataset.morphKey ?? null;
  }

  scrollToHash(hash: string, smooth: boolean): void {
    const id = decodeURIComponent(hash.slice(1));
    const el = id ? document.getElementById(id) : null;
    if (!el) return;
    el.querySelectorAll('[data-reveal]').forEach((n) => n.classList.add('is-revealed'));
    if (el.hasAttribute('data-reveal')) el.classList.add('is-revealed');
    el.scrollIntoView({ behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'instant', block: 'start' });
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  }
}

function nameMorph(root: HTMLElement, key: string, preferred: HTMLElement | null = null, inView = false): void {
  clearMorph();
  const all = Array.from(root.querySelectorAll<HTMLElement>(`[data-morph-key="${CSS.escape(key)}"]`));
  const visible = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0; };
  const el = preferred ?? (inView ? all.find(visible) : undefined) ?? all[0];
  if (!el) return;
  el.style.viewTransitionName = 'template-art';
  if (el instanceof HTMLImageElement && el.loading === 'lazy') el.loading = 'eager';
}

/** Wait for an image to decode, but never hold navigation for more than ~150 ms. */
function decodeSoon(img: HTMLImageElement | null): Promise<void> {
  if (!img || img.complete || typeof img.decode !== 'function') return Promise.resolve();
  return Promise.race([img.decode().catch(() => undefined), new Promise<void>((r) => window.setTimeout(r, 150))]);
}

function clearMorph(): void {
  document.querySelectorAll<HTMLElement>('[data-morph-key]').forEach((el) => { el.style.viewTransitionName = ''; });
}

function focusHeading(root: HTMLElement): void {
  const h = root.querySelector<HTMLElement>('h1');
  if (!h) return;
  if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
  h.focus({ preventScroll: true });
}

function setMeta(name: string, content: string, attr: 'name' | 'property' = 'name'): void {
  let m = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);
  if (!m) { m = document.createElement('meta'); m.setAttribute(attr, name); document.head.append(m); }
  m.content = content;
}

