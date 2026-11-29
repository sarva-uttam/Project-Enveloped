import { AVAILABILITY_HINT, KIND_LABEL, designLabel, findOccasion, findTemplate, srcset, defaultSrc, TEMPLATES, type Template } from '../content/catalogue';
import { FIXED_EXPLAINER } from '../content/site';
import { esc, html, raw } from '../lib/dom';
import { revealIn } from '../lib/motion';
import type { RouteContext, View } from '../lib/router';
import { availabilityBadge, heartButton, templateCard, templateImage } from '../ui/card';
import { bindEnquiryButtons, whatsappLink } from '../ui/enquiry';
import { ICON } from '../ui/icons';
import { favourites, router } from '../state';
import { notFoundView } from './not-found';

function gallery(t: Template): string {
  if (!t.gallery.length) return '';
  return html`<section class="detail__gallery" aria-labelledby="gallery-title">
    <h2 id="gallery-title" class="h3">Moments from the template</h2><p class="small muted">Still images</p>
    <ul class="gallery" data-stagger>${t.gallery.map((g) => raw(html`<li><figure>
      <img src="${defaultSrc(g)}" srcset="${srcset(g) ?? ''}" sizes="(min-width: 1000px) 200px, 42vw" alt="${g.alt}" width="420" height="${Math.round(420 / g.ratio)}" loading="lazy" decoding="async">
      <figcaption>${g.caption}</figcaption></figure></li>`))}</ul>
  </section>`;
}

function enquiryCopy(t: Template): { lead: string; button: string } {
  return t.availability === 'available'
    ? { lead: 'Tell us about your event. We send you a written quote before any work or payment.', button: 'Start an enquiry' } /* fits a 360px panel; the dialog heading names the template */
    : { lead: 'Like this idea? Tell us you are interested, or ask for a custom design based on it.', /* "not built" is stated under the badge */ button: 'Ask about this concept' }; // concept names are long; the dialog heading names the design
}

export function detailView(ctx: RouteContext): View {
  const t = findTemplate(ctx.params.slug ?? '');
  if (!t) return notFoundView();
  const occ = findOccasion(t.occasion);
  const saved = favourites.has(t.slug);
  const copy = enquiryCopy(t);
  const subject = { templateName: designLabel(t), occasionName: t.titledByOccasion ? null : occ?.name ?? null, concept: t.availability !== 'available' };
  // Related designs: the rest of the same category first, then Christmas Magic, so a phone visitor keeps browsing nearby.
  const sameCategory = TEMPLATES.filter((x) => x.slug !== t.slug && findOccasion(x.occasion)?.category === occ?.category);
  const related = [...sameCategory, ...TEMPLATES.filter((x) => x.slug !== t.slug && x.availability === 'available')]
    .filter((x, i, all) => all.indexOf(x) === i).slice(0, 4);

  return {
    title: t.titledByOccasion ? `${t.name} design concept` : `${t.name}${occ ? ` — ${occ.name}` : ''}`,
    description: `${t.name}: ${t.summary}`,
    html: html`<article class="detail detail--${t.availability}">
      <div class="container">
        <div class="detail__top">
          <a class="back-link" href="/templates" data-back>${raw(ICON.arrowLeft)}Back to templates</a>
        </div>
        <div class="detail__layout">
          <div class="detail__media">
            <div class="detail__glow" aria-hidden="true"></div>
            <div class="detail__mat">
              <div class="detail__frame">
                ${raw(templateImage(t, { sizes: '(min-width: 900px) 440px, 86vw', eager: true, primary: true, cls: 'detail__img' }))}
              </div>
              ${raw(heartButton(t, saved, 'detail__heart'))}
            </div>
            <p class="preview-note">${t.previewNote}</p>
          </div>

          <div class="detail__info">
            <p class="detail__occasion"><a href="/templates?occasion=${t.occasion}">${occ?.name ?? ''}</a><span aria-hidden="true"> · </span>${t.kinds.map((k) => KIND_LABEL[k]).join(' or ')}</p>
            <h1 class="detail__title">${t.name}</h1>
            <div class="detail__badges">
              ${raw(availabilityBadge(t, 'badge--lg'))}
              <span class="detail__hint">${AVAILABILITY_HINT[t.availability]}</span>
            </div>
            <p class="detail__summary">${t.summary}</p>
            ${t.availability === 'concept' ? raw('<p class="small muted">Creative direction · proposed sequence, subject to design and feasibility review.</p>') : ''}

            <div class="detail__cta" data-reveal>
              <p>${copy.lead}</p>
              <div class="detail__cta-row">
                <button type="button" class="btn btn--primary" data-enquire>${raw(ICON.envelope)}${copy.button}</button>
                ${raw(whatsappLink(subject, 'WhatsApp us'))}
              </div>
            </div>

            <section class="detail__section" data-reveal aria-labelledby="exp-title">
              <h2 id="exp-title" class="h3">${t.availability === 'available' ? 'The experience' : 'The proposed experience'}</h2>
              ${t.experience.map((p) => raw(`<p>${esc(p)}</p>`))}
            </section>

            <section class="detail__section ledger" data-reveal aria-label="Personalised and fixed parts">
              <div class="ledger__col ledger__col--yours">
                <h2 class="ledger__title">${raw(ICON.pencil)}Yours to personalise</h2>
                <ul>${t.personalised.map((x) => raw(`<li>${esc(x)}</li>`))}</ul>
              </div>
              <div class="ledger__col ledger__col--ours">
                <h2 class="ledger__title">${raw(ICON.lock)}Stays as designed</h2>
                <ul>${t.fixed.map((x) => raw(`<li>${esc(x)}</li>`))}</ul>
              </div>
            </section>
            <p class="small muted" data-reveal>${t.availability === 'concept' ? 'The setting and sequence above are a proposed direction. We agree the scope before development; custom changes can be discussed in your enquiry.' : FIXED_EXPLAINER}</p>

            <section class="detail__section detail__price" data-reveal aria-labelledby="price-title">
              <h2 id="price-title" class="h4">Price</h2>
              <p>Quoted individually in writing. A small upfront payment is required before we begin your order; the remaining balance is due after you approve the finished preview, before your guest link is released. Your quote shows both exact amounts. One round of changes is included.</p>
            </section>
          </div>
        </div>
        ${raw(gallery(t))}
      </div>

      <section class="section section--tint related" aria-labelledby="related-title">
        <div class="container">
          <div class="section__head section__head--row" data-reveal><h2 id="related-title">More designs</h2><a class="text-link" href="/templates">All templates ${raw(ICON.arrowRight)}</a></div>
          <div class="card-grid card-grid--featured" data-stagger>${related.map((r) => raw(templateCard(r, favourites.has(r.slug))))}</div>
        </div>
      </section>

      <div class="action-bar" role="region" aria-label="Quick actions">
        ${raw(heartButton(t, saved, 'action-bar__heart'))}
        <button type="button" class="btn btn--primary action-bar__go" data-enquire>${t.availability === 'available' ? copy.button : 'Ask about this concept'}</button>
      </div>
    </article>`,
    mount(root) {
      // Return to the exact browsing position when this page was opened from the site; otherwise (fresh link,
      // reload) the link simply opens the collection instead of leaving the website.
      const back = root.querySelector<HTMLAnchorElement>('[data-back]');
      const from = router().cameFrom();
      if (back && from) {
        if (!/^\/templates(\?|$)/.test(from)) back.lastChild!.textContent = 'Back';
        back.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); history.back(); });
      }
      bindEnquiryButtons(root, () => subject);
      revealIn(root);
      // The phone action bar slides in whenever the in-page enquiry box is out of view.
      const bar = root.querySelector<HTMLElement>('.action-bar');
      const cta = root.querySelector<HTMLElement>('.detail__cta');
      if (!bar || !cta || !('IntersectionObserver' in window)) { bar?.classList.add('is-shown'); return; }
      const io = new IntersectionObserver(([e]) => bar.classList.toggle('is-shown', !e.isIntersecting));
      io.observe(cta);
      return () => io.disconnect();
    },
  };
}

