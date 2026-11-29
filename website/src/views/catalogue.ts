import {
  OCCASIONS, OCCASION_GROUPS, TEMPLATES, filterTemplates, findOccasion, findTemplate, templatesInGroup, AVAILABILITY_LABEL, KIND_LABEL,
  type Availability, type CatalogueFilter, type ExperienceKind, type OccasionGroup, type Template,
} from '../content/catalogue';
import { esc } from '../lib/dom';
import { rearrange, revealIn } from '../lib/motion';
import { closeDialog } from '../lib/dialog';
import type { RouteContext, View } from '../lib/router';
import { customRequestCard, templateCard, templateImage } from '../ui/card';
import { ICON } from '../ui/icons';
import { favourites } from '../state';

// The complete collection, browsable on a phone: three section chips (annual celebrations, personal and family
// occasions, general messages) in the approved order, category headings inside each section, an occasion filter
// that also shows the rest of its category, and the filter sheet for status and type.

const AVAILABILITIES: Availability[] = ['available', 'concept'];
const KINDS: ExperienceKind[] = ['invitation', 'wish'];
/** Above this many cards the shared-element rearrange costs more than it shows; results simply swap. */
const REARRANGE_LIMIT = 12;

interface BrowseState extends CatalogueFilter { group?: OccasionGroup | null }

function readState(q: URLSearchParams): BrowseState {
  const occasion = findOccasion(q.get('occasion'))?.slug ?? null;
  const status = q.get('status') as Availability | null;
  const kind = q.get('type') as ExperienceKind | null;
  const group = q.get('group') as OccasionGroup | null;
  return {
    occasion,
    availability: status && AVAILABILITIES.includes(status) ? status : null,
    kind: kind && KINDS.includes(kind) ? kind : null,
    group: !occasion && group && OCCASION_GROUPS.some((g) => g.id === group) ? group : null,
  };
}

function stateQuery(s: BrowseState): string {
  const q = new URLSearchParams();
  if (s.group) q.set('group', s.group);
  if (s.occasion) q.set('occasion', s.occasion);
  if (s.availability) q.set('status', s.availability);
  if (s.kind) q.set('type', s.kind);
  const str = q.toString();
  return str ? `?${str}` : '';
}

const isNarrowed = (s: BrowseState) => !!(s.availability || s.kind);
const categories = (group: OccasionGroup) => [...new Set(OCCASIONS.filter((o) => o.group === group).map((o) => o.category))];

function chipsHtml(s: BrowseState): string {
  const chip = (attrs: string, label: string, on: boolean) =>
    `<li><button type="button" class="chip${on ? ' is-on' : ''}" ${attrs} aria-pressed="${on}">${esc(label)}</button></li>`;
  const occ = findOccasion(s.occasion);
  return `<ul class="chips" aria-label="Browse the collection">
    ${chip('data-group=""', 'All', !s.group && !occ)}
    ${OCCASION_GROUPS.map((g) => chip(`data-group="${g.id}"`, g.short, s.group === g.id)).join('')}
    ${occ ? chip(`data-occasion="${occ.slug}"`, occ.name, true) : ''}
  </ul>`;
}

const grid = (list: readonly Template[], extra = '') =>
  `<div class="card-grid" data-stagger>${list.map((t) => templateCard(t, favourites.has(t.slug))).join('')}${extra}</div>`;

/** One browsing section (e.g. Annual celebrations) with a heading per category; empty categories are left out. */
function groupSection(group: OccasionGroup, s: BrowseState, headingLevel: 2 | 3): string {
  const g = OCCASION_GROUPS.find((x) => x.id === group)!;
  const inGroup = filterTemplates(templatesInGroup(TEMPLATES, group), s).sort((a, b) => TEMPLATES.indexOf(a) - TEMPLATES.indexOf(b));
  if (!inGroup.length) return '';
  const sub = headingLevel + 1;
  const parts = categories(group).map((cat) => {
    const list = inGroup.filter((t) => findOccasion(t.occasion)?.category === cat);
    return list.length ? `<section class="cat-block" aria-label="${esc(cat)}"><h${sub} class="cat-block__title">${esc(cat)}<span class="cat-block__n">${list.length}</span></h${sub}>${grid(list)}</section>` : '';
  }).join('');
  // When one section is chosen the page title already names it, so the section heading is not repeated.
  if (s.group) return `<section class="cat-group cat-group--solo" aria-label="${esc(g.label)}">${parts}</section>`;
  return `<section class="cat-group" id="group-${group}" aria-labelledby="group-${group}-title">
    <h${headingLevel} class="cat-group__title" id="group-${group}-title">${esc(g.label)}</h${headingLevel}>${parts}</section>`;
}

/** Christmas Magic is the one finished template; the full view introduces it before the concepts. */
function spotlight(): string {
  const t = findTemplate('christmas-magic');
  if (!t) return '';
  return `<a class="spotlight" href="/templates/${t.slug}" data-reveal>
    <span class="spotlight__img">${templateImage(t, { sizes: '96px' }).replace('data-morph-key', 'data-spot-key')}</span>
    <span class="spotlight__text"><span class="spotlight__badge">${esc(AVAILABILITY_LABEL.available)}</span>
      <strong>${esc(t.name)}</strong><span>${esc(t.summary)}</span></span>
    ${ICON.arrowRight}
  </a>`;
}

function emptyHtml(s: BrowseState): string {
  return `<div class="empty" data-reveal>
    <div class="empty__art" aria-hidden="true">${ICON.envelope}</div>
    <h2>No designs match these filters</h2>
    <p>Try removing a filter, or ask us about a custom design.</p>
    <div class="empty__actions">
      ${isNarrowed(s) ? `<button type="button" class="btn btn--ghost" data-clear-filters>Clear filters</button>` : ''}
      <a class="btn btn--primary" href="/custom">Request a custom design</a>
    </div>
  </div>`;
}

function resultsHtml(s: BrowseState): string {
  const occ = findOccasion(s.occasion);
  if (occ) {
    const list = filterTemplates(TEMPLATES, s);
    if (!list.length) return emptyHtml(s);
    const siblings = TEMPLATES.filter((t) => t.occasion !== occ.slug && findOccasion(t.occasion)?.category === occ.category);
    return `${grid(list)}${siblings.length ? `<section class="cat-block cat-block--more" aria-labelledby="more-title"><h2 class="cat-block__title" id="more-title">More in ${esc(occ.category.toLowerCase())}</h2>${grid(siblings)}</section>` : ''}`;
  }
  const groups = s.group ? [s.group] : OCCASION_GROUPS.map((g) => g.id);
  const sections = groups.map((g) => groupSection(g, s, 2)).join('');
  if (!sections) return emptyHtml(s);
  const full = !s.group && !isNarrowed(s);
  return `${full ? spotlight() : ''}${sections}${full ? `<section class="cat-block" aria-label="Your own idea">${grid([], customRequestCard())}</section>` : ''}`;
}

function resultCount(s: BrowseState): number {
  const occ = findOccasion(s.occasion);
  if (occ) return filterTemplates(TEMPLATES, s).length;
  const base = s.group ? templatesInGroup(TEMPLATES, s.group) : TEMPLATES;
  return filterTemplates(base, s).length;
}

function headingFor(s: BrowseState): { title: string; lead: string } {
  const occ = findOccasion(s.occasion);
  if (occ) return { title: `${occ.name} designs`, lead: `${occ.blurb}.` };
  const g = OCCASION_GROUPS.find((x) => x.id === s.group);
  if (g) return { title: g.label, lead: 'Each design is shown with its cover artwork. Design concepts are not built yet; we can make one with you.' };
  return { title: 'Templates', lead: 'Christmas Magic is ready to personalise. Every other design is a concept, shown with its cover artwork.' };
}

function filterSheet(s: BrowseState): string {
  const radios = (name: string, options: [string, string][], current: string | null) =>
    `<label class="radio"><input type="radio" name="${name}" value=""${current ? '' : ' checked'}><span>Any</span></label>` +
    options.map(([v, l]) => `<label class="radio"><input type="radio" name="${name}" value="${v}"${current === v ? ' checked' : ''}><span>${esc(l)}</span></label>`).join('');
  const optgroups = [...new Set(OCCASIONS.map((o) => o.category))].map((category) =>
    `<optgroup label="${esc(category)}">${OCCASIONS.filter((o) => o.category === category).map((o) => `<option value="${o.slug}"${s.occasion === o.slug ? ' selected' : ''}>${esc(o.name)}</option>`).join('')}</optgroup>`).join('');
  return `<dialog class="sheet filter-sheet" id="filter-sheet" aria-labelledby="filter-title">
    <form class="sheet__inner" method="dialog" data-filter-form>
      <div class="sheet__head"><h2 id="filter-title">Filter designs</h2><button type="button" class="icon-btn" data-close-dialog aria-label="Close filters" data-tip="Close" data-tip-align="end">${ICON.close}</button></div>
      <div class="sheet__body">
        <fieldset><legend>Occasion</legend>
          <select name="occasion" class="select" aria-label="Occasion"><option value="">All occasions</option>${optgroups}</select>
        </fieldset>
        <fieldset><legend>Status</legend><div class="radio-row">${radios('status', AVAILABILITIES.map((a) => [a, AVAILABILITY_LABEL[a]]), s.availability ?? null)}</div></fieldset>
        <fieldset><legend>Type</legend><div class="radio-row">${radios('type', KINDS.map((k) => [k, KIND_LABEL[k]]), s.kind ?? null)}</div></fieldset>
      </div>
      <div class="sheet__actions sheet__actions--row">
        <button type="button" class="btn btn--ghost" data-filter-reset>Clear</button>
        <button type="submit" class="btn btn--primary" data-filter-apply>Show results</button>
      </div>
    </form>
  </dialog>`;
}

export function catalogueView(ctx: RouteContext): View {
  let s = readState(ctx.query);
  const h = headingFor(s);
  return {
    title: h.title,
    description: `Browse ${TEMPLATES.length} Enveloped designs for festivals, family occasions and personal messages. Christmas Magic is ready to personalise; the others are design concepts.`,
    html: `<section class="page-head">
      <div class="container">
        <h1 data-cat-title>${esc(h.title)}</h1>
        <p class="lead" data-cat-lead>${esc(h.lead)}</p>
      </div>
    </section>
    <div class="catalogue-bar">
      <div class="container catalogue-bar__inner">
        <div class="chips-scroller">${chipsHtml(s)}</div>
      </div>
    </div>
    <section class="section section--flush">
      <div class="container">
        <div class="results-bar">
          <button type="button" class="btn btn--ghost btn--sm" data-open-filter aria-haspopup="dialog" aria-controls="filter-sheet">${ICON.filter}Filter<span class="filter-count" data-filter-count></span></button>
          <p class="results-count" role="status" aria-live="polite" data-results-count></p>
        </div>
        <div data-results>${resultsHtml(s)}</div>
      </div>
    </section>
    <section class="section section--tint" aria-labelledby="occ-all-title">
      <div class="container">
        <div class="section__head" data-reveal><h2 id="occ-all-title">Celebrating something else?</h2><p class="lead">Design concepts are ideas in the making. For any occasion, ask for a custom design.</p></div>
        <a class="btn btn--primary" href="/custom">Request a custom design</a>
      </div>
    </section>
    ${filterSheet(s)}`,
    mount(root) {
      const results = root.querySelector<HTMLElement>('[data-results]')!;
      const count = root.querySelector<HTMLElement>('[data-results-count]')!;
      const sheet = root.querySelector<HTMLDialogElement>('#filter-sheet')!;
      const form = root.querySelector<HTMLFormElement>('[data-filter-form]')!;

      const syncCounts = () => {
        const n = resultCount(s);
        count.textContent = `${n} ${n === 1 ? 'design' : 'designs'}`;
        const extra = (s.availability ? 1 : 0) + (s.kind ? 1 : 0);
        root.querySelector('[data-filter-count]')!.textContent = extra ? ` · ${extra}` : '';
      };
      const update = (next: BrowseState, focusResults = false) => {
        s = next;
        history.replaceState(history.state, '', `/templates${stateQuery(s)}`);
        const head = headingFor(s);
        root.querySelector('[data-cat-title]')!.textContent = head.title;
        root.querySelector('[data-cat-lead]')!.textContent = head.lead;
        document.title = `${head.title} · Enveloped`;
        const scroller = root.querySelector<HTMLElement>('.chips-scroller')!;
        const keep = scroller.scrollLeft;
        scroller.innerHTML = chipsHtml(s);
        scroller.scrollLeft = keep;
        const swap = () => {
          results.innerHTML = resultsHtml(s);
          // Swapped-in results are shown at once; any transition is their entrance.
          results.querySelectorAll('[data-reveal], [data-stagger] > *').forEach((n) => n.classList.add('is-revealed'));
          revealIn(results);
        };
        const small = results.querySelectorAll('[data-card]').length <= REARRANGE_LIMIT && resultCount(s) <= REARRANGE_LIMIT;
        if (small) rearrange(results, '[data-card]', swap); else swap();
        syncCounts();
        if (focusResults) results.querySelector<HTMLElement>('a, button')?.focus({ preventScroll: true });
      };
      const formState = (): BrowseState => {
        const d = new FormData(form);
        return readState(new URLSearchParams({ occasion: String(d.get('occasion') ?? ''), status: String(d.get('status') ?? ''), type: String(d.get('type') ?? ''), group: s.group ?? '' }));
      };
      const syncApplyLabel = () => {
        const n = resultCount(formState());
        root.querySelector('[data-filter-apply]')!.textContent = n ? `Show ${n} ${n === 1 ? 'result' : 'results'}` : 'Show results';
      };

      root.addEventListener('click', (e) => {
        const t = e.target as Element;
        const groupChip = t.closest<HTMLButtonElement>('[data-group]');
        if (groupChip) {
          const group = (groupChip.dataset.group || null) as OccasionGroup | null;
          update({ ...s, occasion: null, group });
          root.querySelector<HTMLElement>(`[data-group="${group ?? ''}"]`)?.focus();
          return;
        }
        if (t.closest('[data-occasion]')) return; // the selected-occasion chip is a reminder; "All" clears it
        if (t.closest('[data-clear-filters]')) { update({ occasion: s.occasion, group: s.group }); return; }
        if (t.closest('[data-open-filter]')) {
          form.reset();
          (form.elements.namedItem('occasion') as HTMLSelectElement).value = s.occasion ?? '';
          form.querySelectorAll<HTMLInputElement>('input[name="status"]').forEach((i) => { i.checked = i.value === (s.availability ?? ''); });
          form.querySelectorAll<HTMLInputElement>('input[name="type"]').forEach((i) => { i.checked = i.value === (s.kind ?? ''); });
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
        update(formState(), true);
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
