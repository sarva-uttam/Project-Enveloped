// Template identity, supported customer-facing options and the runtime invitation configuration.
// The template source (this file + scene modules) is separate from runtime invitation data
// (InvitationConfig). Only the fields listed in InvitationConfig are supported; anything else is
// rejected by parseConfig so a customer configuration can never reach scene details.

export const TEMPLATE = {
  id: 'test-room',
  version: '0.1.0',
  status: 'comparison-placeholder',
} as const;

export type TreatmentId = 'pixel' | 'soft' | 'detailed';
export const TREATMENT_IDS: readonly TreatmentId[] = ['pixel', 'soft', 'detailed'];

/** Palette slots: the only colours a palette may change. Scene objects map to slots, never to raw colours. */
export interface Palette {
  id: string;
  label: string;
  /** Approval state for this stage: approved for comparison only, not for sale. */
  approval: 'test-pending-approval';
  wall: number;
  wallTrim: number;
  floor: number;
  rug: number;
  tableWood: number;
  tableCloth: number;
  propBase: number;
  propLid: number;
  propRibbon: number;
  card: number;
  cardInk: number;
  accent: number;
  sleeve: number;
  lightWarm: number;
  sky: number;
  /** Christmas kit slots (Stage 2 pass 2): evergreen foliage, antique brass/gold metal, burgundy/red
   *  berry and ornament accent, two gift papers, and the amber of small warm bulbs. */
  foliage: number;
  metal: number;
  berry: number;
  giftA: number;
  giftB: number;
  bulb: number;
  /** Christmas refinement accents (Stage 2 kit refinement): pale champagne gold and copper, used in small
   *  amounts (one bauble finish, bead garland, a ribbon). Older palettes give them neutral values. */
  champagne: number;
  copper: number;
  /** Christmas visual direction (Stage 2 reference pass): the field of the framed wall panels and the
   *  burgundy velvet of runners, bows and the tree skirt. Older palettes give them muted values. */
  panel: number;
  velvet: number;
}

/** Two warm TEST palettes for the component work, pending owner approval. Catalogue designs will have
 *  their own approved palettes. The Stage 1 blue "Lagoon evening" palette is retired (owner decision,
 *  Stage 2). Marigold changes from Stage 1: sleeve slate blue 0x5d6b86 -> warm charcoal 0x4d4045, key
 *  light 0xffc58a -> 0xffd2a3 (less orange cast on skin and walls). */
export const PALETTES: readonly Palette[] = [
  {
    id: 'marigold-dusk', label: 'Marigold dusk', approval: 'test-pending-approval',
    wall: 0xe9d3b4, wallTrim: 0x8a4b2a, floor: 0x9a6a45, rug: 0x9e2f3c, tableWood: 0x6b3b22,
    tableCloth: 0xc9412f, propBase: 0xd99a2b, propLid: 0xf0c25a, propRibbon: 0x8f1d2c,
    card: 0xfff4de, cardInk: 0x5a2410, accent: 0xf2a33a, sleeve: 0x4d4045, lightWarm: 0xffd2a3, sky: 0x2b1d3a,
    foliage: 0x355a3a, metal: 0xc49a4a, berry: 0x8f1d2c, giftA: 0x2f5a44, giftB: 0x9a2a32, bulb: 0xffc070, champagne: 0xd8c08a, copper: 0xb0643a, panel: 0xc98a5a, velvet: 0x8f1d2c,
  },
  {
    // restrained: warm ivory walls, walnut wood, muted-rose runner, burgundy box with antique-gold ribbon
    id: 'ivory-walnut', label: 'Ivory & walnut', approval: 'test-pending-approval',
    wall: 0xeee3cf, wallTrim: 0x5a3a28, floor: 0x76503a, rug: 0x6e2430, tableWood: 0x4f3222,
    tableCloth: 0xb98078, propBase: 0x6d1f2b, propLid: 0x84303c, propRibbon: 0xc9a35a,
    card: 0xfbf4e6, cardInk: 0x3d2418, accent: 0xb8924a, sleeve: 0x463c36, lightWarm: 0xffe4c4, sky: 0x241a20,
    foliage: 0x2e4c38, metal: 0xb8924a, berry: 0x6d1f2b, giftA: 0x2b4a3a, giftB: 0x6d1f2b, bulb: 0xffcc88, champagne: 0xd6c39a, copper: 0xa0603c, panel: 0xd9c8ae, velvet: 0x6d1f2b,
  },
];

/** Christmas kit test palette (kit review route only, pending owner approval): walnut and natural wood,
 *  deep evergreen, burgundy with restrained red, warm ivory, antique brass, amber light. */
export const CHRISTMAS_PALETTE: Palette = {
  id: 'christmas-evergreen', label: 'Evergreen & brass', approval: 'test-pending-approval',
  wall: 0xe6dac4, wallTrim: 0x5b3a26, floor: 0x7a5236, rug: 0x5e1c26, tableWood: 0x4e3020,
  tableCloth: 0x2c4636, propBase: 0x6f1e2a, propLid: 0x84303c, propRibbon: 0xb8924a,
  card: 0xf8efdc, cardInk: 0x3a2216, accent: 0xb08a48, sleeve: 0x463c36, lightWarm: 0xffd6a0, sky: 0x141a26,
  foliage: 0x2f5a3e, metal: 0xb08a48, berry: 0x7a1f2b, giftA: 0x2c4a3a, giftB: 0x7a2230, bulb: 0xffbf6a,
  champagne: 0xcdb98c, copper: 0xa5603a, panel: 0x7a2a30, velvet: 0x6a1a26,
};

/** Christmas refinement test palette (kit review route only, pending owner approval). Luminous evening:
 *  saturated cranberry in large areas (rug, gifts, ribbons, baubles), deep evergreen, warm ivory walls and
 *  paper as breathing room, golden brass, deep walnut, pale golden bulbs, champagne and copper accents.
 *  Values are rendered averages (the kit route normalises its texture patterns) and were judged on the
 *  rendered result; they are starting points, not final art. */
export const CHRISTMAS_LUMINOUS_PALETTE: Palette = {
  id: 'christmas-luminous', label: 'Cranberry & gold evening', approval: 'test-pending-approval',
  wall: 0xf2e9d8, wallTrim: 0x3e2416, floor: 0x5a3824, rug: 0x8e1529, tableWood: 0x56321f,
  tableCloth: 0x1c4a30, propBase: 0x861426, propLid: 0x961a2e, propRibbon: 0xe0b45a,
  card: 0xfaf0da, cardInk: 0x3a1c12, accent: 0xd2a04a, sleeve: 0x463c36, lightWarm: 0xffe6c0, sky: 0x0c1830,
  foliage: 0x1c5434, metal: 0xe4b456, berry: 0xb3162f, giftA: 0x17573a, giftB: 0xa8152e, bulb: 0xffcf78,
  champagne: 0xf0dcae, copper: 0xc8703e, panel: 0x6c1322, velvet: 0x420812,
};
export const KIT_PALETTES: readonly Palette[] = [CHRISTMAS_LUMINOUS_PALETTE, CHRISTMAS_PALETTE, ...PALETTES];

export interface MusicTrack {
  id: string;
  label: string;
  /** Documented source of the audio. Both tracks are synthesised in code (src/app/audio.ts). */
  source: string;
}

export const MUSIC: readonly MusicTrack[] = [
  { id: 'bells-loop', label: 'Soft bells', source: 'Generated in the browser by src/app/audio.ts (original, no external recording)' },
  { id: 'warm-pad', label: 'Warm pad', source: 'Generated in the browser by src/app/audio.ts (original, no external recording)' },
];

/** Sample invitation text. Fictional sample details for the comparison only. */
export interface InvitationText {
  heading: string;
  hosts: string;
  occasion: string;
  date: string;
  time: string;
  venue: string;
  note: string;
}

export const SAMPLE_TEXT: InvitationText = {
  heading: 'You are invited',
  hosts: 'Asha & Ravi (sample)',
  occasion: 'An evening of light and music',
  date: 'Saturday 14 November 2026',
  time: '7:00 pm',
  venue: 'Sample Hall, Port Louis',
  note: 'Sample details for the graphics comparison',
};

/** Runtime invitation configuration: the same concept will later carry customer selections. */
export interface InvitationConfig {
  templateId: string;
  templateVersion: string;
  treatment: TreatmentId;
  paletteId: string;
  musicId: string;
  text: InvitationText;
}

export const DEFAULT_CONFIG: InvitationConfig = {
  templateId: TEMPLATE.id,
  templateVersion: TEMPLATE.version,
  treatment: 'pixel',
  paletteId: PALETTES[0].id,
  musicId: MUSIC[0].id,
  text: SAMPLE_TEXT,
};

const CONFIG_KEYS = ['templateId', 'templateVersion', 'treatment', 'paletteId', 'musicId', 'text'] as const;
const TEXT_KEYS = Object.keys(SAMPLE_TEXT) as (keyof InvitationText)[];
export const TEXT_MAX = 80;

export type ConfigResult = { ok: true; config: InvitationConfig } | { ok: false; errors: string[] };

/** Validate an untrusted configuration object. Unsupported fields and values are errors, not ignored. */
export function parseConfig(input: unknown): ConfigResult {
  const errors: string[] = [];
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return { ok: false, errors: ['config must be an object'] };
  const o = input as Record<string, unknown>;
  for (const k of Object.keys(o)) if (!(CONFIG_KEYS as readonly string[]).includes(k)) errors.push(`unsupported field: ${k}`);
  if (o.templateId !== TEMPLATE.id) errors.push(`templateId must be ${TEMPLATE.id}`);
  if (o.templateVersion !== TEMPLATE.version) errors.push(`templateVersion must be ${TEMPLATE.version}`);
  if (!TREATMENT_IDS.includes(o.treatment as TreatmentId)) errors.push('unknown treatment');
  if (!PALETTES.some((p) => p.id === o.paletteId)) errors.push('unknown paletteId');
  if (!MUSIC.some((m) => m.id === o.musicId)) errors.push('unknown musicId');
  const t = o.text;
  if (typeof t !== 'object' || t === null || Array.isArray(t)) errors.push('text must be an object');
  else {
    const tr = t as Record<string, unknown>;
    for (const k of Object.keys(tr)) if (!(TEXT_KEYS as string[]).includes(k)) errors.push(`unsupported text field: ${k}`);
    for (const k of TEXT_KEYS) {
      const v = tr[k];
      if (typeof v !== 'string') errors.push(`text.${k} must be a string`);
      else if (v.length > TEXT_MAX) errors.push(`text.${k} longer than ${TEXT_MAX}`);
    }
  }
  if (errors.length) return { ok: false, errors };
  return { ok: true, config: input as InvitationConfig };
}

/** Any known palette: the comparison palettes and the Christmas kit/demonstration test palettes. Customer
 *  configuration validation (parseConfig) still accepts only PALETTES. */
export function paletteById(id: string): Palette {
  const p = PALETTES.find((x) => x.id === id) ?? KIT_PALETTES.find((x) => x.id === id);
  if (!p) throw new Error(`unknown palette ${id}`);
  return p;
}
