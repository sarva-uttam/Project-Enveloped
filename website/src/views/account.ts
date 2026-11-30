// Account: the personal invitation studio (My invitations, Saved designs, Settings, profile editing, one page per
// invitation). Three cases:
//   * accounts not configured (today's production): the visitor's real device-saved designs and honest empty states;
//   * accounts configured (account/backend.ts): real sign-in, private profile, persistent settings, synced saved
//     designs and picture uploads (views/account-live.ts), with loading, signed-out, session-ended and error states;
//   * development server only: /account?demo=1 shows a labelled review demonstration with sample data
//     (account/source.ts). It never runs while someone is genuinely signed in.
// Customer projects, previews and payments are later milestones: nothing here imitates them for real accounts.
import { TEMPLATES } from '../content/catalogue';
import { ACCOUNT } from '../lib/account';
import type { Mounted, RouteContext, View } from '../lib/router';
import { esc } from '../lib/dom';
import { templateCard } from '../ui/card';
import { ICON } from '../ui/icons';
import { notify } from '../ui/notice';
import { favourites, router } from '../state';
import { LANGUAGES, PLATFORMS, displayNameError, nextAction, usernameError, type PhotoKind, type PhotoSource, type StudioProject } from '../account/model';
import { openPhotoSheet } from '../account/photo-editor';
import { activeDemo as sourceDemo, syncDemoFlag, updateDemoProfile } from '../account/source';
import { accountBackend, accountState } from '../account/session';
import { AccountError } from '../account/backend';
import { liveProjectsHtml, projectPageHtml } from '../account/projects-ui';
import { mountCustomerCommerce } from '../account/customer-commerce';
import { focusedFooter, guardUnsaved, liveIntro, liveProfile, liveProfileView, liveSettings, liveSyncNote, mountLiveNotice, mountLiveSaved, mountLiveSettings, signedIn } from './account-live';
import { avatar, demoBanner, iconButton, iconLink, invitationsList, linkActions, profileHeader, projectFacts, stageList, stageText, stageTrack, tabFromPath, tabs, thumb, type StudioTab } from '../account/studio';
import { syncFavouriteButtons } from '../ui/favourite-buttons';
import { clearSaved, plural, storageInfo } from '../account/saved-info';

const DEMO_NOTE = 'Demo: nothing was saved or sent.';

/** The sample data, only when nobody is genuinely signed in (or being signed in). */
function activeDemo(): ReturnType<typeof sourceDemo> {
  const st = accountState().status;
  return st === 'signed-in' || st === 'loading' ? null : sourceDemo();
}


interface Panel { title: string; description: string; html: string; mount?: (el: HTMLElement) => void | (() => void) }

/** The studio heading: the profile for a signed-in person or the demonstration, otherwise one status message. */
function head(): string {
  const demo = activeDemo();
  if (demo) return profileHeader(demo.profile);
  const live = liveProfile();
  return live ? profileHeader(live) : liveIntro();
}

function shell(tab: StudioTab, panel: Panel): string {
  return `${activeDemo() ? demoBanner() : ''}<section class="section section--flush studio"><div class="container container--narrow">
    ${head()}
    ${tabs(tab)}
    <div class="studio-panels" data-studio-panels>${panelHtml(tab, panel)}</div>
  </div></section>`;
}

const panelHtml = (tab: StudioTab, panel: Panel): string =>
  `<section class="studio-panel" role="tabpanel" id="panel-${tab}" aria-labelledby="tab-${tab}" data-panel="${tab}">${panel.html}</section>`;

// ── My invitations ───────────────────────────────────────────────────────────────────────────────────────────────
/** Not signed in: the sign-in invitation is in the heading, so this panel only points to what works without it. */
function deviceOnly(): string {
  const n = favourites.list().length;
  return `<p class="studio-quiet">${n ? `You have <a href="/account/saved">${plural(n)}</a> on this device.` : 'Designs you save with the heart appear under <a href="/account/saved">Saved</a>.'}</p>`;
}

function invitationsPanel(): Panel {
  const demo = activeDemo();
  const live = !demo && signedIn();
  return {
    title: 'My invitations',
    description: 'Your Enveloped studio: invitations, saved designs and settings.',
    html: demo ? invitationsList(demo.projects) : live ? '<div data-live-projects aria-busy="true"><p class="studio-quiet">Loading your invitations…</p></div>' : deviceOnly(),
    mount: live ? mountLiveProjects : undefined,
  };
}

/** Signed in: the customer's real projects (only theirs; the database enforces it). */
function mountLiveProjects(el: HTMLElement): () => void {
  let alive = true;
  const host = el.querySelector<HTMLElement>('[data-live-projects]')!;
  const load = async () => {
    host.setAttribute('aria-busy', 'true');
    try {
      const list = await (await accountBackend()).listProjects();
      if (!alive) return;
      host.innerHTML = liveProjectsHtml(list);
    } catch (e) {
      if (!alive) return;
      host.innerHTML = `<div class="studio-empty-compact" role="alert"><h2 class="h4">Your invitations could not be loaded</h2><p>${esc(e instanceof AccountError ? e.message : 'Please try again.')}</p><button type="button" class="btn btn--primary" data-projects-retry>Try again</button></div>`;
      host.querySelector('[data-projects-retry]')!.addEventListener('click', () => void load());
    } finally {
      if (alive) host.removeAttribute('aria-busy');
    }
  };
  void load();
  return () => { alive = false; };
}

// ── Saved designs (real device saves, in the demonstration too) ─────────────────────────────────────────────────
function savedList(): string {
  const saved = TEMPLATES.filter((t) => favourites.has(t.slug));
  if (!saved.length) {
    return `<div class="studio-empty-compact"><div class="studio-empty-compact__art studio-empty-compact__art--heart" aria-hidden="true">${ICON.heart}</div>
      <h3 class="h4">Nothing saved yet</h3><p>Tap the heart on any design to keep it here.</p>
      <a class="btn btn--primary" href="/templates">Browse templates</a></div>`;
  }
  return `<div class="card-grid">${saved.map((t) => templateCard(t, true, undefined, { compact: true })).join('')}</div>`;
}

function savedPanel(): Panel {
  const live = signedIn();
  return {
    title: 'Saved designs',
    description: 'Designs you have saved.',
    html: `<div class="studio-section-head"><h2 class="h4">Saved designs</h2>${storageInfo()}</div>
      ${live ? liveSyncNote() : ''}
      <div data-saved-body>${savedList()}</div>`,
    mount(el) {
      const host = el.querySelector<HTMLElement>('[data-saved-body]')!;
      let t = 0;
      const off = favourites.subscribe(() => {
        clearTimeout(t);
        t = window.setTimeout(() => { host.innerHTML = savedList(); syncFavouriteButtons(); }, 350);
      });
      const offLive = live ? mountLiveSaved(el) : () => {};
      return () => { off(); offLive(); clearTimeout(t); };
    },
  };
}

// ── Settings ─────────────────────────────────────────────────────────────────────────────────────────────────────
function deviceSettings(): string {
  const n = favourites.list().length;
  return `<section class="settings-group" aria-labelledby="device-title">
    <h2 id="device-title" class="studio-label">Device storage</h2>
    <label class="switch"><input type="checkbox" role="switch" name="device-saving" data-device-saving${favourites.enabled() ? ' checked' : ''} aria-describedby="device-saving-hint"><span class="switch__track" aria-hidden="true"></span><span>Keep saved designs on this device</span></label>
    <p class="small muted" id="device-saving-hint" data-device-saving-hint>${favourites.enabled() ? 'On: they stay in this browser between visits.' : 'Off: designs are kept for this visit only.'}</p>
    <div class="settings-row"><div><h3>Saved designs</h3><p data-saved-summary>${n ? plural(n) : 'None saved'}</p></div><button type="button" class="btn btn--ghost btn--sm" data-clear-device>Clear saved designs</button></div>
  </section>`;
}

function select(name: string, label: string, options: readonly string[], value: string): string {
  return `<label class="field"><span class="field__label">${label}</span><select name="${name}">${options.map((o) => `<option${o === value ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
}
function toggle(name: string, label: string, on: boolean): string {
  return `<label class="switch"><input type="checkbox" name="${name}"${on ? ' checked' : ''}><span class="switch__track" aria-hidden="true"></span><span>${label}</span></label>`;
}

function demoSettings(s: NonNullable<ReturnType<typeof activeDemo>>['settings']): string {
  return `<form class="settings-form" data-settings-form novalidate>
      <section class="settings-group" aria-labelledby="contact-title"><h2 id="contact-title" class="studio-label">Contact preferences</h2>
        <label class="field"><span class="field__label">Email</span><input type="email" name="email" value="${esc(s.email)}" autocomplete="email" aria-describedby="email-error"><span class="field__error" id="email-error" hidden></span></label>
        ${select('platform', 'Preferred discussion platform', PLATFORMS, s.platform)}
        ${select('language', 'Language', LANGUAGES, s.language)}
      </section>
      <section class="settings-group" aria-labelledby="notify-title"><h2 id="notify-title" class="studio-label">Notifications</h2>
        ${toggle('progress', 'Progress on my invitations', s.notifications.progress)}
        ${toggle('preview', 'When a preview is ready', s.notifications.preview)}
        ${toggle('hosting', 'Before hosting ends', s.notifications.hosting)}
      </section>
      <button type="submit" class="btn btn--primary btn--block">Save settings</button>
    </form>
    ${deviceSettings()}
    <section class="settings-group" aria-labelledby="account-title"><h2 id="account-title" class="studio-label">Security and account</h2>
      <div class="settings-row"><div><h3>Your data</h3><p>Get a copy of what we hold about you.</p></div><button type="button" class="btn btn--ghost btn--sm" data-demo-action>Download my data</button></div>
      <div class="settings-row"><div><h3>Delete account</h3><p>Delivered invitations keep their agreed hosting dates.</p></div><button type="button" class="btn btn--ghost btn--sm btn--danger" data-demo-action>Delete account</button></div>
    </section>`;
}

function settingsPanel(): Panel {
  const demo = activeDemo();
  const html = demo ? demoSettings(demo.settings) : signedIn() ? liveSettings(deviceSettings()) : deviceSettings();
  return {
    title: 'Settings',
    description: 'Contact preferences, notifications, device storage and account settings.',
    html,
    mount(root) {
      const summary = root.querySelector<HTMLElement>('[data-saved-summary]');
      const off = favourites.subscribe(() => { if (summary) { const n = favourites.list().length; summary.textContent = n ? plural(n) : 'None saved'; } });
      root.querySelector('[data-clear-device]')?.addEventListener('click', () => void clearSaved());
      const saving = root.querySelector<HTMLInputElement>('[data-device-saving]');
      const hint = root.querySelector<HTMLElement>('[data-device-saving-hint]');
      saving?.addEventListener('change', () => {
        favourites.setEnabled(saving.checked);
        if (hint) hint.textContent = saving.checked ? 'On: they stay in this browser between visits.' : 'Off: designs are kept for this visit only.';
        notify(saving.checked ? 'Saved designs will be kept on this device.' : 'Saving on this device is off. Designs are kept for this visit only.');
      });
      root.querySelectorAll('[data-demo-action]').forEach((b) => b.addEventListener('click', () => notify(DEMO_NOTE)));
      const offLive = signedIn() ? mountLiveSettings(root) : () => {};
      const form = root.querySelector<HTMLFormElement>('[data-settings-form]');
      form?.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = form.elements.namedItem('email') as HTMLInputElement;
        const error = form.querySelector<HTMLElement>('#email-error')!;
        const bad = !email.value.trim() || !email.checkValidity();
        email.setAttribute('aria-invalid', String(bad));
        error.hidden = !bad;
        error.textContent = bad ? 'Enter an email address such as name@example.com.' : '';
        if (bad) { email.focus(); return; }
        notify(DEMO_NOTE);
      });
      return () => { off(); offLive(); };
    },
  };
}

const PANELS: Record<StudioTab, () => Panel> = { invitations: invitationsPanel, saved: savedPanel, settings: settingsPanel };

/**
 * The studio's three tabs are one mounted view (router family): switching tabs swaps only the panel under the tabs.
 * The header, cover, avatar and profile stay in place, the underline slides, the scroll position is kept (the tabs
 * are brought back under the site header if they had scrolled away), and each panel keeps its state when revisited.
 * Every tab still has its own address, so Back, Forward and direct links work.
 */
function studioView(tab: StudioTab, ctx?: RouteContext): View {
  if (ctx) syncDemoFlag(ctx.query);
  const panel = PANELS[tab]();
  return {
    title: panel.title,
    description: panel.description,
    family: `studio:${activeDemo() ? 'demo' : 'live'}`,
    html: shell(tab, panel),
    mount: (root) => mountStudio(root, tab, panel),
  };
}

function mountStudio(root: HTMLElement, first: StudioTab, firstPanel: Panel): Mounted {
  const host = root.querySelector<HTMLElement>('[data-studio-panels]')!;
  const nav = root.querySelector<HTMLElement>('.studio-tabs')!;
  const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>('[data-tab]'));
  const ink = nav.querySelector<HTMLElement>('[data-tab-ink]')!;
  const panels = new Map<StudioTab, { el: HTMLElement; off: (() => void) | void }>();
  let current = first;
  const firstEl = host.querySelector<HTMLElement>(`[data-panel="${first}"]`)!;
  panels.set(first, { el: firstEl, off: firstPanel.mount?.(firstEl) });
  mountLiveNotice(root);

  const placeInk = () => {
    const on = links.find((a) => a.dataset.tab === current)!;
    ink.style.width = `${on.offsetWidth}px`;
    ink.style.transform = `translateX(${on.offsetLeft}px)`;
    nav.classList.add('is-placed');
  };
  const select = (tab: StudioTab) => links.forEach((a) => {
    const on = a.dataset.tab === tab;
    a.setAttribute('aria-selected', String(on));
    a.tabIndex = on ? 0 : -1;
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });

  // Arrow keys move focus along the tabs; Enter (a normal link activation) opens the focused one.
  nav.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    const i = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (i < 0) return;
    e.preventDefault();
    const j = e.key === 'Home' ? 0 : e.key === 'End' ? links.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + links.length) % links.length;
    links.forEach((a, k) => { a.tabIndex = k === j ? 0 : -1; });
    links[j].focus();
  });

  const show = (tab: StudioTab) => {
    if (tab === current) return;
    panels.get(current)!.el.hidden = true;
    let entry = panels.get(tab);
    if (!entry) {
      const p = PANELS[tab]();
      host.insertAdjacentHTML('beforeend', panelHtml(tab, p));
      const el = host.querySelector<HTMLElement>(`[data-panel="${tab}"]`)!;
      entry = { el, off: p.mount?.(el) };
      panels.set(tab, entry);
    }
    entry.el.hidden = false;
    entry.el.classList.remove('is-entering'); void entry.el.offsetWidth; entry.el.classList.add('is-entering');
    current = tab;
    select(tab);
    placeInk();
    // Keep the reader's place; only if the tabs have scrolled out of view, bring them back under the site header.
    const headerH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 64;
    const top = nav.getBoundingClientRect().top;
    if (top < headerH) window.scrollBy({ top: top - headerH - 8, behavior: 'instant' });
  };

  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(placeInk) : null;
  ro?.observe(nav);
  placeInk();
  document.fonts?.ready.then(placeInk).catch(() => { /* first placement stands */ });

  return {
    update: (ctx) => show(tabFromPath(ctx.path)),
    destroy: () => { ro?.disconnect(); panels.forEach((p) => { if (typeof p.off === 'function') p.off(); }); },
  };
}

export const accountView = (ctx?: RouteContext): View => studioView('invitations', ctx);
export const accountSavedView = (ctx?: RouteContext): View => studioView('saved', ctx);
export const accountSettingsView = (ctx?: RouteContext): View => studioView('settings', ctx);

// ── One invitation ───────────────────────────────────────────────────────────────────────────────────────────────
const backControl = (label = 'Back to my invitations', icon = ICON.arrowLeft): string => iconLink('/account', icon, label, 'studio-back');

function bindBack(root: HTMLElement): void {
  const back = root.querySelector<HTMLAnchorElement>('.studio-back');
  if (back && router().cameFrom()) back.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); history.back(); });
}

function missingProject(): View {
  return {
    title: 'Invitation not found',
    description: 'This invitation is not available.',
    html: `<section class="section section--flush studio"><div class="container container--narrow">
      <div class="studio-topbar">${backControl()}<p class="studio-topbar__title">My invitations</p></div>
      <div class="empty studio-empty" role="alert"><div class="empty__art" aria-hidden="true">${ICON.info}</div>
        <h1 class="h2">This invitation isn’t available</h1>
        <p>${activeDemo() ? 'The link may be mistyped.' : 'Invitations will appear in your studio once customer accounts open.'}</p>
        <div class="empty__actions"><a class="btn btn--primary" href="/account">Go to my invitations</a></div></div>
    </div></section>`,
    mount: bindBack,
  };
}

function reviewActions(p: StudioProject): string {
  if (p.completed || p.stage !== 'preview' || p.waitingOn !== 'you') return '';
  return `<section class="panel project-review" aria-labelledby="review-title">
    <h2 id="review-title" class="h4">Your preview</h2>
    <p>Check every name, date and detail. Approve it as it is, or send one collected list of changes. ${p.revision.includedUsed ? 'Your included revision round has been used, so further changes are quoted first.' : 'One revision round is included.'}</p>
    <div class="project-review__actions">
      <button type="button" class="btn btn--primary" data-demo-action>Approve this preview</button>
      <button type="button" class="btn btn--ghost" data-demo-action>Request changes</button>
    </div>
  </section>`;
}

/** A signed-in customer's own project: current update and stage changes. Anything else reads as not available. */
function liveProjectView(id: string): View {
  return {
    title: 'Invitation',
    description: 'Your invitation’s progress.',
    html: `<section class="section section--flush studio"><div class="container container--narrow">
      <div class="studio-topbar">${backControl()}<p class="studio-topbar__title">My invitations</p></div>
      <div data-live-project aria-busy="true"><p class="studio-quiet">Loading…</p></div>
    </div></section>`,
    mount(root) {
      bindBack(root);
      let alive = true;
      let stopCommerce = () => {};
      const host = root.querySelector<HTMLElement>('[data-live-project]')!;
      void (async () => {
        try {
          const r = await (await accountBackend()).loadProject(id);
          if (!alive) return;
          host.removeAttribute('aria-busy');
          if (!r) { host.innerHTML = `<div class="studio-empty-compact" role="alert"><h1 class="h4">This invitation isn’t available</h1><p>The link may be mistyped, or it belongs to another account.</p><a class="btn btn--primary" href="/account">Go to my invitations</a></div>`; return; }
          document.title = `${r.project.title} · Enveloped`;
          host.innerHTML = projectPageHtml(r.project, r.history);
          stopCommerce = mountCustomerCommerce(host.querySelector<HTMLElement>('[data-commerce]')!, await accountBackend(), r.project.id, r.project.archived);
        } catch (e) {
          if (!alive) return;
          host.removeAttribute('aria-busy');
          host.innerHTML = `<div class="studio-empty-compact" role="alert"><h1 class="h4">This invitation could not be loaded</h1><p>${esc(e instanceof AccountError ? e.message : 'Please try again.')}</p><a class="btn btn--primary" href="/account">Go to my invitations</a></div>`;
        }
      })();
      return () => { alive = false; stopCommerce(); };
    },
  };
}

export function accountProjectView(ctx: RouteContext): View {
  if (signedIn()) return liveProjectView(ctx.params.id);
  if (accountState().status === 'loading') {
    return { title: 'Invitation', description: 'Loading.', html: `<section class="section section--flush studio"><div class="container container--narrow"><div class="studio-topbar">${backControl()}<p class="studio-topbar__title">My invitations</p></div><p class="studio-quiet" role="status" aria-busy="true">Loading…</p></div></section>`, mount: bindBack };
  }
  const demo = activeDemo();
  const p = demo?.projects.find((x) => x.id === ctx.params.id);
  if (!p) return missingProject();
  const next = nextAction(p);
  const mainAction = next.action && p.stage !== 'preview' && p.stage !== 'ready' ? `<button type="button" class="btn btn--primary btn--sm" data-demo-action>${esc(next.action)}</button>` : '';
  return {
    title: p.name,
    description: `Progress for ${p.name}.`,
    html: `${demoBanner()}<section class="section section--flush studio"><div class="container container--narrow">
      <div class="studio-topbar">${backControl()}<p class="studio-topbar__title">My invitations</p></div>
      <header class="project-head">
        ${thumb(p.templateSlug)}
        <div>
          <h1 class="project-head__name">${esc(p.name)}</h1>
          <p class="project-head__meta">${esc(p.occasion)}</p>
          <p class="project-card__stage">${stageTrack(p)}<span>${esc(stageText(p))}</span></p>
        </div>
      </header>
      <section class="project-next${!p.completed && p.waitingOn === 'you' ? ' is-yours' : ''}" aria-labelledby="next-title">
        <h2 id="next-title" class="studio-label">${p.completed ? 'Status' : 'Next step'}</h2>
        <p>${esc(next.text)}</p>${mainAction}
      </section>
      ${reviewActions(p)}
      ${linkActions(p)}
      ${projectFacts(p)}
      <h2 class="studio-label">Stages</h2>
      ${stageList(p)}
    </div></section>`,
    mount(root) {
      bindBack(root);
      root.querySelectorAll('[data-demo-action]').forEach((b) => b.addEventListener('click', () => notify(DEMO_NOTE)));
      root.querySelector('[data-demo-link]')?.addEventListener('click', (e) => { e.preventDefault(); notify('Review demonstration: this sample link does not open a real invitation.'); });
      const url = p.hosting?.link ?? '';
      const copy = async () => {
        try { await navigator.clipboard.writeText(url); notify('Guest link copied.'); }
        catch { root.querySelector<HTMLInputElement>('.project-link__url')?.select(); notify('Copying is blocked here. The link is selected so you can copy it.'); }
      };
      root.querySelector('[data-copy-link]')?.addEventListener('click', copy);
      root.querySelector('[data-share-link]')?.addEventListener('click', async () => {
        if (typeof navigator.share !== 'function') { await copy(); return; }
        try { await navigator.share({ title: p.name, url }); } catch { /* the share sheet was closed */ }
      });
    },
  };
}

// ── Edit profile (demonstration only) ────────────────────────────────────────────────────────────────────────────
function profileUnavailable(): View {
  const st = accountState().status;
  const canSignIn = ACCOUNT.available && st !== 'loading';
  const heading = st === 'loading' ? 'Loading your profile…' : canSignIn ? (st === 'expired' ? 'Your session has ended' : 'Sign in to edit your profile') : 'Profiles arrive with sign-in';
  const text = st === 'loading' ? 'One moment.' : canSignIn ? 'Your profile is visible only to you and Enveloped.' : ACCOUNT.reason;
  const action = canSignIn ? `<a class="btn btn--primary" href="/account/sign-in?next=%2Faccount%2Fprofile">Sign in</a>` : `<a class="btn btn--primary" href="/account">Back to your studio</a>`;
  return {
    title: 'Profile',
    description: 'Your private profile.',
    family: `profile:${st}`,
    html: `<section class="section section--flush studio"><div class="container container--narrow">
      <div class="studio-topbar">${backControl('Close', ICON.close)}<p class="studio-topbar__title">Profile</p></div>
      <div class="empty studio-empty"${st === 'loading' ? ' aria-busy="true"' : ''}><div class="empty__art" aria-hidden="true">${ICON.user}</div><h1 class="h2">${esc(heading)}</h1>
      <p>${esc(text)}</p><div class="empty__actions">${action}</div></div>
    </div></section>`,
    mount: bindBack,
  };
}

interface Draft { url: string; source?: PhotoSource }

export function accountProfileView(): View {
  if (signedIn()) return liveProfileView();
  const demo = activeDemo();
  if (!demo) return profileUnavailable();
  const p = demo.profile;
  const photoLabel = (kind: PhotoKind, has: boolean) => kind === 'avatar' ? (has ? 'Change profile picture' : 'Add profile picture') : (has ? 'Change cover photo' : 'Add cover photo');
  return {
    title: 'Edit profile',
    description: 'Edit your private profile.',
    focused: true,
    html: `${demoBanner()}<section class="section section--flush studio"><div class="container container--narrow">
      <form class="profile-form" data-profile-form novalidate>
        <div class="studio-topbar">${backControl('Close', ICON.close)}<h1 class="studio-topbar__title">Edit profile</h1><button type="submit" class="btn btn--primary btn--sm">Save</button></div>
        <div class="profile-media">
          <div class="studio-cover${p.coverUrl ? ' has-image' : ''}" id="cover" data-cover-preview${p.coverUrl ? ` style="background-image:url('${esc(p.coverUrl)}')"` : ''}>
            ${iconButton(ICON.camera, photoLabel('cover', !!p.coverUrl), 'data-photo="cover"', 'studio-cover__edit')}
          </div>
          <div class="profile-media__avatar"><span data-avatar-preview>${avatar(p)}</span>${iconButton(ICON.camera, photoLabel('avatar', !!p.avatarUrl), 'data-photo="avatar"', 'profile-media__edit')}</div>
        </div>
        <label class="field"><span class="field__label">Display name</span><input name="displayName" value="${esc(p.displayName)}" maxlength="60" autocomplete="name" aria-describedby="name-error"><span class="field__error" id="name-error" hidden></span></label>
        <label class="field"><span class="field__label">Username <span class="muted">(optional)</span></span><input name="username" value="${esc(p.username ?? '')}" autocapitalize="none" spellcheck="false" aria-describedby="username-error"><span class="field__error" id="username-error" hidden></span></label>
      </form>
      ${focusedFooter()}
    </div></section>`,
    mount(root) {
      bindBack(root);
      const form = root.querySelector<HTMLFormElement>('[data-profile-form]')!;
      const created = new Set<string>();
      const draft: Record<PhotoKind, Draft | null> = {
        avatar: p.avatarUrl ? { url: p.avatarUrl, source: p.avatarSource } : null,
        cover: p.coverUrl ? { url: p.coverUrl, source: p.coverSource } : null,
      };
      const paint = (kind: PhotoKind) => {
        const d = draft[kind];
        if (kind === 'cover') {
          const c = root.querySelector<HTMLElement>('[data-cover-preview]')!;
          c.style.backgroundImage = d ? `url('${d.url}')` : '';
          c.classList.toggle('has-image', !!d);
        } else {
          root.querySelector<HTMLElement>('[data-avatar-preview]')!.innerHTML = avatar({ ...p, avatarUrl: d?.url });
        }
        const btn = root.querySelector<HTMLElement>(`[data-photo="${kind}"]`)!;
        btn.setAttribute('aria-label', photoLabel(kind, !!d));
        btn.dataset.tip = photoLabel(kind, !!d);
      };
      root.querySelectorAll<HTMLButtonElement>('[data-photo]').forEach((btn) => btn.addEventListener('click', () => {
        const kind = btn.dataset.photo as PhotoKind;
        openPhotoSheet({
          kind,
          // A picture without a kept original (set before this editor existed) can only be replaced, not re-cropped.
          source: draft[kind]?.source ?? null,
          track: (u) => created.add(u),
          onSave: (r) => { draft[kind] = { url: r.url, source: r.source }; paint(kind); notify(kind === 'avatar' ? 'Profile picture updated for this preview.' : 'Cover photo updated for this preview.'); },
          onRemove: () => { draft[kind] = null; paint(kind); notify(kind === 'avatar' ? 'Profile picture removed. The default is shown.' : 'Cover photo removed. The default is shown.'); },
        });
      }));
      if (location.hash === '#cover') root.querySelector<HTMLElement>('[data-photo="cover"]')?.focus({ preventScroll: true });
      const check = (name: string, id: string, msg: string | null) => {
        const input = form.elements.namedItem(name) as HTMLInputElement;
        const el = root.querySelector<HTMLElement>(`#${id}`)!;
        input.setAttribute('aria-invalid', String(!!msg));
        el.hidden = !msg;
        el.textContent = msg ?? '';
        return { input, bad: !!msg };
      };
      const startPhotos = { avatar: draft.avatar?.url, cover: draft.cover?.url };
      const unguard = guardUnsaved(form, () => draft.avatar?.url !== startPhotos.avatar || draft.cover?.url !== startPhotos.cover);
      let saved = false;
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = (form.elements.namedItem('displayName') as HTMLInputElement).value;
        const user = (form.elements.namedItem('username') as HTMLInputElement).value;
        const a = check('displayName', 'name-error', displayNameError(name));
        const b = check('username', 'username-error', usernameError(user));
        if (a.bad || b.bad) { (a.bad ? a.input : b.input).focus(); return; }
        updateDemoProfile({
          ...p, displayName: name.trim(), username: user.trim() || undefined,
          avatarUrl: draft.avatar?.url, avatarSource: draft.avatar?.source,
          coverUrl: draft.cover?.url, coverSource: draft.cover?.source,
        });
        saved = true;
        unguard();
        notify('Profile updated for this demonstration only. It resets when the page reloads.');
        router().navigate('/account', { replace: true });
      });
      return () => {
        unguard();
        // Release preview images that were not kept (all of them when editing was cancelled).
        const keep = new Set<string>();
        if (saved) for (const d of Object.values(draft)) { if (d) { keep.add(d.url); if (d.source) keep.add(d.source.url); } }
        created.forEach((u) => { if (!keep.has(u)) URL.revokeObjectURL(u); });
      };
    },
  };
}
