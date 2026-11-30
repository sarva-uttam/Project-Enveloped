// Owner area: the shared access gate (sign-in, owner account, two-step sign-in) and the business settings form (the
// public email, the WhatsApp Business number and the two Google Forms links). Customer projects are in
// ./owner-projects.ts. Deliberately small; not an admin dashboard.
//
// Access is decided by the database, not by this page: only an account listed in owner_accounts, signed in with
// two-step verification in this session, can change public_settings (supabase/migrations/). This page only guides
// the owner through those steps and shows clear refusals to everyone else. Every value here is public: visitors see
// it on the website. Passwords, keys and other credentials never belong here.
import { cleanEmail, cleanFormUrl, cleanWhatsappNumber } from '../config/contact';
import { ACCOUNT } from '../lib/account';
import { esc } from '../lib/dom';
import type { View } from '../lib/router';
import { ICON } from '../ui/icons';
import { notify } from '../ui/notice';
import { AccountError, type PublicSettings } from '../account/backend';
import { accountBackend, accountState, startAccount } from '../account/session';
import { iconLink } from '../account/studio';
import { applyPublicSettings } from '../config/public-settings';

export const ownerPage = (title: string, back: { href: string; label: string }, body: string) => `<section class="section section--flush studio"><div class="container container--narrow owner">
  <div class="studio-topbar">${iconLink(back.href, ICON.arrowLeft, back.label, 'studio-back')}<h1 class="studio-topbar__title">${esc(title)}</h1></div>
  <div data-owner-body aria-live="polite">${body}</div>
</div></section>`;
const checking = `<div class="studio-status" role="status" aria-busy="true"><span class="studio-status__spinner" aria-hidden="true"></span><p>Checking access…</p></div>`;

export const message = (title: string, text: string, action = '') =>
  `<div class="empty studio-empty"><div class="empty__art" aria-hidden="true">${ICON.info}</div><h2>${esc(title)}</h2><p>${esc(text)}</p>${action ? `<div class="empty__actions">${action}</div>` : ''}</div>`;

const field = (name: string, label: string, value: string | null, type: string, hint: string, extra = '') =>
  `<label class="field"><span class="field__label">${label}</span><input name="${name}" type="${type}" value="${esc(value ?? '')}" ${extra} aria-describedby="${name}-hint ${name}-error"><span class="field__hint" id="${name}-hint">${hint}</span><span class="field__error" id="${name}-error" hidden></span></label>`;

function settingsForm(s: PublicSettings): string {
  return `<form class="settings-form" data-owner-form novalidate>
    <p class="small muted">These values are public: visitors see them on the website. Never enter a password or key here.</p>
    ${field('publicEmail', 'Public business email', s.publicEmail, 'email', 'Leave empty until the business email exists. The website then says it is not published yet.', 'autocomplete="off"')}
    ${field('whatsappNumber', 'WhatsApp Business number', s.whatsappNumber ? `+${s.whatsappNumber}` : '', 'tel', 'With country code, for example +230 5803 7538.', 'inputmode="tel"')}
    ${field('quickSurveyUrl', 'Quick enquiry form link', s.quickSurveyUrl, 'url', 'The Google Forms respondent link (forms.gle/… or …/viewform), not the editing link.', 'inputmode="url"')}
    ${field('detailedSurveyUrl', 'Detailed brief form link', s.detailedSurveyUrl, 'url', 'The Google Forms respondent link (forms.gle/… or …/viewform), not the editing link.', 'inputmode="url"')}
    <p class="studio-form-status" data-form-status role="status" aria-live="polite"></p>
    <button type="submit" class="btn btn--primary btn--block">Save business settings</button>
  </form>`;
}

function twoStepEnrol(qr: string, secret: string): string {
  return `<section class="owner-step"><h2 class="h4">Set up two-step sign-in</h2>
    <p>Business settings need a second check. Scan this code with an authenticator app (for example Google Authenticator or Microsoft Authenticator), then enter the 6-digit code it shows.</p>
    <img class="owner-qr" src="${esc(qr)}" alt="QR code for your authenticator app" width="180" height="180">
    <p class="small muted">Can’t scan? Enter this key in the app instead: <code class="owner-secret">${esc(secret)}</code></p>
    ${codeForm('Confirm and continue')}</section>`;
}
function twoStepVerify(): string {
  return `<section class="owner-step"><h2 class="h4">Confirm it’s you</h2><p>Enter the current 6-digit code from your authenticator app.</p>${codeForm('Continue')}</section>`;
}
function codeForm(label: string): string {
  return `<form data-two-step novalidate>
    <label class="field"><span class="field__label">Authenticator code</span><input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-describedby="code-error"><span class="field__error" id="code-error" hidden></span></label>
    <button type="submit" class="btn btn--primary btn--block">${label}</button></form>`;
}

/**
 * Runs `ready` once the signed-in person is the owner with two-step sign-in in this session; otherwise guides them
 * (sign in, "Owner only", set up or confirm two-step sign-in) with clear refusals. The database checks again on every
 * owner read and write. Returns the cleanup for the view.
 */
export function ownerGate(root: HTMLElement, next: string, ready: (body: HTMLElement, alive: () => boolean) => Promise<void> | void): () => void {
  const body = root.querySelector<HTMLElement>('[data-owner-body]')!;
  if (!ACCOUNT.available) return () => {};
  let alive = true;
  let factorId: string | undefined;

  const fail = (e: unknown) => {
    if (!alive) return;
    body.innerHTML = message('Something went wrong', e instanceof AccountError ? e.message : 'Please try again.', '<button type="button" class="btn btn--primary" data-owner-retry>Try again</button>');
    body.querySelector('[data-owner-retry]')!.addEventListener('click', () => void step());
  };

  const step = async (): Promise<void> => {
    await startAccount();
    if (!alive) return;
    if (accountState().status !== 'signed-in') {
      body.innerHTML = message('Sign in first', 'This page is for the owner account.', `<a class="btn btn--primary" href="/account/sign-in?next=${encodeURIComponent(next)}">Sign in</a>`);
      return;
    }
    try {
      const b = await accountBackend();
      const status = await b.ownerStatus();
      if (!alive) return;
      if (!status.owner) { body.innerHTML = message('Owner only', 'This page is only for the Enveloped owner account.', '<a class="btn btn--primary" href="/account">Back to your studio</a>'); return; }
      if (status.twoStep === 'none') {
        const e = await b.enrolTwoStep();
        if (!alive) return;
        factorId = e.factorId;
        body.innerHTML = twoStepEnrol(e.qr, e.secret);
        bindCode();
        return;
      }
      if (status.twoStep === 'enrolled') { factorId = undefined; body.innerHTML = twoStepVerify(); bindCode(); return; }
      await ready(body, () => alive);
    } catch (e) { fail(e); }
  };

  const bindCode = () => {
    const form = body.querySelector<HTMLFormElement>('[data-two-step]')!;
    const input = form.elements.namedItem('code') as HTMLInputElement;
    const err = form.querySelector<HTMLElement>('#code-error')!;
    input.focus();
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = input.value.replace(/\s/g, '');
      const bad = !/^\d{6}$/.test(v);
      input.setAttribute('aria-invalid', String(bad)); err.hidden = !bad; err.textContent = bad ? 'Enter the 6 digits from the app.' : '';
      if (bad) { input.focus(); return; }
      const btn = form.querySelector<HTMLButtonElement>('button')!; btn.disabled = true;
      try {
        await (await accountBackend()).verifyTwoStep(v, factorId);
        if (alive) await step();
      } catch (x) {
        if (!alive) return;
        btn.disabled = false;
        input.setAttribute('aria-invalid', 'true'); err.hidden = false;
        err.textContent = x instanceof AccountError ? x.message : 'That code could not be checked.';
        input.select();
      }
    });
  };

  void step();
  return () => { alive = false; };
}

export const OWNER_BODY = (): string => (ACCOUNT.available ? checking : message('Not available', 'Signing in is not available yet.'));

/** Business settings (public values only). */
export function ownerSettingsView(): View {
  return {
    title: 'Business settings',
    description: 'Owner-only business settings.',
    html: ownerPage('Business settings', { href: '/account/owner', label: 'Back to owner tools' }, OWNER_BODY()),
    mount(root) {
      return ownerGate(root, '/account/owner/settings', async (body, alive) => {
        const s = await (await accountBackend()).loadPublicSettings();
        if (!alive()) return;
        body.innerHTML = settingsForm(s);
        bindForm(body, alive);
      });
    },
  };
}

function bindForm(body: HTMLElement, alive: () => boolean): void {
  const form = body.querySelector<HTMLFormElement>('[data-owner-form]')!;
  const status = form.querySelector<HTMLElement>('[data-form-status]')!;
  const read = (n: string) => (form.elements.namedItem(n) as HTMLInputElement).value.trim();
  const mark = (n: string, msg: string | null) => {
    const input = form.elements.namedItem(n) as HTMLInputElement;
    const el = form.querySelector<HTMLElement>(`#${n}-error`)!;
    input.setAttribute('aria-invalid', String(!!msg)); el.hidden = !msg; el.textContent = msg ?? '';
    return !!msg;
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = read('publicEmail'), wa = read('whatsappNumber'), quick = read('quickSurveyUrl'), detailed = read('detailedSurveyUrl');
    const next: PublicSettings = {
      publicEmail: email ? cleanEmail(email) : null,
      whatsappNumber: wa ? cleanWhatsappNumber(wa) : null,
      quickSurveyUrl: quick ? cleanFormUrl(quick) : null,
      detailedSurveyUrl: detailed ? cleanFormUrl(detailed) : null,
    };
    const bad = [
      mark('publicEmail', email && !next.publicEmail ? 'Enter an email address such as hello@example.com, or leave it empty.' : null),
      mark('whatsappNumber', wa && !next.whatsappNumber ? 'Enter the number with its country code, for example +230 5803 7538.' : null),
      mark('quickSurveyUrl', quick && !next.quickSurveyUrl ? 'Use the Google Forms respondent link (https://forms.gle/… or …/viewform).' : null),
      mark('detailedSurveyUrl', detailed && !next.detailedSurveyUrl ? 'Use the Google Forms respondent link (https://forms.gle/… or …/viewform).' : null),
    ];
    if (bad.some(Boolean)) { form.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus(); return; }
    const btn = form.querySelector<HTMLButtonElement>('button[type="submit"]')!; btn.disabled = true;
    status.textContent = 'Saving…'; status.dataset.kind = 'info';
    try {
      const saved = await (await accountBackend()).savePublicSettings(next);
      if (!alive()) return;
      applyPublicSettings(saved);
      status.textContent = 'Saved. Visitors now see these values.';
      notify('Business settings saved.');
    } catch (x) {
      if (!alive()) return;
      status.textContent = x instanceof AccountError ? x.message : 'The settings could not be saved.';
      status.dataset.kind = 'error';
    } finally { if (alive()) btn.disabled = false; }
  });
}
