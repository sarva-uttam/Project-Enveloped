// Page behaviour for the hero scene: plays only while visible, pauses in hidden tabs, keeps its place across page
// visits (no restart on Back), and shows one composed still under reduced motion.
import { prefersReducedMotion } from '../lib/dom';
import { mountScene, type SceneController } from './scene';

let resumeAt = 0;

export function mountHeroScene(root: ParentNode): { controller: SceneController | null; destroy: () => void } {
  const stage = root.querySelector<HTMLElement>('[data-hero-scene]');
  if (!stage) return { controller: null, destroy: () => {} };
  const still = prefersReducedMotion();
  let c: SceneController;
  try {
    c = mountScene(stage, { still, startAt: resumeAt });
  } catch {
    // The markup's default state is already the meaningful still (open envelope, Christmas Magic visible).
    stage.classList.remove('is-live');
    return { controller: null, destroy: () => {} };
  }
  if (still) return { controller: c, destroy: () => c.destroy() };
  let inView = true;
  const sync = () => (inView && document.visibilityState === 'visible' ? c.play() : c.pause());
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }, { threshold: 0.05 }) : null;
  io?.observe(stage);
  document.addEventListener('visibilitychange', sync);
  sync();
  return {
    controller: c,
    destroy: () => { resumeAt = c.time(); io?.disconnect(); document.removeEventListener('visibilitychange', sync); c.destroy(); },
  };
}

