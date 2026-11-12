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
  approval: 'comparison-only';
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
}

export const PALETTES: readonly Palette[] = [
  {
    id: 'marigold-dusk', label: 'Marigold dusk', approval: 'comparison-only',
    wall: 0xe9d3b4, wallTrim: 0x8a4b2a, floor: 0x9a6a45, rug: 0x9e2f3c, tableWood: 0x6b3b22,
    tableCloth: 0xc9412f, propBase: 0xd99a2b, propLid: 0xf0c25a, propRibbon: 0x8f1d2c,
    card: 0xfff4de, cardInk: 0x5a2410, accent: 0xf2a33a, sleeve: 0x5d6b86, lightWarm: 0xffc58a, sky: 0x2b1d3a,
  },
  {
    id: 'lagoon-evening', label: 'Lagoon evening', approval: 'comparison-only',
    wall: 0xcfe0dc, wallTrim: 0x24555e, floor: 0x6e7f86, rug: 0x1f6f78, tableWood: 0x4a3a33,
    tableCloth: 0x2f8f95, propBase: 0x3c6fa8, propLid: 0x8fc3e0, propRibbon: 0xe8b04a,
    card: 0xf4fbff, cardInk: 0x173a52, accent: 0x7fd6c7, sleeve: 0x8a6a5a, lightWarm: 0xffe2b8, sky: 0x10263a,
  },
];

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

export function paletteById(id: string): Palette {
  const p = PALETTES.find((x) => x.id === id);
  if (!p) throw new Error(`unknown palette ${id}`);
  return p;
}
