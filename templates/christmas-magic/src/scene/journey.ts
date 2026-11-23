// The journey's explicit state machine. Pure logic, no rendering: phase, phase time, prop owner and
// counters. Guest taps are accepted only at interaction beats; repeated taps cannot duplicate an action.
import { TIMING } from '../config/timing';

export type Phase =
  | 'intro' | 'arrive' | 'approach' | 'handsIn' | 'awaitPickup' | 'reach' | 'grip' | 'lift' | 'reveal'
  | 'awaitPlace' | 'carry' | 'place' | 'release' | 'withdraw' | 'done';

export type Owner = 'table' | 'hands';
export type JourneyEvent =
  | { type: 'phase'; phase: Phase }
  | { type: 'attach' } // prop ownership table -> hands (world transform preserved)
  | { type: 'detach' } // prop ownership hands -> table
  | { type: 'start' } // the intentional gesture that starts audio
  | { type: 'reveal' };

/** Timed phases and what follows them. Await phases and intro/done have no duration. */
const NEXT: Partial<Record<Phase, { dur: number; next: Phase }>> = {
  // the door-opening arrival beat (designs with an entrance only; the Stage 1 room starts at the approach)
  arrive: { dur: TIMING.arrive, next: 'approach' },
  approach: { dur: TIMING.approach, next: 'handsIn' },
  handsIn: { dur: TIMING.handsIn, next: 'awaitPickup' },
  reach: { dur: TIMING.reach, next: 'grip' },
  grip: { dur: TIMING.grip, next: 'lift' },
  lift: { dur: TIMING.lift, next: 'reveal' },
  reveal: { dur: TIMING.reveal, next: 'awaitPlace' },
  carry: { dur: TIMING.carry, next: 'place' },
  place: { dur: TIMING.place, next: 'release' },
  release: { dur: TIMING.release, next: 'withdraw' },
  withdraw: { dur: TIMING.withdraw, next: 'done' },
};

/** The tap beats: phase -> phase a tap starts. */
const TAP: Partial<Record<Phase, Phase>> = { intro: 'approach', awaitPickup: 'reach', awaitPlace: 'carry' };

/** Phase durations: the shared defaults, optionally overridden per prop demonstration. */
export type Durations = Partial<Record<Phase, number>>;
export function phaseDuration(p: Phase, over?: Durations): number { return NEXT[p] ? (over?.[p] ?? NEXT[p]!.dur) : 0; }
export function isTapBeat(p: Phase): boolean { return p in TAP; }

export interface JourneyOptions {
  /** The start tap opens the door first (an 'arrive' beat) instead of starting the approach. */
  arrival?: boolean;
}

export class Journey {
  /** Per-prop (or per-design) overrides of the phase durations (the box uses the shared defaults). */
  constructor(readonly durations: Durations = {}, readonly options: JourneyOptions = {}) {}

  phase: Phase = 'intro';
  /** Seconds since the current phase began (unpaused time only). */
  t = 0;
  owner: Owner = 'table';
  readonly counts = { pickups: 0, reveals: 0, places: 0, taps: 0, ignoredTaps: 0, starts: 0 };

  /** Normalised progress through the current timed phase (1 for untimed phases). */
  get k(): number { const d = phaseDuration(this.phase, this.durations); return d > 0 ? Math.min(1, this.t / d) : 1; }

  /** Guest tap. Returns the events it caused (empty when the tap is not at a beat). */
  tap(): JourneyEvent[] {
    this.counts.taps++;
    const to = this.phase === 'intro' && this.options.arrival ? 'arrive' : TAP[this.phase];
    if (!to) { this.counts.ignoredTaps++; return []; }
    const ev: JourneyEvent[] = [];
    if (this.phase === 'intro') { this.counts.starts++; ev.push({ type: 'start' }); }
    this.enter(to, ev);
    return ev;
  }

  /** Advance unpaused time; crosses as many phase boundaries as dt covers. */
  advance(dt: number): JourneyEvent[] {
    const ev: JourneyEvent[] = [];
    if (!(dt > 0)) return ev;
    this.t += dt;
    for (let guard = 0; guard < 32; guard++) {
      const n = NEXT[this.phase];
      const dur = n ? (this.durations[this.phase] ?? n.dur) : 0;
      if (!n || this.t < dur) break;
      const over = this.t - dur;
      this.leave(this.phase, ev);
      this.enter(n.next, ev);
      this.t = over;
    }
    return ev;
  }

  /** Replay: everything back to the entrance, prop on the table, counters for actions kept for tests. */
  reset(): JourneyEvent[] {
    const ev: JourneyEvent[] = [];
    if (this.owner === 'hands') { this.owner = 'table'; ev.push({ type: 'detach' }); }
    this.phase = 'intro';
    this.t = 0;
    ev.push({ type: 'phase', phase: 'intro' });
    return ev;
  }

  private leave(p: Phase, ev: JourneyEvent[]): void {
    if (p === 'grip') { this.owner = 'hands'; this.counts.pickups++; ev.push({ type: 'attach' }); }
    if (p === 'place') { this.owner = 'table'; this.counts.places++; ev.push({ type: 'detach' }); }
  }

  private enter(p: Phase, ev: JourneyEvent[]): void {
    this.phase = p;
    this.t = 0;
    ev.push({ type: 'phase', phase: p });
    if (p === 'reveal') { this.counts.reveals++; ev.push({ type: 'reveal' }); }
  }
}
