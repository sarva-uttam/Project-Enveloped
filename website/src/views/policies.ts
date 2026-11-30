// Policy pages describe the website's actual behaviour. They are drafts: the owner must supply business details and
// final terms, and they have not had legal review. They say so plainly.
import { POLICY_MISSING } from '../content/site';
import { ACCOUNT } from '../lib/account';
import { esc } from '../lib/dom';
import type { View } from '../lib/router';
import { ICON } from '../ui/icons';
import { notify } from '../ui/notice';
import { favourites } from '../state';
import serviceTerms from '../content/policies/service-terms.md?raw';
import refundPolicy from '../content/policies/refunds.md?raw';

function policyBody(source: string): string {
 const start = source.indexOf('## ');
 return source.slice(start).split(/\n\s*\n/).filter(part => !part.startsWith('**Internal publication requirement:**')).map(part => {
   const text = esc(part).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
   if (text.startsWith('## ')) return '<h2>' + text.slice(3) + '</h2>';
   return '<p>' + text.replace(/\n/g, ' ') + '</p>';
 }).join('');
}

function page(title: string, description: string, body: string, missing: string[] = POLICY_MISSING): View {
  return {
    title,
    description,
    html: `<section class="page-head"><div class="container container--narrow">
      <h1>${esc(title)}</h1>
    </div></section>
    <section class="section section--flush"><div class="container container--narrow prose">
      <div class="draft-note">${ICON.info}<div><p><strong>Draft for review.</strong> This page describes how the website currently works. It has not been legally reviewed, and some business details still need to be supplied:</p>
      <ul>${missing.map((m) => `<li>${esc(m)}</li>`).join('')}</ul></div></div>
      ${body}
    </div></section>`,
  };
}

/** Details the owner must still decide before the account parts of this notice can be published (OPEN-DECISIONS.md). */
const ACCOUNT_PRIVACY_MISSING = [
  'Account service provider and the region where account data is stored',
  'How long account profiles, pictures and saved designs are kept after inactivity or a deletion request',
  'Sign-in email sender address',
  'Legal review of the account sections',
];

const accountsNote = (): string => ACCOUNT.available
  ? ''
  : '<p><strong>Customer accounts are not switched on for this website yet.</strong> The account sections below describe how they will work. Until then, nothing in them is collected.</p>';

export const privacyView = (): View => page('Privacy', 'How the Enveloped website handles your information.', `
  <h2>What this website collects</h2>
  <p>This website has no analytics, advertising trackers or built-in contact forms. You can browse, save designs and enquire without an account. An account is optional.</p>
  ${accountsNote()}
  <h2>Saved designs on your device</h2>
  <p>If you save a design without signing in, the list of design names is kept in your browser's local storage on this device. It is not sent to us. You can delete it at any time from <a href="/account/settings">Account settings</a> or <a href="/cookies">Cookies and storage</a>.</p>
  <h2>If you create an account</h2>
  <p><strong>Signing in.</strong> You sign in with your email address. We email you a 6-digit code; there is no password. The account service records your email address and when you sign in. Your sign-in session is kept in this browser's local storage until you sign out.</p>
  <p><strong>Your profile is private.</strong> It can hold a display name, an optional username, a contact email, your preferred discussion platform, language and notification choices. Only you and Enveloped can see it. There are no public profiles, followers or feeds.</p>
  <p><strong>Saved designs.</strong> While you are signed in, your list of saved design names is stored with your account and kept in step with the list in this browser. Designs you saved before signing in are added to it. Clearing saved designs while signed in removes them from this device and your account.</p>
  <p><strong>Profile and cover pictures</strong> are optional. The photo is cropped and re-encoded on your device, and only the cropped picture is uploaded (512 × 512 for a profile picture, 1500 × 500 for a cover). The original photo never leaves your device. Before storing it, our server checks the picture and removes camera and location details. Pictures are kept in private storage and shown only to you through links that expire after one hour. When you replace or remove a picture, the previous file is deleted.</p>
  <h2>When you contact us</h2>
  <p>Our survey runs on Google Forms and discussions can use your preferred contact platform. These open only when you choose them, and those services process what you send under their own privacy policies. We use the details you send to reply to you, discuss your celebration and prepare a quote.</p>
  <h2>Your choices</h2>
  <p>You can change your profile and settings, remove your pictures, clear your saved designs and sign out at any time. To get a copy of what we hold about you, or to correct or delete it (including your account), <a href="/contact">contact us</a>; this is not self-service on the website yet. Some records may have to be kept where the law requires.</p>`,
  [...POLICY_MISSING, ...ACCOUNT_PRIVACY_MISSING]);

export const termsView = (): View => page('Service terms', 'Service terms for Enveloped invitations and greetings.', policyBody(serviceTerms), ['Provider identity and official contact', 'Order-specific payment details and quote validity', 'Final publication review']);

export const refundsView = (): View => page('Refunds and cancellations', 'Cancellation and refund policy for Enveloped orders.', policyBody(refundPolicy), ['Provider identity and official contact', 'Refund processing timeframe and work-valuation basis', 'Final publication review']);

export function cookiesView(): View {
  const v = page('Cookies and storage', 'What the Enveloped website stores on your device.', `
    <h2>Cookies</h2>
    <p>This website does not set cookies and does not use analytics, advertising or tracking tools.</p>
    <h2>Local storage</h2>
    <p>Your list of saved designs (and a saving preference) may be kept in local storage. Session storage remembers whether you have seen the homepage entrance, so it does not repeat on each visit, and whether you stopped the moving occasions. Session storage is cleared when you close the tab. The localhost-only preview also remembers its display mode. It stays on this device and is not sent to us. If you sign in to an account, local storage also keeps your sign-in session (removed when you sign out) and a note of which saved designs were last synced with your account.</p>
    <h2>Your preference</h2>
    <div class="pref" data-reveal>
      <label class="switch"><input type="checkbox" data-pref-fav><span class="switch__track" aria-hidden="true"></span><span>Save designs on this device</span></label>
      <button type="button" class="btn btn--ghost btn--sm" data-clear-device>Delete saved designs</button>
      <p class="small muted" role="status" aria-live="polite" data-pref-status></p>
    </div>
    <h2>External services</h2>
    <p>Google Forms and WhatsApp open only when you choose them. They may use their own cookies under their own policies.</p>`,
    ['Legal review of this notice']);
  v.mount = (root) => {
    const box = root.querySelector<HTMLInputElement>('[data-pref-fav]')!;
    const status = root.querySelector<HTMLElement>('[data-pref-status]')!;
    box.checked = favourites.enabled();
    box.addEventListener('change', () => {
      favourites.setEnabled(box.checked);
      status.textContent = box.checked ? 'Saved designs will be kept on this device.' : 'Saving is off. Your saved list was removed from this device; saved designs now last for this visit only.';
    });
    root.querySelector('[data-clear-device]')?.addEventListener('click', () => { favourites.clear(); notify('Saved designs deleted from this device.'); });
  };
  return v;
}

