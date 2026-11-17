// Merry Christmas template reading view (Q87-Q96, clarifications Q117). A long Christmas letter: a cream
// card with a fine gold border, evergreen sprigs, holly berries and gold snowflakes in the corners, about
// 88 % of the screen width with comfortable side margins and space above; the whole decorated paper scrolls
// upward (content continues below the screen), with section dividers of holly sprigs, gold rules and
// snowflakes. A small gold "V" with a holly leaf shows that more is below. A little X at the top right of the
// invitation (not the screen) closes it: the paper lowers out of view (no folding or reverse reveal) and the
// room returns. The room behind is softly dimmed and blurred. Opening again raises the paper at its previous
// scroll position. Live HTML text (never an image): readable, translatable, accessible.
//
// Text comes from the structured content (src/config/invitation-content.ts); this design's greeting and
// introduction are the questionnaire's sample wording (Q46). Optional sections hide when absent. RSVP is a
// display placeholder only: replies are not collected (RSVP is a later, separately approved stage).
import { pixelButton } from './icons';
import type { InvitationContent } from '../../config/invitation-content';

const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const MERRY_TEXT = {
  greeting: 'A Little Christmas Magic Awaits',
  intro: 'You’re invited to celebrate Christmas with us. Join us for a cosy evening filled with laughter, warmth and festive cheer.',
  close: 'Close invitation',
  more: 'Scroll for more',
  dialog: 'Christmas invitation',
} as const;

/** One drawn line of the invitation as laid out on screen (paper-relative CSS px), for the 3D letter's face. */
export interface FaceText { text: string; x: number; y: number; w: number; font: string; color: string; align: CanvasTextAlign; lineH: number; spacing: number }
/** The reading letter's layout at scroll 0: the paper's rectangle in stage px, its visible height (to the bottom
 *  of the screen), and every text line and ornament inside that visible part. The 3D letter's face is drawn
 *  from this, so the two coincide at the handover (refinement direction, 17 November 2026). */
export interface HandoverLayout { stageW: number; stageH: number; left: number; top: number; width: number; visibleH: number; texts: FaceText[]; rules: { x: number; y: number; w: number }[]; sprigs: { x: number; y: number }[] }

export class LetterReader {
  readonly el: HTMLElement;
  readonly scroll: HTMLElement;
  readonly paper: HTMLElement;
  readonly closeBtn: HTMLButtonElement;
  private readonly hint: HTMLElement;
  /** 'hidden' | 'journey' (driven by the journey's arrival and lowering) | 'static' (opened again by Eye). */
  mode: 'hidden' | 'journey' | 'static' = 'hidden';
  /** Scroll position kept between openings (Eye restores it). */
  savedScroll = 0;
  private inerted: HTMLElement[] = [];
  private returnFocus: HTMLElement | null = null;
  private staticRaise = 0; // 0..1 for the static raise/lower animation
  private staticTarget = 0;
  private onStaticClosed: (() => void) | null = null;
  readonly counts = { opens: 0, closes: 0 };

  constructor(private readonly container: HTMLElement, content: InvitationContent, private readonly onClose: () => void) {
    const c = content;
    const el = document.createElement('section');
    el.className = 'mcLetter';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', MERRY_TEXT.dialog);
    el.hidden = true;
    const sprig = '<span class="mcSprig" aria-hidden="true"><i></i><b></b><i></i></span>';
    const section = (id: string, label: string, body: string): string => `<section class="mcSec" data-sec="${id}">${sprig}<h3>${esc(label)}</h3>${body}</section>`;
    el.innerHTML = `
      <div class="mcBackdrop" aria-hidden="true"></div>
      <div class="mcScroll" tabindex="0">
        <article class="mcPaper">
          <span class="mcCorner tl" aria-hidden="true"></span><span class="mcCorner tr" aria-hidden="true"></span>
          <span class="mcCorner bl" aria-hidden="true"></span><span class="mcCorner br" aria-hidden="true"></span>
          <button class="mcX" type="button" aria-label="${esc(MERRY_TEXT.close)}">${pixelButton('close', false)}</button>
          <header class="mcHead">
            <p class="mcSample">${esc(c.sampleLabel ?? '')}</p>
            <h2>${esc(MERRY_TEXT.greeting)}</h2>
            <div class="mcRule" aria-hidden="true"><span>❄</span></div>
            <p class="mcIntro">${esc(MERRY_TEXT.intro)}</p>
          </header>
          <p class="mcHosts">${esc(c.hosts)}</p>
          ${c.invitees ? section('invitees', 'Dear', `<p>${esc(c.invitees)}</p>`) : ''}
          ${section('occasion', 'The celebration', `<p class="strong">${esc(c.occasion)}</p>`)}
          ${section('when', 'When', `<p class="strong">${esc(c.date)}</p><p>${esc(c.time)}</p>`)}
          ${section('where', 'Where', `<p class="strong">${esc(c.venue)}</p><p>${esc(c.address)}</p>`)}
          ${c.dressCode ? section('dress', 'Dress code', `<p>${esc(c.dressCode)}</p>`) : ''}
          ${c.message ? section('message', 'A note from your hosts', `<p class="mcMsg">${esc(c.message)}</p>`) : ''}
          ${c.family ? section('family', 'With love from', `<p>${esc(c.family)}</p>`) : ''}
          ${c.rsvp ? section('rsvp', 'RSVP', `<p class="strong">${esc(c.rsvp.prompt)}</p><p>${esc(c.rsvp.detail)}</p><p class="mcNote">${esc(c.rsvp.note)}</p>`) : ''}
          <footer class="mcFoot" aria-hidden="true">❄ ✦ ❄</footer>
        </article>
      </div>
      <div class="mcMore" aria-hidden="true"><span class="mcV"></span><span class="mcHolly"></span></div>`;
    container.append(el);
    this.el = el;
    this.scroll = el.querySelector('.mcScroll')!;
    this.paper = el.querySelector('.mcPaper')!;
    this.closeBtn = el.querySelector('.mcX')!;
    this.hint = el.querySelector('.mcMore')!;
    this.closeBtn.addEventListener('click', (e) => { e.stopPropagation(); this.requestClose(); });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); this.requestClose(); }
      if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === this.closeBtn ? this.scroll : this.closeBtn).focus(); }
      e.stopPropagation();
    });
    for (const t of ['pointerdown', 'pointerup', 'click', 'touchstart', 'touchend']) el.addEventListener(t, (e) => e.stopPropagation());
    this.scroll.addEventListener('scroll', () => this.updateHint(), { passive: true });
  }

  private requestClose(): void {
    if (!this.interactive) return;
    this.savedScroll = this.scroll.scrollTop;
    if (this.mode === 'static') { this.staticTarget = 0; return; }
    this.onClose();
  }

  get interactive(): boolean { return (this.mode === 'journey' && this.lastEnter >= 0.999 && this.lastLowering === 0) || (this.mode === 'static' && this.staticTarget === 1 && this.staticRaise > 0.99); }
  private lastEnter = 0;
  private lastLowering = 0;

  /** Journey-driven state each frame: `fade` 0..1 while the live letter takes over from the 3D letter, which
   *  has come to rest exactly where this paper lies (reveal.ts: same rectangle, same design); `lowering` 0..1
   *  while closing. No slide and no size change: the paper is simply revealed over its 3D double, then the 3D
   *  letter is hidden. Interactive once fully shown. */
  journey(fade: number, lowering: number): void {
    if (this.mode === 'static') return;
    const show = fade > 0.001 && lowering < 1;
    if (show && this.mode === 'hidden') this.show('journey');
    if (!show && this.mode === 'journey') { this.hide(); return; }
    if (!show) return;
    this.lastEnter = fade; this.lastLowering = lowering;
    this.apply(lowering > 0 ? 1 : fade, lowering, 1);
  }

  /** Eye: raise the paper directly (no reveal), at the saved scroll position or a section. */
  openStatic(opts: { section?: string; onClosed?: () => void } = {}): void {
    if (this.mode !== 'hidden') return;
    this.returnFocus = document.activeElement as HTMLElement | null;
    this.show('static');
    this.staticRaise = 0; this.staticTarget = 1;
    this.onStaticClosed = opts.onClosed ?? null;
    // place the scroll now (the letter is laid out once shown) and again on the next frame, in case
    // layout settles late; a section's position is measured within the scrolling letter
    const place = (): void => {
      const sec = opts.section ? this.paper.querySelector<HTMLElement>(`[data-sec="${opts.section}"]`) : null;
      this.scroll.scrollTop = sec ? Math.max(0, sec.getBoundingClientRect().top - this.scroll.getBoundingClientRect().top + this.scroll.scrollTop - 24) : this.savedScroll;
      this.updateHint();
    };
    place();
    requestAnimationFrame(place);
  }

  /** Measure the paper as it will appear when the journey's reading view is up (scroll 0, settled). Lays the
   *  letter out invisibly if it is hidden. Line positions come from the browser's own line boxes. */
  measureHandover(): HandoverLayout | null {
    const wasHidden = this.el.hidden === true, st = this.el.style;
    const prev = { vis: st.visibility, op: st.getPropertyValue('--mc-op'), en: st.getPropertyValue('--mc-enter'), low: st.getPropertyValue('--mc-low') };
    const prevScroll = this.scroll.scrollTop;
    if (wasHidden) { st.visibility = 'hidden'; this.el.hidden = false; }
    st.setProperty('--mc-op', '1'); st.setProperty('--mc-enter', '1'); st.setProperty('--mc-low', '0');
    this.scroll.scrollTop = 0;
    const stage = this.container.getBoundingClientRect(), pr = this.paper.getBoundingClientRect();
    if (pr.width < 10) { this.restoreMeasure(wasHidden, prev, prevScroll); return null; }
    const visibleH = stage.bottom - pr.top;
    const texts: FaceText[] = [];
    const walker = document.createTreeWalker(this.paper, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = n.textContent ?? '';
      if (!t.trim()) continue;
      const parent = n.parentElement!;
      if (parent.closest('.mcX')) continue; // the close control is live HTML only
      const cs = getComputedStyle(parent);
      const r = document.createRange();
      // one entry per line box: split the text node into words and group them by their line's top
      const words = t.split(/(\s+)/); let off = 0; let line = '', lineTop = NaN, lineL = 0, lineR = 0;
      const tt = cs.textTransform, spacing = parseFloat(cs.letterSpacing) || 0;
      const cased = (x: string): string => (tt === 'uppercase' ? x.toUpperCase() : tt === 'lowercase' ? x.toLowerCase() : x);
      const flush = (): void => { if (line.trim()) texts.push({ spacing, text: cased(line.trim()), x: (lineL + lineR) / 2 - pr.left, y: lineTop - pr.top, w: lineR - lineL, font: `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, color: cs.color, align: 'center', lineH: parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3 }); };
      for (const wd of words) {
        if (!wd) continue;
        r.setStart(n, off); r.setEnd(n, off + wd.length); off += wd.length;
        if (!wd.trim()) { line += wd; continue; }
        const b = r.getBoundingClientRect();
        if (b.top > stage.bottom) break;
        if (Number.isNaN(lineTop) || Math.abs(b.top - lineTop) > 3) { flush(); line = ''; lineTop = b.top; lineL = b.left; }
        line += wd; lineR = b.right;
      }
      flush();
    }
    const rules = [...this.paper.querySelectorAll<HTMLElement>('.mcRule')].map((e) => { const b = e.getBoundingClientRect(); return { x: b.left - pr.left, y: b.top - pr.top + 8, w: b.width }; });
    const sprigs = [...this.paper.querySelectorAll<HTMLElement>('.mcSprig')].map((e) => { const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2 - pr.left, y: b.top + b.height / 2 - pr.top }; });
    const out: HandoverLayout = { stageW: stage.width, stageH: stage.height, left: pr.left - stage.left, top: pr.top - stage.top, width: pr.width, visibleH, texts: texts.filter((x) => x.y < visibleH), rules: rules.filter((x) => x.y < visibleH), sprigs: sprigs.filter((x) => x.y < visibleH) };
    this.restoreMeasure(wasHidden, prev, prevScroll);
    return out;
  }
  private restoreMeasure(wasHidden: boolean, prev: { vis: string; op: string; en: string; low: string }, scroll: number): void {
    const st = this.el.style;
    if (wasHidden) { this.el.hidden = true; st.visibility = prev.vis; }
    st.setProperty('--mc-op', prev.op || '0'); st.setProperty('--mc-enter', prev.en || '1'); st.setProperty('--mc-low', prev.low || '0');
    this.scroll.scrollTop = scroll;
  }

  /** Replay: close immediately, whatever the mode (no lowering animation), keeping nothing scrolled. */
  forceHide(): void {
    if (this.mode === 'hidden') return;
    this.staticTarget = 0; this.staticRaise = 0; this.onStaticClosed = null;
    this.hide();
    this.savedScroll = 0;
  }

  /** Static animation step (seconds). Returns true while animating. */
  step(dt: number): boolean {
    if (this.mode !== 'hidden') this.updateHint();
    if (this.mode !== 'static') return false;
    const sp = dt / 0.75;
    if (this.staticTarget > this.staticRaise) this.staticRaise = Math.min(1, this.staticRaise + sp);
    else if (this.staticTarget < this.staticRaise) this.staticRaise = Math.max(0, this.staticRaise - sp * 0.85); // (equal: settled, no jitter)
    const e = this.staticRaise * this.staticRaise * (3 - 2 * this.staticRaise);
    this.apply(e > 0 ? 1 : 0, 1 - e);
    if (this.staticTarget === 0 && this.staticRaise === 0) { this.hide(); const f = this.onStaticClosed; this.onStaticClosed = null; f?.(); }
    return true;
  }

  private apply(opacity: number, lowering: number, enter = 1): void {
    const s = this.el.style;
    s.setProperty('--mc-op', String(opacity));
    s.setProperty('--mc-low', String(lowering));
    s.setProperty('--mc-enter', String(enter));
    this.el.classList.toggle('reading', this.interactive);
  }

  private show(mode: 'journey' | 'static'): void {
    this.mode = mode;
    this.el.hidden = false;
    this.counts.opens++;
    this.inerted = [...this.container.children].filter((c) => c !== this.el && !(c as HTMLElement).inert) as HTMLElement[];
    for (const c of this.inerted) c.inert = true;
    if (mode === 'journey') requestAnimationFrame(() => { this.scroll.scrollTop = 0; this.updateHint(); });
    setTimeout(() => this.scroll.focus({ preventScroll: true }), 50);
  }

  private hide(): void {
    if (this.mode === 'hidden') return;
    this.savedScroll = this.scroll.scrollTop || this.savedScroll;
    this.mode = 'hidden';
    this.el.hidden = true;
    this.counts.closes++;
    this.lastEnter = 0; this.lastLowering = 0;
    for (const c of this.inerted) c.inert = false;
    this.inerted = [];
    (this.returnFocus ?? this.container).focus?.({ preventScroll: true });
    this.returnFocus = null;
  }

  private updateHint(): void {
    const s = this.scroll;
    this.hint.classList.toggle('gone', s.scrollTop + s.clientHeight >= s.scrollHeight - 24);
  }
}
