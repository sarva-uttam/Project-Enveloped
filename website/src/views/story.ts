// "Inside an invitation": four owner-approved illustrations of the Christmas Magic experience (30 Nov 2026), shown as
// the screen of the site's phone presentation. They are artwork, not captured gameplay, and the credit says so.
// Steps: Enter, Explore, Discover, Read. Choosing a step crossfades to its picture and updates the text beside it.
// Pictures wider than the phone screen are shown whole (never cropped) over a soft blurred copy of themselves.
// Reduced motion: the picture changes without the crossfade. Nothing autoplays; nothing is downloaded but the images.
// Originals: assets/story/inside-an-invitation-2026-11-30/ · web copies: tools/story-art/build.mjs.
import { esc } from '../lib/dom';

export interface StoryStep { key: string; title: string; text: string; alt: string; ratio: number }

/** The phone screen's proportion (768 : 1664). Pictures narrower than or equal to it fill the screen. */
export const SCREEN_RATIO = 768 / 1664;

export const STORY_STEPS: readonly StoryStep[] = [
  { key: '1-enter', title: 'Enter', text: 'Guests open the link and step through a decorated doorway.', alt: 'Illustration: a garland-framed wooden doorway opening onto a Christmas room with a tree and a fire.', ratio: 1024 / 1536 },
  { key: '2-explore', title: 'Explore', text: 'They are guided through a room made for the occasion.', alt: 'Illustration: a cosy Christmas room with a decorated tree, a rocking horse and a fireplace.', ratio: 941 / 1672 },
  { key: '3-discover', title: 'Discover', text: 'Hands reach in and open a gift by the fire.', alt: 'Illustration: first-person hands lifting the lid of a red gift box with an envelope inside.', ratio: 852 / 1846 },
  { key: '4-read', title: 'Read', text: 'Your words and event details appear, with a reply where the design offers it.', alt: 'Illustration: a parchment invitation reading “You are warmly invited”, with sample placeholders.', ratio: 852 / 1846 },
];

const src = (key: string, w: 420 | 840) => `/images/story/${key}-${w}.webp`;
/** Whether a picture must be shown whole over a backdrop (it is wider than the phone screen). */
export const needsBackdrop = (ratio: number): boolean => ratio > SCREEN_RATIO + 0.01;

function shot(s: StoryStep, i: number): string {
  const set = `${src(s.key, 420)} 420w, ${src(s.key, 840)} 840w`;
  const sizes = '(min-width: 900px) 260px, 42vw';
  const fit = needsBackdrop(s.ratio) ? 'contain' : 'cover';
  return `<figure class="story-shot story-shot--${fit}${i === 0 ? ' is-on' : ''}" data-shot="${i}">
    ${fit === 'contain' ? `<img class="story-shot__backdrop" src="${src(s.key, 420)}" alt="" aria-hidden="true" loading="lazy" decoding="async">` : ''}
    <img class="story-shot__img" src="${src(s.key, 420)}" srcset="${set}" sizes="${sizes}" alt="${esc(s.alt)}" width="420" height="${Math.round(420 / s.ratio)}" loading="lazy" decoding="async">
  </figure>`;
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
        <div class="device"><div class="device__screen" data-story-screen>${STORY_STEPS.map(shot).join('')}</div></div>
        <div class="story__text">
          <p class="story__step">Step <span data-story-n>1</span> of ${STORY_STEPS.length}</p>
          <h3 data-story-title>${esc(STORY_STEPS[0].title)}</h3>
          <p data-story-text>${esc(STORY_STEPS[0].text)}</p>
          <p class="story__credit">Illustrations of <a href="/templates/christmas-magic">Christmas Magic</a></p>
        </div>
      </div>
    </div>
  </section>`;
}

export function mountStory(root: HTMLElement): () => void {
  const section = root.querySelector<HTMLElement>('[data-story]');
  if (!section) return () => {};
  const tabs = Array.from(section.querySelectorAll<HTMLButtonElement>('[data-chapter]'));
  const shots = Array.from(section.querySelectorAll<HTMLElement>('[data-shot]'));
  const panel = section.querySelector<HTMLElement>('[data-story-panel]')!;
  const n = panel.querySelector<HTMLElement>('[data-story-n]')!;
  const title = panel.querySelector<HTMLElement>('[data-story-title]')!;
  const text = panel.querySelector<HTMLElement>('[data-story-text]')!;

  const select = (i: number, focus = false) => {
    tabs.forEach((b, j) => { const on = i === j; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    shots.forEach((s, j) => s.classList.toggle('is-on', i === j));
    panel.setAttribute('aria-labelledby', `ch-${i}`);
    n.textContent = String(i + 1);
    title.textContent = STORY_STEPS[i].title;
    text.textContent = STORY_STEPS[i].text;
    if (focus) tabs[i].focus();
  };
  const offs = tabs.map((b, i) => {
    const click = () => select(i);
    const key = (e: KeyboardEvent) => {
      if (!['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      const c = tabs.length;
      select(e.key === 'Home' ? 0 : e.key === 'End' ? c - 1 : (i + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1) + c) % c, true);
    };
    b.addEventListener('click', click);
    b.addEventListener('keydown', key);
    return () => { b.removeEventListener('click', click); b.removeEventListener('keydown', key); };
  });
  return () => offs.forEach((off) => off());
}
