// Merry Christmas template: the attendance DEMONSTRATION opened by the ending's right-hand button
// (refinement direction, 16 November 2026). Distinct from reading the invitation (the Eye button).
//
// Review-only: the guest can choose "Attending" or "Not attending", sees a clear local confirmation, can
// change the choice and close the panel. Nothing is sent anywhere: no network request, no storage, no guest
// identity. The panel says so plainly and never claims a response was sent or a host notified. The state
// lives in this object only and is cleared on replay. A future production RSVP (a later, separately approved
// stage) would replace `DemoRsvpStore` behind the same small interface; it must not be wired in here.
import { pixelButton } from './icons';

export type Attendance = 'attending' | 'not-attending';

/** Where a choice goes. The demonstration keeps it in memory only. */
export interface RsvpStore { readonly choice: Attendance | null; choose(c: Attendance | null): void; reset(): void }

export class DemoRsvpStore implements RsvpStore {
  choice: Attendance | null = null;
  choose(c: Attendance | null): void { this.choice = c; }
  reset(): void { this.choice = null; }
}

export const RSVP_TEXT = {
  dialog: 'Attendance (demonstration)',
  title: 'Will you join us?',
  demo: 'Demonstration only. Your choice stays on this screen and is not sent to the host.',
  attending: 'Attending',
  notAttending: 'Not attending',
  chose: { attending: 'You chose: Attending', 'not-attending': 'You chose: Not attending' } as Record<Attendance, string>,
  notSent: 'This is a demonstration: nothing has been sent.',
  change: 'Change choice',
  close: 'Close attendance',
} as const;

export class RsvpDemo {
  readonly el: HTMLElement;
  readonly store: RsvpStore;
  private readonly yes: HTMLButtonElement;
  private readonly no: HTMLButtonElement;
  private readonly change: HTMLButtonElement;
  private readonly confirm: HTMLElement;
  private readonly closeBtn: HTMLButtonElement;
  private inerted: HTMLElement[] = [];
  private returnFocus: HTMLElement | null = null;
  readonly counts = { opens: 0, closes: 0 };
  /** Called after the panel closes (the page restores the ending controls). */
  closeHook: (() => void) | null = null;

  constructor(private readonly container: HTMLElement, store: RsvpStore = new DemoRsvpStore()) {
    this.store = store;
    const el = document.createElement('section');
    el.className = 'mcRsvp';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', RSVP_TEXT.dialog);
    el.hidden = true;
    el.innerHTML = `
      <div class="mcRsvpCard">
        <button class="mcX" type="button" aria-label="${RSVP_TEXT.close}">${pixelButton('close', false)}</button>
        <h2>${RSVP_TEXT.title}</h2>
        <p class="mcRsvpDemo">${RSVP_TEXT.demo}</p>
        <div class="mcRsvpChoices" role="group" aria-label="${RSVP_TEXT.title}">
          <button class="mcBtn mcRsvpYes" type="button" aria-pressed="false">${RSVP_TEXT.attending}</button>
          <button class="mcBtn mcRsvpNo" type="button" aria-pressed="false">${RSVP_TEXT.notAttending}</button>
        </div>
        <div class="mcRsvpConfirm" role="status" aria-live="polite"></div>
        <button class="mcRsvpChange" type="button" hidden>${RSVP_TEXT.change}</button>
      </div>`;
    container.append(el);
    this.el = el;
    this.yes = el.querySelector('.mcRsvpYes')!;
    this.no = el.querySelector('.mcRsvpNo')!;
    this.change = el.querySelector('.mcRsvpChange')!;
    this.confirm = el.querySelector('.mcRsvpConfirm')!;
    this.closeBtn = el.querySelector('.mcX')!;
    this.yes.addEventListener('click', () => this.pick('attending'));
    this.no.addEventListener('click', () => this.pick('not-attending'));
    this.change.addEventListener('click', () => { this.store.choose(null); this.render(); this.yes.focus(); });
    this.closeBtn.addEventListener('click', () => this.close());
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); this.close(); } e.stopPropagation(); });
    for (const t of ['pointerdown', 'pointerup', 'click', 'touchstart', 'touchend']) el.addEventListener(t, (e) => e.stopPropagation());
    this.render();
  }

  get open(): boolean { return !this.el.hidden; }

  show(): void {
    if (this.open) return;
    this.returnFocus = document.activeElement as HTMLElement | null;
    this.el.hidden = false;
    this.counts.opens++;
    this.inerted = [...this.container.children].filter((c) => c !== this.el && !(c as HTMLElement).inert) as HTMLElement[];
    for (const c of this.inerted) c.inert = true;
    this.render();
    setTimeout(() => (this.store.choice ? this.change : this.yes).focus({ preventScroll: true }), 30);
  }

  close(): void {
    if (!this.open) return;
    this.el.hidden = true;
    this.counts.closes++;
    for (const c of this.inerted) c.inert = false;
    this.inerted = [];
    this.returnFocus?.focus?.({ preventScroll: true });
    this.returnFocus = null;
    this.closeHook?.();
  }

  /** Replay: a fresh demonstration (nothing to send, nothing kept). */
  reset(): void { this.store.reset(); this.close(); this.render(); }

  private pick(c: Attendance): void { this.store.choose(c); this.render(); this.change.focus(); }

  private render(): void {
    const c = this.store.choice;
    this.yes.setAttribute('aria-pressed', String(c === 'attending'));
    this.no.setAttribute('aria-pressed', String(c === 'not-attending'));
    this.el.classList.toggle('chosen', !!c);
    this.confirm.innerHTML = c ? `<strong>${RSVP_TEXT.chose[c]}</strong><span>${RSVP_TEXT.notSent}</span>` : '';
    this.change.hidden = !c;
  }
}
