// The showroom catalogue: occasions and templates. Kept as plain data so later owner-admin work can manage it
// without redesigning pages. Availability must stay accurate: only a template that exists may be "available", and
// every preview in this version is a static image (no playable experience is connected).

export type Availability = 'available' | 'in-preparation' | 'concept';
export type ExperienceKind = 'invitation' | 'wish';

export interface Occasion {
  slug: string;
  name: string;
  /** One short line for category tiles. */
  blurb: string;
  group: 'festival' | 'family';
  category: string;
}

export interface PreviewImage {
  /** Path without width suffix for raster images (e.g. /images/templates/christmas-magic-room) or a full .svg path. */
  src: string;
  /** Raster widths available as `${src}-${w}.webp`; empty for SVG. */
  widths: number[];
  alt: string;
  /** Short caption shown in the detail gallery. */
  caption: string;
  /** Intrinsic aspect ratio width / height. */
  ratio: number;
}

export interface Template {
  slug: string;
  name: string;
  occasion: string;
  availability: Availability;
  kinds: ExperienceKind[];
  /** One sentence for cards. */
  summary: string;
  /** Short description of the intended experience (detail view). */
  experience: string[];
  /** What the template keeps as designed. */
  fixed: string[];
  /** What we personalise for each order. */
  personalised: string[];
  /** Honest note about the preview shown here. */
  previewNote: string;
  card: PreviewImage;
  gallery: PreviewImage[];
  /** Featured on the homepage. */
  featured: boolean;
}

export const OCCASIONS: Occasion[] = [
  {
    "slug": "new-year",
    "name": "New Year",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "New year and seasonal celebrations"
  },
  {
    "slug": "chinese-spring-festival",
    "name": "Chinese New Year / Spring Festival",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "New year and seasonal celebrations"
  },
  {
    "slug": "christmas",
    "name": "Christmas",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "New year and seasonal celebrations"
  },
  {
    "slug": "divali",
    "name": "Divali",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "Religious and cultural festivals"
  },
  {
    "slug": "eid-ul-fitr",
    "name": "Eid",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "Religious and cultural festivals"
  },
  {
    "slug": "easter",
    "name": "Easter",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "Religious and cultural festivals"
  },
  {
    "slug": "holi",
    "name": "Holi",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "Religious and cultural festivals"
  },
  {
    "slug": "ganesh-chaturthi",
    "name": "Ganesh Chaturthi",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "Religious and cultural festivals"
  },
  {
    "slug": "maha-shivaratri",
    "name": "Maha Shivaratri",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "Religious and cultural festivals"
  },
  {
    "slug": "thaipoosam-cavadee",
    "name": "Thaipoosam Cavadee",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "Religious and cultural festivals"
  },
  {
    "slug": "ugadi",
    "name": "Ugadi",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "Religious and cultural festivals"
  },
  {
    "slug": "raksha-bandhan",
    "name": "Raksha Bandhan",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "Religious and cultural festivals"
  },
  {
    "slug": "mauritius-independence",
    "name": "Mauritius Independence and Republic Day",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "National celebrations"
  },
  {
    "slug": "valentines-day",
    "name": "Valentine’s Day",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "Special days throughout the year"
  },
  {
    "slug": "womens-day",
    "name": "International Women’s Day",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "Special days throughout the year"
  },
  {
    "slug": "mothers-day",
    "name": "Mother’s Day",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "Special days throughout the year"
  },
  {
    "slug": "fathers-day",
    "name": "Father’s Day",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "Special days throughout the year"
  },
  {
    "slug": "mens-day",
    "name": "International Men’s Day",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "Special days throughout the year"
  },
  {
    "slug": "grandparents-day",
    "name": "Grandparents’ Day",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "Special days throughout the year"
  },
  {
    "slug": "friendship-day",
    "name": "Friendship Day",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "Special days throughout the year"
  },
  {
    "slug": "childrens-day",
    "name": "Children’s Day",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "Special days throughout the year"
  },
  {
    "slug": "teachers-day",
    "name": "Teachers’ Day",
    "blurb": "Invitations and wishes for your occasion",
    "group": "festival",
    "category": "Special days throughout the year"
  },
  {
    "slug": "proposal",
    "name": "Proposal",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Love and marriage"
  },
  {
    "slug": "engagement",
    "name": "Engagement",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Love and marriage"
  },
  {
    "slug": "weddings",
    "name": "Wedding",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Love and marriage"
  },
  {
    "slug": "wedding-anniversary",
    "name": "Wedding anniversary",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Love and marriage"
  },
  {
    "slug": "vow-renewal",
    "name": "Vow renewal",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Love and marriage"
  },
  {
    "slug": "birthdays",
    "name": "Birthday",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Birthdays and milestones"
  },
  {
    "slug": "milestone-birthday",
    "name": "Milestone birthday",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Birthdays and milestones"
  },
  {
    "slug": "graduation",
    "name": "Graduation",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Birthdays and milestones"
  },
  {
    "slug": "academic-achievement",
    "name": "Academic achievement",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Birthdays and milestones"
  },
  {
    "slug": "new-job",
    "name": "New job",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Birthdays and milestones"
  },
  {
    "slug": "promotion",
    "name": "Promotion",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Birthdays and milestones"
  },
  {
    "slug": "retirement",
    "name": "Retirement",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Birthdays and milestones"
  },
  {
    "slug": "pregnancy-announcement",
    "name": "Pregnancy announcement",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Baby and family celebrations"
  },
  {
    "slug": "baby-shower",
    "name": "Baby shower",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Baby and family celebrations"
  },
  {
    "slug": "gender-reveal",
    "name": "Gender reveal",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Baby and family celebrations"
  },
  {
    "slug": "newborn",
    "name": "Welcoming a newborn",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Baby and family celebrations"
  },
  {
    "slug": "naming-ceremony",
    "name": "Naming ceremony",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Baby and family celebrations"
  },
  {
    "slug": "baptism",
    "name": "Baptism / christening",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Baby and family celebrations"
  },
  {
    "slug": "housewarming",
    "name": "Housewarming",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Home and social gatherings"
  },
  {
    "slug": "family-reunion",
    "name": "Family reunion",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Home and social gatherings"
  },
  {
    "slug": "dinner-party",
    "name": "Dinner party",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Home and social gatherings"
  },
  {
    "slug": "barbecue",
    "name": "Barbecue",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Home and social gatherings"
  },
  {
    "slug": "garden-party",
    "name": "Garden party",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Home and social gatherings"
  },
  {
    "slug": "picnic",
    "name": "Picnic",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Home and social gatherings"
  },
  {
    "slug": "game-night",
    "name": "Game night",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Home and social gatherings"
  },
  {
    "slug": "farewell",
    "name": "Farewell",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Home and social gatherings"
  },
  {
    "slug": "welcome-home",
    "name": "Welcome-home celebration",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Home and social gatherings"
  },
  {
    "slug": "thank-you",
    "name": "Thank-you",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Messages without an event"
  },
  {
    "slug": "congratulations",
    "name": "Congratulations",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Messages without an event"
  },
  {
    "slug": "encouragement",
    "name": "Encouragement",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Messages without an event"
  },
  {
    "slug": "thinking-of-you",
    "name": "Thinking of you",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Messages without an event"
  },
  {
    "slug": "get-well",
    "name": "Get-well wishes",
    "blurb": "Invitations and wishes for your occasion",
    "group": "family",
    "category": "Messages without an event"
  }
];

const CHRISTMAS_RATIO = 768 / 1664;
const CARD_RATIO = 5 / 7;

const concept = (slug: string, alt: string): PreviewImage => ({
  src: `/images/concepts/${slug}.svg`,
  widths: [],
  alt,
  caption: 'Concept illustration — not the finished design',
  ratio: CARD_RATIO,
});

const CONCEPT_PERSONALISED = [
  'Your wording, names and event details',
  'Music chosen with you',
  'An invitation or a simple wish',
];
const CONCEPT_NOTE = 'Concept illustration of a design in the making. The finished setting may look different.';

export const TEMPLATES: Template[] = [
  {
    slug: 'christmas-magic',
    name: 'Christmas Magic',
    occasion: 'christmas',
    availability: 'available',
    kinds: ['invitation', 'wish'],
    summary: 'A warm Christmas welcome, with a little surprise inside.',
    experience: [
      'Step into a decorated room, settle by the fireplace and discover a personal invitation or greeting.',
      'The camera guides them to the fireplace, where first-person hands untie a ribbon, lift the lid of a gift and take out your letter. Guests can also switch to exploring the room on their own.',
      'The letter opens full-screen with your wording and event details, with music playing softly in the background and a reply card at the end.',
    ],
    fixed: [
      'The room, decorations and furniture',
      'The guided camera journey to the fireplace',
      'The hands, the gift and how it opens',
      'The decorative frame and controls',
    ],
    personalised: [
      'Letter wording, host names and who is invited',
      'Date, time, venue and dress code — and which of these sections appear',
      'Music from our collection, or a track you supply (we check it is suitable to use)',
      'Invitation or wish: guests reply with attendance and numbers, or send a short message back through WhatsApp',
    ],
    previewNote: 'Illustrated cover inspired by Christmas Magic. The gallery shows stills from the developed experience; no playable demo is connected here.',
    card: {
      src: '/images/templates/christmas-magic-cover',
      widths: [480, 960],
      alt: 'Christmas Magic illustrated cover: a garland-decorated wooden doorway opening onto a Christmas tree and warm fireplace.',
      caption: 'Christmas Magic cover illustration',
      ratio: 2 / 3,
    },
    gallery: [
      { src: '/images/templates/christmas-magic-room', widths: [420, 840], alt: 'A pixel-style Christmas room with a decorated tree, rocking horse and garland-framed window.', caption: 'Arriving in the room', ratio: CHRISTMAS_RATIO },
      { src: '/images/templates/christmas-magic-fireplace', widths: [420, 840], alt: 'A brick fireplace with stockings, a wreath and a row of small houses on the mantel.', caption: 'At the fireplace', ratio: CHRISTMAS_RATIO },
      { src: '/images/templates/christmas-magic-gift', widths: [420, 840], alt: 'First-person hands lifting the lid of a dark red gift box beside the fireplace.', caption: 'Opening the gift', ratio: CHRISTMAS_RATIO },
      { src: '/images/templates/christmas-magic-letter', widths: [420, 840], alt: 'The invitation letter with sample placeholders for host names, date, time, venue and dress code.', caption: 'Your letter (sample wording)', ratio: CHRISTMAS_RATIO },
    ],
    featured: true,
  },
  {
    slug: 'festival-of-lights',
    name: 'Festival of Lights',
    occasion: 'divali',
    availability: 'concept',
    kinds: ['invitation', 'wish'],
    summary: 'A courtyard of diyas lit one by one around a rangoli, revealing your Divali message.',
    experience: [
      'Planned idea: guests arrive at dusk in a courtyard decorated with a rangoli. Hands light the diyas one by one until the space glows and your message appears.',
    ],
    fixed: ['The courtyard setting and lamp-lighting story (still being designed)'],
    personalised: CONCEPT_PERSONALISED,
    previewNote: CONCEPT_NOTE,
    card: concept('festival-of-lights', 'Concept illustration: rows of glowing diyas around a colourful rangoli at dusk.'),
    gallery: [],
    featured: true,
  },
  {
    slug: 'red-envelope',
    name: 'Red Envelope',
    occasion: 'chinese-spring-festival',
    availability: 'concept',
    kinds: ['invitation', 'wish'],
    summary: 'Lanterns sway over a doorway as a red envelope opens to reveal your greeting.',
    experience: [
      'Planned idea: guests walk beneath red lanterns to a decorated doorway, where a red envelope is opened to reveal your invitation or New Year wish.',
    ],
    fixed: ['The lantern doorway and envelope-opening story (still being designed)'],
    personalised: CONCEPT_PERSONALISED,
    previewNote: CONCEPT_NOTE,
    card: concept('red-envelope', 'Concept illustration: red lanterns above a doorway and a red envelope with a gold seal.'),
    gallery: [],
    featured: true,
  },
  {
    slug: 'moonlit-welcome',
    name: 'Moonlit Welcome',
    occasion: 'eid-ul-fitr',
    availability: 'concept',
    kinds: ['invitation', 'wish'],
    summary: 'A lantern-lit doorway under a crescent moon opens onto a table set for guests.',
    experience: [
      'Planned idea: under a crescent moon, guests approach a lantern-lit doorway. It opens onto a table prepared for family and friends, where your message is waiting.',
    ],
    fixed: ['The doorway and table setting (still being designed)'],
    personalised: CONCEPT_PERSONALISED,
    previewNote: CONCEPT_NOTE,
    card: concept('moonlit-welcome', 'Concept illustration: a crescent moon and hanging lanterns above an arched doorway.'),
    gallery: [],
    featured: false,
  },
  {
    slug: 'garden-vows',
    name: 'Garden Vows',
    occasion: 'weddings',
    availability: 'concept',
    kinds: ['invitation'],
    summary: 'A flower-lined path leads to a pavilion where your wedding invitation is unsealed.',
    experience: [
      'Planned idea: guests follow a flower-lined path to a garden pavilion. An envelope on the table is unsealed to reveal your wedding details.',
    ],
    fixed: ['The garden and pavilion setting (still being designed)'],
    personalised: ['Your wording, names and wedding details', 'Music chosen with you', 'Reply options for your guests'],
    previewNote: CONCEPT_NOTE,
    card: concept('garden-vows', 'Concept illustration: a garden pavilion with hanging flowers and a sealed envelope.'),
    gallery: [],
    featured: false,
  },
  {
    slug: 'birthday-surprise',
    name: 'Birthday Surprise',
    occasion: 'birthdays',
    availability: 'concept',
    kinds: ['invitation', 'wish'],
    summary: 'Balloons, a cake and a candle to blow out before your message appears.',
    experience: [
      'Planned idea: guests step into a room filled with balloons. A cake waits on the table; once the candle is blown out, your invitation or birthday wish appears.',
    ],
    fixed: ['The party room and cake moment (still being designed)'],
    personalised: CONCEPT_PERSONALISED,
    previewNote: CONCEPT_NOTE,
    card: concept('birthday-surprise', 'Concept illustration: balloons above a birthday cake with a single lit candle.'),
    gallery: [],
    featured: false,
  },
];

export const AVAILABILITY_LABEL: Record<Availability, string> = {
  available: 'Ready to personalise',
  'in-preparation': 'In preparation',
  concept: 'Design concept',
};

export const AVAILABILITY_HINT: Record<Availability, string> = {
  available: 'Finished template · order it with your own details',
  'in-preparation': 'Being made · not orderable yet',
  concept: 'An idea we are developing · not orderable yet, and the finished design may differ',
};

export const KIND_LABEL: Record<ExperienceKind, string> = { invitation: 'Invitation', wish: 'Wish' };

export function findTemplate(slug: string): Template | undefined {
  return TEMPLATES.find((t) => t.slug === slug);
}

export function findOccasion(slug: string | null | undefined): Occasion | undefined {
  return slug ? OCCASIONS.find((o) => o.slug === slug) : undefined;
}

export interface CatalogueFilter {
  occasion?: string | null;
  availability?: Availability | null;
  kind?: ExperienceKind | null;
}

/** Templates matching the filter, available designs first, then catalogue order. */
export function filterTemplates(list: readonly Template[], f: CatalogueFilter): Template[] {
  const rank: Record<Availability, number> = { available: 0, 'in-preparation': 1, concept: 2 };
  return list
    .filter((t) => (!f.occasion || t.occasion === f.occasion)
      && (!f.availability || t.availability === f.availability)
      && (!f.kind || t.kinds.includes(f.kind)))
    .map((t, i) => ({ t, i }))
    .sort((a, b) => rank[a.t.availability] - rank[b.t.availability] || a.i - b.i)
    .map(({ t }) => t);
}

export function countByOccasion(list: readonly Template[], occasion: string): number {
  return list.filter((t) => t.occasion === occasion).length;
}

/** srcset for a raster preview; undefined for SVG. */
export function srcset(img: PreviewImage): string | undefined {
  return img.widths.length ? img.widths.map((w) => `${img.src}-${w}.webp ${w}w`).join(', ') : undefined;
}

export function defaultSrc(img: PreviewImage): string {
  return img.widths.length ? `${img.src}-${img.widths[0]}.webp` : img.src;
}

