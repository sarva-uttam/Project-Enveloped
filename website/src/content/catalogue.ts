// The showroom catalogue: occasions and templates. Kept as plain data so later owner-admin work can manage it
// without redesigning pages. Availability must stay accurate: only a template that exists may be "available", and
// every preview in this version is a static image (no playable experience is connected). Approved cover artwork
// does not make a concept a developed invitation: concepts stay "Design concept".
import { OCCASION_COVERS } from './concept-covers';

export type Availability = 'available' | 'in-preparation' | 'concept';
export type ExperienceKind = 'invitation' | 'wish';
export type OccasionGroup = 'annual' | 'personal' | 'message';

/** Browsing order approved for the catalogue: annual celebrations, then personal/family occasions, then messages. */
export const OCCASION_GROUPS: readonly { id: OccasionGroup; label: string; short: string }[] = [
  { id: 'annual', label: 'Annual celebrations', short: 'Annual' },
  { id: 'personal', label: 'Personal and family occasions', short: 'Personal & family' },
  { id: 'message', label: 'General messages', short: 'Messages' },
];

export interface Occasion {
  slug: string;
  name: string;
  /** One short line for category tiles. */
  blurb: string;
  group: OccasionGroup;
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
  /** No design title is approved yet, so the design is shown under its occasion name. */
  titledByOccasion?: boolean;
}

export const OCCASIONS: Occasion[] = [
  {
    "slug": "new-year",
    "name": "New Year",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "New year and seasonal celebrations"
  },
  {
    "slug": "chinese-spring-festival",
    "name": "Chinese New Year / Spring Festival",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "New year and seasonal celebrations"
  },
  {
    "slug": "christmas",
    "name": "Christmas",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "New year and seasonal celebrations"
  },
  {
    "slug": "divali",
    "name": "Divali",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "Religious and cultural festivals"
  },
  {
    "slug": "eid-ul-fitr",
    "name": "Eid",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "Religious and cultural festivals"
  },
  {
    "slug": "easter",
    "name": "Easter",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "Religious and cultural festivals"
  },
  {
    "slug": "holi",
    "name": "Holi",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "Religious and cultural festivals"
  },
  {
    "slug": "ganesh-chaturthi",
    "name": "Ganesh Chaturthi",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "Religious and cultural festivals"
  },
  {
    "slug": "maha-shivaratri",
    "name": "Maha Shivaratri",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "Religious and cultural festivals"
  },
  {
    "slug": "thaipoosam-cavadee",
    "name": "Thaipoosam Cavadee",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "Religious and cultural festivals"
  },
  {
    "slug": "ugadi",
    "name": "Ugadi",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "Religious and cultural festivals"
  },
  {
    "slug": "raksha-bandhan",
    "name": "Raksha Bandhan",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "Religious and cultural festivals"
  },
  {
    "slug": "mauritius-independence",
    "name": "Mauritius Independence and Republic Day",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "National celebrations"
  },
  {
    "slug": "valentines-day",
    "name": "Valentine’s Day",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "Special days throughout the year"
  },
  {
    "slug": "womens-day",
    "name": "International Women’s Day",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "Special days throughout the year"
  },
  {
    "slug": "mothers-day",
    "name": "Mother’s Day",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "Special days throughout the year"
  },
  {
    "slug": "fathers-day",
    "name": "Father’s Day",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "Special days throughout the year"
  },
  {
    "slug": "mens-day",
    "name": "International Men’s Day",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "Special days throughout the year"
  },
  {
    "slug": "grandparents-day",
    "name": "Grandparents’ Day",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "Special days throughout the year"
  },
  {
    "slug": "friendship-day",
    "name": "Friendship Day",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "Special days throughout the year"
  },
  {
    "slug": "childrens-day",
    "name": "Children’s Day",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "Special days throughout the year"
  },
  {
    "slug": "teachers-day",
    "name": "Teachers’ Day",
    "blurb": "Invitations and wishes for your occasion",
    "group": "annual",
    "category": "Special days throughout the year"
  },
  {
    "slug": "proposal",
    "name": "Proposal",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Love and marriage"
  },
  {
    "slug": "engagement",
    "name": "Engagement",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Love and marriage"
  },
  {
    "slug": "weddings",
    "name": "Wedding",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Love and marriage"
  },
  {
    "slug": "wedding-anniversary",
    "name": "Wedding anniversary",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Love and marriage"
  },
  {
    "slug": "vow-renewal",
    "name": "Vow renewal",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Love and marriage"
  },
  {
    "slug": "birthdays",
    "name": "Birthday",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Birthdays and milestones"
  },
  {
    "slug": "milestone-birthday",
    "name": "Milestone birthday",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Birthdays and milestones"
  },
  {
    "slug": "graduation",
    "name": "Graduation",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Birthdays and milestones"
  },
  {
    "slug": "academic-achievement",
    "name": "Academic achievement",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Birthdays and milestones"
  },
  {
    "slug": "new-job",
    "name": "New job",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Birthdays and milestones"
  },
  {
    "slug": "promotion",
    "name": "Promotion",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Birthdays and milestones"
  },
  {
    "slug": "retirement",
    "name": "Retirement",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Birthdays and milestones"
  },
  {
    "slug": "pregnancy-announcement",
    "name": "Pregnancy announcement",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Baby and family celebrations"
  },
  {
    "slug": "baby-shower",
    "name": "Baby shower",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Baby and family celebrations"
  },
  {
    "slug": "gender-reveal",
    "name": "Gender reveal",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Baby and family celebrations"
  },
  {
    "slug": "newborn",
    "name": "Welcoming a newborn",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Baby and family celebrations"
  },
  {
    "slug": "naming-ceremony",
    "name": "Naming ceremony",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Baby and family celebrations"
  },
  {
    "slug": "baptism",
    "name": "Baptism / christening",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Baby and family celebrations"
  },
  {
    "slug": "housewarming",
    "name": "Housewarming",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Home and social gatherings"
  },
  {
    "slug": "family-reunion",
    "name": "Family reunion",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Home and social gatherings"
  },
  {
    "slug": "dinner-party",
    "name": "Dinner party",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Home and social gatherings"
  },
  {
    "slug": "barbecue",
    "name": "Barbecue",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Home and social gatherings"
  },
  {
    "slug": "garden-party",
    "name": "Garden party",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Home and social gatherings"
  },
  {
    "slug": "picnic",
    "name": "Picnic",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Home and social gatherings"
  },
  {
    "slug": "game-night",
    "name": "Game night",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Home and social gatherings"
  },
  {
    "slug": "farewell",
    "name": "Farewell",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Home and social gatherings"
  },
  {
    "slug": "welcome-home",
    "name": "Welcome-home celebration",
    "blurb": "Invitations and wishes for your occasion",
    "group": "personal",
    "category": "Home and social gatherings"
  },
  {
    "slug": "thank-you",
    "name": "Thank-you",
    "blurb": "Wishes and personal messages, no event needed",
    "group": "message",
    "category": "Messages without an event"
  },
  {
    "slug": "congratulations",
    "name": "Congratulations",
    "blurb": "Wishes and personal messages, no event needed",
    "group": "message",
    "category": "Messages without an event"
  },
  {
    "slug": "encouragement",
    "name": "Encouragement",
    "blurb": "Wishes and personal messages, no event needed",
    "group": "message",
    "category": "Messages without an event"
  },
  {
    "slug": "thinking-of-you",
    "name": "Thinking of you",
    "blurb": "Wishes and personal messages, no event needed",
    "group": "message",
    "category": "Messages without an event"
  },
  {
    "slug": "get-well",
    "name": "Get-well wishes",
    "blurb": "Wishes and personal messages, no event needed",
    "group": "message",
    "category": "Messages without an event"
  }
];

const CHRISTMAS_RATIO = 768 / 1664;
/** Every catalogue cover is approved 2:3 portrait artwork; frames use the same ratio so nothing is cropped. */
export const COVER_RATIO = 2 / 3;
const COVER_WIDTHS = [320, 480, 960];
const COVER_CAPTION = 'Approved cover artwork · design concept';

const cover = (slug: string, alt: string): PreviewImage => ({
  src: `/images/covers/${slug}`,
  widths: COVER_WIDTHS,
  alt,
  caption: COVER_CAPTION,
  ratio: COVER_RATIO,
});

const CONCEPT_PERSONALISED = [
  'Your wording, names and event details',
  'Music chosen with you',
  'An invitation or a simple wish',
];
const MESSAGE_PERSONALISED = [
  'Your message and who it is from',
  'Music chosen with you',
  'Who it is for, if you want to name them',
];
const CONCEPT_FIXED = ['The setting, objects and camera journey, once we design them'];
const CONCEPT_NOTE = 'Approved cover artwork for a design concept. The interactive invitation is not built yet, and the finished scene may look different.';

const CHRISTMAS_MAGIC: Template = {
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
    ratio: COVER_RATIO,
  },
  gallery: [
    { src: '/images/templates/christmas-magic-room', widths: [420, 840], alt: 'A pixel-style Christmas room with a decorated tree, rocking horse and garland-framed window.', caption: 'Arriving in the room', ratio: CHRISTMAS_RATIO },
    { src: '/images/templates/christmas-magic-fireplace', widths: [420, 840], alt: 'A brick fireplace with stockings, a wreath and a row of small houses on the mantel.', caption: 'At the fireplace', ratio: CHRISTMAS_RATIO },
    { src: '/images/templates/christmas-magic-gift', widths: [420, 840], alt: 'First-person hands lifting the lid of a dark red gift box beside the fireplace.', caption: 'Opening the gift', ratio: CHRISTMAS_RATIO },
    { src: '/images/templates/christmas-magic-letter', widths: [420, 840], alt: 'The invitation letter with sample placeholders for host names, date, time, venue and dress code.', caption: 'Your letter (sample wording)', ratio: CHRISTMAS_RATIO },
  ],
  featured: true,
};

// The five concepts approved first, with their earlier working titles and planned ideas (still proposals).
const NAMED_CONCEPTS: Template[] = [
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
    card: cover('festival-of-lights', 'A tiled courtyard at dusk with a lotus rangoli surrounded by lit diyas, a brass tray of sweets and a veranda behind.'),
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
    card: cover('red-envelope', 'A red envelope with a gold knot pattern and mandarins on a carved table beneath red lanterns, a lit house beyond the doorway.'),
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
    card: cover('moonlit-welcome', 'A stone archway lit by two lanterns under a crescent moon, opening onto a terrace table set for a meal.'),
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
    card: cover('garden-vows', 'A stone path lined with hibiscus leading to a white garden pavilion with a sealed envelope on a small table.'),
    gallery: [],
    featured: true,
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
    card: cover('birthday-surprise', 'A birthday cake with one lit candle and a hibiscus flower on a round table, with balloons and wrapped gifts.'),
    gallery: [],
    featured: true,
  },
];

function occasionConcept(slug: string, alt: string): Template {
  const occ = OCCASIONS.find((o) => o.slug === slug);
  if (!occ) throw new Error(`Cover for unknown occasion: ${slug}`);
  const message = occ.group === 'message';
  return {
    slug,
    name: occ.name,
    occasion: slug,
    availability: 'concept',
    kinds: message ? ['wish'] : ['invitation', 'wish'],
    summary: message
      ? `Cover artwork for a planned ${occ.name.toLowerCase()} message. The interactive design is still to be made.`
      : `Cover artwork for a planned ${occ.name} design. The interactive invitation is still to be made.`,
    experience: [
      `This is approved cover artwork for a future ${occ.name} design. The scene, the journey through it and how your message is revealed have not been designed yet.`,
      'If you would like one for your celebration, tell us. We can discuss designing it with you as a custom request.',
    ],
    fixed: CONCEPT_FIXED,
    personalised: message ? MESSAGE_PERSONALISED : CONCEPT_PERSONALISED,
    previewNote: CONCEPT_NOTE,
    card: cover(slug, alt),
    gallery: [],
    featured: false,
    titledByOccasion: true,
  };
}

const OCCASION_ORDER = new Map(OCCASIONS.map((o, i) => [o.slug, i]));

/** Every design in approved occasion order: one per occasion, Christmas Magic the only ready template. */
export const TEMPLATES: Template[] = [
  CHRISTMAS_MAGIC,
  ...NAMED_CONCEPTS,
  ...OCCASION_COVERS.map((c) => occasionConcept(c.slug, c.alt)),
].sort((a, b) => (OCCASION_ORDER.get(a.occasion) ?? 0) - (OCCASION_ORDER.get(b.occasion) ?? 0));

/** How a design is named in buttons and messages ("New Year concept" rather than "New Year"). */
export function designLabel(t: Template): string {
  return t.titledByOccasion ? `${t.name} concept` : t.name;
}

/** Designs whose occasion belongs to a browsing group, in catalogue order. */
export function templatesInGroup(list: readonly Template[], group: OccasionGroup): Template[] {
  return list.filter((t) => OCCASIONS.find((o) => o.slug === t.occasion)?.group === group);
}

export const AVAILABILITY_LABEL: Record<Availability, string> = {
  available: 'Ready to personalise',
  'in-preparation': 'In preparation',
  concept: 'Design concept',
};

export const AVAILABILITY_HINT: Record<Availability, string> = {
  available: 'Finished template · order it with your own details',
  'in-preparation': 'Being made · not orderable yet',
  concept: 'Cover artwork only · the invitation is not built yet, so it cannot be ordered as a template',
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

