// Markup for the personal invitation studio (rendered by views/account.ts). Mobile first: the profile strip stays
// compact so the invitations, their stages and next actions are the first useful thing on screen.
import { findTemplate } from '../content/catalogue';
import { esc } from '../lib/dom';
import { templateImage } from '../ui/card';
import { ICON } from '../ui/icons';
import { STAGES, formatDate, initials, projectSummary, revisionSummary, stageIndex, stageLabel, type StudioProfile, type StudioProject } from './model';

/** Neutral heading for an account that has no display name yet. */
export const NO_NAME = 'Your account';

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

/** Demonstration notice: compact and unmistakable, with an exit; the detail is in a disclosure. */
export function demoBanner(): string {
  return `<div class="demo-banner" role="note">
    <details class="demo-banner__more"><summary><strong>Demo · sample data</strong></summary>
      <p>A sample person, projects and statuses for review on the development server. Nothing is saved, uploaded or sent.</p></details>
    <a class="demo-banner__exit" href="/account?demo=0">Exit demo</a>
  </div>`;
}

function avatar(p: StudioProfile | null, size: 'lg' | 'sm' = 'lg'): string {
  if (p?.avatarUrl) return `<span class="studio-avatar studio-avatar--${size}"><img src="${esc(p.avatarUrl)}" alt=""></span>`;
  if (p?.displayName.trim()) return `<span class="studio-avatar studio-avatar--${size}" aria-hidden="true">${esc(initials(p.displayName))}</span>`;
  return `<span class="studio-avatar studio-avatar--${size} studio-avatar--empty" aria-hidden="true">${ICON.user}</span>`;
}

/** Profile strip for a signed-in person (or the demonstration): cover, picture, name, optional @username and one
 *  edit pencil. Pictures are changed inside the profile editor, so there is no second control for the same action. */
export function profileHeader(p: StudioProfile): string {
  const cover = p.coverUrl ? ` style="background-image:url('${esc(p.coverUrl)}')"` : '';
  return `<header class="studio-head" data-studio-head="profile">
    <div class="studio-cover${p.coverUrl ? ' has-image' : ''}"${cover}></div>
    <div class="studio-id">
      ${avatar(p)}
      <div class="studio-id__actions">${iconLink('/account/profile', ICON.pencil, 'Edit profile')}</div>
    </div>
    <div class="studio-id__text">
      <h1 class="studio-id__name">${esc(p.displayName.trim() || NO_NAME)}</h1>
      ${p.username ? `<p class="studio-id__meta">@${esc(p.username)}</p>` : ''}
    </div>
  </header>`;
}

/** Heading block when nobody is signed in (or the account is loading, ended or failed): one message, at most one
 *  action. No empty cover or placeholder picture. */
export function studioIntro(title: string, text: string, action = '', attrs = ''): string {
  return `<header class="studio-intro" data-studio-head="intro"${attrs ? ` ${attrs}` : ''}>
    <h1 class="studio-intro__title">${esc(title)}</h1>
    <p class="studio-intro__text">${text}</p>
    ${action}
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

/** Overview card: thumbnail, name, one status, one action. Only projects that need the customer are emphasised. */
export function projectCard(p: StudioProject): string {
  const sum = projectSummary(p);
  return `<li><a class="project-card${sum.needsYou ? ' is-yours' : ''}${p.completed ? ' is-complete' : ''}" href="/account/invitations/${esc(p.id)}">
    ${thumb(p.templateSlug)}
    <span class="project-card__body">
      <span class="project-card__name">${esc(p.name)}</span>
      <span class="project-card__status">${sum.needsYou ? '<span class="dot" aria-hidden="true"></span>' : ''}${esc(sum.status)}</span>
      <span class="project-card__action">${esc(sum.action)} ${ICON.arrowRight}</span>
    </span>
  </a></li>`;
}

export function invitationsList(projects: StudioProject[]): string {
  const active = projects.filter((p) => !p.completed).sort((a, b) => Number(projectSummary(b).needsYou) - Number(projectSummary(a).needsYou));
  const done = projects.filter((p) => p.completed);
  return `${active.length ? `<ul class="project-list">${active.map(projectCard).join('')}</ul>` : ''}
    ${done.length ? `<details class="project-done"><summary>Completed <span class="project-done__count">(${done.length})</span></summary><ul class="project-list">${done.map(projectCard).join('')}</ul></details>` : ''}`;
}

/** Signed in with no invitations: one line of guidance and one primary action. */
export function invitationsEmpty(): string {
  return `<div class="studio-empty-compact">
    <div class="studio-empty-compact__art" aria-hidden="true">${ICON.envelope}</div>
    <h2 class="h4">No invitations yet</h2>
    <p>Find a design for your next celebration.</p>
    <a class="btn btn--primary" href="/templates">Browse templates</a>
  </div>`;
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
