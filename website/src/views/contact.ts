import { CONTACT } from '../config/contact';
import { esc } from '../lib/dom';
import type { View } from '../lib/router';
import { revealIn } from '../lib/motion';
import { bindEnquiryButtons, whatsappLink } from '../ui/enquiry';
import { ICON } from '../ui/icons';

export function contactView(): View {
  return {
    title: 'Contact',
    description: 'Contact Enveloped on WhatsApp Business or through our Google Forms survey.',
    html: `<section class="page-head"><div class="container">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">Contact</span></nav>
      <h1>Contact us</h1>
      <p class="lead">We discuss every invitation personally — your requirements, the scope and the quote.</p>
    </div></section>
    <section class="section section--flush"><div class="container contact-grid" data-stagger>
      <div class="panel">
        <div class="panel__head">${ICON.chat}<h2 class="h3">WhatsApp Business</h2></div>
        <p>The quickest way to ask a question or start talking about your event.</p>
        ${whatsappLink({ templateName: null }, 'Message us on WhatsApp')}
      </div>
      <div class="panel">
        <div class="panel__head">${ICON.form}<h2 class="h3">Survey</h2></div>
        <p>Tell us about your celebration in a short Google Form. It starts a conversation; it is not an order.</p>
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
