// Sections shared between pages (homepage, How it works, Custom request).
import { OCCASIONS, TEMPLATES, countByOccasion } from '../content/catalogue';
import { FAQS, FIXED_EXPLAINER, ORDER_STEPS, PERSONALISE_ITEMS } from '../content/site';
import { esc } from '../lib/dom';
import { ICON, OCCASION_ICON } from '../ui/icons';
import { whatsappLink } from '../ui/enquiry';

export function occasionTiles(limit?: number): string {
  const list = limit ? OCCASIONS.slice(0, limit) : OCCASIONS;
  return `<ul class="occasion-grid" data-stagger>${list.map((o) => {
    const n = countByOccasion(TEMPLATES, o.slug);
    return `<li><a class="occasion" href="/templates?occasion=${o.slug}">
      <span class="occasion__icon">${OCCASION_ICON[o.slug] ?? ''}</span>
      <span class="occasion__text"><span class="occasion__name">${esc(o.name)}</span><span class="occasion__count">${n ? `${n} design${n > 1 ? 's' : ''}` : 'Designs coming'}</span></span>
    </a></li>`;
  }).join('')}</ul>`;
}

export function stepsSection(opts: { id?: string; heading?: string; link?: boolean } = {}): string {
  return `<section class="section" ${opts.id ? `id="${opts.id}"` : ''} aria-labelledby="steps-title">
    <div class="container">
      <div class="section__head" data-reveal>
        <p class="eyebrow">How ordering works</p>
        <h2 id="steps-title">${esc(opts.heading ?? 'From idea to invitation, personally')}</h2>
        <p class="lead">We discuss every order with you directly. There is no checkout on this website.</p>
      </div>
      <ol class="steps" data-stagger>${ORDER_STEPS.map((s, i) => `<li class="step"><span class="step__n" aria-hidden="true">${i + 1}</span><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join('')}</ol>
      ${opts.link ? '<p class="section__more" data-reveal><a class="text-link" href="/how-it-works">More about how it works ' + ICON.arrowRight + '</a></p>' : ''}
    </div>
  </section>`;
}

const PERSONALISE_ICONS = [ICON.pencil, ICON.calendar, ICON.music, ICON.reply];

export function personaliseSection(): string {
  return `<section class="section section--tint" aria-labelledby="personalise-title">
    <div class="container personalise">
      <div class="section__head" data-reveal>
        <p class="eyebrow">Personalisation</p>
        <h2 id="personalise-title">What we personalise for you</h2>
      </div>
      <ul class="feature-grid" data-stagger>${PERSONALISE_ITEMS.map((p, i) => `<li class="feature"><span class="feature__icon">${PERSONALISE_ICONS[i]}</span><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></li>`).join('')}</ul>
      <div class="fixed-note" data-reveal>
        <span class="feature__icon">${ICON.lock}</span>
        <div><h3>What stays as designed</h3><p>${esc(FIXED_EXPLAINER)}</p></div>
      </div>
    </div>
  </section>`;
}

export function faqSection(opts: { limit?: number; id?: string } = {}): string {
  const list = opts.limit ? FAQS.slice(0, opts.limit) : FAQS;
  return `<section class="section" id="${opts.id ?? 'faq'}" aria-labelledby="faq-title">
    <div class="container container--narrow">
      <div class="section__head" data-reveal><p class="eyebrow">Questions</p><h2 id="faq-title">Good to know</h2></div>
      <div class="faq" data-stagger>${list.map((f) => `<details class="faq__item"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
      ${opts.limit ? '<p class="section__more" data-reveal><a class="text-link" href="/how-it-works#faq">All questions ' + ICON.arrowRight + '</a></p>' : ''}
    </div>
  </section>`;
}

export function customBand(): string {
  return `<section class="section" aria-labelledby="custom-title">
    <div class="container">
      <div class="band band--custom" data-reveal>
        <div class="band__text">
          <p class="eyebrow">Custom requests</p>
          <h2 id="custom-title">Have something else in mind?</h2>
          <p>If your celebration needs a setting or story that is not in the collection, tell us about it. We will look at what is possible and discuss it with you.</p>
        </div>
        <div class="band__actions">
          <a class="btn btn--primary" href="/custom">Request a custom design</a>
        </div>
      </div>
    </div>
  </section>`;
}

export function whatsappBand(): string {
  return `<section class="section section--compact" aria-labelledby="wa-title">
    <div class="container">
      <div class="band band--whatsapp" data-reveal>
        <span class="band__icon">${ICON.chat}</span>
        <div class="band__text">
          <h2 id="wa-title">Prefer to chat?</h2>
          <p>Send us a message on WhatsApp Business. We reply personally.</p>
        </div>
        <div class="band__actions">${whatsappLink({ templateName: null }, 'Message us on WhatsApp')}</div>
      </div>
    </div>
  </section>`;
}
