// Hands component: finger and thumb poses (pure data and arithmetic, degrees, no three.js).
//
// A HandPose holds every finger and thumb joint angle explicitly, so any authored or solved pose can be
// stored, compared, interpolated and clamped to the joint limits. `shape()` builds one from a few intuitive
// controls (curl per finger, claw, spread, thumb opposition/curl/opening) for authoring.
import { FINGERS, clampLimit, type Finger } from './anatomy';

export interface FingerPose { mcp: number; pip: number; dip: number; /** Abduction around neutral, + towards the thumb. */ abd: number }
export interface ThumbPose { cmcFlex: number; cmcAbd: number; cmcRoll: number; mcp: number; ip: number }
export interface HandPose { index: FingerPose; middle: FingerPose; ring: FingerPose; little: FingerPose; thumb: ThumbPose }

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export function lerpPose(a: HandPose, b: HandPose, t: number): HandPose {
  const f = (x: FingerPose, y: FingerPose): FingerPose => ({ mcp: lerp(x.mcp, y.mcp, t), pip: lerp(x.pip, y.pip, t), dip: lerp(x.dip, y.dip, t), abd: lerp(x.abd, y.abd, t) });
  const th = (x: ThumbPose, y: ThumbPose): ThumbPose => ({ cmcFlex: lerp(x.cmcFlex, y.cmcFlex, t), cmcAbd: lerp(x.cmcAbd, y.cmcAbd, t), cmcRoll: lerp(x.cmcRoll, y.cmcRoll, t), mcp: lerp(x.mcp, y.mcp, t), ip: lerp(x.ip, y.ip, t) });
  return { index: f(a.index, b.index), middle: f(a.middle, b.middle), ring: f(a.ring, b.ring), little: f(a.little, b.little), thumb: th(a.thumb, b.thumb) };
}

/** Every joint clamped to LIMITS (a new object). */
export function clampPose(p: HandPose): HandPose {
  const f = (x: FingerPose): FingerPose => ({ mcp: clampLimit('mcp', x.mcp), pip: clampLimit('pip', x.pip), dip: clampLimit('dip', x.dip), abd: clampLimit('abd', x.abd) });
  const t = p.thumb;
  return {
    index: f(p.index), middle: f(p.middle), ring: f(p.ring), little: f(p.little),
    thumb: { cmcFlex: clampLimit('thumbCmcFlex', t.cmcFlex), cmcAbd: clampLimit('thumbCmcAbd', t.cmcAbd), cmcRoll: clampLimit('thumbCmcRoll', t.cmcRoll), mcp: clampLimit('thumbMcp', t.mcp), ip: clampLimit('thumbIp', t.ip) },
  };
}

/** Largest joint difference (degrees) between two poses: used to check transitions for snapping. */
export function poseDistance(a: HandPose, b: HandPose): number {
  let m = 0;
  for (const k of FINGERS) for (const j of ['mcp', 'pip', 'dip', 'abd'] as const) m = Math.max(m, Math.abs(a[k][j] - b[k][j]));
  for (const j of ['cmcFlex', 'cmcAbd', 'cmcRoll', 'mcp', 'ip'] as const) m = Math.max(m, Math.abs(a.thumb[j] - b.thumb[j]));
  return m;
}

/** Flat numeric form (21 values) for channel interpolation; `poseFromArray` reverses it. */
export function poseToArray(p: HandPose): number[] {
  const out: number[] = [];
  for (const k of FINGERS) out.push(p[k].mcp, p[k].pip, p[k].dip, p[k].abd);
  const t = p.thumb;
  out.push(t.cmcFlex, t.cmcAbd, t.cmcRoll, t.mcp, t.ip);
  return out;
}
export function poseFromArray(a: ArrayLike<number>, o = 0): HandPose {
  const f = (i: number): FingerPose => ({ mcp: a[o + i], pip: a[o + i + 1], dip: a[o + i + 2], abd: a[o + i + 3] });
  return { index: f(0), middle: f(4), ring: f(8), little: f(12), thumb: { cmcFlex: a[o + 16], cmcAbd: a[o + 17], cmcRoll: a[o + 18], mcp: a[o + 19], ip: a[o + 20] } };
}
export const POSE_SIZE = 21;

// ------------------------------------------------------------------------------------------ authoring

export interface ShapeControls {
  /** Curl 0..1 per finger (index, middle, ring, little); a single number applies to all. Negative values
   *  hyperextend the knuckle slightly (a flat, pressed hand). */
  curl: number | [number, number, number, number];
  /** 0 = curl rolls from the knuckle (a fist); 1 = knuckles straight while the finger joints bend (a claw). */
  claw?: number;
  /** -1 (fingers together) .. 0 (natural) .. 1 (spread wide). */
  spread?: number;
  /** Thumb: 0 = beside the index finger .. 1 = across the palm towards the little finger. */
  thumbOpp?: number;
  /** Thumb joints bent, 0..1. */
  thumbCurl?: number;
  /** Thumb swung away from the palm (palmar abduction), 0..1. */
  thumbOpen?: number;
}

/** Per-finger spread (degrees at spread = 1), + towards the thumb. */
const SPREAD: Record<Finger, number> = { index: 9, middle: 1.5, ring: -5, little: -10 };
/** Fingers move slightly out of step, never as one comb. */
const STAGGER: Record<Finger, number> = { index: 0.9, middle: 1.0, ring: 1.05, little: 1.1 };

export function fingerCurl(c: number, claw = 0, k = 1): Omit<FingerPose, 'abd'> {
  const cc = Math.max(-0.25, Math.min(1, c * k));
  if (cc < 0) return { mcp: cc * 60, pip: 0, dip: 0 };
  // fist: MCP leads; claw: PIP/DIP lead with the knuckle held straight
  const mcp = cc * 88 * (1 - claw * 0.85);
  const pip = cc * (98 + claw * 6);
  const dip = cc * (62 + claw * 14);
  return { mcp, pip, dip };
}

/** Build a pose from the authoring controls (clamped to the joint limits). */
export function shape(c: ShapeControls): HandPose {
  const curls = typeof c.curl === 'number' ? [c.curl, c.curl, c.curl, c.curl] : c.curl;
  const spread = c.spread ?? 0;
  const claw = c.claw ?? 0;
  const fingers = Object.fromEntries(FINGERS.map((f, i) => {
    // curled fingers converge (the fingertips gather) as a real fist does
    const converge = Math.max(0, curls[i]) * -SPREAD[f] * 0.35;
    return [f, { ...fingerCurl(curls[i], claw, STAGGER[f]), abd: SPREAD[f] * spread + converge }];
  })) as Record<Finger, FingerPose>;
  const opp = c.thumbOpp ?? 0.2, tc = c.thumbCurl ?? 0.2, open = c.thumbOpen ?? 0.3;
  // (mapping fitted to thumb-tip targets in hand space; see SHAPES)
  const thumb: ThumbPose = {
    cmcFlex: -12 + opp * 28,
    cmcAbd: open * 15,
    cmcRoll: -opp * 4,
    mcp: tc * 58,
    ip: tc * 72 - (1 - tc) * 6,
  };
  return clampPose({ ...fingers, thumb });
}

const withThumb = (p: HandPose, t: ThumbPose): HandPose => clampPose({ ...p, thumb: t });

/** Named authoring shapes (reference timestamps in docs/components/hands/README.md). The thumbs were fitted
 *  by search to target thumb-tip positions in hand space (e.g. the fist's tip resting over the middle
 *  phalanges of the index and middle fingers). */
export const SHAPES = {
  /** Relaxed: soft staggered curl, thumb resting beside the index finger. */
  relaxed: withThumb(shape({ curl: [0.22, 0.27, 0.32, 0.38], spread: 0.1 }), { cmcFlex: 9, cmcAbd: 0, cmcRoll: -5, mcp: 24, ip: 18 }),
  /** Fingers straight, natural spacing. */
  open: withThumb(shape({ curl: 0.03, spread: 0.2 }), { cmcFlex: -8, cmcAbd: 4, cmcRoll: 0, mcp: 2, ip: -3 }),
  /** Fingers spread wide (reference A 1.00 s). */
  spread: withThumb(shape({ curl: -0.05, spread: 0.9 }), { cmcFlex: -9, cmcAbd: -2, cmcRoll: 0, mcp: 4, ip: -4 }),
  /** Closed fist, the thumb resting across the curled index and middle fingers (reference A 2.00 s; fitted so
   *  the thumb touches the fingers without sinking into them). */
  fist: withThumb(shape({ curl: 1, claw: 0.05, spread: -0.3 }), { cmcFlex: 4, cmcAbd: 35, cmcRoll: 0, mcp: 55, ip: 60 }),
  /** Loose claw, fingertips gathered towards the thumb (reference A 0.04 s). */
  claw: withThumb(shape({ curl: [0.62, 0.66, 0.7, 0.74], claw: 0.55, spread: 0.0 }), { cmcFlex: 16, cmcAbd: 5, cmcRoll: 0, mcp: 40, ip: 16 }),
  /** Flat pressing hand, fingers together (palm on a surface). */
  flat: withThumb(shape({ curl: -0.05, spread: -0.6 }), { cmcFlex: -2, cmcAbd: 0, cmcRoll: 0, mcp: 0, ip: -5 }),
  /** Pre-grip: open and slightly cupped, ready to meet a surface (reference B 1.75 s). */
  preGrip: withThumb(shape({ curl: [0.12, 0.12, 0.14, 0.16], spread: 0.45 }), { cmcFlex: -6, cmcAbd: 10, cmcRoll: 0, mcp: 0, ip: -6 }),
} as const;
