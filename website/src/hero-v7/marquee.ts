// Right-moving occasion marquee (hero prototype v7). One real list of links (the only keyboard stops and the only
// content screen readers hear) followed by hidden copies (tappable, not Tab stops) that make the loop seamless. The row drifts slowly
// to the right with transforms; touching or dragging it, hovering or focusing inside it pauses it, and a visible
// button pauses or resumes it. Under reduced motion the copies are removed and the row is a still, scrollable list.
import { OCCASIONS, TEMPLATES, countByOccasion } from '../content/catalogue';
import { esc, prefersReducedMotion } from '../lib/dom';
import { OCCASION_ICON } from '../ui/icons';

const SPEED = 26; // px per second
const RESUME_AFTER = 2200; // ms after the last touch or drag

type State = 0 | 1 | 2;
// Compact visible labels; accessible names retain the full occasion and availability.
const LABEL = ['Ready', 'Concept', 'Custom'] as const;

function items(): string {
  const state = (slug: string): State => TEMPLATES.some((t) => t.occasion === slug && t.availability === 'available') ? 0 : countByOccasion(TEMPLATES, slug) ? 1 : 2;
  const list = OCCASIONS.filter((o) => ['new-year', 'christmas', 'divali', 'eid-ul-fitr', 'chinese-spring-festival', 'weddings', 'birthdays', 'graduation'].includes(o.slug));
  return list.map((o) => {
    const st = state(o.slug);
    const href = st === 2 ? '/custom' : `/templates?occasion=${o.slug}`;
    const visibleName = o.slug === 'chinese-spring-festival' ? 'Chinese New Year' : o.name;
    const fullStatus = st === 0 ? 'Ready to personalise' : st === 1 ? 'Design concept' : 'Custom request';
    return `<li><a aria-label="${esc(o.name)} · ${fullStatus}" class="mq__chip mq__chip--s${st}" href="${href}"><span class="mq__icon">${OCCASION_ICON[o.slug] ?? ''}</span><span class="mq__name">${esc(visibleName)}</span><span class="mq__state">${LABEL[st]}</span></a></li>`;
  }).join('');
}

export function marqueeHtml(): string {
  return `<section class="mq" aria-labelledby="mq-label" data-mq>
  <div class="container mq__head">
    <p class="mq__label" id="mq-label">Celebrations in Mauritius</p>
    <button class="mq__toggle" type="button" data-mq-toggle><span class="mq__toggle-icon" aria-hidden="true"></span><span data-mq-toggle-text>Pause</span></button>
  </div>
  <div class="mq__viewport" data-mq-viewport>
    <div class="mq__track" data-mq-track><ul class="mq__set" data-mq-set>${items()}</ul></div>
  </div>
</section>`;
}

export interface MarqueeController { offset(): number; running(): boolean; paused(): boolean; destroy(): void }

export function mountMarquee(root: HTMLElement): MarqueeController {
  const viewport = root.querySelector<HTMLElement>('[data-mq-viewport]')!;
  const track = root.querySelector<HTMLElement>('[data-mq-track]')!;
  const set = root.querySelector<HTMLElement>('[data-mq-set]')!;
  const toggle = root.querySelector<HTMLButtonElement>('[data-mq-toggle]')!;
  const toggleText = root.querySelector<HTMLElement>('[data-mq-toggle-text]')!;
  if (prefersReducedMotion()) {
    root.classList.add('is-still');
    toggle.hidden = true;
    return { offset: () => 0, running: () => false, paused: () => true, destroy() { /* nothing running */ } };
  }
  root.classList.add('is-moving');

  let disposed = false;
  let setW = 0, x = 0, raf = 0, last = 0;
  let userPaused = false, hovering = false, focused = false, touching = false, inView = true;
  let resumeTimer = 0;

  // Enough hidden copies that the row always covers the viewport twice (no blank gap while wrapping).
  function layout() {
    if (disposed || !root.isConnected) return;
    track.querySelectorAll('[data-mq-copy]').forEach((n) => n.remove());
    setW = set.getBoundingClientRect().width;
    const copies = Math.max(1, Math.ceil((viewport.clientWidth * 2) / Math.max(1, setW)));
    for (let i = 0; i < copies; i++) {
      const c = set.cloneNode(true) as HTMLElement;
      c.removeAttribute('data-mq-set'); c.setAttribute('data-mq-copy', '');
      // Hidden from screen readers and out of the tab order, but still tappable (inert would block taps).
      c.setAttribute('aria-hidden', 'true');
      c.querySelectorAll('a').forEach((a) => a.setAttribute('tabindex', '-1'));
      track.appendChild(c);
    }
    x = ((x % setW) + setW) % setW;
    paint();
  }
  // The track starts one set to the left; moving right means x grows, wrapping every set width.
  const paint = () => { track.style.transform = `translate3d(${(x - setW).toFixed(2)}px, 0, 0)`; };
  const shouldRun = () => !userPaused && !hovering && !focused && !touching && inView && document.visibilityState === 'visible';
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    x = (x + SPEED * dt) % setW;
    paint();
    raf = requestAnimationFrame(frame);
  };
  const sync = () => {
    if (shouldRun() && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    else if (!shouldRun() && raf) { cancelAnimationFrame(raf); raf = 0; }
    root.classList.toggle('is-paused', userPaused);
  };

  toggle.addEventListener('click', () => {
    userPaused = !userPaused;
    toggleText.textContent = userPaused ? 'Play' : 'Pause';
    toggle.setAttribute('aria-label', userPaused ? 'Play the moving occasions' : 'Pause the moving occasions');
    sync();
  });
  toggle.setAttribute('aria-label', 'Pause the moving occasions');
  viewport.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovering = true; sync(); } });
  viewport.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { hovering = false; sync(); } });

  // Keyboard: pause while focus is inside, and bring a focused chip fully into view.
  // (Only keyboard focus: a tap also focuses a link, and must neither pause the row for good nor move it.)
  viewport.addEventListener('focusin', (e) => {
    if (!(e.target as HTMLElement).matches(':focus-visible')) return;
    focused = true; sync();
    const r = (e.target as HTMLElement).getBoundingClientRect(), v = viewport.getBoundingClientRect();
    const pad = 16;
    if (r.left < v.left + pad) x += v.left + pad - r.left; else if (r.right > v.right - pad) x -= r.right - (v.right - pad);
    x = ((x % setW) + setW) % setW; paint();
  });
  viewport.addEventListener('focusout', (e) => { if (!viewport.contains(e.relatedTarget as Node)) { focused = false; sync(); } });

  // Touch or mouse drag: pauses, lets the visitor move the row by hand, resumes a little after they let go.
  let dragX = 0, dragging = false, moved = 0;
  viewport.addEventListener('pointerdown', (e) => {
    touching = true; dragging = true; dragX = e.clientX; moved = 0; clearTimeout(resumeTimer); sync();
  });
  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return;
    const d = e.clientX - dragX; dragX = e.clientX; moved += Math.abs(d);
    x = (((x + d) % setW) + setW) % setW; paint();
  };
  window.addEventListener('pointermove', onPointerMove);
  const release = () => {
    if (!dragging) return;
    dragging = false;
    resumeTimer = window.setTimeout(() => { touching = false; sync(); }, RESUME_AFTER);
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  // A drag is not a tap: do not follow the link under the finger after dragging.
  viewport.addEventListener('click', (e) => { if (moved > 8) { e.preventDefault(); moved = 0; } }, true);

  const io = 'IntersectionObserver' in window ? new IntersectionObserver(([en]) => { inView = en.isIntersecting; sync(); }) : null;
  io?.observe(root);
  document.addEventListener('visibilitychange', sync);
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => layout()) : null;
  ro?.observe(viewport);
  layout();
  sync();
  document.fonts?.ready.then(() => layout()).catch(() => { /* keep the first layout */ });

  return {
    offset: () => x, running: () => raf !== 0, paused: () => userPaused,
    destroy() { disposed = true; clearTimeout(resumeTimer); window.removeEventListener('pointermove', onPointerMove); cancelAnimationFrame(raf); io?.disconnect(); ro?.disconnect(); document.removeEventListener('visibilitychange', sync); window.removeEventListener('pointerup', release); window.removeEventListener('pointercancel', release); },
  };
}

