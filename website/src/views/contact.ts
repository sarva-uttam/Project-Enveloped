import { CONTACT } from '../config/contact';
import { esc } from '../lib/dom';
import type { View } from '../lib/router';
import { revealIn } from '../lib/motion';
import { bindEnquiryButtons, whatsappLink } from '../ui/enquiry';
import { ICON } from '../ui/icons';

/** 23058037538 → 230 5803 7538 (Mauritius mobile grouping); other numbers keep their digits as given. */
function formatNumber(digits: string): string {
  return digits.startsWith('230') && digits.length === 11 ? `230 ${digits.slice(3, 7)} ${digits.slice(7)}` : digits;
}

export function contactView(): View {
  return {
    title: 'Contact',
    description: 'Contact Enveloped through a quick or detailed enquiry form, or on your preferred platform.',
    html: `<section class="page-head"><div class="container">
      <h1>Contact us</h1>
      <p class="lead">We discuss every invitation personally on the platform you prefer: WhatsApp, Instagram, Telegram, VK, X, TikTok or email. Formal quotations, payment confirmations and final guest links are always sent by email.</p>
    </div></section>
    <section class="section section--flush"><div class="container contact-grid" data-stagger>
      <div class="panel">
        <div class="panel__head">${ICON.whatsapp}<h2 class="h3">WhatsApp Business</h2></div>
        <p>The quickest way to ask a question or start talking about your event. WhatsApp opens with a short message ready; you send it yourself.</p>
        ${CONTACT.whatsappNumber ? `<p class="small muted">+${esc(formatNumber(CONTACT.whatsappNumber))}</p>` : ''}
        ${whatsappLink({ templateName: null }, 'Chat on WhatsApp')}
      </div>
      <div class="panel">
        <div class="panel__head">${ICON.form}<h2 class="h3">Enquiry forms</h2></div>
        <p>A quick form for a simple invitation or greeting, or a detailed brief for a custom experience. Sending an enquiry does not place an order or require payment.</p>
        <button type="button" class="btn btn--primary" data-enquire>${ICON.envelope}Start an enquiry</button>
      </div>
      <div class="panel">
        <div class="panel__head">${ICON.envelope}<h2 class="h3">Email</h2></div>
        ${CONTACT.contactEmail
          ? `<p><a class="text-link" href="mailto:${esc(CONTACT.contactEmail)}">${esc(CONTACT.contactEmail)}</a></p>`
          : '<p class="unavailable unavailable--inline">' + ICON.info + 'Business email not published yet.</p>'}
      </div>
    </div></section>`,
    mount(root) {
      bindEnquiryButtons(root, () => ({ templateName: null }));
      revealIn(root);
    },
  };
}

