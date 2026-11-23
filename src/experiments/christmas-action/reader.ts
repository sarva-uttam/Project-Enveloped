// Christmas main action: reading the floating letter. Real, selectable HTML text in a transparent layer: there is
// no panel background or border of its own. The paper, its border and ornaments are the 3D letter (letter.ts),
// which the page places exactly under this text every frame; no hand holds it. Swipes, the mouse wheel and the
// keyboard move the whole sheet (the text column and so the paper) vertically through one scroll controller;
// nothing scrolls inside the paper and nothing scrolls by itself. A presentation offset (arrival slide, diagonal
// exit) moves text and paper together. The close (x) stays at the upper right of the reading area whatever the
// scroll, takes focus when reading starts, keeps keyboard focus inside the dialog, and Escape closes.
// Content comes from src/config/invitation-content.ts (labelled sample content; nothing is invented).
import { brandMarkup, starDividerMarkup } from './ui/brand';
import { READER_LABELS, visibleSections, type InvitationContent, type ReaderSectionId } from '../../config/invitation-content';
import { READING } from './letter';

const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

/** Where the sheet is on screen (CSS pixels): the page turns this into the 3D letter's pose. */
export interface SheetLayout { vw: number; vh: number; width: number; height: number; left: number; top: number; /** Screen roll (degrees, clockwise). */ roll?: number }

/** A swipe released after holding still this long carries no momentum (ms). */
const STILL_MS = 80;

export class LetterReader {
  readonly root = document.createElement('div');
  /** The moving sheet: the text column laid over the paper (transparent). */
  readonly sheet = document.createElement('div');
  readonly close = document.createElement('button');
  open = false;
  /** Displayed and requested scroll (CSS px from the top of the letter), and the displayed velocity (px/s). */
  scroll = 0;
  target = 0;
  velocity = 0;
  private drag: { id: number; y: number; start: number; t: number; v: number } | null = null;
  private fling = 0;
  private layoutCache: SheetLayout = { vw: 1, vh: 1, width: 1, height: 1, left: 0, top: 0 };
  private lastFocus: Element | null = null;
  /** Presentation offset (CSS px) and roll (degrees): the arrival slide and the diagonal exit. */
  private offset = { x: 0, y: 0, roll: 0 };
  /** Called when the sheet's own layout changes (fonts, content), so the page can re-measure the paper. */
  onLayout: (() => void) | null = null;

  constructor(content: InvitationContent, sections: readonly ReaderSectionId[], private readonly onClose: () => void) {
    this.root.className = 'caRead';
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', READER_LABELS.dialog);
    this.root.setAttribute('aria-hidden', 'true');
    this.sheet.className = 'caSheet';
    this.sheet.tabIndex = 0;
    this.sheet.setAttribute('role', 'document');
    this.sheet.setAttribute('aria-label', 'Invitation text');
    this.sheet.style.padding = `${READING.padTop}px ${READING.padX}px ${READING.padBottom}px`;
    this.sheet.innerHTML = this.html(content, sections);
    this.close.type = 'button'; this.close.className = 'caReadClose';
    this.close.setAttribute('aria-label', READER_LABELS.close);
    this.close.innerHTML = '<svg viewBox="0 0 12 12" width="18" height="18" aria-hidden="true" shape-rendering="crispEdges"><path d="M2 2h2v1h1v1h2V3h1V2h2v2H9v1H8v2h1v1h1v2H8V9H7V8H5v1H4v1H2V8h1V7h1V5H3V4H2z" fill="currentColor"/></svg>';
    this.root.append(this.sheet, this.close);
    this.close.addEventListener('click', () => this.requestClose());
    this.root.addEventListener('keydown', (e) => this.onKey(e));
    this.root.addEventListener('wheel', (e) => { if (!this.open) return; e.preventDefault(); this.nudge(e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? this.visible : 1)); }, { passive: false });
    this.root.addEventListener('pointerdown', (e) => this.onDown(e));
    this.root.addEventListener('pointermove', (e) => this.onMove(e));
    for (const ev of ['pointerup', 'pointercancel']) this.root.addEventListener(ev, (e) => this.onUp(e as PointerEvent));
    // nothing reaches the scene while reading
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'touchstart', 'touchmove', 'click']) this.root.addEventListener(ev, (e) => e.stopPropagation(), { passive: ev !== 'wheel' && ev !== 'touchmove' });
    this.root.addEventListener('touchmove', (e) => { if (this.open) e.preventDefault(); }, { passive: false });
    // a tap on empty space must not drop the dialog's keyboard context: focus returns to the text
    this.root.addEventListener('focusout', (e) => {
      const to = e.relatedTarget as Node | null;
      if (this.open && !(to && this.root.contains(to))) setTimeout(() => { if (this.open && !this.root.contains(document.activeElement)) this.sheet.focus({ preventScroll: true }); }, 0);
    });
    // re-measure when the sheet's actual layout changes (web fonts arriving, content), not only on window resize
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { if (Math.abs(this.sheet.offsetHeight - this.layoutCache.height) > 0.5) this.onLayout?.(); }).observe(this.sheet);
    document.fonts?.ready.then(() => this.onLayout?.());
    this.root.style.visibility = 'hidden';
  }

  private html(c: InvitationContent, sections: readonly ReaderSectionId[]): string {
    const part = (id: ReaderSectionId): string => {
      const h = `<h3>${esc(READER_LABELS[id])}</h3>`;
      if (id === 'family') return `<section>${h}<p>${esc(c.family!)}</p></section>`;
      if (id === 'invitees') return `<section>${h}<p>${esc(c.invitees!)}</p></section>`;
      if (id === 'when') return `<section>${h}<p>${esc(c.date)}</p><p>${esc(c.time)}</p></section>`;
      if (id === 'where') return `<section>${h}<p>${esc(c.venue)}</p><p>${esc(c.address)}</p></section>`;
      if (id === 'dressCode') return `<section>${h}<p>${esc(c.dressCode!)}</p></section>`;
      if (id === 'message') return `<section>${h}<p class="caMsg">${esc(c.message!)}</p></section>`;
      return `<section>${h}<p>${esc(c.rsvp!.prompt)}</p><p>${esc(c.rsvp!.detail)}</p><p class="caNote">${esc(c.rsvp!.note)}</p></section>`;
    };
    return [
      c.sampleLabel ? `<p class="caSample">${esc(c.sampleLabel)}</p>` : '',
      `<h2>${esc(c.title)}</h2>`,
      `<p class="caHosts">${esc(c.hosts)}</p>`,
      `<p class="caOcc">${esc(c.occasion)}</p>`,
      '<div class="caRule" aria-hidden="true"></div>',
      ...visibleSections(c, sections).map(part),
      // the small Enveloped signature after the content, behind a fine star-centred divider
      `<div class="caSig">${starDividerMarkup('caSigRule')}${brandMarkup('light')}</div>`,
    ].join('');
  }

  // ---------------------------------------------------------------------------- layout

  /** Measure the sheet for a viewport (works while hidden: the layer is laid out but invisible). */
  layout(vw: number, vh: number): SheetLayout {
    const width = Math.round(Math.min(vw * READING.widthFrac, READING.maxWidth));
    this.sheet.style.width = `${width}px`;
    const height = this.sheet.offsetHeight || width * 3;
    const top = Math.max(vh * READING.topFrac, 12);
    this.layoutCache = { vw, vh, width, height, left: Math.round(Math.min(vw * READING.leftFrac, (vw - width) / 2 + vw * 0.02)), top };
    this.target = clamp(this.target, 0, this.max); this.scroll = clamp(this.scroll, 0, this.max);
    this.place();
    return this.current;
  }

  /** The visible reading height below the sheet's top margin. */
  get visible(): number { const l = this.layoutCache; return l.vh - l.top; }
  /** Furthest scroll: the letter's bottom edge rests a little above the bottom of the screen. */
  get max(): number { const l = this.layoutCache; return Math.max(0, l.height - (l.vh - l.top) + l.vh * 0.04); }
  /** The sheet without scroll or presentation offset. */
  get base(): SheetLayout { return { ...this.layoutCache, roll: 0 }; }
  /** The sheet as displayed now. */
  get current(): SheetLayout { const l = this.layoutCache, o = this.offset; return { ...l, left: l.left + o.x, top: l.top - this.scroll + o.y, roll: o.roll }; }

  /** Move text and paper together by a presentation offset (CSS px) and roll (degrees). */
  setOffset(x: number, y: number, roll = 0): void { this.offset = { x, y, roll }; this.place(); }

  private place(): void {
    const c = this.current;
    this.sheet.style.transform = `translate3d(${c.left}px, ${c.top}px, 0)${c.roll ? ` rotate(${c.roll}deg)` : ''}`;
  }

  /** Paint the text as laid out now into a 2D context at `scale` texels per CSS px (the flying paper's ink). */
  paintText(ctx: CanvasRenderingContext2D, scale: number): void {
    const origin = this.sheet.getBoundingClientRect(), rot = this.offset.roll;
    if (rot) return; // only measured upright
    ctx.save(); ctx.scale(scale, scale);
    for (const el of Array.from(this.sheet.querySelectorAll<HTMLElement>('.caSample, .caRule'))) {
      const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      ctx.fillStyle = el.classList.contains('caRule') ? '#d6a446' : cs.backgroundColor;
      ctx.fillRect(r.left - origin.left, r.top - origin.top, r.width, r.height);
    }
    const walk = document.createTreeWalker(this.sheet, NodeFilter.SHOW_TEXT), range = document.createRange();
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const text = n.textContent ?? '', cs = getComputedStyle(n.parentElement!);
      ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      ctx.fillStyle = cs.color; ctx.textBaseline = 'top';
      const upper = cs.textTransform === 'uppercase';
      for (const m of text.matchAll(/\S+/g)) {
        range.setStart(n, m.index!); range.setEnd(n, m.index! + m[0].length);
        const r = range.getClientRects()[0];
        if (r) ctx.fillText(upper ? m[0].toUpperCase() : m[0], r.left - origin.left, r.top - origin.top + (r.height - parseFloat(cs.fontSize)) * 0.5, r.width + 1);
      }
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------------------- input

  /** Move the letter by dy CSS px (positive: read further down). */
  nudge(dy: number): void { this.fling = 0; this.target = clamp(this.target + dy, 0, this.max); }

  private onKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.requestClose(); return; }
    if (e.key === 'Tab') {
      const order: HTMLElement[] = [this.sheet, this.close];
      const i = order.indexOf(document.activeElement as HTMLElement);
      e.preventDefault();
      order[(i + (e.shiftKey ? order.length - 1 : 1) + order.length) % order.length].focus({ preventScroll: true });
    } else {
      const page = this.visible * 0.85;
      const d: Record<string, number> = { ArrowDown: 48, ArrowUp: -48, PageDown: page, PageUp: -page, ' ': e.shiftKey ? -page : page };
      if (e.key === 'Home') { this.nudge(-this.target); e.preventDefault(); }
      else if (e.key === 'End') { this.nudge(this.max - this.target); e.preventDefault(); }
      else if (d[e.key] !== undefined && !(e.key === ' ' && document.activeElement === this.close)) { this.nudge(d[e.key]); e.preventDefault(); }
    }
    e.stopPropagation();
  }

  private onDown(e: PointerEvent): void {
    if (!this.open || e.pointerType === 'mouse' || this.drag || e.target === this.close) return;
    this.drag = { id: e.pointerId, y: e.clientY, start: this.target, t: performance.now(), v: 0 };
    this.fling = 0;
  }
  private onMove(e: PointerEvent): void {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    const now = performance.now(), dt = Math.max(1, now - d.t) / 1000;
    const next = clamp(d.start - (e.clientY - d.y), 0, this.max);
    d.v = d.v * 0.6 + ((next - this.target) / dt) * 0.4; d.t = now;
    this.target = next; this.scroll = next;
  }
  private onUp(e: PointerEvent): void {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    this.drag = null;
    // a finger held still before release keeps no stale momentum
    const still = performance.now() - d.t;
    this.fling = still > STILL_MS ? 0 : clamp(d.v * (1 - still / STILL_MS), -3000, 3000);
  }

  /** Per frame: momentum after a swipe, the displayed letter easing to the requested position. */
  update(dt: number): void {
    const prev = this.scroll;
    if (this.fling !== 0 && !this.drag) {
      this.target = clamp(this.target + this.fling * dt, 0, this.max);
      this.fling *= Math.exp(-dt * 4.5);
      if (Math.abs(this.fling) < 8 || this.target <= 0 || this.target >= this.max) this.fling = 0;
    }
    if (!this.drag) this.scroll += (this.target - this.scroll) * (1 - Math.exp(-dt * 14));
    if (Math.abs(this.target - this.scroll) < 0.05) this.scroll = this.target;
    this.velocity = dt > 0 ? (this.scroll - prev) / dt : 0;
    this.place();
  }

  // ---------------------------------------------------------------------------- open / close

  /** Back to the top with no motion and no offset (replay, development jumps). */
  reset(): void {
    this.scroll = this.target = 0; this.velocity = 0; this.fling = 0; this.drag = null;
    this.offset = { x: 0, y: 0, roll: 0 };
    this.place();
  }

  /** Visible on the arriving paper but not yet taking input (no close control, nothing focused). */
  present(): void {
    if (this.open) return;
    this.root.style.visibility = ''; this.root.style.pointerEvents = 'none';
    this.root.classList.add('caPresent');
  }

  show(): void {
    if (this.open) return;
    this.open = true;
    this.lastFocus = document.activeElement;
    this.scroll = this.target = 0; this.velocity = 0; this.fling = 0; this.drag = null;
    this.offset = { x: 0, y: 0, roll: 0 };
    this.place();
    this.root.classList.remove('caPresent');
    this.root.style.visibility = '';
    this.root.style.pointerEvents = '';
    this.root.removeAttribute('aria-hidden');
    this.close.focus({ preventScroll: true });
  }

  /** Close: stop taking input and return focus now; the page fades the text out, then calls `finish()`. */
  hide(): void {
    if (!this.open) return;
    this.open = false; this.drag = null; this.fling = 0;
    this.root.style.pointerEvents = 'none';
    this.root.setAttribute('aria-hidden', 'true');
    if (this.lastFocus instanceof HTMLElement && document.contains(this.lastFocus)) this.lastFocus.focus({ preventScroll: true });
    else (document.activeElement as HTMLElement | null)?.blur?.();
  }

  /** Fully hidden (after the fade-out), but still laid out so it can be measured. */
  finish(): void { this.root.style.visibility = 'hidden'; this.root.style.pointerEvents = 'none'; this.root.classList.remove('caPresent'); }

  get hidden(): boolean { return this.root.style.visibility === 'hidden'; }

  private requestClose(): void { if (this.open) { this.hide(); this.onClose(); } }
}
