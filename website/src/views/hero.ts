// The signature hero: a layered paper envelope. The seal releases, the flap opens on its hinge with its lining
// showing, warm light escapes and the portrait invitation rises out of the pocket and settles. The template image
// itself never moves inside its frame; only the paper around it does. Browsing is usable throughout: nothing here
// blocks input, and the whole sequence is skipped under reduced motion.
import { findTemplate, srcset, defaultSrc } from '../content/catalogue';
import { esc } from '../lib/dom';
import { prefersReducedMotion } from '../lib/dom';

const FEATURE = 'christmas-magic';

export function heroStage(): string {
  const t = findTemplate(FEATURE)!;
  const set = srcset(t.card) ?? '';
  return `<div class="hero-stage" data-hero-stage>
    <div class="hs-glow" aria-hidden="true"></div>
    <div class="hs-tilt" data-hero-tilt>
      <div class="env" aria-hidden="true">
        <div class="env__shadow"></div>
        <div class="env__back"></div>
        <div class="env__liner"></div>
        <div class="env__light"></div>
        <span class="env__flecks">${'<i></i>'.repeat(6)}</span>
        <a class="env__card" href="/templates/${FEATURE}" data-morph="tpl-${FEATURE}" tabindex="-1">
          <span class="env__card-float"><img src="${esc(defaultSrc(t.card))}" srcset="${esc(set)}" sizes="(min-width: 900px) 260px, 50vw" alt="" width="500" height="700" fetchpriority="high" decoding="async" data-morph-key="tpl-${FEATURE}"></span>
        </a>
        <div class="env__pocket"><span class="env__side env__side--l"></span><span class="env__side env__side--r"></span><span class="env__bottom"></span></div>
        <div class="env__flap"><span class="env__flap-out"></span><span class="env__flap-in"></span></div>
        <div class="env__seal"><span class="env__seal-half env__seal-half--l"></span><span class="env__seal-half env__seal-half--r"></span><svg viewBox="0 0 24 24" class="env__seal-mark"><path d="M12 4.5l1.6 5.9 5.9 1.6-5.9 1.6L12 19.5l-1.6-5.9L4.5 12l5.9-1.6z"/></svg></div>
      </div>
    </div>
    <p class="hero-caption"><a href="/templates/${FEATURE}" data-morph="tpl-${FEATURE}">${esc(t.name)}</a><span aria-hidden="true"> · </span><span>available now · still image</span></p>
  </div>`;
}

/** Start the opening once, pause idle movement when the hero is off screen or the tab is hidden, add pointer tilt. */
export function mountHero(root: HTMLElement): () => void {
  const stage = root.querySelector<HTMLElement>('[data-hero-stage]');
  if (!stage) return () => {};
  const offs: Array<() => void> = [];
  if (prefersReducedMotion()) {
    stage.classList.add('is-open', 'is-settled');
  } else {
    // Two frames so the closed state paints before the transition starts.
    requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.add('is-open')));
    const settle = window.setTimeout(() => stage.classList.add('is-settled'), 1900);
    offs.push(() => clearTimeout(settle));
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([e]) => stage.classList.toggle('is-paused', !e.isIntersecting));
    io.observe(stage);
    offs.push(() => io.disconnect());
  }
  const tilt = stage.querySelector<HTMLElement>('[data-hero-tilt]');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  if (tilt && fine.matches) {
    const hero = stage.closest<HTMLElement>('.hero') ?? stage;
    let raf = 0;
    const move = (e: PointerEvent) => {
      if (prefersReducedMotion()) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = stage.getBoundingClientRect();
        const x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 1.2)));
        const y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 1.2)));
        tilt.style.setProperty('--ry', `${(x * 6).toFixed(2)}deg`);
        tilt.style.setProperty('--rx', `${(-y * 4).toFixed(2)}deg`);
      });
    };
    const leave = () => { tilt.style.setProperty('--ry', '0deg'); tilt.style.setProperty('--rx', '0deg'); };
    hero.addEventListener('pointermove', move);
    hero.addEventListener('pointerleave', leave);
    offs.push(() => { hero.removeEventListener('pointermove', move); hero.removeEventListener('pointerleave', leave); cancelAnimationFrame(raf); });
  }
  return () => offs.forEach((f) => f());
}
