// "Inside an invitation": a silent recording of the saved Christmas Magic template (captured by e2e/story-capture.mjs,
// without changing the template). Each step settles on one moment of the recording. Choosing a later step plays the
// footage in between at a faster rate and stops exactly on that moment; choosing an earlier step fades and jumps back
// (browsers cannot play video in reverse). The step text follows the moment actually on screen. The video loads only
// near the section, pauses off screen and in hidden tabs, and falls back to the matching still when it cannot play.
// Reduced motion: no video at all, each step shows its still.
import TIMELINE from '../content/story-timeline.json';
import { esc, prefersReducedMotion } from '../lib/dom';

export const STORY_STEPS = [
  { title: 'Open the link', text: 'Guests tap the link on their phone and arrive at a decorated doorway. There is nothing to install.' },
  { title: 'Guided inside', text: 'The camera leads them through the room to the fireplace.' },
  { title: 'Hands reach in', text: 'First-person hands untie the ribbon on a gift.' },
  { title: 'The gift opens', text: 'Inside the box waits an envelope.' },
  { title: 'Your message', text: 'The letter opens with your words and event details. A reply option follows where the design offers it.' },
] as const;

/** Seconds into the recording where each step settles. */
export const STEP_TIMES: readonly number[] = TIMELINE.chapters;
const VIDEO = '/media/story/christmas-journey.webm';
const still = (i: number) => `/media/story/chapter-${i + 1}.jpg`;

/** Fast-forward between steps: the rate that covers the gap in about TARGET_S seconds, within readable limits. */
const TARGET_S = 2.4, MIN_RATE = 1.5, MAX_RATE = 4;
const LOAD_TIMEOUT = 10000;

export type Move = { kind: 'none' } | { kind: 'jump' } | { kind: 'play'; rate: number; from: number };

/** How to get from the frame on screen to a step's moment. Pure, so the rules are unit-tested. */
export function planMove(now: number, target: number): Move {
  const gap = target - now;
  if (Math.abs(gap) < 0.05) return { kind: 'none' };
  if (gap < 0) return { kind: 'jump' };
  const rate = Math.min(MAX_RATE, Math.max(MIN_RATE, gap / TARGET_S));
  // A gap too long even at the highest rate starts closer, so a move never lasts much more than TARGET_S.
  const from = gap / rate > TARGET_S * 1.25 ? target - MAX_RATE * TARGET_S : now;
  return { kind: 'play', rate, from };
}

/** The step whose moment the footage has reached (the text follows what is on screen). */
export function chapterAt(time: number, times: readonly number[] = STEP_TIMES): number {
  let i = 0;
  times.forEach((t, j) => { if (time >= t - 0.05) i = j; });
  return i;
}

export function storySection(): string {
  return `<section class="section story" aria-labelledby="story-title" data-story>
    <div class="container story__inner">
      <div class="story__head">
        <p class="eyebrow eyebrow--night">Inside an invitation</p>
        <h2 id="story-title">Not a card. A small world to open.</h2>
        <p class="story__lead">The scene creates the journey; your personalised message is revealed inside it.</p>
      </div>
      <div class="story__steps" role="tablist" aria-label="How an invitation unfolds">${STORY_STEPS.map((c, i) => `
        <button type="button" role="tab" class="chapter${i === 0 ? ' is-on' : ''}" id="ch-${i}" aria-selected="${i === 0}" aria-controls="story-panel" data-chapter="${i}" tabindex="${i === 0 ? 0 : -1}">
          <span class="chapter__n">${i + 1}</span><span class="chapter__title">${esc(c.title)}</span>
        </button>`).join('')}</div>
      <div class="story__panel" id="story-panel" role="tabpanel" aria-labelledby="ch-0" data-story-panel>
        <div class="device"><div class="device__screen" data-story-screen data-state="idle">
          <img class="device__still" src="${still(0)}" alt="" width="384" height="832" loading="lazy" decoding="async" data-story-still>
          <video class="device__video" muted playsinline disablepictureinpicture disableremoteplayback preload="none" poster="${still(0)}" aria-hidden="true" tabindex="-1" data-story-video></video>
          <span class="device__loading" aria-hidden="true"></span>
        </div></div>
        <div class="story__text">
          <p class="story__step">Step <span data-story-n>1</span> of ${STORY_STEPS.length}</p>
          <h3 data-story-title>${esc(STORY_STEPS[0].title)}</h3>
          <p data-story-text>${esc(STORY_STEPS[0].text)}</p>
          <p class="story__credit">Silent recording of <a href="/templates/christmas-magic">Christmas Magic</a><span class="story__credit-fail" data-story-fail hidden> · showing still images</span></p>
        </div>
      </div>
    </div>
  </section>`;
}

export function mountStory(root: HTMLElement): () => void {
  const section = root.querySelector<HTMLElement>('[data-story]');
  if (!section) return () => {};
  const tabs = Array.from(section.querySelectorAll<HTMLButtonElement>('[data-chapter]'));
  const panel = section.querySelector<HTMLElement>('[data-story-panel]')!;
  const screen = section.querySelector<HTMLElement>('[data-story-screen]')!;
  const video = section.querySelector<HTMLVideoElement>('[data-story-video]')!;
  const img = section.querySelector<HTMLImageElement>('[data-story-still]')!;
  const n = panel.querySelector<HTMLElement>('[data-story-n]')!;
  const title = panel.querySelector<HTMLElement>('[data-story-title]')!;
  const text = panel.querySelector<HTMLElement>('[data-story-text]')!;
  const fail = panel.querySelector<HTMLElement>('[data-story-fail]')!;

  let target = 0, shown = -1, gen = 0, raf = 0, timer = 0, disposed = false;
  let mode: 'stills' | 'video' = prefersReducedMotion() || !video.canPlayType?.('video/webm; codecs="vp9"') ? 'stills' : 'video';
  let ready = false, inView = false;

  const setState = (s: 'idle' | 'loading' | 'ready' | 'stills' | 'moving') => { screen.dataset.state = s; };
  const showText = (i: number) => {
    if (i === shown) return;
    shown = i;
    n.textContent = String(i + 1);
    title.textContent = STORY_STEPS[i].title;
    text.textContent = STORY_STEPS[i].text;
  };
  const showStill = (i: number) => { img.src = still(i); showText(i); };

  const toStills = (failed: boolean) => {
    gen++; cancelAnimationFrame(raf); clearTimeout(timer);
    mode = 'stills';
    video.pause(); video.removeAttribute('src'); video.load();
    fail.hidden = !failed;
    setState('stills');
    showStill(target);
  };

  const settle = (g: number) => {
    if (g !== gen) return;
    cancelAnimationFrame(raf);
    video.pause();
    screen.classList.remove('is-jumping');
    video.currentTime = STEP_TIMES[target];
    showText(target);
    setState('ready');
  };

  const go = (i: number) => {
    target = i;
    if (mode === 'stills') { showStill(i); return; }
    if (!ready) { showText(i); return; } // applied once the video can play
    const g = ++gen;
    cancelAnimationFrame(raf);
    const move = planMove(video.currentTime, STEP_TIMES[i]);
    if (move.kind === 'none') { settle(g); return; }
    if (move.kind === 'jump' || !inView || document.visibilityState !== 'visible') {
      // Back (or off screen): a short fade covers the jump.
      video.pause();
      screen.classList.add('is-jumping');
      window.setTimeout(() => {
        if (g !== gen) return;
        video.addEventListener('seeked', () => { screen.classList.remove('is-jumping'); settle(g); }, { once: true });
        video.currentTime = STEP_TIMES[i];
        showText(i);
      }, 140);
      return;
    }
    video.playbackRate = move.rate;
    setState('moving');
    const end = STEP_TIMES[i];
    const tick = () => {
      if (g !== gen) return;
      showText(chapterAt(video.currentTime));
      if (video.currentTime >= end - 0.02 || video.ended) { settle(g); return; }
      raf = requestAnimationFrame(tick);
    };
    // Play refused (for example in power-saving modes): go straight to the moment.
    const run = () => video.play().then(() => { if (g === gen) raf = requestAnimationFrame(tick); }, () => settle(g));
    if (move.from > video.currentTime + 0.05) {
      // A long, multi-step move starts closer to the target: the same short fade covers that skip, so the picture
      // never cuts from one moment to another.
      video.pause();
      screen.classList.add('is-jumping');
      window.setTimeout(() => {
        if (g !== gen) return;
        video.addEventListener('seeked', () => { if (g !== gen) return; screen.classList.remove('is-jumping'); showText(chapterAt(video.currentTime)); void run(); }, { once: true });
        video.currentTime = move.from;
      }, 140);
      return;
    }
    screen.classList.remove('is-jumping');
    void run();
  };

  const select = (i: number, focus = false) => {
    tabs.forEach((b, j) => { const on = i === j; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    panel.setAttribute('aria-labelledby', `ch-${i}`);
    if (focus) tabs[i].focus();
    go(i);
  };

  const load = () => {
    if (mode !== 'video' || video.getAttribute('src')) return;
    setState('loading');
    // Loading starts only near the section; from then on let the browser fetch it (some browsers never fire
    // loadeddata for preload="none" without play()).
    video.preload = 'auto';
    video.src = VIDEO;
    video.load();
    timer = window.setTimeout(() => { if (!ready) toStills(true); }, LOAD_TIMEOUT);
  };
  video.addEventListener('loadeddata', () => {
    if (disposed || mode !== 'video' || ready) return;
    ready = true; clearTimeout(timer);
    video.currentTime = STEP_TIMES[target];
    showText(target);
    setState('ready');
  });
  video.addEventListener('error', () => { if (!disposed && mode === 'video' && video.getAttribute('src')) toStills(true); });

  tabs.forEach((b, i) => {
    b.addEventListener('click', () => select(i));
    b.addEventListener('keydown', (e) => {
      const k = e.key;
      if (!['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'].includes(k)) return;
      e.preventDefault();
      const c = tabs.length;
      select(k === 'Home' ? 0 : k === 'End' ? c - 1 : (i + (k === 'ArrowDown' || k === 'ArrowRight' ? 1 : -1) + c) % c, true);
    });
  });

  // Off screen or in a hidden tab: finish on the step's moment at once; never play in the background.
  const pauseIfAway = () => {
    if (mode === 'video' && ready && (!inView || document.visibilityState !== 'visible') && !video.paused) settle(++gen);
  };
  const io = 'IntersectionObserver' in window;
  const near = io ? new IntersectionObserver(([e]) => { if (e.isIntersecting) { load(); near?.disconnect(); } }, { rootMargin: '400px 0px' }) : null;
  const seen = io ? new IntersectionObserver(([e]) => { inView = e.isIntersecting; pauseIfAway(); }) : null;
  if (mode === 'stills') setState('stills');
  else if (near) near.observe(section);
  else load();
  if (seen) seen.observe(section); else inView = true;
  document.addEventListener('visibilitychange', pauseIfAway);
  showText(0);

  return () => {
    disposed = true; gen++;
    cancelAnimationFrame(raf); clearTimeout(timer);
    near?.disconnect(); seen?.disconnect();
    document.removeEventListener('visibilitychange', pauseIfAway);
    video.pause(); video.removeAttribute('src'); video.load();
  };
}
