// Centralised customer-facing wording that appears on more than one page. Commercial wording follows the approved
// Package 5 rules (docs/product/SERVICE-TERMS-PACKAGE-5.md): written quote, upfront payment, balance after preview
// approval, one included revision round and one week of hosting with dates set in the quote. The internal 40%/60%
// split is never shown publicly (owner decision, 29 November 2026); each quote states the exact upfront amount and
// remaining balance before acceptance. No prices, turnaround times, testimonials or statistics.

export const SITE = {
  name: 'Enveloped',
  tagline: 'Every wish has a world inside.',
  description: 'Interactive 3D invitations and greetings for festivals, family occasions and personal messages in Mauritius. Guests open them through a link on their phone.',
};

export interface Step { title: string; text: string }

// The human service, in the order it happens (approved Package 5 rules). No turnaround or price promises.
export const ORDER_STEPS: Step[] = [
  { title: 'Choose a design', text: 'Pick a template, or describe an idea of your own.' },
  { title: 'We discuss and quote', text: 'We talk on your preferred platform, then email a written quote. You accept it by email; enquiring is free and places no order.' },
  { title: 'We prepare it', text: 'Once your upfront payment is confirmed and we have your details, we personalise it with your words, details and music.' },
  { title: 'You review, then share', text: 'Check the preview; one round of changes is included. After the remaining balance, we email your guest link.' },
];

export const PERSONALISE_ITEMS: Step[] = [
  { title: 'Your words', text: 'Wording, names and who the invitation or wish is from.' },
  { title: 'Event details', text: 'Date, time, venue, dress code — only the sections you need.' },
  { title: 'Music', text: 'A track from our collection, or one you supply that we check is suitable to use.' },
  { title: 'Invitation or wish', text: 'Ask guests to reply, or simply send good wishes. Where a design supports it, guests reply through WhatsApp.' },
];

export const FIXED_EXPLAINER = 'Each template has a setting, objects, camera journey and story that we design and keep fixed, so every invitation stays polished. If you want a different setting or story, ask for a custom design.';

export interface Faq { id: string; q: string; a: string }

export const FAQS: Faq[] = [
  { id: 'cost', q: 'How much does it cost?', a: 'It depends on the design and what you need. You receive a written quote by email before any work. A small upfront payment is required before we begin your order, and the remaining balance is due after you approve the finished preview, before the guest link is released. Your quote shows both exact amounts before you accept it. There is no payment on this website.' },
  { id: 'time', q: 'How long does it take?', a: 'It depends on the scope and on having your details. The quote includes a realistic delivery estimate, and we tell you promptly if anything affects it.' },
  { id: 'revisions', q: 'What if I want changes?', a: 'One round of changes is included: send them together in one list. Further rounds are quoted before we start them. Mistakes on our side are corrected free.' },
  { id: 'hosting', q: 'How long does the guest link stay available?', a: 'One week. The start and end dates are written in your quote. Longer availability can be agreed separately.' },
  { id: 'change', q: 'Can I change the setting, objects or story?', a: 'Not in a catalogue template: those are designed by us and stay fixed. You personalise the wording, event details, music and replies. For a different idea, send a custom request.' },
  { id: 'labels', q: 'What do “Ready to personalise” and “Design concept” mean?', a: 'A template that is ready to personalise exists and can be ordered now. A design concept is an idea we are developing: its picture is cover artwork, the invitation itself is not built yet, and it cannot be ordered as a template. We can discuss making it for you.' },
  { id: 'motion', q: 'Can I see Christmas Magic in motion?', a: 'The template pictures on this website are still images. Ask us and we can show you more of Christmas Magic while we discuss your event.' },
  { id: 'account', q: 'Do I need an account?', a: 'No. You can browse, save designs and enquire without signing in. Saved designs stay in this browser on this device. Customer accounts are planned but not available yet.' },
  { id: 'replies', q: 'How do guests reply?', a: 'Where a design includes a reply card, it opens WhatsApp with a prepared message that the guest sends to you themselves. This website does not collect or store replies.' },
];

/**
 * What guests can rely on. `checked` = behaviour of the existing Christmas Magic template; `planned` = how delivery
 * will work once invitation hosting is built (not built yet); `limit` = known limits still being confirmed.
 */
export type GuestStatus = 'checked' | 'planned' | 'limit';
export interface GuestNote { title: string; text: string; status: GuestStatus }

export const GUEST_STATUS_LABEL: Record<GuestStatus, string> = {
  checked: 'Checked in Christmas Magic',
  planned: 'How delivery will work',
  limit: 'Still being confirmed',
};

export const GUEST_NOTES: GuestNote[] = [
  { title: 'Nothing to install', text: 'The invitation runs in the phone’s web browser. There is no app to download.', status: 'checked' },
  { title: 'No sign-up for guests', text: 'Opening the invitation does not ask guests to create an account or log in.', status: 'checked' },
  { title: 'Fine without sound', text: 'Music is a soft background. Every word of your message is on screen, so it reads the same with the sound off.', status: 'checked' },
  { title: 'Shared as one link', text: 'You receive your guest link by email to send however you usually share things: WhatsApp, Messenger, SMS or email. It stays available for one week, on dates set in your quote.', status: 'planned' },
  { title: 'Known device limits', text: 'It uses 3D graphics in the browser and is made for recent phones. Very old phones or battery-saving modes may run it more slowly. So far it has been checked in desktop Chrome with phone-sized screens; checks on a range of real phones are still to come.', status: 'limit' },
];

export const POLICY_MISSING = [
  'Registered business name and address',
  'Business contact email',
  'Refund processing timeframe and final policy review',
  'How long enquiry details are kept',
];

/** A short example of a useful custom brief (illustrative, not a real client). */
export const CUSTOM_BRIEF_EXAMPLE = '“A Divali invitation for a family dinner on a Saturday evening. Guests arrive in a courtyard with diyas and a rangoli, then find our message. About 60 guests, replying on WhatsApp.”';
export const CUSTOM_BRIEF_NOTE = 'References, photos or a sketch are welcome but optional. A few sentences are enough to start.';

