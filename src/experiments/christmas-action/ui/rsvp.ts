// RSVP from the finale. A configured destination (a link) opens in a new tab. With no configuration — the case
// in this review demo — a clearly labelled development sample opens instead: it shows where the reply step sits,
// keeps a choice on the page only, and never sends or saves anything.
export type RsvpConfig = { kind: 'link'; url: string } | { kind: 'none' };

export class SampleRsvpDialog {
  readonly root = document.createElement('div');
  private readonly panel = document.createElement('div');
  private readonly status = document.createElement('p');
  private readonly choices: HTMLButtonElement[] = [];
  private returnFocus: HTMLElement | null = null;
  onClose: () => void = () => {};

  constructor() {
    this.root.className = 'xcRsvp';
    this.root.hidden = true;
    this.panel.className = 'xcRsvpPanel';
    this.panel.setAttribute('role', 'dialog');
    this.panel.setAttribute('aria-modal', 'true');
    this.panel.setAttribute('aria-labelledby', 'xcRsvpTitle');
    this.panel.tabIndex = -1;
    const close = document.createElement('button');
    close.type = 'button'; close.className = 'xcRsvpClose'; close.setAttribute('aria-label', 'Close the RSVP sample');
    close.innerHTML = '<svg viewBox="0 0 12 12" width="16" height="16" aria-hidden="true" shape-rendering="crispEdges"><path d="M2 2h2v2H2zM8 2h2v2H8zM4 4h2v2H4zM6 4h2v2H6zM4 6h4v2H4zM2 8h2v2H2zM8 8h2v2H8z" fill="currentColor"/></svg>';
    close.addEventListener('click', () => this.close());
    this.panel.innerHTML =
      '<p class="xcRsvpTag">Development sample</p><h2 id="xcRsvpTitle">RSVP</h2>' +
      '<p>No RSVP destination is configured for this demo. This sample only shows where the reply step opens. <strong>Nothing is sent or saved.</strong></p>';
    const row = document.createElement('div'); row.className = 'xcRsvpChoices';
    for (const label of ['I will attend', 'I cannot attend']) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => this.choose(b));
      this.choices.push(b); row.append(b);
    }
    this.status.className = 'xcRsvpStatus'; this.status.setAttribute('role', 'status');
    this.panel.append(row, this.status, close);
    this.root.append(this.panel);
    this.root.addEventListener('keydown', (e) => this.onKey(e));
    // nothing inside reaches the scene or the controls underneath
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'click', 'wheel', 'touchstart', 'touchmove']) this.root.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    this.root.addEventListener('click', (e) => { if (e.target === this.root) this.close(); });
  }

  get open(): boolean { return !this.root.hidden; }

  show(returnFocus: HTMLElement | null): void {
    this.returnFocus = returnFocus;
    for (const b of this.choices) b.setAttribute('aria-pressed', 'false');
    this.status.textContent = '';
    this.root.hidden = false;
    this.panel.focus();
  }

  close(): void {
    if (!this.open) return;
    this.root.hidden = true;
    this.onClose();
    this.returnFocus?.focus();
  }

  private choose(b: HTMLButtonElement): void {
    for (const c of this.choices) c.setAttribute('aria-pressed', String(c === b));
    this.status.textContent = `"${b.textContent}" is selected on this page only. It was not sent.`;
  }

  private onKey(e: KeyboardEvent): void {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); this.close(); return; }
    if (e.key !== 'Tab') return;
    const f = [...this.panel.querySelectorAll<HTMLElement>('button')];
    const first = f[0], last = f[f.length - 1], a = document.activeElement;
    if (e.shiftKey && (a === first || a === this.panel)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  }
}
