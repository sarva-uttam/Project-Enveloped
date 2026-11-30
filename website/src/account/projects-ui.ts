// A signed-in customer's real projects (views/account.ts): overview cards and the project page. Customer-visible
// fields only (the database returns nothing else). The only action offered is opening the project to read its
// update and progress: previews, approvals, quotes and guest links are not part of this implementation.
import { findTemplate } from '../content/catalogue';
import { esc } from '../lib/dom';
import { ICON } from '../ui/icons';
import type { CustomerProject, ProjectHistoryEntry } from './backend';
import { formatDate, formatDay, stageLabel } from './model';
import { invitationsEmpty, thumb } from './studio';

export const designLabel = (slug: string | null): string => (slug ? findTemplate(slug)?.name ?? 'Custom design' : 'Custom design');

/** One status and one primary next action for an overview card (and where it leads on the project page).
 *  Archived does not mean completed: an archived project keeps its real stage. */
export function liveSummary(p: CustomerProject): { status: string; action: string; hash: string } {
  if (p.archived) return { status: `Archived · ${stageLabel(p.stage)}`, action: 'View details', hash: '' };
  if (p.pending === 'quote') return { status: stageLabel(p.stage), action: 'View quote', hash: '#quote' };
  if (p.pending === 'preview') return { status: stageLabel(p.stage), action: 'Review preview', hash: '#preview' };
  return { status: stageLabel(p.stage), action: p.update ? 'View update' : 'View details', hash: '' };
}

function card(p: CustomerProject): string {
  const s = liveSummary(p);
  return `<li><a class="project-card${p.archived ? ' is-complete' : ''}${p.pending ? ' is-yours' : ''}" href="/account/invitations/${esc(p.id)}${s.hash}" data-project-card>
    ${p.templateSlug ? thumb(p.templateSlug) : `<span class="project-thumb project-thumb--empty" aria-hidden="true">${ICON.envelope}</span>`}
    <span class="project-card__body">
      <span class="project-card__name">${esc(p.title)}</span>
      <span class="project-card__status">${esc(s.status)}</span>
      <span class="project-card__action">${esc(s.action)} ${ICON.arrowRight}</span>
    </span>
  </a></li>`;
}

/** Active projects first; archived work (whatever its stage) in a compact separate group. The real empty state otherwise. */
export function liveProjectsHtml(projects: CustomerProject[]): string {
  if (!projects.length) return invitationsEmpty();
  const active = projects.filter((p) => !p.archived);
  const archived = projects.filter((p) => p.archived);
  return `${active.length ? `<ul class="project-list" data-live-active>${active.map(card).join('')}</ul>` : '<p class="studio-quiet">No invitations in progress.</p>'}
    ${archived.length ? `<details class="project-done"><summary>Archived <span class="project-done__count">(${archived.length})</span></summary><ul class="project-list">${archived.map(card).join('')}</ul></details>` : ''}`;
}

/** Concise history of stage changes, newest first, as the database recorded them (stage and day only). */
export function historyHtml(history: ProjectHistoryEntry[]): string {
  if (!history.length) return '';
  return `<ol class="project-history" data-project-history reversed>${[...history].reverse().map((h) => `<li><span class="project-history__stage">${esc(stageLabel(h.stage))}</span><time datetime="${esc(h.changedAt)}">${esc(formatDay(h.changedAt))}</time></li>`).join('')}</ol>`;
}

export function projectPageHtml(p: CustomerProject, history: ProjectHistoryEntry[]): string {
  return `<header class="project-head">
      ${p.templateSlug ? thumb(p.templateSlug) : `<span class="project-thumb project-thumb--empty" aria-hidden="true">${ICON.envelope}</span>`}
      <div>
        <h1 class="project-head__name">${esc(p.title)}</h1>
        <p class="project-head__meta">${esc(designLabel(p.templateSlug))}</p>
        <p class="project-card__status" data-project-status>${esc(p.archived ? `Archived · ${stageLabel(p.stage)}` : stageLabel(p.stage))}</p>
      </div>
    </header>
    <section class="project-next" aria-labelledby="update-title">
      <h2 id="update-title" class="studio-label">Latest update</h2>
      <p data-project-update>${p.update ? esc(p.update) : 'No update yet. We will post one here as your invitation progresses.'}</p>
      ${p.targetDate ? `<p class="small muted" data-project-target>Target date: ${esc(formatDate(p.targetDate))}</p>` : ''}
    </section>
    ${p.archived ? '<p class="small muted">This project is archived. Its details stay here for reference.</p>' : ''}
    <div data-commerce aria-busy="true"></div>
    <details class="project-section project-history-wrap"><summary class="studio-label">Stage changes (${history.length})</summary>
    ${historyHtml(history)}</details>`;
}
