// Action trigger: a floor-area trigger with ONE activation per run and a single action-start event.
//
// Detection is separate from the response: whoever listens decides what the action is. Exploration calls
// `check(x, z)` every frame (entering the area activates it; looking at it does not); a directed journey can call
// `start('journey')` directly. Either way the first call wins and later calls are refused until `reset()` re-arms
// it, so the two can never start the action twice.

export type TriggerSource = 'exploration' | 'journey' | 'development';

export interface ActionStartEvent {
  /** Which caller started it. */
  source: TriggerSource;
  /** Where the guest stood (x, z) when it started, if known. */
  at: [number, number] | null;
  /** Milliseconds since the page loaded (performance.now()). */
  time: number;
  /** 1-based count of activations since the page loaded (resets do not reset it). */
  n: number;
}

export interface TriggerArea { x: number; z: number; radius: number }

export class ActionTrigger {
  armed = true;
  /** Every activation so far (development record). */
  readonly events: ActionStartEvent[] = [];
  private readonly listeners = new Set<(e: ActionStartEvent) => void>();

  constructor(public area: TriggerArea) {}

  /** Listen for the action start; returns an unsubscribe function. */
  onStart(fn: (e: ActionStartEvent) => void): () => void { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }

  /** True when a floor position (x, z) is inside the area. */
  contains(x: number, z: number): boolean { return Math.hypot(x - this.area.x, z - this.area.z) <= this.area.radius; }

  /** Exploration: activate when the guest's position enters the area (one activation per run). */
  check(x: number, z: number): boolean {
    return this.armed && this.contains(x, z) ? this.start('exploration', [x, z]) : false;
  }

  /** Start the action from any caller; refused (false) once it has started, until reset. */
  start(source: TriggerSource, at: [number, number] | null = null): boolean {
    if (!this.armed) return false;
    this.armed = false;
    const e: ActionStartEvent = { source, at, time: performance.now(), n: this.events.length + 1 };
    this.events.push(e);
    for (const fn of [...this.listeners]) fn(e);
    return true;
  }

  /** Re-arm for another run (replay or reset). */
  reset(): void { this.armed = true; }
}
