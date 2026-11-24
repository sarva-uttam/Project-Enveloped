// Centralised customer-facing wording that appears on more than one page. Avoid promises the business has not
// approved: no prices, turnaround times, revision allowances, hosting periods, testimonials or statistics.

export const SITE = {
  name: 'Enveloped',
  tagline: 'Personalised 3D invitations and wishes your guests open through a link',
  description: 'Enveloped makes personalised, interactive 3D invitations and wishes for festivals and family celebrations in Mauritius. Guests open them through a link on their phone.',
};

export interface Step { title: string; text: string }

export const ORDER_STEPS: Step[] = [
  { title: 'Choose a design or describe an idea', text: 'Pick a template from the collection, or tell us about something new for a custom request.' },
  { title: 'Tell us about your event', text: 'Fill in a short Google Form, or message us on WhatsApp. Either way, nothing is ordered yet.' },
  { title: 'We talk it through', text: 'We contact you personally to go over your details and what is possible, then agree the scope and a quote with you before any work starts.' },
  { title: 'We prepare and you check', text: 'We personalise the invitation and share it with you to check before it goes to your guests.' },
];

export const PERSONALISE_ITEMS: Step[] = [
  { title: 'Your words', text: 'Wording, names and who the invitation or wish is from.' },
  { title: 'Event details', text: 'Date, time, venue, dress code — only the sections you need.' },
  { title: 'Music', text: 'A track from our collection, or one you supply that we check is suitable to use.' },
  { title: 'Invitation or wish', text: 'Ask guests to reply, or simply send good wishes. Where a design supports it, guests reply through WhatsApp.' },
];

export const FIXED_EXPLAINER = 'Each template has a setting, objects, camera journey and story that we design and keep fixed, so every invitation stays polished. If you want a different setting or story, ask for a custom design.';

export interface Faq { q: string; a: string }

export const FAQS: Faq[] = [
  { q: 'What do my guests receive?', a: 'A link. Opening it plays the interactive invitation or wish in their phone browser — there is nothing to install. The designs are made for phone screens first.' },
  { q: 'Can I play Christmas Magic on this website?', a: 'Not yet. This first version of the website shows still images of each design. Ask us on WhatsApp if you would like to see more of Christmas Magic.' },
  { q: 'How much does it cost?', a: 'It depends on the design and what you need. We discuss your requirements with you and agree a quote before any work or payment. There is no payment on this website.' },
  { q: 'How long does it take?', a: 'It depends on the scope and on having your details. We will give you an estimate when we agree the quote.' },
  { q: 'Can I change the setting, objects or story?', a: 'Not in a catalogue template — those are designed by us and stay fixed. You personalise the wording, event details, music and replies. For a different idea, send a custom request.' },
  { q: 'What do “Concept” and “Available” mean?', a: 'Available means the template exists and can be personalised. Concept means an idea for a future design: the picture is an illustration and the template cannot be ordered yet.' },
  { q: 'Do I need an account?', a: 'No. You can browse and enquire without signing in. Accounts are not available yet; for now, favourites are saved on this device only.' },
  { q: 'How do guests reply?', a: 'Where a design includes a reply card, it opens WhatsApp with a prepared message that the guest sends to you themselves. This website does not collect or store replies.' },
];

export const POLICY_MISSING = [
  'Registered business name and address',
  'Business contact email',
  'Payment, cancellation and refund terms',
  'How long enquiry details are kept',
];
