// RSVP from the finale by WhatsApp: a small dialog (guest name, attending or not, party size when attending) prepares
// a message to the host's WhatsApp number; the guest presses Send in WhatsApp themselves. Nothing is stored or sent
// by the page. With no host number configured the dialog says RSVP is not set up and offers no action.
export type RsvpConfig =
  | { kind: 'whatsapp'; number: string | null; title: string }
  | { kind: 'link'; url: string }
  | { kind: 'none' };

export interface RsvpReply { name: string; attending: boolean | null; party: number }

/** Digits of an international number (+230 5921 9524 -> 23059219524), or null if it is not usable. */
export function waNumber(n: string | null | undefined): string | null {
  const d = (n ?? '').replace(/[^\d]/g, '');
  return d.length >= 8 && d.length <= 15 ? d : null;
}

/** What is missing from a reply, or null when it can be sent. */
export function validateReply(r: RsvpReply): string | null {
  if (!r.name.trim()) return 'Please enter your name.';
  if (r.attending === null) return 'Please choose whether you will attend.';
  if (r.attending && (!Number.isInteger(r.party) || r.party < 1 || r.party > 20)) return 'Please enter a party size from 1 to 20.';
  return null;
}

export function replyMessage(title: string, r: RsvpReply): string {
  const lines = [`RSVP: ${title}`, `Name: ${r.name.trim()}`, r.attending ? `Attending: yes, party of ${r.party} (including me)` : 'Attending: no, sorry I cannot attend'];
  return lines.join('\n');
}

/** The WhatsApp link with the prepared message, or null without a usable host number or a valid reply. */
export function whatsappUrl(number: string | null, title: string, r: RsvpReply): string | null {
  const n = waNumber(number);
  if (!n || validateReply(r)) return null;
  return `https://wa.me/${n}?text=${encodeURIComponent(replyMessage(title, r))}`;
}

export class RsvpDialog {
  readonly root = document.createElement('div');
  private readonly panel = document.createElement('div');
  private readonly status = document.createElement('p');
  private readonly name = document.createElement('input');
  private readonly party = document.createElement('input');
  private readonly partyRow = document.createElement('label');
  private readonly choices: HTMLButtonElement[] = [];
  private readonly go = document.createElement('button');
  private attending: boolean | null = null;
  private returnFocus: HTMLElement | null = null;
  onClose: () => void = () => {};

  constructor(private readonly cfg: { number: string | null; title: string }, private readonly openUrl = (url: string): void => { window.open(url, '_blank', 'noopener,noreferrer'); }) {
    const ready = !!waNumber(cfg.number);
    this.root.className = 'xcRsvp'; this.root.hidden = true;
    this.panel.className = 'xcRsvpPanel';
    this.panel.setAttribute('role', 'dialog'); this.panel.setAttribute('aria-modal', 'true'); this.panel.setAttribute('aria-labelledby', 'xcRsvpTitle');
    this.panel.tabIndex = -1;
    const close = document.createElement('button');
    close.type = 'button'; close.className = 'xcRsvpClose'; close.setAttribute('aria-label', 'Close RSVP');
    close.innerHTML = '<svg viewBox="0 0 12 12" width="16" height="16" aria-hidden="true"><path d="M2 2L10 10M10 2L2 10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    close.addEventListener('click', () => this.close());
    this.panel.innerHTML = '<h2 id="xcRsvpTitle">RSVP</h2>';
    const nameRow = document.createElement('label'); nameRow.className = 'xcRsvpField'; nameRow.textContent = 'Your name';
    this.name.type = 'text'; this.name.autocomplete = 'name'; this.name.maxLength = 80; nameRow.append(this.name);
    const row = document.createElement('div'); row.className = 'xcRsvpChoices'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Will you attend?');
    for (const [label, v] of [['I will attend', true], ['I cannot attend', false]] as const) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => { this.attending = v; this.sync(); });
      this.choices.push(b); row.append(b);
    }
    this.partyRow.className = 'xcRsvpField'; this.partyRow.textContent = 'Party size (including you)';
    this.party.type = 'number'; this.party.min = '1'; this.party.max = '20'; this.party.value = '1'; this.party.inputMode = 'numeric'; this.partyRow.append(this.party);
    this.go.type = 'button'; this.go.className = 'xcRsvpGo'; this.go.textContent = 'Continue in WhatsApp';
    this.go.addEventListener('click', () => this.submit());
    this.status.className = 'xcRsvpStatus'; this.status.setAttribute('role', 'status');
    this.panel.append(nameRow, row, this.partyRow, this.go, this.status, close);
    if (!ready) { this.go.disabled = true; this.status.textContent = 'RSVP by WhatsApp is not set up for this invitation yet.'; }
    this.root.append(this.panel);
    this.root.addEventListener('keydown', (e) => this.onKey(e));
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'click', 'wheel', 'touchstart', 'touchmove']) this.root.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    this.root.addEventListener('click', (e) => { if (e.target === this.root) this.close(); });
    this.sync();
  }

  get open(): boolean { return !this.root.hidden; }
  get ready(): boolean { return !!waNumber(this.cfg.number); }
  reply(): RsvpReply { return { name: this.name.value, attending: this.attending, party: Number(this.party.value) }; }

  private sync(): void {
    for (const [i, c] of this.choices.entries()) c.setAttribute('aria-pressed', String(this.attending === (i === 0)));
    this.partyRow.hidden = this.attending !== true;
  }

  private submit(): void {
    if (!this.ready) return;
    const r = this.reply(), problem = validateReply(r);
    if (problem) { this.status.textContent = problem; return; }
    const url = whatsappUrl(this.cfg.number, this.cfg.title, r);
    if (!url) return;
    this.openUrl(url);
    this.status.textContent = 'WhatsApp opens with your reply ready. Press Send in WhatsApp to reply.';
  }

  show(returnFocus: HTMLElement | null): void {
    this.returnFocus = returnFocus;
    this.root.hidden = false;
    (this.ready ? this.name : this.panel).focus();
  }

  close(): void {
    if (!this.open) return;
    this.root.hidden = true;
    this.onClose();
    this.returnFocus?.focus();
  }

  private onKey(e: KeyboardEvent): void {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); this.close(); return; }
    if (e.key !== 'Tab') return;
    const f = [...this.panel.querySelectorAll<HTMLElement>('input, button')].filter((x) => !(x as HTMLButtonElement).disabled && !x.closest('[hidden]'));
    const first = f[0], last = f[f.length - 1], a = document.activeElement;
    if (e.shiftKey && (a === first || a === this.panel)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  }
}
