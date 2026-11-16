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
import type { InvitationContent } from '../../config/invitation-content';

const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const MERRY_TEXT = {
  greeting: 'A Little Christmas Magic Awaits',
  intro: 'You’re invited to celebrate Christmas with us. Join us for a cosy evening filled with laughter, warmth and festive cheer.',
  close: 'Close invitation',
  more: 'Scroll for more',
  dialog: 'Christmas invitation',
} as const;

export class LetterReader {
  readonly el: HTMLElement;
  readonly scroll: HTMLElement;
  readonly paper: HTMLElement;
  readonly closeBtn: HTMLButtonElement;
  private readonly hint: HTMLElement;
  /** 'hidden' | 'journey' (driven by the journey's handover and lowering) | 'static' (opened again by Eye/RSVP). */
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
          <button class="mcX" type="button" aria-label="${esc(MERRY_TEXT.close)}">×</button>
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

  get interactive(): boolean { return (this.mode === 'journey' && this.lastOpacity >= 0.999) || (this.mode === 'static' && this.staticTarget === 1 && this.staticRaise > 0.99); }
  private lastOpacity = 0;

  /** Journey-driven state each frame: `opacity` from the 3D card handover; `lowering` 0..1 while closing. */
  journey(opacity: number, lowering: number): void {
    if (this.mode === 'static') return;
    const show = opacity > 0.001;
    if (show && this.mode === 'hidden') this.show('journey');
    if (!show && this.mode === 'journey') { this.hide(); return; }
    if (!show) return;
    this.lastOpacity = opacity;
    this.apply(lowering > 0 ? 1 : opacity, lowering);
  }

  /** Eye / RSVP: raise the paper directly (no reveal), at the saved scroll position or a section. */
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

  private apply(opacity: number, lowering: number): void {
    const s = this.el.style;
    s.setProperty('--mc-op', String(opacity));
    s.setProperty('--mc-low', String(lowering));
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
    this.lastOpacity = 0;
    for (const c of this.inerted) c.inert = false;
    this.inerted = [];
    (this.returnFocus ?? this.container).focus?.({ preventScroll: true });
    this.returnFocus = null;
  }

  private updateHint(): void {
    const s = this.scroll;
    this.hint.classList.toggle('gone', s.scrollTop + s.clientHeight >= s.scrollHeight - 24);
  }

  /** The paper's head (the card the 3D card hands over to), in NDC of the container, at scroll 0. */
  headRect(cardAspect: number): { cx: number; cy: number; w: number; h: number } {
    const box = this.container.getBoundingClientRect();
    const wasHidden = this.el.hidden;
    if (wasHidden) { this.el.style.visibility = 'hidden'; this.el.hidden = false; }
    const p = this.paper.getBoundingClientRect(), sc = this.scroll.scrollTop;
    if (wasHidden) { this.el.hidden = true; this.el.style.visibility = ''; }
    const scale = box.width / (this.container.offsetWidth || box.width);
    const w = p.width / scale, x = (p.left - box.left) / scale, y = (p.top - box.top) / scale + sc / 1;
    const h = w / cardAspect, W = this.container.offsetWidth, H = this.container.offsetHeight;
    return { cx: ((x + w / 2) / W) * 2 - 1, cy: 1 - ((y + h / 2) / H) * 2, w: (w / W) * 2, h: (h / H) * 2 };
  }
}
