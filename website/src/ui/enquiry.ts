// The on-site enquiry panel: explains the Google Forms survey before it opens externally, and offers WhatsApp.
// Opening either destination never claims that anything was sent or received.
import { CONTACT } from '../config/contact';
import { surveyCarriesTemplate, surveyUrl, whatsappUrl, type EnquirySubject } from '../lib/handoff';
import { esc } from '../lib/dom';
import { flyEnvelope } from '../lib/motion';
import { ICON } from './icons';

const ASKED = [
  'The occasion, and the design you like or the idea you have',
  'Whether you want an invitation or a wish',
  'Your event date, time and place',
  'The names and wording you would like to include',
  'Any music preferences',
  'How and when we can contact you',
];

let dialog: HTMLDialogElement | null = null;

function ensureDialog(): HTMLDialogElement {
  if (dialog) return dialog;
  dialog = document.createElement('dialog');
  dialog.className = 'sheet enquiry';
  dialog.setAttribute('aria-labelledby', 'enquiry-title');
  document.body.append(dialog);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog?.close();
    const close = (e.target as Element).closest('[data-close-dialog]');
    if (close) dialog?.close();
  });
  return dialog;
}

export function openEnquiry(subject: EnquirySubject, from?: Element | null): void {
  const d = ensureDialog();
  const survey = surveyUrl(CONTACT, subject);
  const wa = whatsappUrl(CONTACT, subject);
  const name = subject.custom ? 'a custom request' : subject.templateName;
  const carries = surveyCarriesTemplate(CONTACT, subject);
  const about = subject.custom
    ? 'Custom request — a design that is not in the collection'
    : subject.templateName
      ? `${subject.templateName}${subject.occasionName ? ` · ${subject.occasionName}` : ''}`
      : 'General enquiry';

  d.innerHTML = `<div class="sheet__inner">
    <div class="sheet__head">
      <span class="enquiry__mark" data-envelope-target>${ICON.envelope}</span>
      <div>
        <h2 id="enquiry-title">Start an enquiry</h2>
        <p class="enquiry__about">${esc(about)}</p>
      </div>
      <button type="button" class="icon-btn" data-close-dialog aria-label="Close">${ICON.close}</button>
    </div>
    <div class="sheet__body">
      <p>Our survey is a short <strong>Google Form</strong> that opens in a new tab. It asks about things like:</p>
      <ul class="ticks">${ASKED.map((a) => `<li>${ICON.check}<span>${esc(a)}</span></li>`).join('')}</ul>
      <p class="muted">We ask so we can understand your celebration, check what is possible and prepare an accurate quote.</p>
      <div class="callout">
        <p><strong>This is the start of a conversation, not a purchase.</strong> Sending the form does not place an order or commit you to pay. We follow up with you personally to discuss your requirements and agree a quote first.</p>
      </div>
      ${survey && name ? `<p class="small muted">${carries ? `The form will already mention ${esc(subject.custom ? '“Custom request”' : `“${name}”`)}.` : `Please mention ${esc(subject.custom ? 'that this is a custom request' : `“${name}”`)} in the form.`}</p>` : ''}
    </div>
    <div class="sheet__actions">
      ${survey
        ? `<a class="btn btn--primary btn--block" href="${esc(survey)}" target="_blank" rel="noopener noreferrer" data-handoff="survey">${ICON.form}Open the survey${ICON.external}<span class="visually-hidden">(opens Google Forms in a new tab)</span></a>`
        : `<p class="unavailable" data-unavailable="survey">${ICON.info}<span><strong>The survey is not set up yet.</strong> ${wa ? 'Please message us on WhatsApp instead.' : 'Contact options are still being set up.'}</span></p>`}
      ${wa
        ? `<a class="btn btn--whatsapp btn--block" href="${esc(wa)}" target="_blank" rel="noopener noreferrer" data-handoff="whatsapp">${ICON.chat}Message us on WhatsApp<span class="visually-hidden">(opens WhatsApp)</span></a>`
        : `<p class="unavailable" data-unavailable="whatsapp">${ICON.info}<span><strong>WhatsApp contact is not set up yet.</strong></span></p>`}
      <p class="handoff-status small" role="status" aria-live="polite" data-handoff-status></p>
    </div>
  </div>`;

  d.querySelectorAll<HTMLAnchorElement>('[data-handoff]').forEach((a) => a.addEventListener('click', () => {
    const status = d.querySelector<HTMLElement>('[data-handoff-status]');
    if (!status) return;
    status.textContent = a.dataset.handoff === 'survey'
      ? 'The survey opened in a new tab. Google Forms shows its own confirmation when you submit it — nothing has been sent from this page.'
      : 'WhatsApp should now be open with a prepared message. It is only sent when you press Send in WhatsApp.';
  }));

  if (!d.open) d.showModal();
  if (from) flyEnvelope(from, d.querySelector('[data-envelope-target]'));
}

/** Enquiry buttons anywhere in a page: <button data-enquire data-template="slug"> or data-custom. */
export function bindEnquiryButtons(root: ParentNode, resolve: (el: HTMLElement) => EnquirySubject): void {
  root.querySelectorAll<HTMLElement>('[data-enquire]').forEach((btn) => {
    btn.addEventListener('click', () => openEnquiry(resolve(btn), btn));
  });
}

/** A WhatsApp link or an honest unavailable label. */
export function whatsappLink(subject: EnquirySubject, label = 'WhatsApp us', cls = 'btn btn--whatsapp'): string {
  const wa = whatsappUrl(CONTACT, subject);
  if (!wa) return `<span class="unavailable unavailable--inline" data-unavailable="whatsapp">${ICON.info}WhatsApp not set up yet</span>`;
  return `<a class="${cls}" href="${esc(wa)}" target="_blank" rel="noopener noreferrer" data-handoff-inline="whatsapp">${ICON.chat}${esc(label)}<span class="visually-hidden">(opens WhatsApp)</span></a>`;
}
