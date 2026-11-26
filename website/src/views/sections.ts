// Composed sections shared between pages. Each has one job: the occasions strip (range), the collection carousel
// (what exists), the story (how an invitation unfolds), the personalisation example (what is yours), the steps (the
// human service), guest notes (reassurance), the enquiry band and questions.
import { OCCASIONS, TEMPLATES, countByOccasion, findTemplate, srcset, defaultSrc } from '../content/catalogue';
import { FAQS, GUEST_NOTES, GUEST_STATUS_LABEL, ORDER_STEPS } from '../content/site';
import { esc } from '../lib/dom';
import { customRequestCard, templateCard } from '../ui/card';
import { ICON, OCCASION_ICON } from '../ui/icons';
import { whatsappLink } from '../ui/enquiry';
import { favourites } from '../state';

/** Occasion tiles: ready occasions first, then those with concepts, then those open for custom requests. */
export function occasionTiles(): string {
  const rank = (slug: string) => TEMPLATES.some((t) => t.occasion === slug && t.availability === 'available') ? 0 : countByOccasion(TEMPLATES, slug) ? 1 : 2;
  const list = OCCASIONS;
  return [...new Set(list.map((o) => o.category))].map((category) => `<section class="occasion-group"><h2>${esc(category)}</h2><ul class="occasion-grid" data-stagger>${list.filter((o) => o.category === category).map((o) => {
    const r = rank(o.slug);
    const note = r === 0 ? 'Ready to personalise' : r === 1 ? 'Concept in the making' : 'Ask for a custom design';
    const href = r === 2 ? '/custom' : `/templates?occasion=${o.slug}`;
    return `<li><a class="occasion occasion--r${r}" href="${href}">
      <span class="occasion__icon">${OCCASION_ICON[o.slug] ?? ''}</span>
      <span class="occasion__text"><span class="occasion__name">${esc(o.name)}</span><span class="occasion__count">${note}</span></span>
    </a></li>`;
  }).join('')}</ul></section>`).join('');
}

/** The range of celebrations near the opening: ready ones first, concepts next, the rest lead to a custom request. */
export function occasionStrip(): string {
  const state = (slug: string) => TEMPLATES.some((t) => t.occasion === slug && t.availability === 'available') ? 0 : countByOccasion(TEMPLATES, slug) ? 1 : 2;
  const list = [...OCCASIONS].sort((a, b) => state(a.slug) - state(b.slug));
  const label = ['Ready', 'Concept', 'Custom'];
  return `<nav class="occasion-strip container" aria-labelledby="strip-label">
    <p class="occasion-strip__label" id="strip-label">Celebrations in Mauritius</p>
    <ul>${list.map((o) => {
      const st = state(o.slug);
      const href = st === 2 ? '/custom' : `/templates?occasion=${o.slug}`;
      return `<li><a class="${st === 0 ? 'occasion-strip__ready' : ''}" href="${href}"><span class="occasion__icon">${OCCASION_ICON[o.slug] ?? ''}</span>${esc(o.name)}<span class="occasion-strip__state">${label[st]}</span></a></li>`;
    }).join('')}</ul>
  </nav>`;
}

/** Carousel position survives a visit to a template page and Back. */
let railScroll = 0;

export function collectionRail(): string {
  const list = TEMPLATES.filter((t) => t.featured || t.availability === 'available');
  const total = list.length + 1;
  return `<section class="section collection" aria-labelledby="collection-title">
    <div class="container">
      <div class="section__head section__head--row" data-reveal>
        <div><p class="eyebrow">The collection</p><h2 id="collection-title">Christmas Magic is ready. More celebrations are being designed.</h2></div>
        <a class="text-link" href="/templates">All templates ${ICON.arrowRight}</a>
      </div>
    </div>
    <div class="rail" data-rail tabindex="-1" aria-label="Featured designs">
      <div class="rail__track" data-stagger>${list.map((t) => templateCard(t, favourites.has(t.slug), '(min-width: 1100px) 260px, (min-width: 700px) 30vw, 58vw')).join('')}${customRequestCard()}</div>
    </div>
    <div class="container rail-nav" data-rail-nav>
      <button type="button" class="icon-btn rail-nav__btn" data-rail-step="-1" aria-label="Previous design">${ICON.arrowLeft}</button>
      <p class="rail-nav__pos" aria-live="polite"><span data-rail-pos>1</span> of ${total}</p>
      <span class="rail-nav__dots" aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i${i === 0 ? ' class="is-on"' : ''}></i>`).join('')}</span>
      <button type="button" class="icon-btn rail-nav__btn" data-rail-step="1" aria-label="Next design">${ICON.arrowRight}</button>
    </div>
  </section>`;
}

/** Position indicator and previous/next buttons for the carousel. Never advances on its own. */
export function mountCollection(root: HTMLElement): () => void {
  const rail = root.querySelector<HTMLElement>('[data-rail]');
  const nav = root.querySelector<HTMLElement>('[data-rail-nav]');
  if (!rail || !nav) return () => {};
  const items = Array.from(rail.querySelectorAll<HTMLElement>('.rail__track > *'));
  const pos = nav.querySelector<HTMLElement>('[data-rail-pos]')!;
  const dots = Array.from(nav.querySelectorAll('i'));
  const [prev, next] = Array.from(nav.querySelectorAll<HTMLButtonElement>('[data-rail-step]'));
  const pad = () => parseFloat(getComputedStyle(rail).scrollPaddingInlineStart) || 0;
  const offset = (el: HTMLElement) => el.getBoundingClientRect().left - rail.getBoundingClientRect().left - pad();
  const current = () => {
    if (rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4) return items.length - 1;
    let best = 0, dist = Infinity;
    items.forEach((el, i) => { const d = Math.abs(offset(el)); if (d < dist) { dist = d; best = i; } });
    return best;
  };
  const update = () => {
    const i = current();
    pos.textContent = String(i + 1);
    dots.forEach((d, j) => d.classList.toggle('is-on', j === i));
    prev.disabled = rail.scrollLeft < 4;
    next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4;
  };
  const step = (dir: number) => {
    const i = Math.max(0, Math.min(items.length - 1, current() + dir));
    rail.scrollTo({ left: rail.scrollLeft + offset(items[i]), behavior: document.documentElement.dataset.motion === 'reduce' ? 'instant' : 'smooth' });
  };
  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  let raf = 0;
  const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); };
  rail.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  if (railScroll) rail.scrollLeft = railScroll;
  update();
  return () => { railScroll = rail.scrollLeft; cancelAnimationFrame(raf); window.removeEventListener('resize', onScroll); };
}

const CHAPTERS = [
  { img: 'room', title: 'A link arrives', text: 'Your guests tap it on their phone and arrive in the scene. Nothing to install.' },
  { img: 'fireplace', title: 'They are guided in', text: 'The camera leads them through a setting made for the occasion.' },
  { img: 'gift', title: 'Something to open', text: 'Hands reach in and open the moment: here, a gift by the fire.' },
  { img: 'letter', title: 'Your message appears', text: 'Your words and event details, revealed inside the scene, with a WhatsApp reply where the design offers it.' },
];

/**
 * How an invitation unfolds, told with real still images from Christmas Magic (no playable experience is implied).
 * The steps sit directly above the picture and its explanation, so a tap always shows its result in place.
 */
export function storySection(): string {
  const t = findTemplate('christmas-magic')!;
  const shots = CHAPTERS.map((c) => t.gallery.find((g) => g.src.endsWith(c.img))!);
  return `<section class="section story" aria-labelledby="story-title">
    <div class="container story__inner">
      <div class="story__head">
        <p class="eyebrow eyebrow--night">Inside an invitation</p>
        <h2 id="story-title">Not a card. A small world to open.</h2>
        <p class="story__lead">The scene creates the journey; your personalised message is revealed inside it.</p>
      </div>
      <div class="story__steps" role="tablist" aria-label="How an invitation unfolds">${CHAPTERS.map((c, i) => `
        <button type="button" role="tab" class="chapter${i === 0 ? ' is-on' : ''}" id="ch-${i}" aria-selected="${i === 0}" aria-controls="story-panel" data-chapter="${i}" tabindex="${i === 0 ? 0 : -1}">
          <span class="chapter__n">${i + 1}</span><span class="chapter__title">${esc(c.title)}</span>
        </button>`).join('')}</div>
      <div class="story__panel" id="story-panel" role="tabpanel" aria-labelledby="ch-0" data-story-panel>
        <div class="device"><div class="device__screen">${shots.map((g, i) => `<img class="device__shot device__shot--${CHAPTERS[i].img}${i === 0 ? ' is-on' : ''}" src="${esc(defaultSrc(g))}" srcset="${esc(srcset(g) ?? '')}" sizes="(min-width: 900px) 300px, 46vw" alt="${esc(g.alt)}" width="420" height="${Math.round(420 / g.ratio)}" loading="lazy" decoding="async" data-shot="${i}">`).join('')}</div></div>
        <div class="story__text">
          <p class="story__step">Step <span data-story-n>1</span> of ${CHAPTERS.length}</p>
          <h3 data-story-title>${esc(CHAPTERS[0].title)}</h3>
          <p data-story-text>${esc(CHAPTERS[0].text)}</p>
          <p class="story__credit">Still images from <a href="/templates/christmas-magic">Christmas Magic</a></p>
        </div>
      </div>
    </div>
  </section>`;
}

/** Wire the story tabs: tap, arrow keys. No autoplay; the visitor moves through it. */
export function mountStory(root: HTMLElement): void {
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-chapter]'));
  const panel = root.querySelector<HTMLElement>('[data-story-panel]');
  if (!tabs.length || !panel) return;
  const n = panel.querySelector<HTMLElement>('[data-story-n]')!;
  const title = panel.querySelector<HTMLElement>('[data-story-title]')!;
  const text = panel.querySelector<HTMLElement>('[data-story-text]')!;
  const select = (i: number, focus = false) => {
    tabs.forEach((b, j) => { const on = i === j; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    panel.querySelectorAll<HTMLElement>('[data-shot]').forEach((img) => img.classList.toggle('is-on', img.dataset.shot === String(i)));
    panel.setAttribute('aria-labelledby', `ch-${i}`);
    n.textContent = String(i + 1);
    title.textContent = CHAPTERS[i].title;
    text.textContent = CHAPTERS[i].text;
    if (focus) tabs[i].focus();
  };
  tabs.forEach((b, i) => {
    b.addEventListener('click', () => select(i));
    b.addEventListener('keydown', (e) => {
      const k = e.key;
      if (!['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'].includes(k)) return;
      e.preventDefault();
      const c = tabs.length;
      const next = k === 'Home' ? 0 : k === 'End' ? c - 1 : (i + (k === 'ArrowDown' || k === 'ArrowRight' ? 1 : -1) + c) % c;
      select(next, true);
    });
  });
}

const PARTS = [
  { key: 'words', label: 'Your words', text: 'Wording, names and who it is from.' },
  { key: 'details', label: 'Event details', text: 'Date, time, venue, dress code: only the lines you need.' },
  { key: 'music', label: 'Music', text: 'A track from our collection, or one you supply that we check is suitable.' },
  { key: 'reply', label: 'Replies', text: 'Ask guests to reply on WhatsApp, or simply send good wishes.' },
];

/** An annotated invitation: tap a part to see what is personalised. Replaces the old four-box feature grid. */
export function anatomySection(): string {
  return `<section class="section anatomy" aria-labelledby="anatomy-title">
    <div class="container anatomy__inner">
      <div class="anatomy__text" data-reveal>
        <p class="eyebrow">Made personal</p>
        <h2 id="anatomy-title">The scene is ours. The words are yours.</h2>
        <p class="lead">Each design keeps its setting and camera journey. Tap a part of this example to see what we personalise for you.</p>
      </div>
      <div class="anatomy__controls" data-reveal>
        <div class="anatomy__keys" role="group" aria-label="Personalised parts">${PARTS.map((p, i) => `<button type="button" class="key${i === 0 ? ' is-on' : ''}" aria-pressed="${i === 0}" data-part="${p.key}"><span class="key__n">${i + 1}</span>${esc(p.label)}</button>`).join('')}</div>
        <p class="anatomy__note" aria-live="polite" data-part-note>${esc(PARTS[0].text)}</p>
      </div>
      <div class="letter" data-reveal aria-hidden="true">
        <span class="letter__tag">Example · not an editor</span>
        <span class="letter__star">✦</span>
        <p class="letter__kicker">You are invited</p>
        <p class="letter__line letter__line--words is-on" data-line="words"><span class="letter__pin">1</span><span class="letter__names">Your names</span><span class="letter__small">and the words you choose</span></p>
        <p class="letter__line" data-line="details"><span class="letter__pin">2</span>Saturday · 7 pm<br>Your venue</p>
        <p class="letter__line" data-line="music"><span class="letter__pin">3</span>♪ Music you choose</p>
        <p class="letter__line letter__line--reply" data-line="reply"><span class="letter__pin">4</span><span class="letter__btn">Reply on WhatsApp</span></p>
      </div>
    </div>
    <p class="container anatomy__custom" data-reveal>This shows the options a template supports. We prepare your invitation for you; there is nothing to fill in here. Want a different setting or story? <a href="/custom">Ask for a custom design</a>.</p>
  </section>`;
}

export function mountAnatomy(root: HTMLElement): void {
  const keys = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-part]'));
  const note = root.querySelector<HTMLElement>('[data-part-note]');
  keys.forEach((k) => k.addEventListener('click', () => {
    keys.forEach((o) => { const on = o === k; o.classList.toggle('is-on', on); o.setAttribute('aria-pressed', String(on)); });
    root.querySelectorAll<HTMLElement>('[data-line]').forEach((l) => l.classList.toggle('is-on', l.dataset.line === k.dataset.part));
    const part = PARTS.find((p) => p.key === k.dataset.part);
    if (note && part) note.textContent = part.text;
  }));
}

/** Ordering as a paper trail: a thread that draws through four slips. */
export function trailSection(opts: { id?: string; heading?: string; link?: boolean } = {}): string {
  return `<section class="section trail" ${opts.id ? `id="${opts.id}"` : ''} aria-labelledby="trail-title">
    <div class="container trail__inner">
      <div class="section__head" data-reveal>
        <p class="eyebrow">How ordering works</p>
        <h2 id="trail-title">${opts.heading ?? 'A person, not a checkout'}</h2>
        <p class="lead">We discuss your brief, prepare the personalisation and give you a review before release.</p>
      </div>
      <ol class="trail__steps" data-stagger>${ORDER_STEPS.map((s, i) => `<li class="slip"><span class="slip__n">${String(i + 1).padStart(2, '0')}</span><div><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div></li>`).join('')}</ol>
      ${opts.link ? `<p class="section__more" data-reveal><a class="text-link" href="/how-it-works">More about how it works ${ICON.arrowRight}</a></p>` : ''}
    </div>
  </section>`;
}

/** What guests can rely on, with checked behaviour separated from limits still being confirmed. */
export function guestSection(): string {
  return `<section class="section guests" aria-labelledby="guests-title">
    <div class="container guests__inner">
      <div class="section__head" data-reveal>
        <p class="eyebrow">For your guests</p>
        <h2 id="guests-title">Simple to open</h2>
      </div>
      <ul class="guests__list" data-stagger>${GUEST_NOTES.map((g) => `<li class="guest guest--${g.status}">
        <span class="guest__mark" aria-hidden="true">${g.status === 'checked' ? ICON.check : g.status === 'planned' ? '…' : '!'}</span>
        <div><span class="guest__tag">${esc(GUEST_STATUS_LABEL[g.status])}</span><h3>${esc(g.title)}</h3><p>${esc(g.text)}</p></div>
      </li>`).join('')}</ul>
    </div>
  </section>`;
}

/** The enquiry band: part of the page's paper, with the envelope as its emblem. */
export function enquiryBand(): string {
  return `<section class="section enquiry-band-wrap" aria-labelledby="band-title">
    <div class="container">
      <div class="enquiry-band" data-reveal>
        <span class="enquiry-band__art" aria-hidden="true"><span class="mini-env"><span class="mini-env__flap"></span></span></span>
        <div class="enquiry-band__text">
          <h2 id="band-title">Tell us about your celebration</h2>
          <p>A short form or a WhatsApp message starts the conversation. Nothing is ordered until we agree it with you.</p>
        </div>
        <div class="enquiry-band__actions">
          <button type="button" class="btn btn--primary btn--lg" data-enquire>${ICON.envelope}Start an enquiry</button>
          ${whatsappLink({ templateName: null }, 'WhatsApp us', 'btn btn--whatsapp btn--lg')}
        </div>
      </div>
    </div>
  </section>`;
}

export function faqSection(opts: { only?: string[]; id?: string } = {}): string {
  const list = opts.only ? opts.only.map((id) => FAQS.find((f) => f.id === id)!).filter(Boolean) : FAQS;
  return `<section class="section faq-wrap" id="${opts.id ?? 'faq'}" aria-labelledby="faq-title">
    <div class="container faq-layout">
      <div class="section__head" data-reveal><p class="eyebrow">Questions</p><h2 id="faq-title">Good to know</h2>
      ${opts.only ? `<a class="text-link" href="/how-it-works#faq">All questions ${ICON.arrowRight}</a>` : ''}</div>
      <div class="faq" data-stagger>${list.map((f) => `<details class="faq__item"><summary>${esc(f.q)}</summary><div class="faq__a"><p>${esc(f.a)}</p></div></details>`).join('')}</div>
    </div>
  </section>`;
}

