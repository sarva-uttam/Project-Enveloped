// The on-site enquiry panel. A small envelope lifts from the button that opened it, travels a short arc and lands
// in the panel's envelope, which then opens. The panel explains the Google Forms survey before it opens externally,
// and offers WhatsApp. External destinations open immediately when tapped (never delayed by decoration), and opening
// either one never claims that anything was sent or received.
import { CONTACT } from '../config/contact';
import { surveyCarriesTemplate, surveyUrl, whatsappUrl, type EnquirySubject } from '../lib/handoff';
import { esc } from '../lib/dom';
import { flyTo } from '../lib/motion';
import { closeDialog } from '../lib/dialog';
import { ICON } from './icons';
import { CUSTOM_BRIEF_EXAMPLE, CUSTOM_BRIEF_NOTE } from '../content/site';

// Matches the short enquiry form's questions (docs/briefs/enquiry-survey/SHORT-SURVEY-AND-READINESS.md).
const ASKED = [
  'Your name, email and preferred contact platform',
  'An invitation to an event, or a wish or personal message',
  'The occasion, and the design that interests you',
  'A rough idea of the message; final wording can come later',
  'Language, music and when you would like to start sharing it',
];

let dialog: HTMLDialogElement | null = null;

/** The action names the design, so the visitor always knows what the enquiry is about. */
export function enquiryTitle(subject: EnquirySubject): string {
  if (subject.custom) return 'Custom request';
  if (!subject.templateName) return 'Start an enquiry';
  if (!subject.concept) return `Enquire about ${subject.templateName}`;
  // Concepts now have their own titles, so the heading says plainly that this is a concept, not a ready template.
  return / concept$/.test(subject.templateName) ? `Ask about ${subject.templateName}` : `Ask about the ${subject.templateName} concept`;
}

function ensureDialog(): HTMLDialogElement {
  if (dialog) return dialog;
  dialog = document.createElement('dialog');
  dialog.className = 'sheet enquiry';
  dialog.setAttribute('aria-labelledby', 'enquiry-title');
  document.body.append(dialog);
  dialog.addEventListener('click', (e) => {
    if (dialog && (e.target === dialog || (e.target as Element).closest('[data-close-dialog]'))) closeDialog(dialog);
  });
  return dialog;
}

// One short sentence beside each option (owner, 30 Nov 2026).
const QUICK_NOTE = 'For a simple invitation, greeting or wish: a few short questions.';
const DETAILED_NOTE = 'For a personalised or custom project: tell us more about your idea.';
/** Says honestly which form carries the design name: only the detailed brief can be pre-filled (short forms.gle links
 *  cannot carry it), so when the quick enquiry is also offered the visitor is asked to mention it there. */
export function prefillNote(carries: boolean, quickOffered: boolean, filled: string, mention: string): string {
  if (!carries) return `Please mention ${esc(mention)} in the form.`;
  return quickOffered
    ? `The detailed brief will already mention ${esc(filled)}. In the quick enquiry, please mention it yourself.`
    : `The form will already mention ${esc(filled)}.`;
}
const choice = (action: string, note: string): string => `<div class="enquiry-choice">${action}<p class="enquiry-choice__note">${esc(note)}</p></div>`;

function unavailableSlot(kind: 'survey' | 'whatsapp', icon: string, title: string, note: string): string {
  return `<div class="slot slot--off" data-unavailable="${kind}"><span class="slot__icon">${icon}</span><span><strong>${title}</strong><span>${note}</span></span></div>`;
}

export function openEnquiry(subject: EnquirySubject, from?: Element | null): void {
  const d = ensureDialog();
  const survey = surveyUrl(CONTACT, subject);
  // Custom requests need a fuller brief, so they go to the detailed form only.
  const offerQuick = !subject.custom;
  const quick = offerQuick ? surveyUrl(CONTACT, { ...subject, surveyKind: 'quick' }) : null;
  const wa = whatsappUrl(CONTACT, subject);
  const name = subject.custom ? 'a custom request' : subject.templateName;
  const carries = surveyCarriesTemplate(CONTACT, subject);
  const about = subject.custom
    ? 'Custom request'
    : subject.templateName
      ? `${subject.templateName}${subject.occasionName ? ` · ${subject.occasionName}` : ''}`
      : 'General enquiry';

  // While the forms are not connected, the working WhatsApp action comes first.
  const waAction = wa ? `<a class="btn btn--whatsapp btn--block${survey ? '' : ' btn--lg'}" href="${esc(wa)}" target="_blank" rel="noopener noreferrer" data-handoff="whatsapp">${ICON.whatsapp}Chat on WhatsApp<span class="visually-hidden">(opens WhatsApp)</span></a>` : '';
  d.innerHTML = `<div class="sheet__inner">
    <div class="sheet__grip" aria-hidden="true"></div>
    <div class="sheet__head enquiry__head">
      <span class="enquiry__env" data-envelope-target aria-hidden="true"><span class="mini-env"><span class="mini-env__flap"></span></span></span>
      <div>
        <p class="enquiry__about">${esc(about)}</p>
        <h2 id="enquiry-title">${esc(enquiryTitle(subject))}</h2>
      </div>
      <button type="button" class="icon-btn" data-close-dialog aria-label="Close" data-tip="Close" data-tip-align="end">${ICON.close}</button>
    </div>
    <div class="sheet__body">
      <p class="small muted">The forms open in Google Forms. Sending an enquiry does not place an order or require payment. You can use your browser’s translation feature.</p>
      ${subject.custom ? `<div class="brief-example brief-example--compact"><p class="brief-example__label">Example of a useful brief</p><blockquote>${esc(CUSTOM_BRIEF_EXAMPLE)}</blockquote><p>${esc(CUSTOM_BRIEF_NOTE)}</p></div>` : ''}
      <details class="enquiry__asks">
        <summary>What it asks</summary>
        <ul class="ticks">${ASKED.map((a) => `<li>${ICON.check}<span>${esc(a)}</span></li>`).join('')}</ul>
      </details>
      <p class="enquiry__promise"><strong>A conversation, not a purchase.</strong> We reply personally through your preferred platform. Official quotations, payment confirmations and final links are sent by email. No order is placed by submitting a form.</p>
      ${survey && name ? `<p class="small muted" data-prefill-note>${prefillNote(carries, !!(offerQuick && quick), subject.custom ? '“Custom request”' : `“${name}”`, subject.custom ? 'that this is a custom request' : `“${name}”`)}</p>` : ''}
    </div>
    <div class="sheet__actions">
      ${!survey && wa ? waAction : ''}
      ${!offerQuick ? '' : quick
        ? choice(`<a class="btn btn--ghost btn--block" href="${esc(quick)}" target="_blank" rel="noopener noreferrer" data-handoff="survey" data-survey="quick">${ICON.form}Quick enquiry${ICON.external}<span class="visually-hidden">(opens Google Forms in a new tab)</span></a>`, QUICK_NOTE)
        : unavailableSlot('survey', ICON.form, 'Quick enquiry', 'Not connected yet.')}
      ${survey
        ? choice(`<a class="btn btn--primary btn--block btn--lg" href="${esc(survey)}" target="_blank" rel="noopener noreferrer" data-handoff="survey" data-survey="detailed">${ICON.form}Detailed brief${ICON.external}<span class="visually-hidden">(opens Google Forms in a new tab)</span></a>`, DETAILED_NOTE)
        : unavailableSlot('survey', ICON.form, 'Detailed brief', wa ? 'Not connected yet. Please use WhatsApp instead.' : 'Not connected yet. Contact options are being set up.')}
      ${wa ? (survey ? choice(waAction, 'Prefer to chat? Message us instead.') : '') : unavailableSlot('whatsapp', ICON.whatsapp, 'WhatsApp', survey ? 'Not connected yet. Please use a form above.' : 'Not connected yet.')}
      <p class="handoff-status small" role="status" aria-live="polite" data-handoff-status></p>
    </div>
  </div>`;

  d.querySelectorAll<HTMLAnchorElement>('[data-handoff]').forEach((a) => a.addEventListener('click', () => {
    const status = d.querySelector<HTMLElement>('[data-handoff-status]');
    if (!status) return;
    status.textContent = a.dataset.handoff === 'survey'
      ? 'The form opened in a new tab. Google Forms confirms when you submit it.'
      : 'WhatsApp opened with a prepared message. It is sent only when you press Send there.';
  }));

  if (!d.open) d.showModal();
  const target = d.querySelector<HTMLElement>('[data-envelope-target]');
  // The panel's own envelope opens when the flying one lands (or straight away without the flight).
  const flew = from ? flyTo(from, target, 'envelope', () => target?.classList.add('is-open')) : false;
  if (!flew) requestAnimationFrame(() => target?.classList.add('is-open'));
}

/** Enquiry buttons anywhere in a page: <button data-enquire>. */
export function bindEnquiryButtons(root: ParentNode, resolve: (el: HTMLElement) => EnquirySubject): void {
  root.querySelectorAll<HTMLElement>('[data-enquire]').forEach((btn) => {
    btn.addEventListener('click', () => openEnquiry(resolve(btn), btn));
  });
}

/** A WhatsApp link, or an honest, quiet "not connected yet" slot in the same place. */
export function whatsappLink(subject: EnquirySubject, label = 'WhatsApp us', cls = 'btn btn--whatsapp'): string {
  const wa = whatsappUrl(CONTACT, subject);
  if (!wa) return `<span class="${cls} is-unavailable" aria-disabled="true" data-unavailable="whatsapp">${ICON.whatsapp}WhatsApp not connected yet</span>`;
  return `<a class="${cls}" href="${esc(wa)}" target="_blank" rel="noopener noreferrer" data-handoff-inline="whatsapp">${ICON.whatsapp}${esc(label)}<span class="visually-hidden">(opens WhatsApp)</span></a>`;
}

