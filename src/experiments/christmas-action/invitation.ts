// Christmas main action: the readable invitation panel (step C). Real, selectable HTML text in a stable panel
// covering about 90% of the screen inside the safe area; vertical scrolling with a downward indicator while more
// content remains; a close (×) button that stays visible while scrolling, has an accessible name, takes focus
// when the panel opens and keeps keyboard focus inside the dialog; Escape closes. No auto-close and no need to
// reach the bottom. Pointer and wheel events stay inside the panel (the scene never sees them).
// Content comes from src/config/invitation-content.ts (labelled sample content; nothing is invented).
import { READER_LABELS, visibleSections, type InvitationContent, type ReaderSectionId } from '../../config/invitation-content';

const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export class InvitationPanel {
  readonly root = document.createElement('div');
  readonly scroller = document.createElement('div');
  readonly close = document.createElement('button');
  private readonly more = document.createElement('div');
  private lastFocus: Element | null = null;
  open = false;

  constructor(content: InvitationContent, sections: readonly ReaderSectionId[], private readonly onClose: () => void) {
    this.root.className = 'caInvite';
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', READER_LABELS.dialog);
    this.root.hidden = true;
    const card = document.createElement('div'); card.className = 'caInviteCard';
    this.close.type = 'button'; this.close.className = 'caInviteClose';
    this.close.setAttribute('aria-label', READER_LABELS.close);
    this.close.innerHTML = '<svg viewBox="0 0 12 12" width="18" height="18" aria-hidden="true" shape-rendering="crispEdges"><path d="M2 2h2v1h1v1h2V3h1V2h2v2H9v1H8v2h1v1h1v2H8V9H7V8H5v1H4v1H2V8h1V7h1V5H3V4H2z" fill="currentColor"/></svg>';
    this.scroller.className = 'caInviteScroll';
    this.scroller.tabIndex = 0;
    this.scroller.setAttribute('aria-label', 'Invitation text');
    this.scroller.innerHTML = this.html(content, sections);
    this.more.className = 'caInviteMore'; this.more.setAttribute('aria-hidden', 'true');
    this.more.innerHTML = '<svg viewBox="0 0 10 6" width="20" height="12" shape-rendering="crispEdges"><path d="M0 0h2v1h1v1h1v1h2V2h1V1h1V0h2v2H9v1H8v1H7v1H6v1H4V5H3V4H2V3H1V2H0z" fill="currentColor"/></svg>';
    card.append(this.scroller, this.more, this.close);
    this.root.append(card);
    this.close.addEventListener('click', () => this.requestClose());
    this.scroller.addEventListener('scroll', () => this.syncMore(), { passive: true });
    this.root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.requestClose(); return; }
      if (e.key === 'Tab') {
        // keep focus inside the dialog: the scrolling text and the close button
        const order: HTMLElement[] = [this.scroller, this.close];
        const i = order.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        order[(i + (e.shiftKey ? order.length - 1 : 1) + order.length) % order.length].focus();
      }
      e.stopPropagation();
    });
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'touchstart', 'touchmove', 'click']) this.root.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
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
      '<div class="caOrn" aria-hidden="true"></div>',
      `<h2>${esc(c.title)}</h2>`,
      `<p class="caHosts">${esc(c.hosts)}</p>`,
      `<p class="caOcc">${esc(c.occasion)}</p>`,
      '<div class="caRule" aria-hidden="true"></div>',
      ...visibleSections(c, sections).map(part),
      '<div class="caOrn caOrnEnd" aria-hidden="true"></div>',
    ].join('');
  }

  private syncMore(): void {
    const s = this.scroller, left = s.scrollHeight - s.clientHeight - s.scrollTop;
    this.more.classList.toggle('show', left > 8);
  }

  /** Whether more content remains below (the indicator's state). */
  get moreBelow(): boolean { return this.more.classList.contains('show'); }

  show(): void {
    if (this.open) return;
    this.open = true;
    this.lastFocus = document.activeElement;
    this.root.hidden = false;
    this.root.style.pointerEvents = '';
    this.root.removeAttribute('aria-hidden');
    this.scroller.scrollTop = 0;
    requestAnimationFrame(() => this.syncMore());
    this.close.focus({ preventScroll: true });
    this.syncMore();
  }

  /** Close: stop taking input and return focus now; the page fades the panel out, then calls `finish()`. */
  hide(): void {
    if (!this.open) return;
    this.open = false;
    this.root.style.pointerEvents = 'none';
    this.root.setAttribute('aria-hidden', 'true');
    if (this.lastFocus instanceof HTMLElement && document.contains(this.lastFocus)) this.lastFocus.focus({ preventScroll: true });
    else (document.activeElement as HTMLElement | null)?.blur?.();
  }

  /** Fully removed (after the fade-out). */
  finish(): void { this.root.hidden = true; }

  private requestClose(): void { if (this.open) { this.hide(); this.onClose(); } }

  /** Re-check the indicator (after a resize). */
  refresh(): void { this.syncMore(); }
}
