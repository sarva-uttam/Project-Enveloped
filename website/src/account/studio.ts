// Markup for the personal invitation studio (rendered by views/account.ts). Mobile first: the profile strip stays
// compact so the invitations, their stages and next actions are the first useful thing on screen.
import { findTemplate } from '../content/catalogue';
import { esc } from '../lib/dom';
import { templateImage } from '../ui/card';
import { ICON } from '../ui/icons';
import { STAGES, formatDate, initials, nextAction, revisionSummary, stageIndex, stageLabel, type StudioProfile, type StudioProject } from './model';

export type StudioTab = 'invitations' | 'saved' | 'settings';

const TABS: { id: StudioTab; href: string; label: string }[] = [
  { id: 'invitations', href: '/account', label: 'My invitations' },
  { id: 'saved', href: '/account/saved', label: 'Saved' },
  { id: 'settings', href: '/account/settings', label: 'Settings' },
];

/** Icon-only control: accessible name, tooltip for pointer and keyboard users, 44 px target (.icon-btn). */
export function iconLink(href: string, icon: string, label: string, extra = ''): string {
  return `<a class="icon-btn${extra ? ` ${extra}` : ''}" href="${esc(href)}" aria-label="${esc(label)}" data-tip="${esc(label)}">${icon}</a>`;
}
export function iconButton(icon: string, label: string, attrs = '', extra = ''): string {
  return `<button type="button" class="icon-btn${extra ? ` ${extra}` : ''}" aria-label="${esc(label)}" data-tip="${esc(label)}" ${attrs}>${icon}</button>`;
}

export function demoBanner(): string {
  return `<div class="demo-banner" role="note">
    <p><strong>Review demonstration</strong> · Sample person, projects and statuses. Nothing is saved, uploaded or sent.</p>
    <a class="demo-banner__exit" href="/account?demo=0">Exit demo</a>
  </div>`;
}

function avatar(p: StudioProfile | null, size: 'lg' | 'sm' = 'lg'): string {
  if (p?.avatarUrl) return `<span class="studio-avatar studio-avatar--${size}"><img src="${esc(p.avatarUrl)}" alt=""></span>`;
  if (p) return `<span class="studio-avatar studio-avatar--${size}" aria-hidden="true">${esc(initials(p.displayName))}</span>`;
  return `<span class="studio-avatar studio-avatar--${size} studio-avatar--empty" aria-hidden="true">${ICON.user}</span>`;
}

/** Profile strip: cover band, overlapping picture with the icon actions beside it, then name and summary on their own
 *  full-width lines so long names never run into the cover. Production (no profile) shows a neutral studio heading:
 *  there is nothing to edit until sign-in exists. */
export function profileHeader(p: StudioProfile | null, summary: string): string {
  if (!p) {
    return `<header class="studio-head">
      <div class="studio-cover" aria-hidden="true"></div>
      <div class="studio-id">${avatar(null)}</div>
      <div class="studio-id__text"><h1 class="studio-id__name">Your invitation studio</h1><p class="studio-id__meta">${esc(summary)}</p></div>
    </header>`;
  }
  const cover = p.coverUrl ? ` style="background-image:url('${esc(p.coverUrl)}')"` : '';
  return `<header class="studio-head">
    <div class="studio-cover${p.coverUrl ? ' has-image' : ''}"${cover}>
      ${iconLink('/account/profile#cover', ICON.pencil, 'Edit cover', 'studio-cover__edit')}
    </div>
    <div class="studio-id">
      ${avatar(p)}
      <div class="studio-id__actions">
        ${iconLink('/account/profile', ICON.pencil, 'Edit profile')}
        ${iconLink('/account/settings', ICON.gear, 'Settings')}
      </div>
    </div>
    <div class="studio-id__text">
      <h1 class="studio-id__name">${esc(p.displayName)}</h1>
      <p class="studio-id__meta">${p.username ? `@${esc(p.username)} · ` : ''}Private profile</p>
      <p class="studio-summary">${esc(summary)}</p>
    </div>
  </header>`;
}

/** Studio tabs: links (each has its own address, so Back and direct links work) presented as a tab list. Arrow keys
 *  move focus between them; Enter or a tap opens one. The sliding underline is placed by views/account.ts. */
export function tabs(active: StudioTab): string {
  return `<nav class="studio-tabs" aria-label="Studio sections"><div class="studio-tabs__list" role="tablist">${TABS.map((t) => {
    const on = t.id === active;
    return `<a role="tab" id="tab-${t.id}" href="${t.href}" aria-selected="${on}" aria-controls="panel-${t.id}" tabindex="${on ? 0 : -1}" data-tab="${t.id}"${on ? ' aria-current="page"' : ''}>${esc(t.label)}</a>`;
  }).join('')}<span class="studio-tabs__ink" aria-hidden="true" data-tab-ink></span></div></nav>`;
}

export const tabFromPath = (path: string): StudioTab => (path.endsWith('/saved') ? 'saved' : path.endsWith('/settings') ? 'settings' : 'invitations');

/** Five-segment stage track with a text equivalent. */
export function stageTrack(p: StudioProject): string {
  const at = p.completed ? STAGES.length : stageIndex(p.stage);
  return `<span class="stage-track" aria-hidden="true">${STAGES.map((_, i) => `<span class="${i < at ? 'is-done' : i === at ? 'is-current' : ''}"></span>`).join('')}</span>`;
}

export function stageText(p: StudioProject): string {
  // No-break spaces keep "stage 4 of 5" together on narrow phones.
  return p.completed ? 'Completed' : `${stageLabel(p.stage)} · stage\u00a0${stageIndex(p.stage) + 1}\u00a0of\u00a0${STAGES.length}`;
}

export function thumb(slug: string): string {
  const t = findTemplate(slug);
  return t ? templateImage(t, { sizes: '96px', cls: 'project-thumb' }) : `<span class="project-thumb project-thumb--empty" aria-hidden="true">${ICON.envelope}</span>`;
}

export function projectCard(p: StudioProject): string {
  const next = nextAction(p);
  const yours = !p.completed && p.waitingOn === 'you';
  return `<li><a class="project-card${yours ? ' is-yours' : ''}${p.completed ? ' is-complete' : ''}" href="/account/invitations/${esc(p.id)}">
    ${thumb(p.templateSlug)}
    <span class="project-card__body">
      <span class="project-card__name">${esc(p.name)}</span>
      <span class="project-card__meta">${esc(p.occasion)} · updated ${esc(formatDate(p.updated))}</span>
      <span class="project-card__stage">${stageTrack(p)}<span>${esc(stageText(p))}</span></span>
      <span class="project-card__next">${yours ? '<span class="dot" aria-hidden="true"></span>' : ''}${esc(next.text)}</span>
      ${next.action ? `<span class="project-card__action">${esc(next.action)} ${ICON.arrowRight}</span>` : ''}
    </span>
  </a></li>`;
}

export function invitationsList(projects: StudioProject[]): string {
  const active = projects.filter((p) => !p.completed).sort((a, b) => Number(b.waitingOn === 'you') - Number(a.waitingOn === 'you'));
  const done = projects.filter((p) => p.completed);
  return `${active.length ? `<h2 class="studio-label">In progress</h2><ul class="project-list">${active.map(projectCard).join('')}</ul>` : ''}
    ${done.length ? `<h2 class="studio-label">Completed</h2><ul class="project-list">${done.map(projectCard).join('')}</ul>` : ''}`;
}

export function invitationsEmpty(mode: 'unavailable' | 'signed-out' | 'signed-in' = 'unavailable'): string {
  const text = mode === 'signed-in'
    ? 'Invitations you order will appear here with their stage, your next step, the preview and the guest link once we connect them to your account. For now, we keep you updated by email and on the platform you choose.'
    : mode === 'signed-out'
    ? 'When you are signed in, invitations you order will appear here once we connect them to your account. For now, we keep you updated by email and on the platform you choose.'
    : 'Once customer accounts open, invitations you order will appear here with their stage, your next step, the preview and the guest link. Until then, we keep you updated by email and on the platform you choose.';
  return `<div class="empty studio-empty">
    <div class="empty__art" aria-hidden="true">${ICON.envelope}</div>
    <h2>No invitations here yet</h2>
    <p>${text}</p>
    <div class="empty__actions"><a class="btn btn--primary" href="/templates">Browse templates</a><a class="btn btn--ghost" href="/custom">Request a design</a></div>
  </div>`;
}

export function summaryLine(projects: StudioProject[]): string {
  const yours = projects.filter((p) => !p.completed && p.waitingOn === 'you').length;
  const active = projects.filter((p) => !p.completed).length;
  const done = projects.length - active;
  const parts = [yours ? `${yours} need${yours === 1 ? 's' : ''} you` : '', active - yours ? `${active - yours} with us` : '', done ? `${done} completed` : ''].filter(Boolean);
  return parts.join(' · ') || 'No invitations yet';
}

/** Ordered stage list for the project page. */
export function stageList(p: StudioProject): string {
  const at = p.completed ? STAGES.length : stageIndex(p.stage);
  return `<ol class="stage-list">${STAGES.map((s, i) => {
    const state = i < at ? 'done' : i === at ? 'current' : 'upcoming';
    const word = state === 'done' ? 'Done' : state === 'current' ? 'Current stage' : 'Coming next';
    const steps = s.id === 'creation' && p.checklist && state !== 'upcoming' ? `<p class="stage-list__steps">Production: ${p.checklist.done} of ${p.checklist.total} steps completed</p>` : '';
    return `<li class="is-${state}"${state === 'current' ? ' aria-current="step"' : ''}><span class="stage-list__mark" aria-hidden="true">${state === 'done' ? ICON.check : ''}</span><div><h3>${esc(s.label)} <span class="visually-hidden">(${word})</span></h3><p>${esc(s.text)}</p>${steps}</div></li>`;
  }).join('')}</ol>`;
}

export function projectFacts(p: StudioProject): string {
  const quoted = stageIndex(p.stage) >= stageIndex('quote');
  const rows: string[] = [];
  if (quoted) rows.push(`<div><dt>Quote</dt><dd>The exact upfront payment and remaining balance are shown here from your accepted quote. Payments are arranged outside this website.</dd></div>`);
  rows.push(`<div><dt>Changes</dt><dd>${esc(revisionSummary(p.revision))}. Further rounds are quoted before we start them.</dd></div>`);
  if (p.hosting) {
    const range = `${formatDate(p.hosting.start)} to ${formatDate(p.hosting.end)}`;
    rows.push(`<div><dt>Hosting</dt><dd>${p.completed ? `Hosting ended. It ran ${esc(range)}.` : `One week: ${esc(range)}, as agreed in your quote.`}</dd></div>`);
  }
  return `<dl class="project-facts">${rows.join('')}</dl>`;
}

export function linkActions(p: StudioProject): string {
  if (!p.hosting?.link || p.completed) return '';
  return `<section class="panel project-link" aria-labelledby="link-title">
    <h2 id="link-title" class="h4">Guest link</h2>
    <div class="project-link__row">
      <input class="project-link__url" type="text" readonly value="${esc(p.hosting.link)}" aria-label="Guest link">
      ${iconButton(ICON.copy, 'Copy guest link', 'data-copy-link')}
      ${iconButton(ICON.share, 'Share guest link', 'data-share-link')}
    </div>
    <a class="text-link" href="${esc(p.hosting.link)}" data-external data-demo-link target="_blank" rel="noopener">Open invitation ${ICON.external}</a>
  </section>`;
}

export { avatar };
