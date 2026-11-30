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

/** One status and one action for an overview card. */
export function liveSummary(p: CustomerProject): { status: string; action: string } {
  if (p.archived) return { status: 'Completed', action: 'View details' };
  return { status: stageLabel(p.stage), action: p.update ? 'Read the latest update' : 'View details' };
}

function card(p: CustomerProject): string {
  const s = liveSummary(p);
  return `<li><a class="project-card${p.archived ? ' is-complete' : ''}" href="/account/invitations/${esc(p.id)}" data-project-card>
    ${p.templateSlug ? thumb(p.templateSlug) : `<span class="project-thumb project-thumb--empty" aria-hidden="true">${ICON.envelope}</span>`}
    <span class="project-card__body">
      <span class="project-card__name">${esc(p.title)}</span>
      <span class="project-card__status">${esc(s.status)}</span>
      <span class="project-card__action">${esc(s.action)} ${ICON.arrowRight}</span>
    </span>
  </a></li>`;
}

/** Active projects first; completed (archived) work in a compact separate group. The real empty state otherwise. */
export function liveProjectsHtml(projects: CustomerProject[]): string {
  if (!projects.length) return invitationsEmpty();
  const active = projects.filter((p) => !p.archived);
  const done = projects.filter((p) => p.archived);
  return `${active.length ? `<ul class="project-list" data-live-active>${active.map(card).join('')}</ul>` : '<p class="studio-quiet">No invitations in progress.</p>'}
    ${done.length ? `<details class="project-done"><summary>Completed <span class="project-done__count">(${done.length})</span></summary><ul class="project-list">${done.map(card).join('')}</ul></details>` : ''}`;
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
        <p class="project-card__status" data-project-status>${esc(p.archived ? 'Completed' : stageLabel(p.stage))}</p>
      </div>
    </header>
    <section class="project-next" aria-labelledby="update-title">
      <h2 id="update-title" class="studio-label">Latest update</h2>
      <p data-project-update>${p.update ? esc(p.update) : 'No update yet. We will post one here as your invitation progresses.'}</p>
      ${p.targetDate ? `<p class="small muted" data-project-target>Target date: ${esc(formatDate(p.targetDate))}</p>` : ''}
    </section>
    ${p.archived ? '<p class="small muted">This project is completed and archived.</p>' : ''}
    <h2 class="studio-label">Stage changes</h2>
    ${historyHtml(history)}`;
}
