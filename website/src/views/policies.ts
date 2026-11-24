// Policy pages describe the website's actual behaviour. They are drafts: the owner must supply business details and
// final terms, and they have not had legal review. They say so plainly.
import { POLICY_MISSING } from '../content/site';
import { esc } from '../lib/dom';
import type { View } from '../lib/router';
import { ICON } from '../ui/icons';
import { notify } from '../ui/notice';
import { favourites } from '../state';

function page(title: string, description: string, body: string, missing: string[] = POLICY_MISSING): View {
  return {
    title,
    description,
    html: `<section class="page-head"><div class="container container--narrow">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">${esc(title)}</span></nav>
      <h1>${esc(title)}</h1>
    </div></section>
    <section class="section section--flush"><div class="container container--narrow prose">
      <div class="draft-note">${ICON.info}<div><p><strong>Draft for review.</strong> This page describes how the website currently works. It has not been legally reviewed, and some business details still need to be supplied:</p>
      <ul>${missing.map((m) => `<li>${esc(m)}</li>`).join('')}</ul></div></div>
      ${body}
    </div></section>`,
  };
}

export const privacyView = (): View => page('Privacy', 'How the Enveloped website handles your information.', `
  <h2>What this website collects</h2>
  <p>This website has no accounts, contact forms, analytics or advertising trackers. It does not collect your name, email address or phone number.</p>
  <h2>Favourites on your device</h2>
  <p>If you save a favourite, the list of design names is kept in your browser's local storage on this device. It is not sent to us. You can delete it at any time from <a href="/account">Account</a> or <a href="/cookies">Cookies and storage</a>.</p>
  <h2>When you contact us</h2>
  <p>Our survey runs on Google Forms and our chat on WhatsApp. These open only when you choose them, and those services process what you send under their own privacy policies. We use the details you send to reply to you, discuss your celebration and prepare a quote.</p>
  <h2>Your choices</h2>
  <p>You can ask us what enquiry details we hold about you, or ask us to delete them, by <a href="/contact">contacting us</a>.</p>`);

export const termsView = (): View => page('Terms', 'Terms for using the Enveloped website.', `
  <h2>About this website</h2>
  <p>This website shows the interactive invitation and wish designs we offer and lets you contact us. Nothing is sold or paid for on the website.</p>
  <h2>Designs and images</h2>
  <p>Designs shown as <strong>Available</strong> exist and can be personalised. Designs shown as <strong>Concept</strong> are ideas illustrated for discussion; they cannot be ordered yet and the finished design may differ. Preview images are still images, not the playable experience.</p>
  <h2>Orders</h2>
  <p>Every order is discussed with you personally. The scope, price, payment arrangements and delivery are agreed with you before any work begins. Final customer terms are being prepared.</p>`,
  ['Registered business name and address', 'Final customer terms for orders, payment and delivery']);

export const refundsView = (): View => page('Refunds and cancellations', 'Refund and cancellation information for Enveloped orders.', `
  <h2>No payments on this website</h2>
  <p>This website does not take payments. Any payment is arranged directly with you after we agree the scope and quote of your invitation.</p>
  <h2>Cancellations and refunds</h2>
  <p>Standard cancellation and refund terms have not been published yet. Until they are, the terms that apply to your order will be confirmed with you in writing before you pay anything.</p>`,
  ['Standard deposit, cancellation and refund terms']);

export function cookiesView(): View {
  const v = page('Cookies and storage', 'What the Enveloped website stores on your device.', `
    <h2>Cookies</h2>
    <p>This website does not set cookies and does not use analytics, advertising or tracking tools.</p>
    <h2>Local storage</h2>
    <p>One item may be stored in your browser: your list of favourite designs (and, if you switch saving off, a note of that choice). It stays on this device and is not sent to us.</p>
    <h2>Your preference</h2>
    <div class="pref" data-reveal>
      <label class="switch"><input type="checkbox" data-pref-fav><span class="switch__track" aria-hidden="true"></span><span>Save favourites on this device</span></label>
      <button type="button" class="btn btn--ghost btn--sm" data-clear-device>Delete saved favourites</button>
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
      status.textContent = box.checked ? 'Favourites will be saved on this device.' : 'Saving is off. Your saved list was removed from this device; favourites now last for this visit only.';
    });
    root.querySelector('[data-clear-device]')?.addEventListener('click', () => { favourites.clear(); notify('Favourites deleted from this device.'); });
  };
  return v;
}
