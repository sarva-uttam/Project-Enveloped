// Account: the personal invitation studio (My invitations, Saved designs, Settings, profile editing, one page per
// invitation). No sign-in provider or backend is configured (lib/account.ts, docs/project/ACCOUNT-BACKEND-
// REQUIREMENTS.md), so in production the studio shows the visitor's real device-saved designs and honest empty
// states, never imitation sign-in, uploads or project data. On the development server, /account?demo=1 shows a
// labelled review demonstration with sample data (account/source.ts).
import { TEMPLATES } from '../content/catalogue';
import { ACCOUNT } from '../lib/account';
import type { RouteContext, View } from '../lib/router';
import { revealIn } from '../lib/motion';
import { esc } from '../lib/dom';
import { templateCard } from '../ui/card';
import { ICON } from '../ui/icons';
import { notify } from '../ui/notice';
import { favourites, router } from '../state';
import { LANGUAGES, PLATFORMS, displayNameError, imageError, nextAction, usernameError, type StudioProject } from '../account/model';
import { activeDemo, demoAvailable, syncDemoFlag, updateDemoProfile } from '../account/source';
import { avatar, demoBanner, iconLink, invitationsEmpty, invitationsList, linkActions, profileHeader, projectFacts, stageList, stageText, stageTrack, summaryLine, tabs, thumb, type StudioTab } from '../account/studio';

const DEMO_NOTE = 'Review demonstration: nothing was saved or sent.';

function savedSummary(): string {
  const n = favourites.list().length;
  return n ? `${n} saved design${n > 1 ? 's' : ''} in this browser` : 'No saved designs in this browser yet';
}

/** Development only: a quiet way in to the review demonstration when it is off. */
function demoEntry(): string {
  return demoAvailable() && !activeDemo() ? `<p class="studio-dev-note">Development server: <a href="/account?demo=1">open the review demonstration</a> with sample data.</p>` : '';
}

function shell(tab: StudioTab, body: string): string {
  const demo = activeDemo();
  const summary = demo ? summaryLine(demo.projects) : 'Signing in is not available yet';
  return `${demo ? demoBanner() : ''}<section class="section section--flush studio"><div class="container container--narrow">
    ${profileHeader(demo?.profile ?? null, summary)}
    ${tabs(tab)}
    <div class="studio-panel">${body}</div>
    ${demoEntry()}
  </div></section>`;
}

function onDevice(): string {
  return `<div class="data-panel studio-device">
    <div><h2 class="h4">Saved on this device</h2><p>You can browse, save designs and enquire without an account. This website keeps only your list of saved designs, in this browser (<a href="/account/saved">${savedSummary().toLowerCase()}</a>). Details you send through Google Forms or WhatsApp are covered by our <a href="/privacy">privacy information</a>.</p></div>
  </div>`;
}

// ── My invitations ───────────────────────────────────────────────────────────────────────────────────────────────
export function accountView(ctx?: RouteContext): View {
  if (ctx) syncDemoFlag(ctx.query);
  const demo = activeDemo();
  return {
    title: 'My invitations',
    description: 'Your Enveloped studio: invitations, saved designs and settings.',
    html: shell('invitations', demo ? invitationsList(demo.projects) : `${invitationsEmpty()}${onDevice()}`),
    mount: (root) => { revealIn(root); },
  };
}

// ── Saved designs (real device saves, in the demonstration too) ─────────────────────────────────────────────────
function savedList(): string {
  const saved = TEMPLATES.filter((t) => favourites.has(t.slug));
  if (!saved.length) {
    return `<div class="empty studio-empty"><div class="empty__art empty__art--heart" aria-hidden="true">${ICON.heart}</div>
      <h2>Nothing saved yet</h2><p>Tap the heart on any design to keep it here while you decide.</p>
      <div class="empty__actions"><a class="btn btn--primary" href="/templates">Browse templates</a></div></div>`;
  }
  return `<div class="card-grid">${saved.map((t) => templateCard(t, true)).join('')}</div>`;
}

export function accountSavedView(): View {
  const note = favourites.enabled() ? 'Saved in this browser, on this device.' : 'Saving on this device is switched off, so designs are kept for this visit only.';
  return {
    title: 'Saved designs',
    description: 'Designs you have saved in this browser.',
    html: shell('saved', `<p class="saved-note studio-saved-note">${ICON.heart}<span>${note} <span data-saved-summary>${savedSummary()}</span>.</span></p>
      <div data-saved-body>${savedList()}</div>
      <p class="small muted studio-merge">When accounts open, designs saved on this device will be added to your account. Nothing you saved will be lost.</p>`),
    mount(root) {
      const host = root.querySelector<HTMLElement>('[data-saved-body]')!;
      const summary = root.querySelector<HTMLElement>('[data-saved-summary]');
      let t = 0;
      const off = favourites.subscribe(() => {
        if (summary) summary.textContent = savedSummary();
        clearTimeout(t);
        t = window.setTimeout(() => { host.innerHTML = savedList(); }, 350);
      });
      return () => { off(); clearTimeout(t); };
    },
  };
}

// ── Settings ─────────────────────────────────────────────────────────────────────────────────────────────────────
const PLANNED_SETTINGS = [
  ['Email', 'Where we send quotes, payment confirmations and your guest link.'],
  ['Preferred discussion platform', 'WhatsApp, Instagram, Telegram, VK, X, TikTok or email only.'],
  ['Language', 'The language we use with you: English, French or Mauritian Creole.'],
  ['Notifications', 'Updates about progress, previews and hosting dates.'],
  ['Privacy', 'See what we hold, download it, or delete your account.'],
] as const;

function deviceSettings(): string {
  return `<section class="settings-group" aria-labelledby="device-title">
    <h2 id="device-title" class="studio-label">On this device</h2>
    <div class="settings-row"><div><h3>Saving designs</h3><p>${favourites.enabled() ? 'On: saved designs stay in this browser.' : 'Off: designs are kept for this visit only.'}</p></div><a class="text-link" href="/cookies">Change ${ICON.arrowRight}</a></div>
    <div class="settings-row"><div><h3>Saved designs</h3><p data-saved-summary>${savedSummary()}</p></div><button type="button" class="btn btn--ghost btn--sm" data-clear-device>Clear saved designs</button></div>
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
      <section class="settings-group" aria-labelledby="contact-title"><h2 id="contact-title" class="studio-label">Contact</h2>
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
    <section class="settings-group" aria-labelledby="privacy-title"><h2 id="privacy-title" class="studio-label">Privacy</h2>
      <p class="small muted">Your profile is private. There are no public profiles, followers or feeds.</p>
      <div class="settings-row"><div><h3>Your data</h3><p>Get a copy of what we hold about you.</p></div><button type="button" class="btn btn--ghost btn--sm" data-demo-action>Download my data</button></div>
      <div class="settings-row"><div><h3>Delete account</h3><p>Removes your profile and account copy of saved designs. Delivered invitations keep their agreed hosting dates.</p></div><button type="button" class="btn btn--ghost btn--sm btn--danger" data-demo-action>Delete account</button></div>
    </section>`;
}

export function accountSettingsView(): View {
  const demo = activeDemo();
  const accountPart = demo ? demoSettings(demo.settings)
    : `<section class="settings-group" aria-labelledby="planned-title"><h2 id="planned-title" class="studio-label">With an account (not available yet)</h2>
      <ul class="settings-planned">${PLANNED_SETTINGS.map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join('')}</ul>
    </section>`;
  return {
    title: 'Settings',
    description: 'Device storage and account settings.',
    html: shell('settings', `${deviceSettings()}${accountPart}`),
    mount(root) {
      const summary = root.querySelector<HTMLElement>('[data-saved-summary]');
      const off = favourites.subscribe(() => { if (summary) summary.textContent = savedSummary(); });
      root.querySelector('[data-clear-device]')?.addEventListener('click', () => {
        if (!favourites.list().length) { notify('There are no saved designs on this device.'); return; }
        favourites.clear();
        notify('Saved designs cleared from this device.');
      });
      root.querySelectorAll('[data-demo-action]').forEach((b) => b.addEventListener('click', () => notify(DEMO_NOTE)));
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
      return off;
    },
  };
}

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

export function accountProjectView(ctx: RouteContext): View {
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
  return {
    title: 'Profile',
    description: 'Profiles arrive with customer accounts.',
    html: `<section class="section section--flush studio"><div class="container container--narrow">
      <div class="studio-topbar">${backControl('Close', ICON.close)}<p class="studio-topbar__title">Profile</p></div>
      <div class="empty studio-empty"><div class="empty__art" aria-hidden="true">${ICON.user}</div><h1 class="h2">Profiles arrive with sign-in</h1>
      <p>${esc(ACCOUNT.reason)}</p><div class="empty__actions"><a class="btn btn--primary" href="/account">Back to your studio</a></div></div>
    </div></section>`,
    mount: bindBack,
  };
}

const picker = (kind: 'cover' | 'avatar', label: string, icon: string, cls: string): string =>
  `<label class="icon-btn ${cls}" data-tip="${label}"><input class="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" data-pick="${kind}" aria-label="${label}">${icon}</label>`;

export function accountProfileView(): View {
  const demo = activeDemo();
  if (!demo) return profileUnavailable();
  const p = demo.profile;
  return {
    title: 'Edit profile',
    description: 'Edit your private profile.',
    html: `${demoBanner()}<section class="section section--flush studio"><div class="container container--narrow">
      <form class="profile-form" data-profile-form novalidate>
        <div class="studio-topbar">${backControl('Cancel editing', ICON.close)}<h1 class="studio-topbar__title">Edit profile</h1><button type="submit" class="btn btn--primary btn--sm">Save</button></div>
        <div class="profile-media">
          <div class="studio-cover${p.coverUrl ? ' has-image' : ''}" id="cover" data-cover-preview${p.coverUrl ? ` style="background-image:url('${esc(p.coverUrl)}')"` : ''}>
            ${picker('cover', 'Change cover', ICON.pencil, 'studio-cover__edit')}
          </div>
          <div class="profile-media__avatar"><span data-avatar-preview>${avatar(p)}</span>${picker('avatar', 'Change profile picture', ICON.pencil, 'profile-media__edit')}</div>
        </div>
        <p class="field__error" data-image-error role="alert" hidden></p>
        <p class="small muted profile-media__note">Optional. JPEG, PNG or WebP, up to 5 MB. In this demonstration a picture stays on this screen and is not uploaded.</p>
        <label class="field"><span class="field__label">Display name</span><input name="displayName" value="${esc(p.displayName)}" maxlength="60" autocomplete="name" aria-describedby="name-error"><span class="field__error" id="name-error" hidden></span></label>
        <label class="field"><span class="field__label">Username <span class="muted">(optional)</span></span><input name="username" value="${esc(p.username ?? '')}" autocapitalize="none" spellcheck="false" aria-describedby="username-hint username-error"><span class="field__hint" id="username-hint">Private: only you and Enveloped see it.</span><span class="field__error" id="username-error" hidden></span></label>
      </form>
    </div></section>`,
    mount(root) {
      bindBack(root);
      const form = root.querySelector<HTMLFormElement>('[data-profile-form]')!;
      const imageErr = root.querySelector<HTMLElement>('[data-image-error]')!;
      const picked: { avatar?: string; cover?: string } = {};
      const unsaved = new Set<string>();
      root.querySelectorAll<HTMLInputElement>('[data-pick]').forEach((input) => input.addEventListener('change', () => {
        const file = input.files?.[0];
        if (!file) return;
        const err = imageError(file);
        imageErr.hidden = !err;
        imageErr.textContent = err ?? '';
        if (err) { input.value = ''; return; }
        const url = URL.createObjectURL(file);
        unsaved.add(url);
        const kind = input.dataset.pick as 'avatar' | 'cover';
        picked[kind] = url;
        if (kind === 'cover') {
          const c = root.querySelector<HTMLElement>('[data-cover-preview]')!;
          c.style.backgroundImage = `url('${url}')`;
          c.classList.add('has-image');
        } else {
          root.querySelector<HTMLElement>('[data-avatar-preview]')!.innerHTML = avatar({ ...p, avatarUrl: url });
        }
      }));
      const check = (name: string, id: string, msg: string | null) => {
        const input = form.elements.namedItem(name) as HTMLInputElement;
        const el = root.querySelector<HTMLElement>(`#${id}`)!;
        input.setAttribute('aria-invalid', String(!!msg));
        el.hidden = !msg;
        el.textContent = msg ?? '';
        return { input, bad: !!msg };
      };
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = (form.elements.namedItem('displayName') as HTMLInputElement).value;
        const user = (form.elements.namedItem('username') as HTMLInputElement).value;
        const a = check('displayName', 'name-error', displayNameError(name));
        const b = check('username', 'username-error', usernameError(user));
        if (a.bad || b.bad) { (a.bad ? a.input : b.input).focus(); return; }
        updateDemoProfile({ ...p, displayName: name.trim(), username: user.trim() || undefined, avatarUrl: picked.avatar ?? p.avatarUrl, coverUrl: picked.cover ?? p.coverUrl });
        if (picked.avatar) unsaved.delete(picked.avatar);
        if (picked.cover) unsaved.delete(picked.cover);
        notify('Profile updated for this demonstration only. It resets when the page reloads.');
        router().navigate('/account', { replace: true });
      });
      return () => { unsaved.forEach((u) => URL.revokeObjectURL(u)); };
    },
  };
}
