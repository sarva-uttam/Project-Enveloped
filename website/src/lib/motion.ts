// Shared motion language: scroll reveals, button press + gleam, favourite pop and the envelope flight. Everything
// fails open: content is visible unless JS has confirmed it can reveal it, and reduced motion skips decoration.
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
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    docEl.classList.add('motion-ready');
  }
  document.addEventListener('pointerdown', onPress, { passive: true });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') onPress(e);
  });
}

/** Observe reveal targets in a freshly rendered page. Staggered children get an index for CSS delays. */
export function revealIn(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('[data-stagger]').forEach((group) => {
    Array.from(group.children).forEach((child, i) => {
      (child as HTMLElement).style.setProperty('--i', String(Math.min(i, 8)));
      child.setAttribute('data-reveal', '');
    });
  });
  const targets = root.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-revealed)');
  if (!observer) { targets.forEach((t) => t.classList.add('is-revealed')); return; }
  targets.forEach((t) => observer!.observe(t));
}

function onPress(e: Event): void {
  const btn = (e.target as Element | null)?.closest?.('.btn, .chip, .icon-btn');
  if (!btn || prefersReducedMotion()) return;
  btn.classList.remove('is-gleaming');
  void (btn as HTMLElement).offsetWidth;
  btn.classList.add('is-gleaming');
  window.setTimeout(() => btn.classList.remove('is-gleaming'), 600);
}

export function popHeart(btn: HTMLElement): void {
  if (prefersReducedMotion()) return;
  btn.classList.remove('is-popping');
  void btn.offsetWidth;
  btn.classList.add('is-popping');
  window.setTimeout(() => btn.classList.remove('is-popping'), 650);
}

const ENVELOPE_SVG = '<svg viewBox="0 0 40 28" aria-hidden="true"><rect x="1" y="1" width="38" height="26" rx="3" fill="#fff8f2" stroke="#c8381a" stroke-width="2"/><path d="M2 3 L20 16 L38 3" fill="none" stroke="#c8381a" stroke-width="2" stroke-linejoin="round"/><circle cx="20" cy="16" r="3.2" fill="#f08a24"/></svg>';

/**
 * A small envelope lifts from `from`, travels a short curved path and settles at `to`. Purely decorative and
 * non-blocking: the caller opens the destination immediately.
 */
export function flyEnvelope(from: Element, to: Element | null): void {
  if (prefersReducedMotion() || !to || typeof Element.prototype.animate !== 'function') return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  if (!b.width && !b.height) return;
  const el = document.createElement('div');
  el.className = 'flying-envelope';
  el.innerHTML = ENVELOPE_SVG;
  document.body.append(el);
  // A modal dialog sits in the top layer; a manual popover shown afterwards renders above it.
  if (typeof el.showPopover === 'function') { el.popover = 'manual'; el.showPopover(); }
  const w = 40, h = 28;
  const x0 = a.left + a.width / 2 - w / 2, y0 = a.top + a.height / 2 - h / 2;
  const x1 = b.left + b.width / 2 - w / 2, y1 = b.top + b.height / 2 - h / 2;
  const lift = Math.min(120, Math.max(60, Math.abs(y1 - y0) * 0.35));
  const midX = x0 + (x1 - x0) * 0.45, midY = Math.min(y0, y1) - lift;
  const anim = el.animate([
    { transform: `translate(${x0}px, ${y0}px) scale(.6) rotate(0deg)`, opacity: 0 },
    { transform: `translate(${x0}px, ${y0 - 18}px) scale(1) rotate(-8deg)`, opacity: 1, offset: 0.18 },
    { transform: `translate(${midX}px, ${midY}px) scale(1.05) rotate(6deg)`, opacity: 1, offset: 0.55 },
    { transform: `translate(${x1}px, ${y1}px) scale(.9) rotate(0deg)`, opacity: 1, offset: 0.92 },
    { transform: `translate(${x1}px, ${y1}px) scale(.8) rotate(0deg)`, opacity: 0 },
  ], { duration: 560, easing: 'cubic-bezier(.3,.7,.3,1)' });
  const done = () => { el.remove(); to.classList.add('is-received'); window.setTimeout(() => to.classList.remove('is-received'), 500); };
  anim.onfinish = done;
  anim.oncancel = () => el.remove();
}
