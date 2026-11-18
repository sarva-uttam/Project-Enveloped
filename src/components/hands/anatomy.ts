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
  // a gentle taper: fullest a third of the way down, flattening towards a broad wrist
  foreR: { elbow: [0.039, 0.036], belly: [0.042, 0.035], bellyAt: 0.08, wrist: [0.0315, 0.0215] },
  // the palm stays nearly as thick as the wrist at its heel (no pinch between them)
  palm: { wrist: [0.0335, 0.0195], mid: [0.041, 0.0172], knuckle: [0.0435, 0.0148], length: 0.097, centreX: 0.0005 },
  // fingers slightly shorter and fuller than the first version, with fuller pads at the tips; lengths and
  // thicknesses vary per finger (middle longest, ring close to index, little short and slim)
  fingers: {
    index: { mcp: [-0.0265, 0.094, 0.001], len: [0.043, 0.0245, 0.0205], r: [0.0104, 0.0096, 0.0087, 0.0079], bindAbd: 7 },
    middle: { mcp: [-0.0085, 0.098, 0.0015], len: [0.0465, 0.0285, 0.022], r: [0.0107, 0.0099, 0.0089, 0.0081], bindAbd: 1 },
    ring: { mcp: [0.0105, 0.094, 0.001], len: [0.0445, 0.0265, 0.021], r: [0.0101, 0.0093, 0.0084, 0.0076], bindAbd: -5 },
    little: { mcp: [0.0275, 0.0855, 0.0], len: [0.0345, 0.02, 0.0185], r: [0.0089, 0.0082, 0.0075, 0.0068], bindAbd: -11 },
  },
  // thumb base a little lower and more palmar (it opposes from in front of the palm, not from its edge)
  thumb: {
    cmc: [-0.0185, 0.02, -0.011],
    dir: [-0.53, 0.84, -0.12],
    nail: [-0.76, -0.04, 0.65],
    len: [0.045, 0.031, 0.027],
    r: [0.0142, 0.0122, 0.011, 0.0094],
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
