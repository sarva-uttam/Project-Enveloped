// The parts of the studio that belong to a genuine signed-in account (views/account.ts decides when to show them):
// the status notice (loading, signed out, session ended, error), the profile header data, the persistent settings
// form and the profile editor with real picture uploads. The review demonstration (account/source.ts) never runs
// while someone is genuinely signed in, and these screens never show sample data.
import { esc } from '../lib/dom';
import type { View } from '../lib/router';
import { router } from '../state';
import { ICON } from '../ui/icons';
import { notify } from '../ui/notice';
import { confirmDialog } from '../ui/confirm';
import { AccountError, type AccountProfile } from '../account/backend';
import { LANGUAGES, PLATFORMS, displayNameError, usernameError, type PhotoKind, type PhotoSource, type StudioProfile } from '../account/model';
import { openPhotoSheet } from '../account/photo-editor';
import { accountBackend, accountState, retryAccount, setProfile, signOutAccount, syncSaved } from '../account/session';
import { avatar, iconButton, iconLink, studioIntro } from '../account/studio';

const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;
export const signedIn = (): boolean => accountState().status === 'signed-in';

/** The signed-in person as the studio header shows them. */
export function liveProfile(): StudioProfile | null {
  const s = accountState();
  if (s.status !== 'signed-in' || !s.profile || !s.user) return null;
  return {
    // No name until the customer gives one: the header says "Your account" (never a name made from the email).
    displayName: s.profile.displayName,
    username: s.profile.username ?? undefined,
    avatarUrl: s.profile.avatarUrl ?? undefined,
    coverUrl: s.profile.coverUrl ?? undefined,
  };
}

const signInHref = (): string => `/account/sign-in?next=${encodeURIComponent(location.pathname)}`;

/** The studio heading whenever nobody is signed in: one message and at most one action per state. Designs saved on
 *  this device stay reachable under the Saved tab in every state. */
export function liveIntro(): string {
  const s = accountState();
  switch (s.status) {
    case 'off':
      return studioIntro('Your invitation studio', 'Signing in is not available yet. Designs you save stay on this device.');
    case 'signed-out':
      return studioIntro('Your invitation studio', 'Sign in to manage your invitations and saved designs.', `<a class="btn btn--primary" href="${signInHref()}">Sign in</a>`);
    case 'expired':
      return studioIntro('Your session has ended', 'Sign in again to see your account. Designs saved on this device are still here.', `<a class="btn btn--primary" href="${signInHref()}">Sign in again</a>`, 'role="alert"');
    case 'error':
      return studioIntro('We could not load your account', esc(s.error ?? 'Please try again.'), '<button type="button" class="btn btn--primary" data-account-retry>Try again</button>', 'role="alert"');
    default: // loading (or signed in while the profile arrives)
      return studioIntro('Your invitation studio', '<span class="studio-status__spinner" aria-hidden="true"></span>Loading your account…', '', 'role="status" aria-busy="true"');
  }
}

export function mountLiveNotice(root: HTMLElement): void {
  root.querySelector('[data-account-retry]')?.addEventListener('click', () => { void retryAccount(); });
}

/** Saved tab, signed in: shown only while syncing or when the last sync failed (with a retry). */
export function liveSyncNote(): string {
  const s = accountState();
  const inner = s.sync === 'error'
    ? `<span class="studio-sync is-error">Not synced yet. <button type="button" class="text-link" data-sync-retry>Try again</button></span>`
    : s.sync === 'syncing' ? '<span class="studio-sync">Syncing…</span>' : '';
  return `<p class="small muted studio-sync-note" data-sync-note role="status">${inner}</p>`;
}
export function mountLiveSaved(root: HTMLElement): () => void {
  const onClick = (e: Event) => { if ((e.target as Element).closest('[data-sync-retry]')) void syncSaved(); };
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
}

// ── Settings (persistent) ─────────────────────────────────────────────────────────────────────────────────────
const select = (name: string, label: string, options: readonly string[], value: string) =>
  `<label class="field"><span class="field__label">${label}</span><select name="${name}">${options.map((o) => `<option${o === value ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
const toggle = (name: string, label: string, on: boolean) =>
  `<label class="switch"><input type="checkbox" name="${name}"${on ? ' checked' : ''}><span class="switch__track" aria-hidden="true"></span><span>${label}</span></label>`;

/** Signed-in settings: profile and contact preferences, then notifications (one form), then security and account.
 *  The device-storage group is added by views/account.ts. */
export function liveSettings(device: string): string {
  const s = accountState();
  const p = s.profile!;
  return `<form class="settings-form" data-live-settings novalidate>
      <section class="settings-group" aria-labelledby="contact-title"><h2 id="contact-title" class="studio-label">Contact preferences</h2>
        <label class="field"><span class="field__label">Email for quotes and your guest link</span><input type="email" name="email" value="${esc(p.contactEmail ?? '')}" placeholder="${esc(s.user?.email ?? '')}" autocomplete="email" aria-describedby="email-hint email-error"><span class="field__hint" id="email-hint">Leave empty to use your sign-in email.</span><span class="field__error" id="email-error" hidden></span></label>
        ${select('platform', 'Preferred discussion platform', PLATFORMS, p.platform)}
        ${select('language', 'Language', LANGUAGES, p.language)}
      </section>
      <section class="settings-group" aria-labelledby="notify-title"><h2 id="notify-title" class="studio-label">Notifications</h2>
        ${toggle('progress', 'Progress on my invitations', p.notify.progress)}
        ${toggle('preview', 'When a preview is ready', p.notify.preview)}
        ${toggle('hosting', 'Before hosting ends', p.notify.hosting)}
        <p class="small muted">Emails start once invitation tracking is connected.</p>
      </section>
      <p class="studio-form-status" data-form-status role="status" aria-live="polite"></p>
      <button type="submit" class="btn btn--primary btn--block">Save settings</button>
    </form>
    ${device}
    <section class="settings-group" aria-labelledby="account-title"><h2 id="account-title" class="studio-label">Security and account</h2>
      <div class="settings-row"><div><h3>Signed in as</h3><p class="settings-row__value">${esc(s.user?.email ?? '')}</p></div><button type="button" class="btn btn--ghost btn--sm" data-sign-out>Sign out</button></div>
      <div class="settings-row" data-owner-row hidden><div><h3>Owner tools</h3><p>Customer projects and business settings.</p></div><a class="text-link" href="/account/owner">Open ${ICON.arrowRight}</a></div>
      <div class="settings-row"><div><h3>Your data or deleting your account</h3><p>Message us and we will help.</p></div><a class="text-link" href="/contact">Contact ${ICON.arrowRight}</a></div>
    </section>`;
}

export function mountLiveSettings(root: HTMLElement): () => void {
  let alive = true;
  const form = root.querySelector<HTMLFormElement>('[data-live-settings]');
  if (!form) return () => {};
  const status = form.querySelector<HTMLElement>('[data-form-status]')!;
  const email = form.elements.namedItem('email') as HTMLInputElement;
  const error = form.querySelector<HTMLElement>('#email-error')!;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = email.value.trim();
    const bad = !!v && !EMAIL.test(v);
    email.setAttribute('aria-invalid', String(bad)); error.hidden = !bad;
    error.textContent = bad ? 'Enter an email address such as name@example.com, or leave it empty.' : '';
    if (bad) { email.focus(); return; }
    const btn = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    btn.disabled = true; status.textContent = 'Saving…'; status.dataset.kind = 'info';
    const val = (n: string) => (form.elements.namedItem(n) as HTMLSelectElement).value;
    const on = (n: string) => (form.elements.namedItem(n) as HTMLInputElement).checked;
    try {
      const profile = await (await accountBackend()).saveProfile({
        contactEmail: v || null, platform: val('platform'), language: val('language'),
        notify: { progress: on('progress'), preview: on('preview'), hosting: on('hosting') },
      });
      if (!alive) return;
      status.textContent = 'Settings saved.';
      setProfile(profile);
      notify('Settings saved.');
    } catch (err) {
      if (!alive) return;
      status.textContent = err instanceof AccountError ? err.message : 'Your settings could not be saved. Please try again.';
      status.dataset.kind = 'error';
    } finally {
      if (alive) btn.disabled = false;
    }
  });
  root.querySelector('[data-sign-out]')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget as HTMLButtonElement;
    btn.disabled = true;
    try {
      await signOutAccount();
      notify('Signed out. Designs saved on this device are still here.');
      router().navigate('/account', { replace: true });
    } catch (err) {
      btn.disabled = false;
      notify(err instanceof AccountError ? err.message : 'Signing out failed. Please try again.');
    }
  });
  // Show the owner's settings link only to the owner account (the database checks again on every change).
  void accountBackend().then((b) => b.ownerStatus()).then((o) => {
    if (alive && o.owner) root.querySelector<HTMLElement>('[data-owner-row]')!.hidden = false;
  }).catch(() => { /* not shown */ });
  return () => { alive = false; };
}

// ── Profile editor (real uploads) ─ shared pieces with the demonstration editor in views/account.ts
/** What the photo editor's help disclosure says for a real account (full explanation: docs/project/ACCOUNT-SETUP.md). */
export const LIVE_PHOTO_HELP = 'Only the cropped picture is uploaded when you save, without camera or location details. The original photo stays on your device. Only you and Enveloped can see your pictures.';

/** Discreet policy and help links for focused screens, which hide the site footer. */
export const focusedFooter = (): string => `<p class="studio-fine"><a href="/privacy">Privacy</a><span aria-hidden="true"> · </span><a href="/contact">Help</a></p>`;

/**
 * Asks before leaving with unsaved changes (Close, links, Back/Forward and reloads). `extra` reports changes that are
 * not form fields, such as a new picture. Returns a function that removes the guard (after saving, or on unmount).
 */
export function guardUnsaved(form: HTMLFormElement, extra: () => boolean = () => false, message = 'Your profile changes have not been saved.'): () => void {
  const fields = () => Array.from(form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('input[name], textarea[name], select[name]'))
    .map((i) => (i instanceof HTMLInputElement && i.type === 'checkbox' ? String(i.checked) : i.value)).join('\u0000');
  const start = fields();
  const dirty = () => fields() !== start || extra();
  const onUnload = (e: BeforeUnloadEvent) => { if (dirty()) { e.preventDefault(); e.returnValue = ''; } };
  window.addEventListener('beforeunload', onUnload);
  router().setLeaveGuard(() => !dirty() || confirmDialog({ title: 'Discard changes?', message, confirm: 'Discard', cancel: 'Keep editing' }));
  return () => { window.removeEventListener('beforeunload', onUnload); router().setLeaveGuard(null); };
}

// ── Profile editor (real uploads) ─────────────────────────────────────────────────────────────────────────────
interface Draft { url: string; source?: PhotoSource; fresh?: boolean }

const photoLabel = (kind: PhotoKind, has: boolean) => kind === 'avatar' ? (has ? 'Change profile picture' : 'Add profile picture') : (has ? 'Change cover photo' : 'Add cover photo');

export function liveProfileView(): View {
  const s = accountState();
  const p: AccountProfile = s.profile!;
  const shown: StudioProfile = liveProfile()!;
  return {
    title: 'Edit profile',
    description: 'Edit your private profile.',
    focused: true,
    html: `<section class="section section--flush studio"><div class="container container--narrow">
      <form class="profile-form" data-profile-form novalidate>
        <div class="studio-topbar">${iconLink('/account', ICON.close, 'Close', 'studio-back')}<h1 class="studio-topbar__title">Edit profile</h1><button type="submit" class="btn btn--primary btn--sm">Save</button></div>
        <div class="profile-media">
          <div class="studio-cover${p.coverUrl ? ' has-image' : ''}" id="cover" data-cover-preview${p.coverUrl ? ` style="background-image:url('${esc(p.coverUrl)}')"` : ''}>
            ${iconButton(ICON.camera, photoLabel('cover', !!p.coverUrl), 'data-photo="cover"', 'studio-cover__edit')}
          </div>
          <div class="profile-media__avatar"><span data-avatar-preview>${avatar(shown)}</span>${iconButton(ICON.camera, photoLabel('avatar', !!p.avatarUrl), 'data-photo="avatar"', 'profile-media__edit')}</div>
        </div>
        <label class="field"><span class="field__label">Display name</span><input name="displayName" value="${esc(p.displayName)}" maxlength="40" autocomplete="name" aria-describedby="name-error"><span class="field__error" id="name-error" hidden></span></label>
        <label class="field"><span class="field__label">Username <span class="muted">(optional)</span></span><input name="username" value="${esc(p.username ?? '')}" autocapitalize="none" spellcheck="false" aria-describedby="username-error"><span class="field__error" id="username-error" hidden></span></label>
        <p class="studio-form-status" data-form-status role="status" aria-live="polite"></p>
        <button type="button" class="btn btn--ghost btn--sm" data-cancel-upload hidden>Cancel upload</button>
      </form>
      ${focusedFooter()}
    </div></section>`,
    mount(root) {
      const form = root.querySelector<HTMLFormElement>('[data-profile-form]')!;
      const status = form.querySelector<HTMLElement>('[data-form-status]')!;
      const cancelBtn = form.querySelector<HTMLButtonElement>('[data-cancel-upload]')!;
      const created = new Set<string>();
      const initial: Record<PhotoKind, string | null> = { avatar: p.avatarUrl, cover: p.coverUrl };
      const draft: Record<PhotoKind, Draft | null> = {
        avatar: p.avatarUrl ? { url: p.avatarUrl } : null,
        cover: p.coverUrl ? { url: p.coverUrl } : null,
      };
      let controller: AbortController | null = null;
      let alive = true;

      const say = (msg: string, kind: 'info' | 'error' = 'info') => { status.textContent = msg; status.dataset.kind = kind; };
      const paint = (kind: PhotoKind) => {
        const d = draft[kind];
        if (kind === 'cover') {
          const c = root.querySelector<HTMLElement>('[data-cover-preview]')!;
          c.style.backgroundImage = d ? `url('${d.url}')` : '';
          c.classList.toggle('has-image', !!d);
        } else {
          root.querySelector<HTMLElement>('[data-avatar-preview]')!.innerHTML = avatar({ ...shown, avatarUrl: d?.url });
        }
        const btn = root.querySelector<HTMLElement>(`[data-photo="${kind}"]`)!;
        btn.setAttribute('aria-label', photoLabel(kind, !!d));
        btn.dataset.tip = photoLabel(kind, !!d);
      };
      root.querySelectorAll<HTMLButtonElement>('[data-photo]').forEach((btn) => btn.addEventListener('click', () => {
        const kind = btn.dataset.photo as PhotoKind;
        openPhotoSheet({
          kind,
          // The original is not kept on the server, so a saved picture can be replaced but not re-cropped later.
          source: draft[kind]?.source ?? null,
          hasPhoto: !!draft[kind],
          help: LIVE_PHOTO_HELP,
          track: (u) => created.add(u),
          onSave: (r) => { draft[kind] = { url: r.url, source: r.source, fresh: true }; paint(kind); say(kind === 'avatar' ? 'New profile picture ready. Save to upload it.' : 'New cover ready. Save to upload it.'); },
          onRemove: () => { draft[kind] = null; paint(kind); say(kind === 'avatar' ? 'Profile picture will be removed when you save.' : 'Cover will be removed when you save.'); },
        });
      }));
      if (location.hash === '#cover') root.querySelector<HTMLElement>('[data-photo="cover"]')?.focus({ preventScroll: true });

      const check = (name: string, id: string, msg: string | null) => {
        const input = form.elements.namedItem(name) as HTMLInputElement;
        const el = root.querySelector<HTMLElement>(`#${id}`)!;
        input.setAttribute('aria-invalid', String(!!msg));
        el.hidden = !msg; el.textContent = msg ?? '';
        return { input, bad: !!msg };
      };
      cancelBtn.addEventListener('click', () => controller?.abort());
      const unguard = guardUnsaved(form, () => draft.avatar?.fresh || draft.cover?.fresh || (!draft.avatar && !!initial.avatar) || (!draft.cover && !!initial.cover));

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (controller) return;
        const name = (form.elements.namedItem('displayName') as HTMLInputElement).value;
        const user = (form.elements.namedItem('username') as HTMLInputElement).value;
        const a = check('displayName', 'name-error', displayNameError(name));
        const b = check('username', 'username-error', usernameError(user));
        if (a.bad || b.bad) { (a.bad ? a.input : b.input).focus(); return; }
        const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
        controller = new AbortController();
        const signal = controller.signal;
        submit.disabled = true; cancelBtn.hidden = false; form.setAttribute('aria-busy', 'true');
        try {
          const backend = await accountBackend();
          for (const kind of ['avatar', 'cover'] as const) {
            const d = draft[kind];
            if (d?.fresh) {
              say(kind === 'avatar' ? 'Uploading profile picture…' : 'Uploading cover…');
              const blob = await (await fetch(d.url)).blob();
              const url = await backend.uploadPhoto(kind, blob, signal);
              draft[kind] = { url, source: d.source };
              initial[kind] = url;
            } else if (!d && initial[kind]) {
              say(kind === 'avatar' ? 'Removing profile picture…' : 'Removing cover…');
              await backend.removePhoto(kind, signal);
              initial[kind] = null;
            }
          }
          say('Saving…');
          const profile = await backend.saveProfile({ displayName: name.trim(), username: user.trim() || null });
          if (!alive) return;
          unguard();
          setProfile(profile);
          notify('Profile saved.');
          router().navigate('/account', { replace: true });
        } catch (err) {
          if (!alive) return;
          const ae = err instanceof AccountError ? err : new AccountError('unknown', 'Your profile could not be saved. Please try again.');
          if (ae.code === 'username-taken') check('username', 'username-error', ae.message).input.focus();
          say(ae.code === 'cancelled' ? 'Upload cancelled. Nothing else was changed; you can save again.' : ae.message, ae.code === 'cancelled' ? 'info' : 'error');
        } finally {
          controller = null;
          if (alive) { submit.disabled = false; cancelBtn.hidden = true; form.removeAttribute('aria-busy'); }
        }
      });

      return () => {
        alive = false;
        unguard();
        controller?.abort();
        // Release the on-device previews and originals: nothing of the original photo is kept after editing.
        created.forEach((u) => URL.revokeObjectURL(u));
      };
    },
  };
}
