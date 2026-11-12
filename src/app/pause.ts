// Pause reasons are independent (from Diva-2026 src/v3/pause.ts): returning to a visible tab never
// overrides an explicit pause, and resuming from an explicit pause does not run a hidden tab.
export type PauseReason = 'user' | 'hidden' | 'inspect';

export class PauseController {
  private readonly reasons = new Set<PauseReason>();
  private readonly listeners: ((paused: boolean) => void)[] = [];

  get paused(): boolean { return this.reasons.size > 0; }
  has(r: PauseReason): boolean { return this.reasons.has(r); }
  list(): PauseReason[] { return [...this.reasons]; }
  onChange(fn: (paused: boolean) => void): void { this.listeners.push(fn); }

  set(r: PauseReason, on: boolean): void {
    const was = this.paused;
    if (on) this.reasons.add(r); else this.reasons.delete(r);
    if (was !== this.paused) for (const fn of this.listeners) fn(this.paused);
  }

  clear(): void { const was = this.paused; this.reasons.clear(); if (was) for (const fn of this.listeners) fn(false); }
}
