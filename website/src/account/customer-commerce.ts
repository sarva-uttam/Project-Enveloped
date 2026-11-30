// The customer's quote, payment summary, previews and revision status on their project page (views/account.ts).
// Everything shown comes from the database's customer-visible data; every decision is checked again by the database
// (eligible version, once, own project). Wording is explicit: viewing a preview never counts as approval, approval
// applies to one version only, and nothing here marks the invitation as delivered or claims anything was emailed.
import { esc } from '../lib/dom';
import { ICON } from '../ui/icons';
import { notify } from '../ui/notice';
import { confirmDialog } from '../ui/confirm';
import { AccountError, type AccountBackend, type Preview, type ProjectCommerce, type Quote, type RevisionRound } from './backend';
import { formatDate, formatDay } from './model';
import { formatMoney } from './money';

const errText = (e: unknown, fallback: string): string => (e instanceof AccountError ? e.message : fallback);

function quoteTerms(q: Quote): string {
  return `<ul class="quote-terms">
    <li>${q.includedRevisions} revision round included. Further rounds are quoted separately before we start them; fixes to our own mistakes are free.</li>
    <li>${esc(q.hostingTerms)}</li>
  </ul>`;
}

function quoteAmounts(q: Quote): string {
  return `<dl class="quote-amounts">
    <div><dt>Total</dt><dd data-quote-total>${esc(formatMoney(q.totalMinor, q.currency))}</dd></div>
    <div><dt>Upfront payment</dt><dd data-quote-upfront>${esc(formatMoney(q.upfrontMinor, q.currency))}</dd></div>
    <div><dt>Balance</dt><dd data-quote-balance>${esc(formatMoney(q.balanceMinor, q.currency))}</dd></div>
  </dl>`;
}

function quoteBody(q: Quote): string {
  return `<p class="quote-scope">${esc(q.scope)}</p>
    ${q.exclusions ? `<p class="small muted"><strong>Not included:</strong> ${esc(q.exclusions)}</p>` : ''}
    ${quoteAmounts(q)}
    ${quoteTerms(q)}`;
}

const statusWord = (q: Quote): string => (q.expired ? 'expired' : { draft: 'draft', issued: 'awaiting your decision', accepted: 'accepted', declined: 'declined', withdrawn: 'withdrawn by us', superseded: 'replaced by a newer version' }[q.status]);

function quoteSection(c: ProjectCommerce, archived: boolean): string {
  const open = c.quotes.find((q) => q.status === 'issued');
  const accepted = c.quotes.filter((q) => q.status === 'accepted');
  const past = c.quotes.filter((q) => q !== open && q.status !== 'accepted');
  if (!open && !accepted.length && !past.length) return '';
  let main = '';
  if (open && open.expired) {
    main = `<p data-quote-expired>Quote version ${open.version} expired on ${esc(formatDate(open.validUntil!))}. Ask us for an updated quote.</p>`;
  } else if (open) {
    main = `<article class="quote-card" data-open-quote="${esc(open.id)}">
      <p class="quote-card__head"><strong>Quote version ${open.version}</strong>${open.validUntil ? ` · valid until ${esc(formatDate(open.validUntil))}` : ''}</p>
      ${quoteBody(open)}
      ${archived ? '' : `<div class="quote-card__actions">
        <button type="button" class="btn btn--primary" data-accept-quote>Accept quote</button>
        <button type="button" class="btn btn--ghost" data-decline-quote>Decline</button>
      </div>`}
    </article>`;
  }
  const acceptedHtml = accepted.map((q) => `<details class="quote-accepted" data-accepted-quote>
      <summary>Quote version ${q.version} accepted${q.closedAt ? ` on ${esc(formatDay(q.closedAt))}` : ''} · ${esc(formatMoney(q.totalMinor, q.currency))}</summary>
      ${quoteBody(q)}
    </details>`).join('');
  const pastHtml = past.length ? `<details class="quote-past"><summary>Earlier quote versions (${past.length})</summary><ul>${past.map((q) => `<li>Version ${q.version}: ${esc(statusWord(q))} · ${esc(formatMoney(q.totalMinor, q.currency))}</li>`).join('')}</ul></details>` : '';
  return `<section class="project-section" id="quote" aria-labelledby="quote-title"><h2 id="quote-title" class="studio-label">Quote</h2>${main}${acceptedHtml}${pastHtml}</section>`;
}

function paymentSection(c: ProjectCommerce): string {
  const m = c.money;
  if (!m.acceptedQuotes || !m.currency) return '';
  const upfrontDone = m.paidMinor >= m.upfrontMinor;
  const remaining = m.remainingMinor < 0
    ? `<p class="money-over" data-money-over>Overpaid by ${esc(formatMoney(-m.remainingMinor, m.currency))}. We will contact you about it.</p>`
    : `<p data-money-remaining>Remaining: <strong>${esc(formatMoney(m.remainingMinor, m.currency))}</strong></p>`;
  return `<section class="project-section" aria-labelledby="pay-title"><h2 id="pay-title" class="studio-label">Payments</h2>
    <p data-money-paid>Paid <strong>${esc(formatMoney(m.paidMinor, m.currency))}</strong> of ${esc(formatMoney(m.agreedMinor, m.currency))}</p>
    ${remaining}
    <p class="small muted">Upfront payment (${esc(formatMoney(m.upfrontMinor, m.currency))}): ${upfrontDone ? 'received' : 'not yet received'}. Payments show here once we have confirmed receiving them.</p>
  </section>`;
}

function roundText(r: RevisionRound): string {
  if (r.kind === 'fix') return r.status === 'fulfilled' ? 'Correction made (free)' : 'Correction in progress (free)';
  if (r.status === 'needs_quote') return 'Additional changes: waiting for a separately agreed quote before we start';
  return r.status === 'fulfilled' ? `Revision round ${r.number} completed` : `Revision round ${r.number} in progress`;
}

function decisionHtml(p: Preview): string {
  const d = p.decision;
  if (!d) return '';
  return `<div class="preview-decision">
    <p><strong>${d.kind === 'approved' ? 'You approved this version' : 'You requested changes'}</strong> · ${esc(formatDay(d.createdAt))}</p>
    ${d.kind === 'changes' ? `<p class="preview-feedback">${esc(d.feedback)}</p>` : ''}
    ${d.ownerResponse ? `<p class="small"><strong>Our reply:</strong> ${esc(d.ownerResponse)}</p>` : ''}
  </div>`;
}

function previewSection(c: ProjectCommerce, archived: boolean): string {
  if (!c.previews.length) return '';
  const [latest, ...earlier] = c.previews;
  const includedUsed = c.rounds.some((r) => r.kind === 'revision' && r.included);
  const canDecide = !latest.decision && !archived;
  const rounds = c.rounds.length ? `<ul class="round-list" data-rounds>${c.rounds.map((r) => `<li>${esc(roundText(r))}</li>`).join('')}</ul>` : '';
  return `<section class="project-section" id="preview" aria-labelledby="preview-title"><h2 id="preview-title" class="studio-label">Preview</h2>
    <figure class="preview-figure" data-latest-preview="${esc(latest.id)}">
      ${latest.url ? `<img src="${esc(latest.url)}" alt="Preview version ${latest.version}" loading="lazy">` : '<p class="small muted">The image could not be loaded. Reload the page to try again.</p>'}
      <figcaption><strong>Version ${latest.version}</strong> · ${esc(formatDay(latest.createdAt))}${latest.note ? ` · ${esc(latest.note)}` : ''}</figcaption>
    </figure>
    ${decisionHtml(latest)}
    ${canDecide ? `<p class="small muted">Looking at the preview does not approve it. Approve only when everything is right, or send all your changes in one request.</p>
      <div class="preview-actions">
        <button type="button" class="btn btn--primary" data-approve-preview>Approve version ${latest.version}</button>
        <button type="button" class="btn btn--ghost" data-open-changes aria-expanded="false" aria-controls="changes-form">Request changes</button>
      </div>
      <form class="preview-changes" id="changes-form" data-changes-form hidden novalidate>
        <label class="field"><span class="field__label">Your changes for version ${latest.version}</span>
          <textarea name="feedback" rows="4" maxlength="2000" aria-describedby="feedback-hint feedback-error"></textarea>
          <span class="field__hint" id="feedback-hint">${includedUsed ? 'Your included revision round has been used: further changes are quoted separately before we start. If something is a mistake on our side, say so; corrections are free.' : 'List every change in one request. This opens your included revision round.'}</span>
          <span class="field__error" id="feedback-error" hidden></span></label>
        <button type="submit" class="btn btn--primary">Send change request</button>
      </form>` : ''}
    ${rounds}
    ${earlier.length ? `<details class="preview-history"><summary>Earlier versions (${earlier.length})</summary>${earlier.map((p) => `<div class="preview-history__item">
        <p><strong>Version ${p.version}</strong> · ${esc(formatDay(p.createdAt))}${p.note ? ` · ${esc(p.note)}` : ''}</p>
        ${p.url ? `<a class="text-link" href="${esc(p.url)}" target="_blank" rel="noopener" data-external>Open image ${ICON.external}</a>` : ''}
        ${decisionHtml(p) || '<p class="small muted">No response recorded for this version.</p>'}
      </div>`).join('')}</details>` : ''}
  </section>`;
}

/** Loads and shows the sections; re-renders after each decision. Returns cleanup. */
export function mountCustomerCommerce(host: HTMLElement, backend: AccountBackend, projectId: string, archived: boolean): () => void {
  let alive = true;
  const load = async () => {
    host.setAttribute('aria-busy', 'true');
    try {
      const c = await backend.loadCommerce(projectId);
      if (!alive) return;
      host.innerHTML = quoteSection(c, archived) + paymentSection(c) + previewSection(c, archived);
      bind(c);
      const target = location.hash.length > 1 ? host.querySelector<HTMLElement>(location.hash) : null;
      target?.scrollIntoView({ block: 'start' });
    } catch (e) {
      if (!alive) return;
      host.innerHTML = `<div class="studio-empty-compact" role="alert"><p>${esc(errText(e, 'The quote, payment and preview details could not be loaded.'))}</p><button type="button" class="btn btn--primary" data-commerce-retry>Try again</button></div>`;
      host.querySelector('[data-commerce-retry]')!.addEventListener('click', () => void load());
    } finally {
      if (alive) host.removeAttribute('aria-busy');
    }
  };
  const act = async (btn: HTMLButtonElement | null, run: () => Promise<void>, done: string) => {
    if (btn) btn.disabled = true;
    try { await run(); if (!alive) return; notify(done); }
    catch (e) { if (!alive) return; notify(errText(e, 'That could not be recorded. Please try again.')); }
    await load();
  };
  const bind = (c: ProjectCommerce) => {
    const open = c.quotes.find((q) => q.status === 'issued' && !q.expired);
    const latest = c.previews[0];
    host.querySelector<HTMLButtonElement>('[data-accept-quote]')?.addEventListener('click', async (e) => {
      if (!open) return;
      const btn = e.currentTarget as HTMLButtonElement;
      const ok = await confirmDialog({ title: `Accept quote version ${open.version}?`, message: `You agree to the scope and the total of ${formatMoney(open.totalMinor, open.currency)}: an upfront payment of ${formatMoney(open.upfrontMinor, open.currency)}, then the balance of ${formatMoney(open.balanceMinor, open.currency)}. We will confirm payment details with you.`, confirm: 'Accept quote' });
      if (ok) await act(btn, () => backend.decideQuote(open.id, 'accepted'), 'Quote accepted.');
    });
    host.querySelector<HTMLButtonElement>('[data-decline-quote]')?.addEventListener('click', async (e) => {
      if (!open) return;
      const btn = e.currentTarget as HTMLButtonElement;
      const ok = await confirmDialog({ title: `Decline quote version ${open.version}?`, message: 'We will see that you declined it. You can ask us for a different quote at any time.', confirm: 'Decline quote' });
      if (ok) await act(btn, () => backend.decideQuote(open.id, 'declined'), 'Quote declined.');
    });
    host.querySelector<HTMLButtonElement>('[data-approve-preview]')?.addEventListener('click', async (e) => {
      if (!latest) return;
      const btn = e.currentTarget as HTMLButtonElement;
      const ok = await confirmDialog({ title: `Approve preview version ${latest.version}?`, message: 'You confirm this version is right. Your approval applies to this version only; any later version needs its own approval. Sharing the final invitation is a separate step.', confirm: 'Approve this version' });
      if (ok) await act(btn, () => backend.decidePreview(latest.id, 'approved', ''), `Version ${latest.version} approved.`);
    });
    const toggle = host.querySelector<HTMLButtonElement>('[data-open-changes]');
    const form = host.querySelector<HTMLFormElement>('[data-changes-form]');
    toggle?.addEventListener('click', () => {
      const show = form!.hidden;
      form!.hidden = !show; toggle.setAttribute('aria-expanded', String(show));
      if (show) form!.querySelector('textarea')!.focus();
    });
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!latest) return;
      const area = form.querySelector('textarea')!;
      const err = form.querySelector<HTMLElement>('#feedback-error')!;
      const text = area.value.trim();
      const bad = text.length < 3;
      area.setAttribute('aria-invalid', String(bad)); err.hidden = !bad; err.textContent = bad ? 'Describe the changes you would like.' : '';
      if (bad) { area.focus(); return; }
      const ok = await confirmDialog({ title: `Send your changes for version ${latest.version}?`, message: 'This sends one consolidated request. Please make sure it includes every change you want for this version.', confirm: 'Send request', cancel: 'Keep editing' });
      if (ok) await act(form.querySelector('button[type="submit"]'), () => backend.decidePreview(latest.id, 'changes', text), 'Change request sent.');
    });
  };
  void load();
  return () => { alive = false; };
}
