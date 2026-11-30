import { AVAILABILITY_LABEL, COVER_RATIO, findOccasion, srcset, defaultSrc, type Template } from '../content/catalogue';
import { esc, html, raw } from '../lib/dom';
import { ICON } from './icons';

export function availabilityBadge(t: Template, extra = ''): string {
  return `<span class="badge badge--${t.availability}${extra ? ` ${extra}` : ''}">${esc(AVAILABILITY_LABEL[t.availability])}</span>`;
}

export function heartButton(t: Template, saved: boolean, extra = ''): string {
  const label = saved ? `Remove ${t.name} from saved designs` : `Save ${t.name}`;
  return `<button type="button" class="icon-btn heart${saved ? ' is-saved' : ''}${extra ? ` ${extra}` : ''}" data-fav="${esc(t.slug)}" aria-pressed="${saved}" aria-label="${esc(label)}">${ICON.heart}</button>`;
}

export function templateImage(t: Template, opts: { sizes: string; eager?: boolean; primary?: boolean; cls?: string }): string {
  const img = t.card;
  const set = srcset(img);
  return `<img class="${opts.cls ?? 'card__img'}" src="${esc(defaultSrc(img))}"${set ? ` srcset="${esc(set)}" sizes="${esc(opts.sizes)}"` : ''} alt="${esc(img.alt)}" width="480" height="${Math.round(480 / COVER_RATIO)}" ${opts.eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" data-morph-key="tpl-${esc(t.slug)}"${opts.primary ? ' data-morph-primary' : ''}>`;
}

/** Status line under a card title: "Ready to personalise · Christmas" with a filled or dashed marker. Designs titled
 *  by their occasion do not repeat the occasion name. */
export function statusLine(t: Template): string {
  const occ = t.titledByOccasion ? undefined : findOccasion(t.occasion);
  return `<span class="status status--${t.availability}"><span class="status__mark" aria-hidden="true"></span>${esc(AVAILABILITY_LABEL[t.availability])}${occ ? `<wbr><span class="status__sep" aria-hidden="true">·</span><wbr>${esc(occ.name)}` : ''}</span>`;
  // <wbr>: the line may break at the separator, so "Design concept · Grandparents’ Day" wraps in a narrow card.
}

/** Accessible card name without repeating an occasion that is already the title. */
function cardLabel(t: Template): string {
  const occ = findOccasion(t.occasion);
  return [t.titledByOccasion ? `${t.name} design concept` : t.name, t.titledByOccasion ? '' : occ?.name ?? '', t.titledByOccasion ? '' : AVAILABILITY_LABEL[t.availability]].filter(Boolean).join(', ');
}

/**
 * Portrait template card. Every design sits in the same ivory mat (same inset, radius and shadow), so the finished
 * Christmas stills and the simpler concept illustrations read as one collection. The whole card is a link; the heart
 * is a separate button layered on the mat.
 */
/** Short availability labels for compact cards (the account's saved designs): one label, no occasion. */
const SHORT_LABEL: Record<Template['availability'], string> = { available: 'Ready to personalise', 'in-preparation': 'In preparation', concept: 'Concept' };

export function templateCard(t: Template, saved: boolean, sizes = '(min-width: 1280px) 230px, (min-width: 1100px) 280px, (min-width: 700px) 30vw, 46vw', opts: { compact?: boolean } = {}): string {
  if (opts.compact) return compactCard(t, saved, sizes);
  const tag = t.availability === 'concept' ? '<span class="card__tag" aria-hidden="true">Design concept</span>' : '';
  return html`<article class="card card--${t.availability}" data-card="${t.slug}">
    <a class="card__link" href="/templates/${t.slug}" data-morph="tpl-${t.slug}" aria-label="${cardLabel(t)}">
      <span class="card__mat"><span class="card__frame">${raw(templateImage(t, { sizes }))}${raw(tag)}</span></span>
      <span class="card__body">
        <span class="card__title">${t.name}</span>
        ${raw(statusLine(t))}
      </span>
    </a>
    ${raw(heartButton(t, saved, 'card__heart'))}
  </article>`;
}

/** Compact card: artwork, heart, name and one availability label. Occasion and concept details stay on the detail page. */
function compactCard(t: Template, saved: boolean, sizes: string): string {
  const label = SHORT_LABEL[t.availability];
  return html`<article class="card card--${t.availability} card--compact" data-card="${t.slug}">
    <a class="card__link" href="/templates/${t.slug}" data-morph="tpl-${t.slug}" aria-label="${`${t.name}, ${label}`}">
      <span class="card__mat"><span class="card__frame">${raw(templateImage(t, { sizes }))}</span></span>
      <span class="card__body">
        <span class="card__title">${t.name}</span>
        <span class="status status--${t.availability}"><span class="status__mark" aria-hidden="true"></span>${label}</span>
      </span>
    </a>
    ${raw(heartButton(t, saved, 'card__heart'))}
  </article>`;
}

/** A card that leads to the custom-request page (not a template, clearly worded as a request). */
export function customRequestCard(): string {
  return `<article class="card card--custom">
    <a class="card__link" href="/custom">
      <span class="card__mat"><span class="card__frame"><span class="custom-art" aria-hidden="true"><span class="mini-env"><span class="mini-env__flap"></span></span></span></span></span>
      <span class="card__body">
        <span class="card__title">Your own idea</span>
        <span class="status status--custom">Custom request</span>
      </span>
    </a>
  </article>`;
}

