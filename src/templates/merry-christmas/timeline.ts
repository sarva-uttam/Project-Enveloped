// Merry Christmas template: the journey's explicit state machine (pure logic, no rendering).
//
// Beat order follows the clarifications report (16 November 2026), which supersedes conflicting older
// questionnaire answers and artwork. Its tap sequence is the working interpretation (proposed, not yet a
// confirmed extra interaction): 1 start tap "Step inside"; 2 pickup tap on the closed gift (the first tap
// stop within the journey); 3 the box opens automatically in the hands; 4 envelope tap launches the magical
// flight. Scenic pauses are automatic. Closing the invitation is the reading view's own Close (X).
//
// Taps are accepted only at tap beats; repeated taps cannot start an action twice. Every duration is data
// (MERRY_BEATS) so the owner can direct the timing.

export type Beat =
  | 'intro'          // porch, gaze on the closed door; "Step inside" at the doormat
  | 'approachDoor'   // walk within natural reach of the door
  | 'push'           // right palm pushes the door inward; camera pauses during the push
  | 'enter'          // pass through once there is clearance; look right at the sofa
  | 'lookTree'       // slowly left to the tree
  | 'window'         // brief pause at the window
  | 'toFire'         // curved route to the fireplace, scanning the tree from star to base and gifts
  | 'sit'            // small forward lean, uneven dip, subtle settling adjustment
  | 'watch'          // look at the fire
  | 'pokerReach'     // look right, reach, grip the brass handle, lift it free
  | 'poke'           // tip toward the hearth, a few short controlled pushes
  | 'pokerLower'     // withdraw, lower the poker out of view as attention shifts left
  | 'twinkle'        // only now does the selected gift twinkle
  | 'rise'           // stand up
  | 'toGift'         // approach the gift among the other presents
  | 'awaitPickup'    // TAP the closed box
  | 'kneel'          // bend and extend both hands
  | 'grip'           // grip opposite sides near the base
  | 'lift'           // lift clear, palms slide under, straighten, hold at chest height tilted
  | 'untie'          // automatic: loosen the ribbon
  | 'openLid'        // automatic: open the lid; small local confetti pop; envelope visible
  | 'awaitEnvelope'  // TAP the box or envelope
  | 'flight'         // envelope jumps out, flap opens, flips, darts, exits, drops from above; camera startles up
  | 'card'           // the cream card comes out of the envelope and settles for reading
  | 'reading'        // scrollable invitation; Close (X) lowers it
  | 'lower'          // the paper lowers; the room view returns
  | 'toSeat'         // turn to the fireplace, short continuous move
  | 'sitEnd'         // settle into the seated view again
  | 'ending';        // facing the flames; occasional gaze shifts and fire-tending; Replay, Eye, RSVP

export const BEAT_ORDER: readonly Beat[] = [
  'intro', 'approachDoor', 'push', 'enter', 'lookTree', 'window', 'toFire', 'sit', 'watch', 'pokerReach', 'poke', 'pokerLower',
  'twinkle', 'rise', 'toGift', 'awaitPickup', 'kneel', 'grip', 'lift', 'untie', 'openLid', 'awaitEnvelope', 'flight', 'card',
  'reading', 'lower', 'toSeat', 'sitEnd', 'ending',
];

/** Durations in seconds (0 = waits: a tap, the reader's Close, or forever for the ending). */
export const MERRY_BEATS: Record<Beat, number> = {
  intro: 0, approachDoor: 2.8, push: 2.6, enter: 3.8, lookTree: 3.0, window: 3.8, toFire: 8.0, sit: 2.2, watch: 1.8,
  pokerReach: 2.1, poke: 2.8, pokerLower: 2.2, twinkle: 2.2, rise: 1.6, toGift: 2.6, awaitPickup: 0, kneel: 1.5, grip: 0.8,
  lift: 2.4, untie: 1.7, openLid: 1.6, awaitEnvelope: 0, flight: 4.4, card: 1.6, reading: 0, lower: 0.9, toSeat: 2.6, sitEnd: 2.2,
  ending: 0,
};

/** Beats that wait for a guest tap, and the beat each tap starts. */
export const TAP_BEATS: Partial<Record<Beat, Beat>> = { intro: 'approachDoor', awaitPickup: 'kneel', awaitEnvelope: 'flight' };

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
