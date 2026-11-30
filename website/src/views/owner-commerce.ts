// Owner tools on one project (views/owner-projects.ts): manually entered quotes (drafts, issue, withdraw, new
// version), manual payment records (record, reverse with a reason), private image previews with customer feedback,
// owner responses and revision rounds. No calculator: the owner types the final total and the database splits it
// (40% upfront, balance = total − upfront). Nothing here sends email or claims anything was delivered.
// Every action is checked again by the database (owner with two-step sign-in, stale and duplicate protection).
import { esc } from '../lib/dom';
import { notify } from '../ui/notice';
import { confirmDialog } from '../ui/confirm';
import { AccountError, type AccountBackend, type Preview, type ProjectCommerce, type Quote, type RevisionRound } from '../account/backend';
import { formatDate, formatDay } from '../account/model';
import { CURRENCIES, amountInput, formatMoney, parseAmount, splitTotal } from '../account/money';

const METHODS = ['Bank transfer', 'Cash', 'Mobile payment', 'Card', 'Other'] as const;
const errText = (e: unknown, fallback: string): string => (e instanceof AccountError ? e.message : fallback);
/** Today's date on this device (local time zone), as YYYY-MM-DD. */
const today = (): string => new Date().toLocaleDateString('en-CA');
const opt = (v: string, label: string, sel: boolean) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(label)}</option>`;
const quoteStatus = (q: Quote): string => (q.expired ? 'Expired' : { draft: 'Draft (private)', issued: 'Issued: awaiting decision', accepted: 'Accepted', declined: 'Declined', withdrawn: 'Withdrawn', superseded: 'Superseded' }[q.status]);

function quotesHtml(c: ProjectCommerce): string {
  const rows = c.quotes.map((q) => `<li class="owner-item" data-quote-row="${q.version}">
      <p><strong>Version ${q.version}</strong> · ${esc(quoteStatus(q))} · ${esc(formatMoney(q.totalMinor, q.currency))}${q.validUntil ? ` · valid until ${esc(formatDate(q.validUntil))}` : ''}</p>
      <div class="owner-item__actions">
        ${q.status === 'draft' ? `<button type="button" class="btn btn--ghost btn--sm" data-edit-quote="${esc(q.id)}">Edit</button><button type="button" class="btn btn--primary btn--sm" data-issue-quote="${esc(q.id)}">Issue</button>` : ''}
        ${q.status === 'issued' && !q.expired ? `<button type="button" class="btn btn--ghost btn--sm" data-withdraw-quote="${esc(q.id)}">Withdraw</button>` : ''}
        ${q.status !== 'draft' ? `<button type="button" class="btn btn--ghost btn--sm" data-copy-quote="${esc(q.id)}">New version from this</button>` : ''}
      </div></li>`).join('');
  return `<section class="owner-section" aria-labelledby="oq-title"><h2 id="oq-title" class="studio-label">Quotes</h2>
    ${rows ? `<ul class="owner-items">${rows}</ul>` : '<p class="studio-quiet">No quotes yet.</p>'}
    <button type="button" class="btn btn--ghost btn--sm" data-new-quote>New quote</button>
    <form class="settings-form owner-subform" data-quote-form hidden novalidate>
      <h3 class="h4" data-quote-form-title>New quote</h3>
      <label class="field"><span class="field__label">Scope and deliverables</span><textarea name="scope" rows="4" maxlength="2000"></textarea></label>
      <label class="field"><span class="field__label">Exclusions <span class="muted">(optional)</span></span><textarea name="exclusions" rows="2" maxlength="1000"></textarea></label>
      <div class="owner-row2">
        <label class="field"><span class="field__label">Currency</span><select name="currency">${CURRENCIES.map((x) => opt(x, x, x === (c.money.currency ?? 'MUR'))).join('')}</select></label>
        <label class="field"><span class="field__label">Final total</span><input name="total" inputmode="decimal" autocomplete="off" aria-describedby="total-error quote-split"><span class="field__error" id="total-error" hidden></span></label>
      </div>
      <p class="small" id="quote-split" data-quote-split aria-live="polite"></p>
      <label class="field"><span class="field__label">Valid until <span class="muted">(optional)</span></span><input name="validUntil" type="date" min="${today()}"></label>
      <p class="small muted">Included in every quote: one revision round (further rounds quoted separately); one week of hosting with dates agreed separately.</p>
      <p class="studio-form-status" data-quote-status role="status" aria-live="polite"></p>
      <div class="owner-item__actions"><button type="submit" class="btn btn--primary btn--sm">Save draft</button><button type="button" class="btn btn--ghost btn--sm" data-cancel-quote>Cancel</button></div>
    </form>
  </section>`;
}

function paymentsHtml(c: ProjectCommerce): string {
  const m = c.money;
  const summary = m.acceptedQuotes && m.currency ? `<dl class="quote-amounts" data-owner-money>
      <div><dt>Agreed</dt><dd>${esc(formatMoney(m.agreedMinor, m.currency))}</dd></div>
      <div><dt>Upfront</dt><dd>${esc(formatMoney(m.upfrontMinor, m.currency))}</dd></div>
      <div><dt>Paid</dt><dd>${esc(formatMoney(m.paidMinor, m.currency))}</dd></div>
      <div><dt>${m.remainingMinor < 0 ? 'Overpaid' : 'Remaining'}</dt><dd${m.remainingMinor < 0 ? ' class="money-over"' : ''}>${esc(formatMoney(Math.abs(m.remainingMinor), m.currency))}</dd></div>
    </dl>` : '<p class="studio-quiet">Payments can be recorded after the customer accepts a quote.</p>';
  const rows = c.payments.map((p) => `<li class="owner-item${p.reversal ? ' is-reversed' : ''}" data-payment-row>
      <p><strong>${esc(formatMoney(p.amountMinor, p.currency))}</strong> · ${esc(formatDate(p.receivedOn))} · ${esc(p.method)}${p.reference ? ` · ${esc(p.reference)}` : ''}</p>
      ${p.reversal ? `<p class="small muted">Reversed ${esc(formatDay(p.reversal.reversedAt))}: ${esc(p.reversal.reason)}</p>`
        : `<button type="button" class="btn btn--ghost btn--sm" data-reverse-open="${esc(p.id)}" aria-expanded="false">Reverse…</button>
           <form class="owner-inline" data-reverse-form="${esc(p.id)}" hidden novalidate><label class="field"><span class="field__label">Reason for reversing</span><input name="reason" maxlength="280"></label><button type="submit" class="btn btn--ghost btn--sm btn--danger">Reverse payment</button></form>`}
    </li>`).join('');
  return `<section class="owner-section" aria-labelledby="op-title"><h2 id="op-title" class="studio-label">Payments received</h2>
    ${summary}
    ${rows ? `<ul class="owner-items">${rows}</ul>` : ''}
    ${m.acceptedQuotes && m.currency ? `<form class="settings-form owner-subform" data-payment-form data-request-key="${crypto.randomUUID()}" novalidate>
      <h3 class="h4">Record a payment received</h3>
      <div class="owner-row2">
        <label class="field"><span class="field__label">Amount</span><input name="amount" inputmode="decimal" autocomplete="off" aria-describedby="amount-error"><span class="field__error" id="amount-error" hidden></span></label>
        <label class="field"><span class="field__label">Currency</span><select name="currency">${CURRENCIES.map((x) => opt(x, x, x === m.currency)).join('')}</select></label>
      </div>
      <div class="owner-row2">
        <label class="field"><span class="field__label">Date received</span><input name="receivedOn" type="date" value="${today()}" max="${today()}"></label>
        <label class="field"><span class="field__label">Method</span><select name="method">${METHODS.map((x) => opt(x, x, false)).join('')}</select></label>
      </div>
      <label class="field"><span class="field__label">Reference <span class="muted">(optional)</span></span><input name="reference" maxlength="80" autocomplete="off"></label>
      <p class="studio-form-status" data-payment-status role="status" aria-live="polite"></p>
      <button type="submit" class="btn btn--primary btn--sm">Record payment</button>
    </form>` : ''}
  </section>`;
}

const roundLabel = (r: RevisionRound): string => `Round ${r.number} · ${r.kind === 'fix' ? 'free correction' : r.included ? 'included' : 'additional'} · ${{ open: 'in progress', needs_quote: 'needs a separately agreed quote', fulfilled: 'fulfilled' }[r.status]}`;

function previewItem(p: Preview, c: ProjectCommerce): string {
  const d = p.decision;
  const round = c.rounds.find((r) => r.openedByPreview === p.id);
  return `<li class="owner-item" data-preview-row="${p.version}">
    <div class="owner-preview">${p.url ? `<img src="${esc(p.url)}" alt="Preview version ${p.version}" loading="lazy">` : ''}
      <div><p><strong>Version ${p.version}</strong> · ${esc(formatDay(p.createdAt))}</p>${p.note ? `<p class="small">${esc(p.note)}</p>` : ''}
        <p class="small" data-preview-state>${!d ? 'Awaiting the customer’s response' : d.kind === 'approved' ? `Approved by the customer · ${esc(formatDay(d.createdAt))}` : `Changes requested · ${esc(formatDay(d.createdAt))}`}</p></div></div>
    ${d?.kind === 'changes' ? `<p class="preview-feedback">${esc(d.feedback)}</p>
      <form class="owner-inline" data-respond-form="${esc(p.id)}" novalidate><label class="field"><span class="field__label">Your reply (the customer sees it)</span><textarea name="response" rows="2" maxlength="1000">${esc(d.ownerResponse ?? '')}</textarea></label><button type="submit" class="btn btn--ghost btn--sm">Save reply</button></form>` : ''}
    ${round ? `<div class="owner-round"><p class="small" data-round-label>${esc(roundLabel(round))}</p>
      ${round.status !== 'fulfilled' ? `<div class="owner-item__actions">
        ${round.kind === 'revision' ? `<button type="button" class="btn btn--ghost btn--sm" data-round="${esc(round.id)}" data-round-kind="fix">Mark as free correction</button>` : `<button type="button" class="btn btn--ghost btn--sm" data-round="${esc(round.id)}" data-round-kind="revision">Count as a revision</button>`}
        ${round.status === 'needs_quote' ? `<button type="button" class="btn btn--ghost btn--sm" data-round="${esc(round.id)}" data-round-kind="revision" data-round-proceed>Proceed (quote agreed)</button>` : ''}
      </div>` : ''}</div>` : ''}
  </li>`;
}

function previewsHtml(c: ProjectCommerce): string {
  return `<section class="owner-section" aria-labelledby="ov-title"><h2 id="ov-title" class="studio-label">Previews</h2>
    <form class="settings-form owner-subform" data-preview-form novalidate>
      <label class="field"><span class="field__label">Preview image (JPEG, PNG or WebP, up to 5 MB)</span><input name="file" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="file-error"><span class="field__error" id="file-error" hidden></span></label>
      <label class="field"><span class="field__label">Note for the customer <span class="muted">(optional)</span></span><input name="note" maxlength="280"></label>
      <p class="studio-form-status" data-preview-status role="status" aria-live="polite"></p>
      <button type="submit" class="btn btn--primary btn--sm">Share preview version ${(c.previews[0]?.version ?? 0) + 1}</button>
    </form>
    ${c.previews.length ? `<ul class="owner-items">${c.previews.map((p) => previewItem(p, c)).join('')}</ul>` : '<p class="studio-quiet">No previews shared yet.</p>'}
  </section>`;
}

export function mountOwnerCommerce(host: HTMLElement, backend: AccountBackend, projectId: string, alive: () => boolean): void {
  let editing: { id: string | null; rowVersion: number | null } = { id: null, rowVersion: null };
  const load = async () => {
    host.setAttribute('aria-busy', 'true');
    try {
      const c = await backend.ownerCommerce(projectId);
      if (!alive()) return;
      host.innerHTML = quotesHtml(c) + paymentsHtml(c) + previewsHtml(c);
      bind(c);
    } catch (e) {
      if (!alive()) return;
      host.innerHTML = `<div class="studio-empty-compact" role="alert"><p>${esc(errText(e, 'Quotes, payments and previews could not be loaded.'))}</p><button type="button" class="btn btn--primary" data-oc-retry>Try again</button></div>`;
      host.querySelector('[data-oc-retry]')!.addEventListener('click', () => void load());
    } finally { if (alive()) host.removeAttribute('aria-busy'); }
  };
  const act = async (btn: HTMLButtonElement | null, run: () => Promise<unknown>, done: string, status?: HTMLElement | null): Promise<boolean> => {
    if (btn) btn.disabled = true;
    try { await run(); if (!alive()) return false; notify(done); await load(); return true; }
    catch (e) {
      if (!alive()) return false;
      if (btn) btn.disabled = false;
      const msg = errText(e, 'That change could not be saved.');
      if (status) { status.textContent = msg; status.dataset.kind = 'error'; } else notify(msg);
      if (e instanceof AccountError && e.code === 'stale') await load();
      return false;
    }
  };

  const bind = (c: ProjectCommerce) => {
    const byId = (id: string) => c.quotes.find((q) => q.id === id)!;
    // ── Quotes ──
    const form = host.querySelector<HTMLFormElement>('[data-quote-form]')!;
    const val = (n: string) => (form.elements.namedItem(n) as HTMLInputElement).value;
    const split = form.querySelector<HTMLElement>('[data-quote-split]')!;
    const showSplit = () => {
      const total = parseAmount(val('total'));
      split.textContent = total ? `Upfront: ${formatMoney(splitTotal(total).upfront, val('currency'))} · Balance: ${formatMoney(splitTotal(total).balance, val('currency'))}` : '';
    };
    form.addEventListener('input', showSplit);
    const openForm = (q: Quote | null, asNew: boolean) => {
      editing = asNew || !q ? { id: null, rowVersion: null } : { id: q.id, rowVersion: q.rowVersion ?? null };
      form.hidden = false;
      form.querySelector<HTMLElement>('[data-quote-form-title]')!.textContent = editing.id ? `Edit draft version ${q!.version}` : 'New quote';
      (form.elements.namedItem('scope') as HTMLTextAreaElement).value = q?.scope ?? '';
      (form.elements.namedItem('exclusions') as HTMLTextAreaElement).value = q?.exclusions ?? '';
      if (q) (form.elements.namedItem('currency') as HTMLSelectElement).value = q.currency;
      (form.elements.namedItem('total') as HTMLInputElement).value = q ? amountInput(q.totalMinor) : '';
      (form.elements.namedItem('validUntil') as HTMLInputElement).value = asNew ? '' : q?.validUntil ?? '';
      showSplit();
      (form.elements.namedItem('scope') as HTMLTextAreaElement).focus();
    };
    host.querySelector('[data-new-quote]')!.addEventListener('click', () => openForm(null, true));
    host.querySelector('[data-cancel-quote]')!.addEventListener('click', () => { form.hidden = true; });
    host.querySelectorAll<HTMLButtonElement>('[data-edit-quote]').forEach((b) => b.addEventListener('click', () => openForm(byId(b.dataset.editQuote!), false)));
    host.querySelectorAll<HTMLButtonElement>('[data-copy-quote]').forEach((b) => b.addEventListener('click', () => openForm(byId(b.dataset.copyQuote!), true)));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const total = parseAmount(val('total'));
      const err = form.querySelector<HTMLElement>('#total-error')!;
      err.hidden = !!total; err.textContent = total ? '' : 'Enter the final total, for example 12500 or 12,500.00.';
      (form.elements.namedItem('total') as HTMLInputElement).setAttribute('aria-invalid', String(!total));
      if (!total) { (form.elements.namedItem('total') as HTMLInputElement).focus(); return; }
      await act(form.querySelector('button[type="submit"]'), () => backend.ownerSaveQuoteDraft(projectId, editing.id, editing.rowVersion,
        { scope: val('scope'), exclusions: val('exclusions'), currency: val('currency'), totalMinor: total, validUntil: val('validUntil') || null }), 'Draft saved. The customer cannot see drafts.', form.querySelector('[data-quote-status]'));
    });
    host.querySelectorAll<HTMLButtonElement>('[data-issue-quote]').forEach((b) => b.addEventListener('click', async () => {
      const q = byId(b.dataset.issueQuote!);
      const ok = await confirmDialog({ title: `Issue quote version ${q.version}?`, message: `The customer will see it in their account and can accept or decline it: total ${formatMoney(q.totalMinor, q.currency)}, upfront ${formatMoney(q.upfrontMinor, q.currency)}, balance ${formatMoney(q.balanceMinor, q.currency)}. An issued quote cannot be changed. No email is sent; tell the customer yourself.`, confirm: 'Issue quote' });
      if (ok) await act(b, () => backend.ownerIssueQuote(q.id, q.rowVersion ?? 0), `Quote version ${q.version} issued.`);
    }));
    host.querySelectorAll<HTMLButtonElement>('[data-withdraw-quote]').forEach((b) => b.addEventListener('click', async () => {
      const q = byId(b.dataset.withdrawQuote!);
      const ok = await confirmDialog({ title: `Withdraw quote version ${q.version}?`, message: 'The customer can no longer accept it. It stays in the history.', confirm: 'Withdraw quote' });
      if (ok) await act(b, () => backend.ownerWithdrawQuote(q.id), `Quote version ${q.version} withdrawn.`);
    }));
    // ── Payments ──
    const pay = host.querySelector<HTMLFormElement>('[data-payment-form]');
    pay?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = (n: string) => (pay.elements.namedItem(n) as HTMLInputElement).value;
      const amount = parseAmount(v('amount'));
      const err = pay.querySelector<HTMLElement>('#amount-error')!;
      err.hidden = !!amount; err.textContent = amount ? '' : 'Enter the amount received, for example 5200 or 5,200.00.';
      (pay.elements.namedItem('amount') as HTMLInputElement).setAttribute('aria-invalid', String(!amount));
      if (!amount) { (pay.elements.namedItem('amount') as HTMLInputElement).focus(); return; }
      await act(pay.querySelector('button[type="submit"]'), () => backend.ownerRecordPayment(projectId, pay.dataset.requestKey!,
        { amountMinor: amount, currency: v('currency'), receivedOn: v('receivedOn'), method: v('method'), reference: v('reference') }), 'Payment recorded.', pay.querySelector('[data-payment-status]'));
    });
    host.querySelectorAll<HTMLButtonElement>('[data-reverse-open]').forEach((b) => b.addEventListener('click', () => {
      const f = host.querySelector<HTMLFormElement>(`[data-reverse-form="${b.dataset.reverseOpen}"]`)!;
      f.hidden = !f.hidden; b.setAttribute('aria-expanded', String(!f.hidden));
      if (!f.hidden) f.querySelector('input')!.focus();
    }));
    host.querySelectorAll<HTMLFormElement>('[data-reverse-form]').forEach((f) => f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const reason = f.querySelector('input')!.value.trim();
      if (reason.length < 3) { f.querySelector('input')!.setAttribute('aria-invalid', 'true'); f.querySelector('input')!.focus(); return; }
      const ok = await confirmDialog({ title: 'Reverse this payment?', message: 'It stays in the record, marked as reversed with your reason, and no longer counts as paid. Record the correct payment separately if needed.', confirm: 'Reverse payment' });
      if (ok) await act(f.querySelector('button'), () => backend.ownerReversePayment(f.dataset.reverseForm!, reason), 'Payment reversed.');
    }));
    // ── Previews and rounds ──
    const pf = host.querySelector<HTMLFormElement>('[data-preview-form]')!;
    pf.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = pf.elements.namedItem('file') as HTMLInputElement;
      const file = input.files?.[0];
      const err = pf.querySelector<HTMLElement>('#file-error')!;
      const bad = !file ? 'Choose an image.' : !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ? 'Choose a JPEG, PNG or WebP image.' : file.size > 5 * 1024 * 1024 ? 'Choose an image smaller than 5 MB.' : '';
      err.hidden = !bad; err.textContent = bad; input.setAttribute('aria-invalid', String(!!bad));
      if (bad) { input.focus(); return; }
      const next = (c.previews[0]?.version ?? 0) + 1;
      const ok = await confirmDialog({ title: `Share preview version ${next}?`, message: 'The customer will see it in their account. It needs its own approval; earlier approvals stay with their versions. No email is sent.', confirm: 'Share preview' });
      if (ok) await act(pf.querySelector('button[type="submit"]'), () => backend.ownerAddPreview(projectId, file!, (pf.elements.namedItem('note') as HTMLInputElement).value), `Preview version ${next} shared.`, pf.querySelector('[data-preview-status]'));
    });
    host.querySelectorAll<HTMLFormElement>('[data-respond-form]').forEach((f) => f.addEventListener('submit', async (e) => {
      e.preventDefault();
      await act(f.querySelector('button'), () => backend.ownerRespondPreview(f.dataset.respondForm!, f.querySelector('textarea')!.value), 'Reply saved.');
    }));
    host.querySelectorAll<HTMLButtonElement>('[data-round]').forEach((b) => b.addEventListener('click', async () => {
      const kind = b.dataset.roundKind as 'revision' | 'fix';
      const proceed = b.hasAttribute('data-round-proceed');
      const ok = await confirmDialog(kind === 'fix'
        ? { title: 'Mark as a free correction?', message: 'Use this when the request fixes a mistake on our side. It does not count as a revision round.', confirm: 'Mark as correction' }
        : proceed ? { title: 'Proceed with this round?', message: 'Only proceed when the customer has accepted a separate quote for the additional changes.', confirm: 'Proceed' }
        : { title: 'Count this as a revision round?', message: 'It counts against the included round, or needs a separately agreed quote if that has been used.', confirm: 'Count as revision' });
      if (ok) await act(b, () => backend.ownerUpdateRound(b.dataset.round!, kind, proceed), 'Revision round updated.');
    }));
  };
  void load();
}
