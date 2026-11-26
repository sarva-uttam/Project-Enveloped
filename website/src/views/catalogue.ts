import { OCCASIONS, TEMPLATES, filterTemplates, findOccasion, AVAILABILITY_LABEL, KIND_LABEL, type Availability, type CatalogueFilter, type ExperienceKind } from '../content/catalogue';
import { esc } from '../lib/dom';
import { rearrange, revealIn } from '../lib/motion';
import { closeDialog } from '../lib/dialog';
import type { RouteContext, View } from '../lib/router';
import { customRequestCard, templateCard } from '../ui/card';
import { ICON } from '../ui/icons';
import { favourites } from '../state';

const AVAILABILITIES: Availability[] = ['available', 'concept'];
const KINDS: ExperienceKind[] = ['invitation', 'wish'];

function readFilter(q: URLSearchParams): CatalogueFilter {
  const occasion = findOccasion(q.get('occasion'))?.slug ?? null;
  const status = q.get('status') as Availability | null;
  const kind = q.get('type') as ExperienceKind | null;
  return {
    occasion,
    availability: status && AVAILABILITIES.includes(status) ? status : null,
    kind: kind && KINDS.includes(kind) ? kind : null,
  };
}

function filterQuery(f: CatalogueFilter): string {
  const q = new URLSearchParams();
  if (f.occasion) q.set('occasion', f.occasion);
  if (f.availability) q.set('status', f.availability);
  if (f.kind) q.set('type', f.kind);
  const s = q.toString();
  return s ? `?${s}` : '';
}

function chipsHtml(f: CatalogueFilter): string {
  const chip = (slug: string | null, label: string) => {
    const on = (f.occasion ?? null) === slug;
    return `<li><button type="button" class="chip${on ? ' is-on' : ''}" data-occasion="${slug ?? ''}" aria-pressed="${on}">${esc(label)}</button></li>`;
  };
  // Only occasions with designs get a chip; the rest are reachable through "All occasions" below.
  const withDesigns = OCCASIONS.filter((o) => TEMPLATES.some((t) => t.occasion === o.slug) || f.occasion === o.slug);
  return `<ul class="chips" aria-label="Occasion">${chip(null, 'All')}${withDesigns.map((o) => chip(o.slug, o.name)).join('')}</ul>`;
}

function resultsHtml(f: CatalogueFilter): string {
  const list = filterTemplates(TEMPLATES, f);
  if (list.length) return `<div class="card-grid" data-stagger>${list.map((t) => templateCard(t, favourites.has(t.slug))).join('')}${f.occasion || f.availability || f.kind ? '' : customRequestCard()}</div>`;
  const occ = findOccasion(f.occasion);
  const narrowed = f.availability || f.kind;
  return `<div class="empty" data-reveal>
    <div class="empty__art" aria-hidden="true">${ICON.envelope}</div>
    <h2>${occ ? `No ${esc(occ.name)} designs${narrowed ? ' match these filters' : ' yet'}` : 'No designs match these filters'}</h2>
    <p>${occ && !narrowed ? `We have not made a ${esc(occ.name)} template yet. We can talk about a custom design for your celebration.` : 'Try removing a filter, or ask us about a custom design.'}</p>
    <div class="empty__actions">
      ${narrowed ? `<button type="button" class="btn btn--ghost" data-clear-filters>Clear filters</button>` : ''}
      <a class="btn btn--primary" href="/custom">Request a custom design</a>
    </div>
  </div>`;
}

function headingFor(f: CatalogueFilter): { title: string; lead: string } {
  const occ = findOccasion(f.occasion);
  if (occ) return { title: `${occ.name} templates`, lead: occ.blurb + '.' };
  return { title: 'Templates', lead: 'A small collection, made by us. You personalise the words, details and music.' };
}

function filterSheet(f: CatalogueFilter): string {
  const radios = (name: string, options: [string, string][], current: string | null) =>
    `<label class="radio"><input type="radio" name="${name}" value=""${current ? '' : ' checked'}><span>Any</span></label>` +
    options.map(([v, l]) => `<label class="radio"><input type="radio" name="${name}" value="${v}"${current === v ? ' checked' : ''}><span>${esc(l)}</span></label>`).join('');
  return `<dialog class="sheet filter-sheet" id="filter-sheet" aria-labelledby="filter-title">
    <form class="sheet__inner" method="dialog" data-filter-form>
      <div class="sheet__head"><h2 id="filter-title">Filter templates</h2><button type="button" class="icon-btn" data-close-dialog aria-label="Close filters">${ICON.close}</button></div>
      <div class="sheet__body">
        <fieldset><legend>Occasion</legend>
          <select name="occasion" class="select"><option value="">All occasions</option>${[...new Set(OCCASIONS.map((o) => o.category))].map(category => `<optgroup label="${esc(category)}">${OCCASIONS.filter(o => o.category === category).map((o) => `<option value="${o.slug}"${f.occasion === o.slug ? ' selected' : ''}>${esc(o.name)}</option>`).join('')}</optgroup>`).join('')}</select>
        </fieldset>
        <fieldset><legend>Availability</legend><div class="radio-row">${radios('status', AVAILABILITIES.map((a) => [a, AVAILABILITY_LABEL[a]]), f.availability ?? null)}</div></fieldset>
        <fieldset><legend>Type</legend><div class="radio-row">${radios('type', KINDS.map((k) => [k, KIND_LABEL[k]]), f.kind ?? null)}</div></fieldset>
      </div>
      <div class="sheet__actions sheet__actions--row">
        <button type="button" class="btn btn--ghost" data-filter-reset>Clear</button>
        <button type="submit" class="btn btn--primary" data-filter-apply>Show results</button>
      </div>
    </form>
  </dialog>`;
}

export function catalogueView(ctx: RouteContext): View {
  let f = readFilter(ctx.query);
  const h = headingFor(f);
  return {
    title: h.title,
    description: 'Browse Enveloped interactive invitation and wish templates for Christmas, Divali, Eid, Chinese Spring Festival, weddings and birthdays.',
    html: `<section class="page-head">
      <div class="container">
        <h1 data-cat-title>${esc(h.title)}</h1>
        <p class="lead" data-cat-lead>${esc(h.lead)}</p>
      </div>
    </section>
    <div class="catalogue-bar">
      <div class="container catalogue-bar__inner">
        <div class="chips-scroller">${chipsHtml(f)}</div>
      </div>
    </div>
    <section class="section section--flush">
      <div class="container">
        <div class="results-bar">
          <button type="button" class="btn btn--ghost btn--sm" data-open-filter aria-haspopup="dialog" aria-controls="filter-sheet">${ICON.filter}Filter<span class="filter-count" data-filter-count></span></button>
          <p class="results-count" role="status" aria-live="polite" data-results-count></p>
        </div>
        <div data-results>${resultsHtml(f)}</div>
      </div>
    </section>
    <section class="section section--tint" aria-labelledby="occ-all-title">
      <div class="container">
        <div class="section__head" data-reveal><h2 id="occ-all-title">All occasions</h2><p class="lead">Concepts are ideas in the making. For anything else, ask for a custom design.</p></div>
        <a class="text-link" href="/occasions">Explore all occasions →</a>
      </div>
    </section>
    ${filterSheet(f)}`,
    mount(root) {
      const results = root.querySelector<HTMLElement>('[data-results]')!;
      const count = root.querySelector<HTMLElement>('[data-results-count]')!;
      const sheet = root.querySelector<HTMLDialogElement>('#filter-sheet')!;
      const form = root.querySelector<HTMLFormElement>('[data-filter-form]')!;

      const update = (next: CatalogueFilter, focusResults = false) => {
        f = next;
        history.replaceState(history.state, '', `/templates${filterQuery(f)}`);
        const head = headingFor(f);
        root.querySelector('[data-cat-title]')!.textContent = head.title;
        root.querySelector('[data-cat-lead]')!.textContent = head.lead;
        document.title = `${head.title} · Enveloped`;
        const scroller = root.querySelector<HTMLElement>('.chips-scroller')!;
        const keep = scroller.scrollLeft;
        scroller.innerHTML = chipsHtml(f);
        scroller.scrollLeft = keep;
        rearrange(results, '[data-card]', () => {
          results.innerHTML = resultsHtml(f);
          // Swapped-in results are shown at once; the rearrange transition is their entrance.
          results.querySelectorAll('[data-reveal], [data-stagger] > *').forEach((n) => n.classList.add('is-revealed'));
          revealIn(results);
        });
        syncCounts();
        if (focusResults) results.querySelector<HTMLElement>('a, button')?.focus({ preventScroll: true });
      };
      const syncCounts = () => {
        const n = filterTemplates(TEMPLATES, f).length;
        count.textContent = `${n} ${n === 1 ? 'design' : 'designs'}`;
        const extra = (f.availability ? 1 : 0) + (f.kind ? 1 : 0);
        root.querySelector('[data-filter-count]')!.textContent = extra ? ` · ${extra}` : '';
      };
      const formFilter = (): CatalogueFilter => {
        const d = new FormData(form);
        return readFilter(new URLSearchParams({ occasion: String(d.get('occasion') ?? ''), status: String(d.get('status') ?? ''), type: String(d.get('type') ?? '') }));
      };
      const syncApplyLabel = () => {
        const n = filterTemplates(TEMPLATES, formFilter()).length;
        root.querySelector('[data-filter-apply]')!.textContent = n ? `Show ${n} ${n === 1 ? 'result' : 'results'}` : 'Show results';
      };

      root.addEventListener('click', (e) => {
        const t = e.target as Element;
        const chip = t.closest<HTMLButtonElement>('[data-occasion]');
        if (chip) {
          update({ ...f, occasion: chip.dataset.occasion || null });
          root.querySelector<HTMLElement>(`[data-occasion="${chip.dataset.occasion}"]`)?.focus();
          return;
        }
        if (t.closest('[data-clear-filters]')) { update({ occasion: f.occasion }); return; }
        if (t.closest('[data-open-filter]')) {
          form.reset();
          (form.elements.namedItem('occasion') as HTMLSelectElement).value = f.occasion ?? '';
          form.querySelectorAll<HTMLInputElement>('input[name="status"]').forEach((i) => { i.checked = i.value === (f.availability ?? ''); });
          form.querySelectorAll<HTMLInputElement>('input[name="type"]').forEach((i) => { i.checked = i.value === (f.kind ?? ''); });
          syncApplyLabel();
          sheet.showModal();
          return;
        }
        if (t.closest('[data-filter-reset]')) {
          form.querySelectorAll<HTMLInputElement>('input[value=""]').forEach((i) => { i.checked = true; });
          (form.elements.namedItem('occasion') as HTMLSelectElement).value = '';
          syncApplyLabel();
        }
        if (t.closest('[data-close-dialog]') || t === sheet) closeDialog(sheet);
      });
      form.addEventListener('change', syncApplyLabel);
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        closeDialog(sheet);
        update(formFilter(), true);
      });
      syncCounts();
      revealIn(root);
      // Bring the selected chip into view (e.g. when arriving on a filtered address).
      const scroller = root.querySelector<HTMLElement>('.chips-scroller');
      const on = scroller?.querySelector<HTMLElement>('.chip.is-on');
      if (scroller && on && on.offsetLeft + on.offsetWidth > scroller.clientWidth) scroller.scrollLeft = on.offsetLeft - 20;
    },
  };
}

