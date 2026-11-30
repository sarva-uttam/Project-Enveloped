// Sign in with an emailed 6-digit code. The code is typed into this same tab, so it also works when the email is
// read on another device or in an app's built-in browser (common when customers arrive from WhatsApp). There is no
// password, so recovery is simply asking for a new code; access depends on the customer's email account.
// Without configured accounts (today's production) this page explains that signing in is not available yet.
import { ACCOUNT } from '../lib/account';
import { esc } from '../lib/dom';
import type { RouteContext, View } from '../lib/router';
import { router } from '../state';
import { ICON } from '../ui/icons';
import { notify } from '../ui/notice';
import { AccountError } from '../account/backend';
import { accountBackend, accountState, signInWithCode, startAccount } from '../account/session';
import { iconLink } from '../account/studio';

const RESEND_SECONDS = 60;
const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;

/** Only same-site account paths may be returned to after signing in. */
export function safeNext(raw: string | null): string {
  return raw && /^\/account(\/[a-z0-9-]+)*$/.test(raw) && !raw.startsWith('/account/sign-in') ? raw : '/account';
}

function unavailable(): View {
  return {
    title: 'Sign in',
    description: 'Signing in is not available yet.',
    html: `<section class="section section--flush studio"><div class="container container--narrow">
      <div class="studio-topbar">${iconLink('/account', ICON.arrowLeft, 'Back to your studio', 'studio-back')}<p class="studio-topbar__title">Sign in</p></div>
      <div class="empty studio-empty"><div class="empty__art" aria-hidden="true">${ICON.user}</div><h1 class="h2">Signing in is not available yet</h1>
      <p>${esc(ACCOUNT.reason)}</p><div class="empty__actions"><a class="btn btn--primary" href="/templates">Browse templates</a></div></div>
    </div></section>`,
  };
}

export function signInView(ctx: RouteContext): View {
  if (!ACCOUNT.available) return unavailable();
  const next = safeNext(ctx.query.get('next'));
  return {
    title: 'Sign in',
    description: 'Sign in to your Enveloped studio with a code sent to your email.',
    html: `<section class="section section--flush studio"><div class="container container--narrow sign-in">
      <div class="studio-topbar">${iconLink('/account', ICON.arrowLeft, 'Back to your studio', 'studio-back')}<p class="studio-topbar__title">Sign in</p></div>
      <h1 class="h2 sign-in__title">Sign in to your studio</h1>
      <p data-sign-in-status role="status" aria-live="polite" class="sign-in__status"></p>
      <form class="sign-in__form" data-step="email" novalidate>
        <p class="sign-in__lead">We will email you a 6-digit code. There is no password to remember.</p>
        <label class="field"><span class="field__label">Email</span>
          <input type="email" name="email" autocomplete="email" inputmode="email" required aria-describedby="email-error"><span class="field__error" id="email-error" hidden></span></label>
        <button type="submit" class="btn btn--primary btn--block">Email me a code</button>
        <p class="small muted">New here? The same code creates your private account. You can still browse and save designs without one.</p>
      </form>
      <form class="sign-in__form" data-step="code" novalidate hidden>
        <p class="sign-in__lead">Enter the code we sent to <strong data-sent-to></strong>. It works for 10 minutes.</p>
        <label class="field"><span class="field__label">6-digit code</span>
          <input name="code" autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required aria-describedby="code-error"><span class="field__error" id="code-error" hidden></span></label>
        <button type="submit" class="btn btn--primary btn--block">Sign in</button>
        <div class="sign-in__alt">
          <button type="button" class="btn btn--ghost btn--sm" data-resend>Send a new code</button>
          <button type="button" class="btn btn--ghost btn--sm" data-change-email>Use a different email</button>
        </div>
        <p class="small muted">Can’t find it? Check your spam folder. Lost access to this email? Sign in with a new address, then message us if you need your saved designs moved.</p>
      </form>
    </div></section>`,
    mount(root) {
      const status = root.querySelector<HTMLElement>('[data-sign-in-status]')!;
      const emailForm = root.querySelector<HTMLFormElement>('[data-step="email"]')!;
      const codeForm = root.querySelector<HTMLFormElement>('[data-step="code"]')!;
      const emailInput = emailForm.elements.namedItem('email') as HTMLInputElement;
      const codeInput = codeForm.elements.namedItem('code') as HTMLInputElement;
      const resend = codeForm.querySelector<HTMLButtonElement>('[data-resend]')!;
      let email = '';
      let timer = 0;
      let alive = true;

      const fieldError = (input: HTMLInputElement, id: string, msg: string | null) => {
        const el = root.querySelector<HTMLElement>(`#${id}`)!;
        input.setAttribute('aria-invalid', String(!!msg));
        el.hidden = !msg; el.textContent = msg ?? '';
        if (msg) input.focus();
      };
      const busy = (form: HTMLFormElement, on: boolean, label: string) => {
        const btn = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
        btn.disabled = on; form.setAttribute('aria-busy', String(on)); btn.textContent = label;
      };
      const say = (msg: string, kind: 'info' | 'error' = 'info') => { status.textContent = msg; status.dataset.kind = kind; };
      const countdown = () => {
        let left = RESEND_SECONDS;
        clearInterval(timer);
        const tick = () => {
          if (!alive) return;
          resend.textContent = left > 0 ? `Send a new code (${left}s)` : 'Send a new code';
          resend.disabled = left > 0;
          if (left-- <= 0) clearInterval(timer);
        };
        tick();
        timer = window.setInterval(tick, 1000);
      };
      const send = async (): Promise<boolean> => {
        try {
          await (await accountBackend()).requestCode(email);
          return true;
        } catch (e) {
          say(e instanceof AccountError ? e.message : 'The code could not be sent. Please try again.', 'error');
          return false;
        }
      };

      // Already signed in: go straight on.
      void startAccount().then(() => {
        if (!alive) return;
        const s = accountState().status;
        if (s === 'signed-in') router().navigate(next, { replace: true });
        else if (s === 'expired') say('Your session has ended. Sign in again to continue.');
      });

      emailForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const v = emailInput.value.trim();
        if (!EMAIL.test(v)) { fieldError(emailInput, 'email-error', 'Enter an email address such as name@example.com.'); return; }
        fieldError(emailInput, 'email-error', null);
        email = v;
        busy(emailForm, true, 'Sending…'); say('');
        const ok = await send();
        if (!alive) return;
        busy(emailForm, false, 'Email me a code');
        if (!ok) return;
        root.querySelector<HTMLElement>('[data-sent-to]')!.textContent = email;
        emailForm.hidden = true; codeForm.hidden = false;
        say('Code sent. Check your email.');
        countdown();
        codeInput.focus();
      });

      codeForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const v = codeInput.value.replace(/\s/g, '');
        if (!/^\d{6}$/.test(v)) { fieldError(codeInput, 'code-error', 'Enter the 6 digits from the email.'); return; }
        fieldError(codeInput, 'code-error', null);
        busy(codeForm, true, 'Checking…'); say('');
        try {
          await signInWithCode(email, v);
          if (!alive) return;
          notify('Signed in.');
          router().navigate(next, { replace: true });
        } catch (err) {
          if (!alive) return;
          busy(codeForm, false, 'Sign in');
          const msg = err instanceof AccountError ? err.message : 'That code could not be checked. Please try again.';
          if (err instanceof AccountError && err.code === 'bad-code') fieldError(codeInput, 'code-error', msg);
          else say(msg, 'error');
        }
      });

      resend.addEventListener('click', async () => {
        resend.disabled = true; say('');
        if (await send()) { say('A new code is on its way. Use the newest one.'); countdown(); codeInput.value = ''; codeInput.focus(); }
        else resend.disabled = false;
      });
      codeForm.querySelector('[data-change-email]')!.addEventListener('click', () => {
        clearInterval(timer);
        codeForm.hidden = true; emailForm.hidden = false; say('');
        emailInput.focus(); emailInput.select();
      });
      return () => { alive = false; clearInterval(timer); };
    },
  };
}
