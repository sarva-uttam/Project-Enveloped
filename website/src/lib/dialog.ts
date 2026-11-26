// Close a native <dialog> with a short exit animation. The dialog closes immediately for reduced motion, and a
// fallback timer guarantees it closes even if the animation never reports its end.
import { prefersReducedMotion } from './dom';

export function closeDialog(d: HTMLDialogElement): void {
  if (!d.open || d.classList.contains('is-closing')) return;
  if (prefersReducedMotion() || typeof d.getAnimations !== 'function') { d.close(); return; }
  d.classList.add('is-closing');
  let done = false;
  const finish = () => { if (done) return; done = true; d.classList.remove('is-closing'); d.close(); };
  d.addEventListener('animationend', (e) => { if (e.target === d) finish(); }, { once: true });
  window.setTimeout(finish, 260);
}

