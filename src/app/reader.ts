// Invitation reading view (Stage 2 invitation reveal, shared component; REVIEW PROPOSAL). A large, readable,
// scrollable HTML panel: live text from the structured content (src/config/invitation-content.ts), never
// an image. The 3D card hands over to it without a gap: the panel first appears exactly over the settled
// 3D card (same rectangle, same paper, border and header), fades in over it, then unfolds to the full
// reading size. The page supplies the per-frame state (ReaderFrame) from the journey, so pausing,
// seeking and switching treatment hold the panel exactly where it was.
//
// Size: about 80% of the usable portrait area (inside the safe areas, above the playback controls),
// adapted to narrow screens; width capped on large screens. Text never shrinks to fit: long names,
// addresses and translations wrap and the panel scrolls.
//
// Input: while the panel is up, the rest of the stage is inert (no taps, clicks or focus reach the scene
// or its controls); Close (or Escape) is the only way back. Focus moves into the panel when it settles and
// returns to the stage (or to whatever opened it) on close. Built once; opening and closing toggle state
// and never add listeners or content.
import type { InvitationContent, ReaderSectionId } from '../config/invitation-content';
import { READER_LABELS, visibleSections } from '../config/invitation-content';
import type { Palette } from '../config/template';
import type { ReaderFrame, ReadingRect } from './experience';

const hex = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
interface Rect { x: number; y: number; w: number; h: number }

export interface ReaderOptions {
  content: InvitationContent;
  sections: readonly ReaderSectionId[];
  /** Card aspect (width / height) of the 3D card the panel takes over from. */
  cardAspect: number;
  /** Close requested by the guest (Close button or Escape) while the journey's reading view is up. */
  onClose: () => void;
}

export class InvitationReader {
  readonly el: HTMLElement;
  readonly card: HTMLElement;
  readonly scroll: HTMLElement;
  readonly closeBtn: HTMLButtonElement;
  private readonly frameProbe: HTMLElement;
  /** 'journey': driven by the reveal; 'static': opened directly (fallback, or reading again at the end). */
  mode: 'hidden' | 'journey' | 'static' = 'hidden';
  private reading = false;
  /** Focus was moved into the panel (it goes back to the stage when the panel closes). */
  private ownsFocus = false;
  private returnFocus: HTMLElement | null = null;
  private onStaticClose: (() => void) | null = null;
  private inerted: HTMLElement[] = [];
  /** Card-sized and full rectangles (CSS px in the container's layout space) from the last layout. */
  cardRect: Rect = { x: 0, y: 0, w: 1, h: 1 };
  fullRect: Rect = { x: 0, y: 0, w: 1, h: 1 };
  /** Opens and closes since load (diagnostics; the content and listeners are never rebuilt). */
  readonly counts = { opens: 0, closes: 0 };

  constructor(private readonly container: HTMLElement, private readonly opts: ReaderOptions) {
    const c = opts.content, L = READER_LABELS;
    const el = document.createElement('section');
    el.className = 'reader';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'readerTitle');
    el.hidden = true;
    const sec = (id: ReaderSectionId): string => {
      const p = (cls: string, t: string): string => `<p${cls ? ` class="${cls}"` : ''}>${esc(t)}</p>`;
      switch (id) {
        case 'invitees': return block(id, L.invitees, p('', c.invitees!));
        case 'family': return block(id, L.family, p('', c.family!));
        case 'when': return block(id, L.when, p('strong', c.date) + p('', c.time));
        case 'where': return block(id, L.where, p('strong', c.venue) + p('', c.address));
        case 'dressCode': return block(id, L.dressCode, p('', c.dressCode!));
        case 'message': return block(id, L.message, p('message', c.message!));
        case 'rsvp': return block(id, L.rsvp, p('strong', c.rsvp!.prompt) + p('', c.rsvp!.detail) + p('note', c.rsvp!.note));
      }
    };
    el.innerHTML = `
      <div class="readerFrame" aria-hidden="true"></div>
      <div class="readerCard">
        <div class="readerScroll" tabindex="0" aria-label="${esc(L.dialog)}">
          <header class="readerHead">
            <h2 id="readerTitle">${esc(c.title)}</h2>
            <div class="readerOrn" aria-hidden="true"><span></span></div>
            <p class="readerHosts">${esc(c.hosts)}</p>
            <p class="readerOcc">${esc(c.occasion)}</p>
            <p class="readerWhen">${esc(`${c.date} · ${c.time}`)}</p>
          </header>
          <div class="readerBody">
            ${c.sampleLabel ? `<p class="readerSample">${esc(c.sampleLabel)}</p>` : ''}
            ${visibleSections(c, opts.sections).map(sec).join('')}
          </div>
        </div>
        <div class="readerFoot"><button type="button" class="readerClose">${esc('Close')}</button></div>
      </div>`;
    this.el = el;
    this.card = el.querySelector('.readerCard')!;
    this.scroll = el.querySelector('.readerScroll')!;
    this.closeBtn = el.querySelector('.readerClose')!;
    this.closeBtn.setAttribute('aria-label', L.close);
    this.frameProbe = el.querySelector('.readerFrame')!;
    container.append(el);
    // nothing inside the panel reaches the stage underneath
    for (const t of ['click', 'pointerdown', 'pointerup', 'touchstart', 'touchend']) el.addEventListener(t, (e) => e.stopPropagation());
    this.closeBtn.addEventListener('click', () => this.requestClose());
    // the scroll region's focus ring shows for keyboard use only (focus is moved in programmatically when
    // the panel settles; a touch or mouse reader does not need the ring over the text)
    window.addEventListener('keydown', (e) => { if (e.key === 'Tab' || e.key.startsWith('Arrow') || e.key === 'PageDown' || e.key === 'PageUp') el.dataset.input = 'key'; }, true);
    window.addEventListener('pointerdown', () => { el.dataset.input = 'pointer'; }, true);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); this.requestClose(); return; }
      if (e.key === ' ' || e.key === 'Enter') e.stopPropagation(); // never a scene tap
      if (e.key === 'Tab') {
        // keep focus inside the dialog: scroll region <-> Close
        const order: HTMLElement[] = [this.scroll, this.closeBtn];
        const i = order.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        order[(i + (e.shiftKey ? order.length - 1 : 1) + order.length) % order.length].focus({ preventScroll: true });
      }
    });
  }

  /** Recompute the full and card-sized rectangles (after a resize). */
  layout(): void {
    const f = this.frameProbe, wasHidden = this.el.hidden;
    // measured while laid out (a hidden panel has no layout): invisible for that instant
    if (wasHidden) { this.el.style.visibility = 'hidden'; this.el.hidden = false; }
    this.fullRect = { x: f.offsetLeft, y: f.offsetTop, w: f.offsetWidth, h: f.offsetHeight };
    if (wasHidden) { this.el.hidden = true; this.el.style.visibility = ''; }
    const w = this.fullRect.w, h = w / this.opts.cardAspect;
    this.cardRect = { x: this.fullRect.x, y: this.fullRect.y + (this.fullRect.h - h) / 2, w, h };
    this.el.style.setProperty('--card-h', `${h.toFixed(2)}px`);
    this.el.style.setProperty('--u', `${(w / 96).toFixed(3)}px`);
  }

  /** The card-sized rectangle in normalised device coordinates (where the 3D card settles). */
  ndcCardRect(): ReadingRect {
    const W = Math.max(1, this.container.clientWidth), H = Math.max(1, this.container.clientHeight), r = this.cardRect;
    return { cx: ((r.x + r.w / 2) / W) * 2 - 1, cy: 1 - ((r.y + r.h / 2) / H) * 2, w: (r.w / W) * 2, h: (r.h / H) * 2 };
  }

  setPalette(p: Palette): void {
    const s = this.el.style;
    s.setProperty('--rd-paper', hex(p.card)); s.setProperty('--rd-ink', hex(p.cardInk));
    s.setProperty('--rd-cran', hex(p.propBase)); s.setProperty('--rd-gold', hex(p.propRibbon)); s.setProperty('--rd-gold2', hex(p.accent));
  }

  private place(u: number): void {
    const a = this.cardRect, b = this.fullRect, l = (x: number, y: number): number => x + (y - x) * u;
    const s = this.card.style;
    s.left = `${l(a.x, b.x)}px`; s.top = `${l(a.y, b.y)}px`; s.width = `${l(a.w, b.w)}px`; s.height = `${l(a.h, b.h)}px`;
    this.el.style.setProperty('--unfold', u.toFixed(4));
  }

  /** Journey-driven state for this frame (null: no reveal in this design or phase). */
  apply(f: ReaderFrame | null): void {
    if (this.mode === 'static') return;
    const show = !!f && f.panel > 0;
    if (!show) { if (this.mode === 'journey') this.hide(); return; }
    if (this.mode === 'hidden') { this.mode = 'journey'; this.show(); }
    this.place(f!.unfold);
    this.card.style.opacity = f!.panel.toFixed(4);
    this.setReading(f!.reading);
  }

  /** Open directly at full size (no-WebGL fallback, or reading again at the end of the journey). */
  openStatic(onClose?: () => void): void {
    this.returnFocus = document.activeElement as HTMLElement | null;
    this.onStaticClose = onClose ?? null;
    this.mode = 'static';
    this.show();
    this.place(1);
    this.card.style.opacity = '1';
    this.setReading(true);
  }

  get open(): boolean { return this.mode !== 'hidden'; }
  get isReading(): boolean { return this.reading; }

  private requestClose(): void {
    if (!this.reading) return; // during a transition the button is inactive (one action per tap)
    if (this.mode === 'static') {
      const back = this.returnFocus, cb = this.onStaticClose;
      this.ownsFocus = false;
      this.hide();
      cb?.();
      back?.focus?.({ preventScroll: true });
      return;
    }
    this.setReading(false);
    this.opts.onClose();
  }

  private show(): void {
    this.counts.opens++;
    this.layout();
    this.el.hidden = false;
    this.scroll.scrollTop = 0;
    // everything else in the stage is inert while the panel is up
    this.inerted = [...this.container.children].filter((c): c is HTMLElement => c !== this.el && c instanceof HTMLElement && !c.inert);
    for (const c of this.inerted) c.inert = true;
  }

  private hide(): void {
    if (this.mode === 'hidden') return;
    this.counts.closes++;
    const hadFocus = this.ownsFocus && (this.el.contains(document.activeElement) || document.activeElement === document.body || !document.activeElement);
    this.ownsFocus = false;
    this.mode = 'hidden';
    this.setReading(false);
    this.el.hidden = true;
    for (const c of this.inerted) c.inert = false;
    this.inerted = [];
    if (hadFocus) (this.container.querySelector('#stage') as HTMLElement | null)?.focus({ preventScroll: true });
  }

  private setReading(on: boolean): void {
    if (on === this.reading) return;
    this.reading = on;
    this.el.classList.toggle('reading', on);
    this.closeBtn.disabled = !on;
    if (on) { this.scroll.focus({ preventScroll: true }); this.ownsFocus = true; }
  }
}

function esc(s: string): string { return s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]!)); }
function block(id: string, label: string, body: string): string { return `<section class="readerSec" data-sec="${id}"><h3>${esc(label)}</h3>${body}</section>`; }
