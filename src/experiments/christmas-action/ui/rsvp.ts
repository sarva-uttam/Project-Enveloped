// Response card from the finale by WhatsApp (Step 5): a small ivory stationery dialog prepares a message to the host's
// WhatsApp number; the guest presses Send in WhatsApp themselves. Nothing is stored or sent by the page, and entries
// are kept only in memory while the page stays open (closing and reopening keeps them). With no host number
// configured the card says replies are not set up and offers no action.
//
// The card's wording, fields and response mode are configuration (ResponseCardConfig). Two presets: INVITATION_CARD
// (attendance and party size) and WISH_CARD (name and message). In future, clients choose these in the survey.
import { createIconButton } from './button';
import { brandMarkup, starDividerMarkup } from './brand';

export interface ResponseCardConfig {
  mode: 'invitation' | 'wish';
  heading: string;
  /** Optional introductory line under the heading. */
  intro?: string;
  /** Optional reply deadline, shown as written (e.g. "Kindly reply by 14 December"); omitted when absent. */
  deadline?: string;
  labels: { name: string; accept: string; decline: string; party: string; message: string; submit: string; helper: string };
  /** Which fields appear. `attendance` and `party` apply to the invitation mode only. */
  fields: { attendance: boolean; party: boolean; message: boolean };
  /** Most guests one reply may include (the guest included). */
  guestAllowance: number;
}

const LABELS: ResponseCardConfig['labels'] = {
  name: 'Your name', accept: 'Joyfully accept', decline: 'Regretfully decline', party: 'Number attending, including you',
  message: 'Message (optional)', submit: 'Continue in WhatsApp', helper: 'Your reply opens in WhatsApp. Press Send there to deliver it.',
};

export const INVITATION_CARD: ResponseCardConfig = {
  mode: 'invitation', heading: 'Will you join us?', labels: LABELS,
  fields: { attendance: true, party: true, message: false }, guestAllowance: 20,
};

export const WISH_CARD: ResponseCardConfig = {
  mode: 'wish', heading: 'Send a message', labels: { ...LABELS, message: 'Your message' },
  fields: { attendance: false, party: false, message: true }, guestAllowance: 1,
};

export type RsvpConfig =
  | { kind: 'whatsapp'; number: string | null; title: string; card: ResponseCardConfig }
  | { kind: 'link'; url: string }
  | { kind: 'none' };

export interface RsvpReply { name: string; attending: boolean | null; party: number; message: string }

const asksAttendance = (c: ResponseCardConfig): boolean => c.mode === 'invitation' && c.fields.attendance;
const asksParty = (c: ResponseCardConfig): boolean => asksAttendance(c) && c.fields.party;

/** Digits of an international number (+230 5921 9524 -> 23059219524), or null if it is not usable. */
export function waNumber(n: string | null | undefined): string | null {
  const d = (n ?? '').replace(/[^\d]/g, '');
  return d.length >= 8 && d.length <= 15 ? d : null;
}

/** What is missing from a reply, or null when it can be sent. */
export function validateReply(r: RsvpReply, card: ResponseCardConfig = INVITATION_CARD): string | null {
  if (!r.name.trim()) return 'Please enter your name.';
  if (asksAttendance(card) && r.attending === null) return 'Please choose whether you will attend.';
  const max = Math.max(1, Math.floor(card.guestAllowance));
  if (asksParty(card) && r.attending && (!Number.isInteger(r.party) || r.party < 1 || r.party > max)) return `Please enter the number attending, from 1 to ${max}.`;
  if (card.mode === 'wish' && card.fields.message && !r.message.trim()) return 'Please write your message.';
  return null;
}

/** The prepared WhatsApp text. Absent details (no title, no party field, empty message) are left out. */
export function replyMessage(title: string, r: RsvpReply, card: ResponseCardConfig = INVITATION_CARD): string {
  const lines: string[] = [];
  if (title.trim()) lines.push(`${card.mode === 'wish' ? 'Message' : 'RSVP'}: ${title.trim()}`);
  lines.push(`Name: ${r.name.trim()}`);
  if (asksAttendance(card)) {
    if (!r.attending) lines.push('Attending: no, sorry I cannot attend');
    else lines.push(asksParty(card) ? `Attending: yes, party of ${r.party} (including me)` : 'Attending: yes');
  }
  if (card.fields.message && r.message.trim()) lines.push(`Message: ${r.message.trim()}`);
  return lines.join('\n');
}

/** The WhatsApp link with the prepared message, or null without a usable host number or a valid reply. */
export function whatsappUrl(number: string | null, title: string, r: RsvpReply, card: ResponseCardConfig = INVITATION_CARD): string | null {
  const n = waNumber(number);
  if (!n || validateReply(r, card)) return null;
  return `https://wa.me/${n}?text=${encodeURIComponent(replyMessage(title, r, card))}`;
}

const esc = (s: string): string => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);

export class RsvpDialog {
  readonly root = document.createElement('div');
  private readonly panel = document.createElement('div');
  private readonly status = document.createElement('p');
  private readonly name = document.createElement('input');
  private readonly party = document.createElement('input');
  private readonly message = document.createElement('textarea');
  private readonly partyRow = document.createElement('label');
  private readonly choices: HTMLButtonElement[] = [];
  private readonly go = document.createElement('button');
  private attending: boolean | null = null;
  private returnFocus: HTMLElement | null = null;
  onClose: () => void = () => {};

  constructor(private readonly cfg: { number: string | null; title: string; card: ResponseCardConfig }, private readonly openUrl = (url: string): void => { window.open(url, '_blank', 'noopener,noreferrer'); }) {
    const card = cfg.card, L = card.labels, ready = !!waNumber(cfg.number);
    this.root.className = 'xcRsvp'; this.root.hidden = true;
    this.panel.className = 'xcRsvpPanel';
    this.panel.dataset.mode = card.mode;
    this.panel.setAttribute('role', 'dialog'); this.panel.setAttribute('aria-modal', 'true'); this.panel.setAttribute('aria-labelledby', 'xcRsvpTitle');
    this.panel.tabIndex = -1;
    // the same medallion close control as the letter
    const close = createIconButton({ id: 'close', label: 'Close', icon: 'close', size: 'top' }).el;
    close.classList.add('xcRsvpClose'); close.removeAttribute('data-control'); close.setAttribute('aria-label', 'Close response card');
    close.addEventListener('click', () => this.close());
    const head = document.createElement('div'); head.className = 'xcRsvpHead';
    head.innerHTML = `<h2 id="xcRsvpTitle">${esc(card.heading)}</h2>${starDividerMarkup()}${card.intro ? `<p class="xcRsvpIntro">${esc(card.intro)}</p>` : ''}`;
    const nameRow = document.createElement('label'); nameRow.className = 'xcRsvpField'; nameRow.textContent = L.name;
    this.name.type = 'text'; this.name.autocomplete = 'name'; this.name.maxLength = 80; nameRow.append(this.name);
    const parts: HTMLElement[] = [head, nameRow];
    if (asksAttendance(card)) {
      const row = document.createElement('div'); row.className = 'xcRsvpChoices'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', card.heading);
      for (const [label, v] of [[L.accept, true], [L.decline, false]] as const) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', () => { this.attending = v; this.status.textContent = ''; this.sync(); });
        this.choices.push(b); row.append(b);
      }
      parts.push(row);
    }
    if (asksParty(card)) {
      this.partyRow.className = 'xcRsvpField'; this.partyRow.textContent = L.party;
      this.party.type = 'number'; this.party.min = '1'; this.party.max = String(Math.max(1, Math.floor(card.guestAllowance))); this.party.value = '1'; this.party.inputMode = 'numeric';
      this.partyRow.append(this.party); parts.push(this.partyRow);
    }
    if (card.fields.message) {
      const row = document.createElement('label'); row.className = 'xcRsvpField'; row.textContent = L.message;
      this.message.rows = 3; this.message.maxLength = 500; row.append(this.message); parts.push(row);
    }
    if (card.deadline) { const d = document.createElement('p'); d.className = 'xcRsvpDeadline'; d.textContent = card.deadline; parts.push(d); }
    this.go.type = 'button'; this.go.className = 'xcRsvpGo'; this.go.textContent = L.submit;
    this.go.addEventListener('click', () => this.submit());
    const helper = document.createElement('p'); helper.className = 'xcRsvpHelper'; helper.textContent = L.helper;
    this.status.className = 'xcRsvpStatus'; this.status.setAttribute('role', 'status');
    const sig = document.createElement('div'); sig.className = 'xcRsvpSig'; sig.innerHTML = brandMarkup('light');
    this.panel.append(...parts, this.go, helper, this.status, sig, close);
    if (!ready) { this.go.disabled = true; this.status.textContent = 'Replies by WhatsApp are not set up for this invitation yet.'; }
    this.root.append(this.panel);
    this.panel.addEventListener('input', () => { if (this.ready) this.status.textContent = ''; });
    this.root.addEventListener('keydown', (e) => this.onKey(e));
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'click', 'wheel', 'touchstart', 'touchmove']) this.root.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    this.root.addEventListener('click', (e) => { if (e.target === this.root) this.close(); });
    this.sync();
  }

  get open(): boolean { return !this.root.hidden; }
  get ready(): boolean { return !!waNumber(this.cfg.number); }
  reply(): RsvpReply { return { name: this.name.value, attending: this.attending, party: Number(this.party.value), message: this.message.value }; }

  private sync(): void {
    for (const [i, c] of this.choices.entries()) c.setAttribute('aria-pressed', String(this.attending === (i === 0)));
    this.partyRow.hidden = this.attending !== true;
  }

  private submit(): void {
    if (!this.ready) return;
    const r = this.reply(), problem = validateReply(r, this.cfg.card);
    if (problem) { this.status.textContent = problem; return; }
    const url = whatsappUrl(this.cfg.number, this.cfg.title, r, this.cfg.card);
    if (!url) return;
    this.openUrl(url);
    this.status.textContent = 'WhatsApp opened with your reply ready. It is not delivered until you press Send there.';
  }

  show(returnFocus: HTMLElement | null): void {
    this.returnFocus = returnFocus;
    this.root.hidden = false;
    this.panel.scrollTop = 0;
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
    const f = [...this.panel.querySelectorAll<HTMLElement>('input, textarea, button')].filter((x) => !(x as HTMLButtonElement).disabled && !x.closest('[hidden]'));
    const first = f[0], last = f[f.length - 1], a = document.activeElement;
    if (e.shiftKey && (a === first || a === this.panel)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  }
}
