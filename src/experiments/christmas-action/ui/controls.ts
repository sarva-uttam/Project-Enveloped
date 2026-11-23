// Screen controls: state-based placement and visibility of the reference-sheet layouts. Presentation is
// button.ts; actions come from the page (main.ts), which owns the experience's state, so there is one pause,
// one sequence and one set of listeners.
//   opening      lower-middle row: Eye (disabled), Play (larger), RSVP (disabled); no top controls
//   interaction  Pause top left; Sound and Share side by side top right
//   reading      nothing (the letter has its own close control)
//   finale       lower-middle row: Eye, Replay (larger), RSVP; Sound and Share top right (inside the frame)
// Opacity is set by the page's scene-clock fades; a group that is not part of the mode is inert at once, so a
// fading row can never be tapped.
import { createIconButton, type IconButton } from './button';

export type ControlMode = 'opening' | 'interaction' | 'reading' | 'finale';

export interface ControlActions {
  play(): void;
  /** Switch between the guided walk and exploring freely (exploration only). */
  nav(): void;
  replay(): void;
  eye(): void;
  rsvp(): void;
  pause(): void;
  share(): void;
  sound(): void;
}

/** The audio system's mute state, if the experience has audio; null shows an honest disabled Sound control. */
export interface SoundBinding { readonly muted: boolean; readonly available: boolean }

/** Sizes (CSS px) of the medallions and the row ornament; applied as CSS custom properties. */
export interface ControlSizes { main: number; side: number; top: number; gap: number; ornament: number; ornamentGap: number; ornamentBelow: number }

const svgNS = 'http://www.w3.org/2000/svg';
/** Decorative gold flourishes around the opening/finale row (not interactive, hidden from assistive technology). */
function ornament(cls: string, viewBox: string, body: string): SVGSVGElement {
  const o = document.createElementNS(svgNS, 'svg');
  o.setAttribute('class', `xcOrn ${cls}`); o.setAttribute('viewBox', viewBox); o.setAttribute('aria-hidden', 'true'); o.setAttribute('focusable', 'false');
  o.innerHTML = body;
  return o;
}
// outward flourish (drawn for the left; mirrored for the right): a fine line leaving the row with a curl and a tendril
const FLOURISH = '<path d="M58 20C50 20 45 17 38 17C29 17 24 22.5 27.5 26.5C30.5 29.5 35 27 33.5 23.5"/><path d="M47 19.5C41 22.5 37 28.5 29.5 30"/><path d="M38 17C33 13 27 12.5 21 14.5C15 16.5 11 21 7 20"/><circle class="dot" cx="5" cy="20" r="1.6"/>';
// a small balanced ornament beneath the centre button: twin scrolls round a tiny diamond
const BELOW = '<path d="M32 3L35 7.5L32 12L29 7.5Z"/><path d="M28 7.5C21 7.5 18 3.5 12 4.5C7.5 5.3 7.5 10.5 11.5 10.2"/><path d="M36 7.5C43 7.5 46 3.5 52 4.5C56.5 5.3 56.5 10.5 52.5 10.2"/><circle class="dot" cx="3.5" cy="7.5" r="1.2"/><circle class="dot" cx="60.5" cy="7.5" r="1.2"/>';

export class ScreenControls {
  readonly root = document.createElement('div');
  readonly row = document.createElement('div');
  readonly topL = document.createElement('div');
  readonly topR = document.createElement('div');
  private readonly toast = document.createElement('p');
  readonly eye: IconButton; readonly centre: IconButton; readonly rsvp: IconButton;
  readonly pause: IconButton; readonly sound: IconButton; readonly share: IconButton; readonly navBtn: IconButton;
  private mode: ControlMode = 'opening';
  private toastTimer = 0;

  constructor(actions: ControlActions, private readonly soundBinding: SoundBinding | null, sizes: ControlSizes) {
    this.root.className = 'xcUi';
    this.row.className = 'xcRow'; this.topL.className = 'xcTop xcTopL'; this.topR.className = 'xcTop xcTopR';
    this.eye = createIconButton({ id: 'eye', label: 'View the invitation', icon: 'eye', size: 'side' });
    this.centre = createIconButton({ id: 'play', label: 'Play', icon: 'play', size: 'main' });
    this.rsvp = createIconButton({ id: 'rsvp', label: 'RSVP', icon: 'rsvp', size: 'side' });
    this.pause = createIconButton({ id: 'pause', label: 'Pause', icon: 'pause', size: 'top' });
    this.sound = createIconButton({ id: 'sound', label: 'Sound', icon: 'sound', size: 'top' });
    this.share = createIconButton({ id: 'share', label: 'Share the invitation link', icon: 'share', size: 'top' });
    this.navBtn = createIconButton({ id: 'nav', label: 'Explore freely', icon: 'explore', size: 'top' });
    this.navBtn.el.classList.add('xcNav');
    this.row.append(this.eye.el, this.centre.el, this.rsvp.el,
      ornament('xcOrnL', '0 0 60 40', FLOURISH), ornament('xcOrnR', '0 0 60 40', FLOURISH), ornament('xcOrnB', '0 0 64 15', BELOW));
    const st = this.root.style;
    st.setProperty('--xc-main', `${sizes.main}px`); st.setProperty('--xc-side', `${sizes.side}px`); st.setProperty('--xc-top', `${sizes.top}px`);
    st.setProperty('--xc-gap', `${sizes.gap}px`); st.setProperty('--xc-orn', `${sizes.ornament}px`); st.setProperty('--xc-orn-gap', `${sizes.ornamentGap}px`); st.setProperty('--xc-orn-b', `${sizes.ornamentBelow}px`);
    this.topL.append(this.pause.el);
    this.topR.append(this.sound.el, this.share.el);
    this.toast.className = 'xcToast'; this.toast.setAttribute('role', 'status'); this.toast.setAttribute('aria-live', 'polite');
    this.root.append(this.row, this.topL, this.topR, this.navBtn.el, this.toast);

    this.eye.el.addEventListener('click', () => actions.eye());
    this.centre.el.addEventListener('click', () => (this.mode === 'opening' ? actions.play() : actions.replay()));
    this.rsvp.el.addEventListener('click', () => actions.rsvp());
    this.pause.el.addEventListener('click', () => actions.pause());
    this.sound.el.addEventListener('click', () => actions.sound());
    this.share.el.addEventListener('click', () => actions.share());
    this.navBtn.el.addEventListener('click', () => actions.nav());
    // taps and drags on the controls never reach the scene underneath
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'touchstart', 'touchmove']) this.root.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    this.syncSound();
    this.setMode('opening');
  }

  get current(): ControlMode { return this.mode; }

  setMode(mode: ControlMode): void {
    this.mode = mode;
    this.root.dataset.mode = mode;
    const finale = mode === 'finale';
    this.row.inert = !(mode === 'opening' || finale);
    this.topL.inert = mode !== 'interaction';
    this.topR.inert = !(mode === 'interaction' || finale);
    // in the opening only Play is active; Eye and RSVP are disabled (native: not focusable, not activatable)
    this.eye.el.disabled = !finale;
    this.rsvp.el.disabled = !finale;
    if (mode === 'opening') { this.centre.setIcon('play'); this.centre.setLabel('Play'); this.centre.el.dataset.control = 'play'; }
    if (finale) { this.centre.setIcon('replay'); this.centre.setLabel('Replay'); this.centre.el.dataset.control = 'replay'; }
    this.pause.el.hidden = mode === 'finale';
    // an active group is rendered at once (it may be about to fade in), so it can take focus straight away
    for (const g of [this.row, this.topL, this.topR]) if (!g.inert) g.style.visibility = 'visible';
  }

  /** The centre button stays inert after a tap until the next mode change (no competing runs). */
  lockRow(): void { this.row.inert = true; }

  /** The navigation switch: shown only while exploring; `manual` is the current mode. */
  setNav(visible: boolean, manual: boolean): void {
    const b = this.navBtn;
    b.el.hidden = !visible;
    b.setIcon(manual ? 'guided' : 'explore');
    b.setLabel(manual ? 'Return to the guided walk' : 'Explore freely');
    b.el.setAttribute('aria-pressed', String(manual));
  }

  setPaused(paused: boolean): void {
    this.pause.setIcon(paused ? 'play' : 'pause');
    this.pause.setLabel(paused ? 'Resume' : 'Pause');
    this.pause.el.setAttribute('aria-pressed', String(paused));
  }

  syncSound(): void {
    const s = this.soundBinding;
    this.sound.el.disabled = !s;
    if (!s || !s.available) { this.sound.setIcon('muted'); this.sound.setLabel(s ? 'Sound unavailable: the music could not be played' : 'Sound unavailable: this demo has no audio'); this.sound.el.removeAttribute('aria-pressed'); return; }
    this.sound.setIcon(s.muted ? 'muted' : 'sound');
    this.sound.setLabel(s.muted ? 'Unmute sound' : 'Mute sound');
    this.sound.el.setAttribute('aria-pressed', String(s.muted));
  }

  /** A group is rendered while it is visible or active: an active group fading in can already take focus and
   *  taps; an inert group at zero opacity is not rendered at all. */
  setOpacity(row: number, top: number): void {
    this.navBtn.el.style.opacity = String(top);
    for (const [el, v] of [[this.row, row], [this.topL, top], [this.topR, top]] as const) {
      el.style.opacity = String(v);
      el.style.visibility = v <= 0 && el.inert ? 'hidden' : 'visible';
    }
  }

  notify(text: string, seconds = 3.5): void {
    clearTimeout(this.toastTimer);
    this.toast.textContent = text;
    this.toast.classList.add('xcToast--on');
    this.toastTimer = window.setTimeout(() => this.toast.classList.remove('xcToast--on'), seconds * 1000);
  }

  /** Block every control (an in-page dialog is open over the finale). */
  set blocked(v: boolean) { this.root.inert = v; }
}
