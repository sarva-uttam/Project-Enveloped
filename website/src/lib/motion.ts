// Shared motion language. Signature: paper and envelopes. Reveals, a tactile press with one gleam, the favourite pop
// and a small token (envelope or heart) that flies between related controls. Everything fails open: content is visible
// unless JS has confirmed it can reveal it, movement pauses in hidden tabs, and reduced motion skips decoration.
import { prefersReducedMotion } from './dom';

let observer: IntersectionObserver | null = null;

export function initMotion(): void {
  const docEl = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches) docEl.dataset.motion = 'reduce';
  reduce.addEventListener('change', () => {
    if (reduce.matches) {
      docEl.dataset.motion = 'reduce';
      document.querySelectorAll('[data-reveal]').forEach((n) => n.classList.add('is-revealed'));
    } else delete docEl.dataset.motion;
  });
  if ('IntersectionObserver' in window && !prefersReducedMotion()) {
    observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('is-revealed');
        observer?.unobserve(e.target);
      }
    }, { rootMargin: '0px 0px -4% 0px', threshold: 0.05 });
    docEl.classList.add('motion-ready');
  }
  // Pause every looping animation while the tab is hidden.
  document.addEventListener('visibilitychange', () => docEl.classList.toggle('is-tab-hidden', document.hidden));
  document.addEventListener('pointerdown', onPress, { passive: true });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') onPress(e);
  });
  initCardTilt();
}

/** Observe reveal targets in a freshly rendered page. Staggered children get an index for CSS delays. */
export function revealIn(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('[data-stagger]').forEach((group) => {
    Array.from(group.children).forEach((child, i) => {
      (child as HTMLElement).style.setProperty('--i', String(Math.min(i, 6)));
      child.setAttribute('data-reveal', '');
    });
  });
  const targets = root.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-revealed)');
  if (!observer) { targets.forEach((t) => t.classList.add('is-revealed')); return; }
  targets.forEach((t) => observer!.observe(t));
}

function onPress(e: Event): void {
  const btn = (e.target as Element | null)?.closest?.('.btn, .chip, .key');
  if (!btn || prefersReducedMotion() || btn.classList.contains('is-unavailable')) return;
  btn.classList.remove('is-gleaming');
  void (btn as HTMLElement).offsetWidth;
  btn.classList.add('is-gleaming');
  window.setTimeout(() => btn.classList.remove('is-gleaming'), 650);
}

/** Cards lean slightly toward a fine pointer. Touch gets the press response from CSS instead. */
function initCardTilt(): void {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let raf = 0;
  document.addEventListener('pointermove', (e) => {
    const link = (e.target as Element | null)?.closest?.<HTMLElement>('.card__link');
    if (!link || prefersReducedMotion()) return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const r = link.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      link.style.setProperty('--tx', `${(x * 7).toFixed(2)}deg`);
      link.style.setProperty('--ty', `${(-y * 7).toFixed(2)}deg`);
    });
  }, { passive: true });
  document.addEventListener('pointerout', (e) => {
    const link = (e.target as Element | null)?.closest?.<HTMLElement>('.card__link');
    if (link && !link.contains(e.relatedTarget as Node | null)) { link.style.removeProperty('--tx'); link.style.removeProperty('--ty'); }
  }, { passive: true });
}

export function popHeart(btn: HTMLElement): void {
  if (prefersReducedMotion()) return;
  btn.classList.remove('is-popping');
  void btn.offsetWidth;
  btn.classList.add('is-popping');
  window.setTimeout(() => btn.classList.remove('is-popping'), 650);
}

const TOKENS = {
  envelope: { w: 44, h: 31, ms: 620, svg: '<svg viewBox="0 0 44 31" aria-hidden="true"><defs><linearGradient id="fe-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2552b"/><stop offset="1" stop-color="#c13a1b"/></linearGradient></defs><rect x="1" y="1" width="42" height="29" rx="3.5" fill="url(#fe-g)"/><path d="M1.6 29 L17 15.5 M42.4 29 L27 15.5" stroke="#a42c13" stroke-width="1.2" fill="none"/><path d="M2 2.5 L22 18 L42 2.5" fill="#ef6a37" stroke="#b73316" stroke-width="1.2" stroke-linejoin="round"/><circle cx="22" cy="17" r="4" fill="#f4c27c"/></svg>' },
  heart: { w: 22, h: 22, ms: 520, svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3s-7.6-4.6-9.2-9.4C1.7 7.4 3.9 4.2 7.3 4.2c2 0 3.6 1.1 4.7 2.8 1.1-1.7 2.7-2.8 4.7-2.8 3.4 0 5.6 3.2 4.5 6.7-1.6 4.8-9.2 9.4-9.2 9.4z" fill="#c8381a"/></svg>' },
} as const;

/**
 * A small token lifts from `from`, travels a short arc and settles into `to`, which acknowledges it. Decorative and
 * non-blocking: the caller has already opened or saved whatever the action does. Returns false when skipped.
 */
export function flyTo(from: Element, to: Element | null, kind: keyof typeof TOKENS, onLand?: () => void): boolean {
  if (prefersReducedMotion() || !to || typeof Element.prototype.animate !== 'function') return false;
  const a = from.getBoundingClientRect();
  const r = to.getBoundingClientRect();
  // If the destination sits in a dialog that is still sliding in, aim for where it will settle, not where it starts.
  const host = to.closest('dialog');
  const m = host ? new DOMMatrix(getComputedStyle(host).transform) : null;
  const b = m && !m.isIdentity ? { left: r.left - m.m41, top: r.top - m.m42, width: r.width, height: r.height } : r;
  if ((!b.width && !b.height) || (!a.width && !a.height)) return false;
  const tk = TOKENS[kind];
  const el = document.createElement('div');
  el.className = `flying-token flying-token--${kind}`;
  el.style.width = `${tk.w}px`;
  el.style.height = `${tk.h}px`;
  el.innerHTML = tk.svg;
  document.body.append(el);
  // A modal dialog sits in the top layer; a manual popover shown afterwards renders above it.
  if (typeof el.showPopover === 'function') { el.popover = 'manual'; el.showPopover(); }
  const x0 = a.left + a.width / 2 - tk.w / 2, y0 = a.top + a.height / 2 - tk.h / 2;
  const x1 = b.left + b.width / 2 - tk.w / 2, y1 = b.top + b.height / 2 - tk.h / 2;
  const lift = Math.min(110, Math.max(46, Math.abs(y1 - y0) * 0.3));
  const midX = x0 + (x1 - x0) * 0.4, midY = Math.min(y0, y1) - lift;
  const end = kind === 'envelope' ? 0.62 : 0.5;
  const anim = el.animate([
    { transform: `translate(${x0}px, ${y0}px) scale(.55) rotate(0deg)`, opacity: 0 },
    { transform: `translate(${x0}px, ${y0 - 22}px) scale(1) rotate(-10deg)`, opacity: 1, offset: 0.2 },
    { transform: `translate(${midX}px, ${midY}px) scale(1.06) rotate(7deg)`, opacity: 1, offset: 0.55 },
    { transform: `translate(${x1}px, ${y1}px) scale(${end + 0.1}) rotate(0deg)`, opacity: 1, offset: 0.9 },
    { transform: `translate(${x1}px, ${y1 + 3}px) scale(${end}) rotate(0deg)`, opacity: 0 },
  ], { duration: tk.ms, easing: 'cubic-bezier(.33,.7,.3,1)' });
  const done = () => {
    el.remove();
    onLand?.();
    to.classList.add('is-received');
    window.setTimeout(() => to.classList.remove('is-received'), 520);
  };
  anim.onfinish = done;
  anim.oncancel = () => { el.remove(); onLand?.(); };
  return true;
}

type VT = { finished: Promise<void> };
let rearrangeSeq = 0;
type DocVT = Document & { startViewTransition?: (cb: () => void | Promise<void>) => VT };

/**
 * Rearrange a set of cards smoothly: each element matching `selector` keeps its own view-transition-name (from
 * `data-card`) for this transition only, so filter changes slide cards into their new places. Names are cleared
 * afterwards so they never collide with the page-level card-to-detail morph.
 */
export function rearrange(scope: HTMLElement, selector: string, update: () => void): void {
  const doc = document as DocVT;
  if (prefersReducedMotion() || typeof doc.startViewTransition !== 'function') { update(); return; }
  const name = () => scope.querySelectorAll<HTMLElement>(selector).forEach((el) => { el.style.viewTransitionName = `card-${el.dataset.card}`; });
  const clear = () => scope.querySelectorAll<HTMLElement>(selector).forEach((el) => { el.style.viewTransitionName = ''; });
  name();
  document.documentElement.dataset.vt = 'rearrange';
  const token = ++rearrangeSeq;
  const vt = doc.startViewTransition(() => { update(); name(); });
  // Only the latest transition cleans up, so rapid taps never fall back to the page slide mid-way.
  vt.finished.finally(() => { if (token !== rearrangeSeq) return; clear(); delete document.documentElement.dataset.vt; });
}
