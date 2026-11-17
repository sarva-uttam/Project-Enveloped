// Merry Christmas template: the journey's explicit state machine (pure logic, no rendering).
//
// Beat order follows the clarifications report (16 November 2026), which supersedes conflicting older
// questionnaire answers and artwork. Its tap sequence is the working interpretation (proposed, not yet a
// confirmed extra interaction): 1 start tap "Step inside"; 2 pickup tap on the closed gift (the first tap
// stop within the journey); 3 the box opens automatically in the hands; 4 envelope tap launches the magical
// flight. Scenic moments are automatic (the room is admired while walking, refinement direction 16 November
// 2026). Closing the invitation is the reading view's own Close (X).
//
// Taps are accepted only at tap beats; repeated taps cannot start an action twice. Every duration is data
// (MERRY_BEATS) so the owner can direct the timing.

export type Beat =
  | 'intro'          // porch, gaze on the closed door; "Step inside" at the doormat
  | 'approachDoor'   // slow approach to the knob side of the door (time to appreciate the porch)
  | 'reachKnob'      // right hand reaches the knob (left side), fingers close round it, the wrist turns it
  | 'openDoor'       // the hand guides the door inward (hinges on the right), releases, withdraws
  | 'walk'           // ONE continuous walk from the doorway to the fireside, admiring the room while moving
  | 'sit'            // eases onto the cushion: small forward lean, uneven dip, settling adjustment
  | 'watch'          // look at the fire
  | 'pokerReach'     // look right, reach, fingers close round the brass handle, lift it free
  | 'poke'           // the tip meets one log: a few short pushes, the log shifts, a few embers
  | 'pokerLower'     // withdraw, lower the poker out of view as attention shifts left to the gift
  | 'twinkle'        // only now does the selected gift twinkle (on its footstool, within reach)
  | 'awaitPickup'    // TAP the closed box
  | 'lean'           // still seated: lean toward the footstool, both hands come forward
  | 'grip'           // grip opposite sides near the base
  | 'lift'           // lift clear (closed), palms slide under, bring it toward the viewer and settle
  | 'untie'          // automatic: the bow loosens, the bands slide off the edges, the ribbon falls away
  | 'openLid'        // automatic: the lid opens (the other hand keeps supporting); small confetti pop
  | 'awaitEnvelope'  // TAP the box or envelope
  | 'flight'         // the envelope escapes, curls through the scene, settles at a slight diagonal
  | 'extract'        // it inches closer, the flap opens, the folded letter slides out and separates
  | 'unfold'         // the letter unfolds with a magical rise, then glides toward the guest to the reading place
  | 'arrive'         // it rests where the reading paper lies; the live paper fades in over it (the handover)
  | 'reading'        // scrollable invitation; Close (X) lowers it
  | 'lower'          // the paper lowers; the gaze settles back on the fire
  | 'ending';        // facing the flames; occasional gaze shifts and fire-tending; Replay, Eye, RSVP

export const BEAT_ORDER: readonly Beat[] = [
  'intro', 'approachDoor', 'reachKnob', 'openDoor', 'walk', 'sit', 'watch', 'pokerReach', 'poke', 'pokerLower', 'twinkle',
  'awaitPickup', 'lean', 'grip', 'lift', 'untie', 'openLid', 'awaitEnvelope', 'flight', 'extract', 'unfold', 'arrive', 'reading',
  'lower', 'ending',
];

/** Durations in seconds (0 = waits: a tap, the reader's Close, or forever for the ending). */
export const MERRY_BEATS: Record<Beat, number> = {
  intro: 0, approachDoor: 3.4, reachKnob: 1.3, openDoor: 2.0, walk: 17, sit: 2.6, watch: 1.6, pokerReach: 2.1, poke: 3.0,
  pokerLower: 2.2, twinkle: 2.2, awaitPickup: 0, lean: 1.3, grip: 0.9, lift: 2.8, untie: 2.8, openLid: 1.7, awaitEnvelope: 0,
  flight: 3.6, extract: 2.4, unfold: 2.2, arrive: 1.2, reading: 0, lower: 1.8, ending: 0,
};

/** Beats that wait for a guest tap, and the beat each tap starts. */
export const TAP_BEATS: Partial<Record<Beat, Beat>> = { intro: 'approachDoor', awaitPickup: 'lean', awaitEnvelope: 'flight' };

export type TimelineEvent =
  | { type: 'beat'; beat: Beat }
  | { type: 'start' } // the intentional gesture that starts the audio
  | { type: 'pickup' } // the gift passes from its base present to the hands
  | { type: 'reveal' } // the envelope flight starts
  | { type: 'read' } // the reading view is up
  | { type: 'closed' }; // the reading view was closed

export class Timeline {
  beat: Beat = 'intro';
  /** Seconds into the current beat (unpaused time only). */
  t = 0;
  readonly counts = { starts: 0, pickups: 0, reveals: 0, closes: 0, taps: 0, ignoredTaps: 0 };

  constructor(readonly durations: Record<Beat, number> = MERRY_BEATS) {}

  get duration(): number { return this.durations[this.beat]; }
  /** Normalised progress through a timed beat (1 for waiting beats). */
  get k(): number { const d = this.duration; return d > 0 ? Math.min(1, this.t / d) : 1; }
  get waiting(): boolean { return this.duration === 0; }
  isTapBeat(): boolean { return this.beat in TAP_BEATS; }

  tap(): TimelineEvent[] {
    this.counts.taps++;
    const to = TAP_BEATS[this.beat];
    if (!to) { this.counts.ignoredTaps++; return []; }
    const ev: TimelineEvent[] = [];
    if (this.beat === 'intro') { this.counts.starts++; ev.push({ type: 'start' }); }
    this.enter(to, ev);
    return ev;
  }

  /** The reading view's Close: only while reading. */
  close(): TimelineEvent[] {
    if (this.beat !== 'reading') return [];
    this.counts.closes++;
    const ev: TimelineEvent[] = [{ type: 'closed' }];
    this.enter('lower', ev);
    return ev;
  }

  advance(dt: number): TimelineEvent[] {
    const ev: TimelineEvent[] = [];
    if (!(dt > 0)) return ev;
    this.t += dt;
    for (let guard = 0; guard < 40; guard++) {
      const d = this.duration;
      if (d === 0 || this.t < d) break;
      const over = this.t - d;
      const next = BEAT_ORDER[BEAT_ORDER.indexOf(this.beat) + 1];
      if (!next) break;
      this.enter(next, ev);
      this.t = over;
    }
    return ev;
  }

  /** Jump straight to a beat (review presets and replay); `t` seconds into it. No side events. */
  seek(beat: Beat, t = 0): void { this.beat = beat; this.t = t; }

  reset(): TimelineEvent[] { this.beat = 'intro'; this.t = 0; return [{ type: 'beat', beat: 'intro' }]; }

  private enter(b: Beat, ev: TimelineEvent[]): void {
    this.beat = b;
    this.t = 0;
    ev.push({ type: 'beat', beat: b });
    if (b === 'grip') { this.counts.pickups++; ev.push({ type: 'pickup' }); }
    if (b === 'flight') { this.counts.reveals++; ev.push({ type: 'reveal' }); }
    if (b === 'reading') ev.push({ type: 'read' });
  }
}

/** Whether `a` comes at or after `b` in the journey. */
export function atOrAfter(a: Beat, b: Beat): boolean { return BEAT_ORDER.indexOf(a) >= BEAT_ORDER.indexOf(b); }
