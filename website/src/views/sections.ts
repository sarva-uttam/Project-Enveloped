// Composed sections shared between pages. Each one has its own layout so the site does not read as a stack of
// identical icon boxes: a collection rail, a story told with real stills, an annotated invitation, a paper trail of
// steps, a celebrations index and an enquiry finale.
import { OCCASIONS, TEMPLATES, countByOccasion, findTemplate, srcset, defaultSrc } from '../content/catalogue';
import { FAQS, ORDER_STEPS } from '../content/site';
import { esc } from '../lib/dom';
import { customRequestCard, templateCard } from '../ui/card';
import { ICON, OCCASION_ICON } from '../ui/icons';
import { whatsappLink } from '../ui/enquiry';
import { favourites } from '../state';

/** Occasion tiles: ready occasions first, then those with concepts, then those open for custom requests. */
export function occasionTiles(): string {
  const rank = (slug: string) => TEMPLATES.some((t) => t.occasion === slug && t.availability === 'available') ? 0 : countByOccasion(TEMPLATES, slug) ? 1 : 2;
  const list = [...OCCASIONS].sort((a, b) => rank(a.slug) - rank(b.slug));
  return `<ul class="occasion-grid" data-stagger>${list.map((o) => {
    const r = rank(o.slug);
    const note = r === 0 ? 'Ready to personalise' : r === 1 ? 'Concept in the making' : 'Ask for a custom design';
    const href = r === 2 ? '/custom' : `/templates?occasion=${o.slug}`;
    return `<li><a class="occasion occasion--r${r}" href="${href}">
      <span class="occasion__icon">${OCCASION_ICON[o.slug] ?? ''}</span>
      <span class="occasion__text"><span class="occasion__name">${esc(o.name)}</span><span class="occasion__count">${note}</span></span>
    </a></li>`;
  }).join('')}</ul>`;
}

export function collectionRail(): string {
  const list = TEMPLATES.filter((t) => t.featured || t.availability === 'available');
  return `<section class="section collection" aria-labelledby="collection-title">
    <div class="container">
      <div class="section__head section__head--row" data-reveal>
        <div><p class="eyebrow">The collection</p><h2 id="collection-title">One ready now. <em>More on the way.</em></h2></div>
        <a class="text-link" href="/templates">All templates ${ICON.arrowRight}</a>
      </div>
    </div>
    <div class="rail" data-rail>
      <div class="rail__track" data-stagger>${list.map((t) => templateCard(t, favourites.has(t.slug), '(min-width: 1100px) 260px, (min-width: 700px) 30vw, 58vw')).join('')}${customRequestCard()}</div>
    </div>
  </section>`;
}

const CHAPTERS = [
  { img: 'room', title: 'A link arrives', text: 'Your guests tap it on their phone. Nothing to install.' },
  { img: 'fireplace', title: 'They step inside', text: 'A short guided journey through a scene made for your occasion.' },
  { img: 'gift', title: 'Something to open', text: 'Hands reach in and open the moment: here, a gift by the fire.' },
  { img: 'letter', title: 'Your message', text: 'Your words and event details, with a reply through WhatsApp where the design offers it.' },
];

/** Interactive story told with real still images from Christmas Magic (no playable experience is implied). */
export function storySection(): string {
  const t = findTemplate('christmas-magic')!;
  const shots = CHAPTERS.map((c) => t.gallery.find((g) => g.src.endsWith(c.img))!);
  return `<section class="section story" aria-labelledby="story-title">
    <div class="container story__inner">
      <div class="story__head">
        <p class="eyebrow eyebrow--night">Inside an invitation</p>
        <h2 id="story-title">Not a card. <em>A small world to open.</em></h2>
      </div>
      <figure class="story__device" id="story-shot" role="tabpanel" aria-labelledby="ch-0" data-story-panel>
        <div class="device"><div class="device__screen">${shots.map((g, i) => `<img class="device__shot${i === 0 ? ' is-on' : ''}" src="${esc(defaultSrc(g))}" srcset="${esc(srcset(g) ?? '')}" sizes="(min-width: 900px) 300px, 50vw" alt="${esc(g.alt)}" width="420" height="${Math.round(420 / g.ratio)}" loading="lazy" decoding="async" data-shot="${i}">`).join('')}</div></div>
        <figcaption>Still images from <a href="/templates/christmas-magic">Christmas Magic</a></figcaption>
      </figure>
      <ol class="story__chapters" role="tablist" aria-label="How an invitation unfolds">${CHAPTERS.map((c, i) => `<li role="presentation">
        <button type="button" role="tab" class="chapter${i === 0 ? ' is-on' : ''}" id="ch-${i}" aria-selected="${i === 0}" aria-controls="story-shot" data-chapter="${i}" tabindex="${i === 0 ? 0 : -1}">
          <span class="chapter__n">${i + 1}</span><span class="chapter__body"><span class="chapter__title">${esc(c.title)}</span><span class="chapter__text"><span>${esc(c.text)}</span></span></span>
        </button></li>`).join('')}</ol>
    </div>
  </section>`;
}

/** Wire the story tabs: tap, arrow keys. No autoplay; the visitor moves through it. */
export function mountStory(root: HTMLElement): void {
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-chapter]'));
  const panel = root.querySelector<HTMLElement>('[data-story-panel]');
  if (!tabs.length || !panel) return;
  const select = (i: number, focus = false) => {
    tabs.forEach((b, j) => { const on = i === j; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    panel.querySelectorAll<HTMLElement>('[data-shot]').forEach((img) => img.classList.toggle('is-on', img.dataset.shot === String(i)));
    panel.setAttribute('aria-labelledby', `ch-${i}`);
    if (focus) tabs[i].focus();
  };
  tabs.forEach((b, i) => {
    b.addEventListener('click', () => select(i));
    b.addEventListener('keydown', (e) => {
      const k = e.key;
      if (!['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'].includes(k)) return;
      e.preventDefault();
      const n = tabs.length;
      const next = k === 'Home' ? 0 : k === 'End' ? n - 1 : (i + (k === 'ArrowDown' || k === 'ArrowRight' ? 1 : -1) + n) % n;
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
        <h2 id="anatomy-title">The scene is ours. <em>The words are yours.</em></h2>
        <p class="lead">Each design keeps its setting and camera journey, so every invitation stays polished. Tap a part to see what is yours.</p>
      </div>
      <div class="anatomy__controls" data-reveal>
        <div class="anatomy__keys" role="group" aria-label="Personalised parts">${PARTS.map((p, i) => `<button type="button" class="key${i === 0 ? ' is-on' : ''}" aria-pressed="${i === 0}" data-part="${p.key}"><span class="key__n">${i + 1}</span>${esc(p.label)}</button>`).join('')}</div>
        <p class="anatomy__note" aria-live="polite" data-part-note>${esc(PARTS[0].text)}</p>
      </div>
      <div class="letter" data-reveal aria-hidden="true">
        <span class="letter__star">✦</span>
        <p class="letter__kicker">You are invited</p>
        <p class="letter__line letter__line--words is-on" data-line="words"><span class="letter__pin">1</span><span class="letter__names">Your names</span><span class="letter__small">and the words you choose</span></p>
        <p class="letter__line" data-line="details"><span class="letter__pin">2</span>Saturday · 7 pm<br>Your venue</p>
        <p class="letter__line" data-line="music"><span class="letter__pin">3</span>♪ Music you choose</p>
        <p class="letter__line letter__line--reply" data-line="reply"><span class="letter__pin">4</span><span class="letter__btn">Reply on WhatsApp</span></p>
      </div>
    </div>
    <p class="container anatomy__custom" data-reveal>Want a different setting or story? <a href="/custom">Ask for a custom design</a>.</p>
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
        <h2 id="trail-title">${opts.heading ?? 'Agreed with you, <em>personally.</em>'}</h2>
        <p class="lead">There is no checkout. We talk through your event, then agree the scope and price with you before any work starts.</p>
      </div>
      <ol class="trail__steps" data-stagger>${ORDER_STEPS.map((s, i) => `<li class="slip"><span class="slip__n">${String(i + 1).padStart(2, '0')}</span><div><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div></li>`).join('')}</ol>
      ${opts.link ? `<p class="section__more" data-reveal><a class="text-link" href="/how-it-works">More about how it works ${ICON.arrowRight}</a></p>` : ''}
    </div>
  </section>`;
}

/** Celebrations index: what is ready, what is in the making, and a route for everything else. */
export function celebrationsSection(): string {
  const ready = OCCASIONS.filter((o) => TEMPLATES.some((t) => t.occasion === o.slug && t.availability === 'available'));
  const making = OCCASIONS.filter((o) => !ready.includes(o) && countByOccasion(TEMPLATES, o.slug) > 0);
  return `<section class="section section--tint celebrations" aria-labelledby="celebrations-title">
    <div class="container">
      <div class="section__head" data-reveal><p class="eyebrow">Celebrations in Mauritius</p><h2 id="celebrations-title">Festivals and family moments</h2></div>
      <div class="celebrations__grid" data-reveal>
        <div class="celebrations__col">
          <p class="celebrations__label">Ready to personalise</p>
          <ul class="celebrations__ready">${ready.map((o) => `<li><a href="/templates?occasion=${o.slug}"><span class="occasion__icon">${OCCASION_ICON[o.slug] ?? ''}</span><span>${esc(o.name)}</span>${ICON.arrowRight}</a></li>`).join('')}</ul>
        </div>
        <div class="celebrations__col">
          <p class="celebrations__label">Concepts in the making</p>
          <ul class="celebrations__making">${making.map((o) => `<li><a href="/templates?occasion=${o.slug}">${esc(o.name)}</a></li>`).join('')}</ul>
        </div>
        <p class="celebrations__other">Something else? <a href="/custom">Ask for a custom design</a> <span aria-hidden="true">·</span> <a href="/occasions">All occasions</a></p>
      </div>
    </div>
  </section>`;
}

/** The enquiry finale: the one full-colour moment on the page, with the envelope as its emblem. */
export function enquiryFinale(): string {
  return `<section class="section finale-wrap" aria-labelledby="finale-title">
    <div class="container">
      <div class="finale" data-reveal>
        <div class="finale__art" aria-hidden="true"><span class="mini-env mini-env--lg"><span class="mini-env__flap"></span></span></div>
        <div class="finale__text">
          <h2 id="finale-title">Tell us about <em>your celebration.</em></h2>
          <p>A short form or a WhatsApp message starts the conversation. Nothing is ordered until we agree it with you.</p>
          <div class="finale__actions">
            <button type="button" class="btn btn--light btn--lg" data-enquire>${ICON.envelope}Start an enquiry</button>
            ${whatsappLink({ templateName: null }, 'WhatsApp us', 'btn btn--outline-light btn--lg')}
          </div>
        </div>
      </div>
    </div>
  </section>`;
}

export function faqSection(opts: { limit?: number; id?: string } = {}): string {
  const list = opts.limit ? FAQS.slice(0, opts.limit) : FAQS;
  return `<section class="section faq-wrap" id="${opts.id ?? 'faq'}" aria-labelledby="faq-title">
    <div class="container faq-layout">
      <div class="section__head" data-reveal><p class="eyebrow">Questions</p><h2 id="faq-title">Good to know</h2>
      ${opts.limit ? `<a class="text-link" href="/how-it-works#faq">All questions ${ICON.arrowRight}</a>` : ''}</div>
      <div class="faq" data-stagger>${list.map((f) => `<details class="faq__item"><summary>${esc(f.q)}</summary><div class="faq__a"><p>${esc(f.a)}</p></div></details>`).join('')}</div>
    </div>
  </section>`;
}
