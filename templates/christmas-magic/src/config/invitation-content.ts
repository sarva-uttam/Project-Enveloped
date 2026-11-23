// Structured invitation content for the reading view (Stage 2 invitation reveal, REVIEW PROPOSAL). Content
// is data, separate from presentation (src/app/reader.ts draws it) and from the template source. Each
// template declares which sections it shows (READER_SECTIONS); optional fields such as the parents' or
// family names are never mandatory for every template.
//
// The values below are CLEARLY LABELLED SAMPLE CONTENT for a catalogue demonstration: bracketed
// placeholders, not a real customer event and not invented personal information. RSVP is a display
// placeholder only: nothing is submitted or recorded.

export interface InvitationContent {
  /** Shown at the top of the reading view when the content is sample content (null for a real event). */
  sampleLabel: string | null;
  title: string;
  hosts: string;
  /** Parents' or family names (optional: many occasions do not use it). */
  family?: string;
  /** Who is invited (optional). */
  invitees?: string;
  occasion: string;
  date: string;
  time: string;
  venue: string;
  address: string;
  dressCode?: string;
  message?: string;
  rsvp?: { prompt: string; detail: string; note: string };
}

/** Reading-view sections in display order. `header` holds title, hosts and occasion (always shown). */
export type ReaderSectionId = 'family' | 'invitees' | 'when' | 'where' | 'dressCode' | 'message' | 'rsvp';
export const ALL_READER_SECTIONS: readonly ReaderSectionId[] = ['invitees', 'family', 'when', 'where', 'dressCode', 'message', 'rsvp'];

/** Section labels (guest-facing copy; translatable with the rest of the content). */
export const READER_LABELS: Record<ReaderSectionId, string> & { close: string; dialog: string } = {
  family: 'With their families',
  invitees: 'Invited',
  when: 'When',
  where: 'Where',
  dressCode: 'Dress code',
  message: 'A note from the hosts',
  rsvp: 'RSVP',
  close: 'Close invitation',
  dialog: 'Invitation',
};

/** Christmas catalogue demonstration: every optional section is enabled to show the full layout. */
export const CHRISTMAS_READER_SECTIONS: readonly ReaderSectionId[] = ALL_READER_SECTIONS;

export const SAMPLE_CONTENT: InvitationContent = {
  sampleLabel: 'Sample invitation · catalogue demonstration',
  title: 'You are warmly invited',
  hosts: '[Host names]',
  family: '[Names of parents / family]',
  invitees: '[Invitee names]',
  occasion: '[Occasion] · A Christmas evening',
  date: '[Weekday, date]',
  time: '[Start time] – [End time]',
  venue: '[Venue name]',
  address: '[Venue address, town]',
  dressCode: '[Dress code]',
  message: '[A short personal message from the hosts to their guests.]',
  rsvp: { prompt: 'Please reply by [RSVP date]', detail: '[RSVP contact or link]', note: 'Replies are not collected in this demonstration.' },
};

/** Long-content review sample (?content=long on the review route): long names, a long address and
 *  translated text, to check that everything wraps naturally without shrinking the type. */
export const LONG_SAMPLE_CONTENT: InvitationContent = {
  sampleLabel: 'Sample invitation · long-content check',
  title: 'You are warmly invited to celebrate Christmas with us · Vous êtes chaleureusement invités',
  hosts: '[Alexandria-Margarethe Fitzwilliam-Ramdhanee & Jean-Baptiste Oluwaseun Montgomery-Achterberg]',
  family: '[Names of parents and grandparents of both families, written out in full on two or three lines]',
  invitees: '[Invitee names, e.g. a whole family of six with their partners and children listed individually]',
  occasion: '[Occasion] · Réveillon de Noël · Weihnachtsabendgesellschaftsfeier',
  date: '[Weekday, date written out in full] · [Jour, date]',
  time: '[Start time] – [End time] (doors open thirty minutes earlier)',
  venue: '[Venue name: The Old Customs House Banqueting Rooms and Winter Garden]',
  address: '[Building name, number and street, district, town, region, postal code, country — written as the venue gives it]',
  dressCode: '[Dress code: festive evening wear; tenue de soirée festive]',
  message: '[A longer personal message from the hosts. Nous serions très heureux de partager ce moment avec vous. Wir freuen uns sehr, diesen besonderen Abend gemeinsam mit euch zu verbringen. This paragraph is long on purpose so that the reading view has to scroll.]',
  rsvp: { prompt: 'Please reply by [RSVP date] · Merci de répondre avant le [date]', detail: '[RSVP contact name, telephone number and a link written out in full]', note: 'Replies are not collected in this demonstration.' },
};

/** The short text printed on the 3D card (the same fields the reading view's header shows). */
export function cardText(c: InvitationContent): { heading: string; hosts: string; occasion: string; date: string; time: string; venue: string; note: string } {
  return { heading: c.title, hosts: c.hosts, occasion: c.occasion, date: c.date, time: c.time, venue: c.venue, note: c.sampleLabel ?? '' };
}

/** The sections a template shows, minus any whose content is absent (optional fields stay optional). */
export function visibleSections(c: InvitationContent, sections: readonly ReaderSectionId[]): ReaderSectionId[] {
  const has: Record<ReaderSectionId, boolean> = {
    family: !!c.family, invitees: !!c.invitees, when: !!(c.date || c.time), where: !!(c.venue || c.address),
    dressCode: !!c.dressCode, message: !!c.message, rsvp: !!c.rsvp,
  };
  return sections.filter((s) => has[s]);
}

/** Plain-text rendering of the whole invitation (screen-reader announcement, tests). */
export function contentText(c: InvitationContent, sections: readonly ReaderSectionId[]): string {
  const parts = [c.title, c.hosts, c.occasion];
  for (const s of visibleSections(c, sections)) {
    if (s === 'family') parts.push(c.family!);
    if (s === 'invitees') parts.push(c.invitees!);
    if (s === 'when') parts.push(`${c.date}, ${c.time}`);
    if (s === 'where') parts.push(`${c.venue}, ${c.address}`);
    if (s === 'dressCode') parts.push(c.dressCode!);
    if (s === 'message') parts.push(c.message!);
    if (s === 'rsvp') parts.push(`${c.rsvp!.prompt}. ${c.rsvp!.detail}. ${c.rsvp!.note}`);
  }
  return parts.join('. ');
}
