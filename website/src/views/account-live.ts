// The parts of the studio that belong to a genuine signed-in account (views/account.ts decides when to show them):
// the status notice (loading, signed out, session ended, error), the profile header data, the persistent settings
// form and the profile editor with real picture uploads. The review demonstration (account/source.ts) never runs
// while someone is genuinely signed in, and these screens never show sample data.
import { esc } from '../lib/dom';
import type { View } from '../lib/router';
import { router } from '../state';
import { ICON } from '../ui/icons';
import { notify } from '../ui/notice';
import { AccountError, type AccountProfile } from '../account/backend';
import { LANGUAGES, PLATFORMS, displayNameError, usernameError, type PhotoKind, type PhotoSource, type StudioProfile } from '../account/model';
import { openPhotoSheet } from '../account/photo-editor';
import { accountBackend, accountState, retryAccount, setProfile, signOutAccount, syncSaved } from '../account/session';
import { avatar, iconButton, iconLink } from '../account/studio';

const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;
export const signedIn = (): boolean => accountState().status === 'signed-in';

/** The signed-in person as the studio header shows them. */
export function liveProfile(): StudioProfile | null {
  const s = accountState();
  if (s.status !== 'signed-in' || !s.profile || !s.user) return null;
  return {
    displayName: s.profile.displayName || s.user.email.split('@')[0],
    username: s.profile.username ?? undefined,
    avatarUrl: s.profile.avatarUrl ?? undefined,
    coverUrl: s.profile.coverUrl ?? undefined,
  };
}

export function liveSummary(): string {
  const s = accountState();
  switch (s.status) {
    case 'off': return 'Signing in is not available yet';
    case 'loading': return 'Loading your account…';
    case 'signed-in': return `Signed in as ${s.user?.email ?? ''}`;
    case 'error': return 'Your account could not be loaded';
    default: return 'Not signed in';
  }
}

const signInHref = (): string => `/account/sign-in?next=${encodeURIComponent(location.pathname)}`;

/** Shown under the header when not signed in. Saved designs on this device keep working in every case. */
export function liveNotice(): string {
  const s = accountState();
  switch (s.status) {
    case 'loading':
      return `<div class="studio-status" role="status" aria-busy="true"><span class="studio-status__spinner" aria-hidden="true"></span><p>Loading your account…</p></div>`;
    case 'signed-out':
      return `<div class="studio-status studio-status--action"><div><p class="studio-status__title">Sign in to keep your saved designs on every device</p><p>Designs saved on this device stay here, and are added to your account when you sign in.</p></div><a class="btn btn--primary btn--sm" href="${signInHref()}">Sign in</a></div>`;
    case 'expired':
      return `<div class="studio-status studio-status--action" role="alert"><div><p class="studio-status__title">Your session has ended</p><p>Sign in again to see your account. Designs saved on this device are still here.</p></div><a class="btn btn--primary btn--sm" href="${signInHref()}">Sign in again</a></div>`;
    case 'error':
      return `<div class="studio-status studio-status--action" role="alert"><div><p class="studio-status__title">We could not load your account</p><p>${esc(s.error ?? 'Please try again.')}</p></div><button type="button" class="btn btn--primary btn--sm" data-account-retry>Try again</button></div>`;
    default:
      return '';
  }
}

export function mountLiveNotice(root: HTMLElement): void {
  root.querySelector('[data-account-retry]')?.addEventListener('click', () => { void retryAccount(); });
}

/** Saved tab, signed in: where the list lives and whether the last sync worked. */
export function liveSavedNote(): string {
  const s = accountState();
  const sync = s.sync === 'error'
    ? ` <span class="studio-sync is-error">Not synced yet. <button type="button" class="text-link" data-sync-retry>Try again</button></span>`
    : s.sync === 'syncing' ? ' <span class="studio-sync">Syncing…</span>' : '';
  return `<p class="small muted studio-merge" data-sync-note>Saved to your account and on this device.${sync}</p>`;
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

export function liveSettings(): string {
  const s = accountState();
  const p = s.profile!;
  return `<form class="settings-form" data-live-settings novalidate>
      <section class="settings-group" aria-labelledby="contact-title"><h2 id="contact-title" class="studio-label">Contact</h2>
        <label class="field"><span class="field__label">Email for quotes and your guest link</span><input type="email" name="email" value="${esc(p.contactEmail ?? '')}" placeholder="${esc(s.user?.email ?? '')}" autocomplete="email" aria-describedby="email-hint email-error"><span class="field__hint" id="email-hint">Leave empty to use your sign-in email.</span><span class="field__error" id="email-error" hidden></span></label>
        ${select('platform', 'Preferred discussion platform', PLATFORMS, p.platform)}
        ${select('language', 'Language', LANGUAGES, p.language)}
      </section>
      <section class="settings-group" aria-labelledby="notify-title"><h2 id="notify-title" class="studio-label">Notifications</h2>
        <p class="small muted">Your choices are saved now; update emails start once project tracking is connected.</p>
        ${toggle('progress', 'Progress on my invitations', p.notify.progress)}
        ${toggle('preview', 'When a preview is ready', p.notify.preview)}
        ${toggle('hosting', 'Before hosting ends', p.notify.hosting)}
      </section>
      <p class="studio-form-status" data-form-status role="status" aria-live="polite"></p>
      <button type="submit" class="btn btn--primary btn--block">Save settings</button>
    </form>
    <section class="settings-group" aria-labelledby="account-title"><h2 id="account-title" class="studio-label">Account</h2>
      <div class="settings-row"><div><h3>Signed in</h3><p>${esc(s.user?.email ?? '')}</p></div><button type="button" class="btn btn--ghost btn--sm" data-sign-out>Sign out</button></div>
      <div class="settings-row" data-owner-row hidden><div><h3>Business settings</h3><p>Owner only: public email, WhatsApp and survey links.</p></div><a class="text-link" href="/account/owner">Open ${ICON.arrowRight}</a></div>
    </section>
    <section class="settings-group" aria-labelledby="privacy-title"><h2 id="privacy-title" class="studio-label">Privacy</h2>
      <p class="small muted">Your profile is private: only you and Enveloped can see it. There are no public profiles, followers or feeds.</p>
      <div class="settings-row"><div><h3>Your data or deleting your account</h3><p>Not available on the website yet. Message us and we will help.</p></div></div>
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
    html: `<section class="section section--flush studio"><div class="container container--narrow">
      <form class="profile-form" data-profile-form novalidate>
        <div class="studio-topbar">${iconLink('/account', ICON.close, 'Cancel editing', 'studio-back')}<h1 class="studio-topbar__title">Edit profile</h1><button type="submit" class="btn btn--primary btn--sm">Save</button></div>
        <div class="profile-media">
          <div class="studio-cover${p.coverUrl ? ' has-image' : ''}" id="cover" data-cover-preview${p.coverUrl ? ` style="background-image:url('${esc(p.coverUrl)}')"` : ''}>
            ${iconButton(ICON.camera, photoLabel('cover', !!p.coverUrl), 'data-photo="cover"', 'studio-cover__edit')}
          </div>
          <div class="profile-media__avatar"><span data-avatar-preview>${avatar(shown)}</span>${iconButton(ICON.camera, photoLabel('avatar', !!p.avatarUrl), 'data-photo="avatar"', 'profile-media__edit')}</div>
        </div>
        <p class="small muted profile-media__note">Optional. Only the cropped picture is uploaded, without camera or location details; the original photo stays on your device. Only you and Enveloped can see it.</p>
        <label class="field"><span class="field__label">Display name</span><input name="displayName" value="${esc(p.displayName)}" maxlength="40" autocomplete="name" aria-describedby="name-error"><span class="field__error" id="name-error" hidden></span></label>
        <label class="field"><span class="field__label">Username <span class="muted">(optional)</span></span><input name="username" value="${esc(p.username ?? '')}" autocapitalize="none" spellcheck="false" aria-describedby="username-hint username-error"><span class="field__hint" id="username-hint">Private: only you and Enveloped see it.</span><span class="field__error" id="username-error" hidden></span></label>
        <p class="studio-form-status" data-form-status role="status" aria-live="polite"></p>
        <button type="button" class="btn btn--ghost btn--sm" data-cancel-upload hidden>Cancel upload</button>
      </form>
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
          note: 'Only the cropped picture is uploaded when you save, without camera or location details. The original stays on your device.',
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
        controller?.abort();
        // Release the on-device previews and originals: nothing of the original photo is kept after editing.
        created.forEach((u) => URL.revokeObjectURL(u));
      };
    },
  };
}
