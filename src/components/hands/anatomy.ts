// Hands component: anatomy of one arm in its BIND space (pure data, no three.js objects, no styling).
//
// Bind space (right arm; the left arm mirrors x): metres, the elbow at the origin, the forearm along +Y
// towards the fingers, the BACK of the hand facing +Z and the palm facing -Z, the thumb on the -X side.
// The fingers are straight and slightly splayed in the bind pose (so neighbouring fingers never touch while
// the surface is built); every pose is a rotation away from this.
//
// Proportions are an adult male hand and forearm (hand length ~0.20 m, breadth across the knuckles
// ~0.087 m, forearm 0.265 m elbow-to-wrist), chosen from typical anthropometric ranges, not measured from
// the reference videos (generated footage has no scale).

export type V3 = [number, number, number];

export const FINGERS = ['index', 'middle', 'ring', 'little'] as const;
export type Finger = typeof FINGERS[number];

export interface FingerSpec {
  /** Knuckle (MCP joint) centre relative to the wrist joint. */
  mcp: V3;
  /** Phalanx lengths: proximal, middle, distal (the distal one ends at the fingertip). */
  len: [number, number, number];
  /** Radius at the knuckle, at the PIP joint, at the DIP joint and at the tip. */
  r: [number, number, number, number];
  /** Splay in the bind pose (degrees about the hand normal, + = towards the thumb). */
  bindAbd: number;
}

export interface ThumbSpec {
  /** Base (CMC joint) relative to the wrist joint. */
  cmc: V3;
  /** Bind direction of the thumb metacarpal (normalised at use). */
  dir: V3;
  /** Direction the thumbnail faces in the bind pose (orthogonalised against dir at use). */
  nail: V3;
  len: [number, number, number];
  r: [number, number, number, number];
}

export interface Anatomy {
  upper: number;
  fore: number;
  /** Forearm half-widths (x across, z through) at the elbow, the widest point, and the wrist. */
  foreR: { elbow: [number, number]; belly: [number, number]; bellyAt: number; wrist: [number, number] };
  /** Palm half-widths at the wrist crease, mid palm and the knuckle line; distance wrist -> knuckle line. */
  palm: { wrist: [number, number]; mid: [number, number]; knuckle: [number, number]; length: number; centreX: number };
  fingers: Record<Finger, FingerSpec>;
  thumb: ThumbSpec;
}

/** Adult male defaults. Scale the whole arm with `scaleAnatomy`. */
export const ADULT_MALE: Anatomy = {
  upper: 0.3,
  fore: 0.265,
  foreR: { elbow: [0.04, 0.037], belly: [0.043, 0.036], bellyAt: 0.07, wrist: [0.03, 0.02] },
  palm: { wrist: [0.031, 0.017], mid: [0.04, 0.0155], knuckle: [0.0435, 0.0135], length: 0.097, centreX: 0.0005 },
  fingers: {
    index: { mcp: [-0.0265, 0.094, 0.001], len: [0.045, 0.026, 0.021], r: [0.0098, 0.0089, 0.008, 0.0071], bindAbd: 7 },
    middle: { mcp: [-0.0085, 0.098, 0.0015], len: [0.049, 0.03, 0.023], r: [0.0101, 0.0092, 0.0082, 0.0073], bindAbd: 1 },
    ring: { mcp: [0.0105, 0.094, 0.001], len: [0.046, 0.028, 0.022], r: [0.0094, 0.0086, 0.0077, 0.0068], bindAbd: -5 },
    little: { mcp: [0.0275, 0.085, 0.0], len: [0.035, 0.021, 0.019], r: [0.0083, 0.0076, 0.0069, 0.0061], bindAbd: -12 },
  },
  thumb: {
    cmc: [-0.019, 0.022, -0.009],
    dir: [-0.55, 0.83, -0.09],
    nail: [-0.76, -0.04, 0.65],
    len: [0.047, 0.033, 0.028],
    r: [0.0138, 0.0118, 0.0106, 0.0089],
  },
};

/** Uniformly scaled copy (e.g. 0.93 for a smaller adult). */
export function scaleAnatomy(a: Anatomy, k: number): Anatomy {
  const s = (v: number): number => v * k;
  const s3 = (v: V3): V3 => [v[0] * k, v[1] * k, v[2] * k];
  const s2 = (v: [number, number]): [number, number] => [v[0] * k, v[1] * k];
  const fingers = Object.fromEntries(FINGERS.map((f) => {
    const x = a.fingers[f];
    return [f, { mcp: s3(x.mcp), len: x.len.map(s) as FingerSpec['len'], r: x.r.map(s) as FingerSpec['r'], bindAbd: x.bindAbd }];
  })) as Record<Finger, FingerSpec>;
  return {
    upper: s(a.upper), fore: s(a.fore),
    foreR: { elbow: s2(a.foreR.elbow), belly: s2(a.foreR.belly), bellyAt: s(a.foreR.bellyAt), wrist: s2(a.foreR.wrist) },
    palm: { wrist: s2(a.palm.wrist), mid: s2(a.palm.mid), knuckle: s2(a.palm.knuckle), length: s(a.palm.length), centreX: s(a.palm.centreX) },
    fingers,
    thumb: { ...a.thumb, cmc: s3(a.thumb.cmc), len: a.thumb.len.map(s) as ThumbSpec['len'], r: a.thumb.r.map(s) as ThumbSpec['r'] },
  };
}

// ------------------------------------------------------------------------------------------ joint limits
// Degrees. Flexion is positive towards the palm. Abduction is positive towards the thumb. Ranges are typical
// active ranges of motion, slightly reduced so poses stay comfortable rather than extreme.

export const LIMITS = {
  /** Elbow flexion (0 = straight). */
  elbow: [0, 150],
  /** Forearm rotation from the bind pose (0 = palm facing the elbow's flexion side, i.e. supinated);
   *  positive pronates. Shared half-and-half by the mid-forearm twist bone and the hand bone. */
  twist: [-15, 185],
  /** Wrist flexion (+, palm-ward) / extension (-). */
  wristFlex: [-70, 75],
  /** Wrist deviation: radial (+, towards the thumb) / ulnar (-). */
  wristDev: [-35, 25],
  mcp: [-20, 90],
  pip: [0, 105],
  dip: [-5, 80],
  /** Finger abduction range around the finger's anatomical neutral (bindAbd). */
  abd: [-12, 14],
  /** Thumb base sweep in the palm plane: - opens away from the index finger, + crosses towards the little finger. */
  thumbCmcFlex: [-18, 50],
  /** Thumb base lifted away from the palm plane (palmar abduction). */
  thumbCmcAbd: [-14, 55],
  /** Thumb axial roll (pronation: the pad turns to face the fingers). */
  thumbCmcRoll: [-10, 45],
  thumbMcp: [-10, 60],
  thumbIp: [-15, 80],
} as const satisfies Record<string, readonly [number, number]>;

export type LimitKey = keyof typeof LIMITS;

export const clampLimit = (k: LimitKey, v: number): number => Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], v));
