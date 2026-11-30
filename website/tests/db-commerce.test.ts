/// <reference types="node" />
// Access rules and business rules of supabase/migrations/20261202120000_quotes_payments_previews.sql in an in-process
// Postgres (PGlite) with the Supabase stand-in: two customers, the owner (with and without two-step sign-in) and an
// anonymous visitor. The full local stack, including real storage, is checked by e2e/account-commerce.mjs.
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { splitTotal } from '../src/account/money';

const ROOT = resolve(__dirname, '../..');
const A = '00000000-0000-4000-8000-00000000000a', B = '00000000-0000-4000-8000-00000000000b', OWNER = '00000000-0000-4000-8000-0000000000aa';
let db: PGlite;
type Who = { role: 'anon' } | { role: 'authenticated'; sub: string; aal?: 'aal1' | 'aal2' };
const claims = (w: Who) => (w.role === 'anon' ? { role: 'anon' } : { role: 'authenticated', sub: w.sub, aal: w.aal ?? 'aal1' });
async function as<T = Record<string, unknown>>(w: Who, sql: string, params: unknown[] = [], commit = false): Promise<T[]> {
  let rows: T[] = [];
  await db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims(w))]);
    await tx.query(`set local role ${w.role}`);
    rows = (await tx.query<T>(sql, params)).rows;
    if (!commit) await tx.rollback();
  }).catch((e: Error) => { if (!/rollback/i.test(e.message)) throw e; });
  return rows;
}
const run = <T = Record<string, unknown>>(w: Who, sql: string, params: unknown[] = []) => as<T>(w, sql, params, true);
async function refused(w: Who, sql: string, params: unknown[] = []): Promise<string | null> {
  try { await as(w, sql, params); return null; } catch (e) { const x = e as Error & { code?: string }; return `${x.code ?? ''} ${x.message}`; }
}
const a: Who = { role: 'authenticated', sub: A }, b: Who = { role: 'authenticated', sub: B }, anon: Who = { role: 'anon' };
const owner: Who = { role: 'authenticated', sub: OWNER, aal: 'aal2' }, weak: Who = { role: 'authenticated', sub: OWNER, aal: 'aal1' };
const one = async <T>(w: Who, sql: string, params: unknown[] = []) => (await run<{ r: T }>(w, sql, params))[0].r;

let projA: string, projB: string;
type Q = { id: string; row_version: number; version: number; upfront_minor: number; balance_minor: number };
const draft = (proj: string, total: number, currency = 'MUR') =>
  one<Q>(owner, `select public.owner_save_quote_draft($1, null, null, 'Personalised Christmas Magic, 50 links', 'Printed cards', $2, $3, null) as r`, [proj, currency, total]);
const issue = (q: { id: string; row_version: number }) => one<{ status: string }>(owner, `select public.owner_issue_quote($1, $2) as r`, [q.id, q.row_version]);

beforeAll(async () => {
  db = new PGlite();
  await db.exec(readFileSync(resolve(__dirname, 'db/supabase-stub.sql'), 'utf8'));
  const dir = resolve(ROOT, 'supabase/migrations');
  for (const f of readdirSync(dir).filter((x: string) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(resolve(dir, f), 'utf8'));
  await db.exec(`insert into auth.users (id, email) values ('${A}', 'a@example.com'), ('${B}', 'b@example.com'), ('${OWNER}', 'owner@example.com')`);
  await db.exec(`insert into public.owner_accounts (user_id) values ('${OWNER}')`);
  projA = (await one<{ id: string }>(owner, `select public.owner_create_project($1, 'A party', null, 'quote', '', null, '') as r`, [A])).id;
  projB = (await one<{ id: string }>(owner, `select public.owner_create_project($1, 'B party', null, 'quote', '', null, '') as r`, [B])).id;
}, 60_000);
afterAll(async () => { await db?.close(); });

describe('money split (40% upfront, balance = total − upfront)', () => {
  it('matches between the database and the website, and always adds up', async () => {
    for (const total of [1, 3, 5, 99, 125, 250000, 1234567, 1234599, 99999999999]) {
      const r = (await db.query<{ u: string; bal: string }>(`select (($1::bigint * 40 + 50) / 100)::text as u, ($1::bigint - ($1::bigint * 40 + 50) / 100)::text as bal`, [total])).rows[0];
      const s = splitTotal(total);
      expect([s.upfront, s.balance]).toEqual([Number(r.u), Number(r.bal)]);
      expect(s.upfront + s.balance).toBe(total);
    }
    expect(splitTotal(1234567)).toEqual({ upfront: 493827, balance: 740740 }); // 493826.8 rounds half up to 493827
  });
});

describe('quotes', () => {
  it('owner actions need two-step sign-in; customers and visitors cannot create quotes', async () => {
    expect(await refused(weak, `select public.owner_save_quote_draft($1, null, null, 's', '', 'MUR', 100, null)`, [projA])).toMatch(/^42501/);
    expect(await refused(a, `select public.owner_save_quote_draft($1, null, null, 's', '', 'MUR', 100, null)`, [projA])).toMatch(/^42501/);
    expect(await refused(anon, `select public.owner_save_quote_draft($1, null, null, 's', '', 'MUR', 100, null)`, [projA])).toMatch(/permission denied/);
  });
  it('keeps drafts private, shows issued versions with exact amounts, and freezes them', async () => {
    const d = await draft(projA, 1200000);
    expect([d.upfront_minor, d.balance_minor].map(Number)).toEqual([480000, 720000]);
    expect(await as(a, `select id from public.quotes`)).toEqual([]);
    const edited = await one<{ row_version: number; total_minor: number }>(owner, `select public.owner_save_quote_draft($1, $2, $3, 'Scope v1', '', 'MUR', 1250000, null) as r`, [projA, d.id, d.row_version]);
    expect(Number(edited.total_minor)).toBe(1250000);
    expect(await refused(owner, `select public.owner_save_quote_draft($1, $2, $3, 'stale', '', 'MUR', 1, null)`, [projA, d.id, d.row_version])).toMatch(/^PT409/);
    expect((await issue({ id: d.id, row_version: edited.row_version })).status).toBe('issued');
    expect(await refused(owner, `select public.owner_issue_quote($1, $2)`, [d.id, edited.row_version + 1])).toMatch(/^PT409.*already been issued/);
    expect(await refused(owner, `select public.owner_save_quote_draft($1, $2, $3, 'change', '', 'MUR', 1, null)`, [projA, d.id, edited.row_version + 1])).toMatch(/^PT409/);
    const seen = await as<{ total_minor: string; upfront_minor: string; balance_minor: string; status: string }>(a, `select status, total_minor::text, upfront_minor::text, balance_minor::text from public.quotes`);
    expect(seen).toEqual([{ status: 'issued', total_minor: '1250000', upfront_minor: '500000', balance_minor: '750000' }]);
    expect(await refused(a, `select created_by, issued_by, row_version from public.quotes`)).toMatch(/permission denied/);
    expect(await as(b, `select id from public.quotes`)).toEqual([]);
    expect(await refused(a, `update public.quotes set total_minor = 1`)).toMatch(/permission denied/);
  });
  it('a newer issued version supersedes the open one; customers decide only eligible versions, once', async () => {
    const v1 = (await as<{ id: string }>(a, `select id from public.quotes where status = 'issued'`))[0].id;
    const v2 = await draft(projA, 1300000); await issue(v2);
    expect(await refused(a, `select public.customer_decide_quote($1, 'accepted')`, [v1])).toMatch(/^PT409.*no longer open/);
    expect(await refused(b, `select public.customer_decide_quote($1, 'accepted')`, [v2.id])).toMatch(/^PT404/);
    expect(await refused(anon, `select public.customer_decide_quote($1, 'accepted')`, [v2.id])).toMatch(/permission denied/);
    const dec = await one<{ decision: string }>(a, `select public.customer_decide_quote($1, 'accepted') as r`, [v2.id]);
    expect(dec.decision).toBe('accepted');
    expect(await refused(a, `select public.customer_decide_quote($1, 'declined')`, [v2.id])).toMatch(/^PT409/);
    expect(await refused(owner, `select public.owner_withdraw_quote($1)`, [v2.id])).toMatch(/^PT409/);
    expect((await as(a, `select decision from public.quote_decisions where quote_id = $1`, [v2.id]))[0]).toEqual({ decision: 'accepted' });
    expect(await refused(a, `select decided_by from public.quote_decisions`)).toMatch(/permission denied/);
  });
  it('withdrawn and expired quotes cannot be accepted; a decline is recorded', async () => {
    const w = await draft(projB, 50000); await issue(w);
    await one(owner, `select public.owner_withdraw_quote($1) as r`, [w.id]);
    expect(await refused(b, `select public.customer_decide_quote($1, 'accepted')`, [w.id])).toMatch(/^PT409/);
    const e = await draft(projB, 50000); await issue(e);
    // Simulate the passing of time (the validity date cannot be set in the past through the owner functions).
    await db.query(`alter table public.quotes disable trigger quotes_freeze`);
    await db.query(`update public.quotes set valid_until = current_date - 1 where id = $1`, [e.id]);
    await db.query(`alter table public.quotes enable trigger quotes_freeze`);
    expect(await refused(b, `select public.customer_decide_quote($1, 'accepted')`, [e.id])).toMatch(/^PT409.*expired/);
    const d = await draft(projB, 60000); await issue(d);
    expect((await one<{ decision: string }>(b, `select public.customer_decide_quote($1, 'declined') as r`, [d.id])).decision).toBe('declined');
  });
});

describe('payments', () => {
  it('are owner-only, need an accepted quote, match its currency, and never duplicate', async () => {
    expect(await refused(owner, `select public.owner_record_payment($1, gen_random_uuid(), 100, 'MUR', current_date, 'Cash', null)`, [projB])).toMatch(/^23514.*accepted a quote/);
    expect(await refused(owner, `select public.owner_record_payment($1, gen_random_uuid(), 100, 'EUR', current_date, 'Cash', null)`, [projA])).toMatch(/^23514.*agreed currency is MUR/);
    expect(await refused(a, `select public.owner_record_payment($1, gen_random_uuid(), 100, 'MUR', current_date, 'Cash', null)`, [projA])).toMatch(/^42501/);
    // The database works in UTC; Mauritius (UTC+4) can already be on the next date. Beyond that, future dates are refused.
    expect(await refused(owner, `select public.owner_record_payment($1, gen_random_uuid(), 100, 'MUR', current_date + 1, 'Cash', null)`, [projA])).toBeNull();
    expect(await refused(owner, `select public.owner_record_payment($1, gen_random_uuid(), 100, 'MUR', current_date + 2, 'Cash', null)`, [projA])).toMatch(/^23514.*future/);
    const key = '11111111-1111-4111-8111-111111111111';
    const p1 = await one<{ id: string }>(owner, `select public.owner_record_payment($1, $2, 520000, 'MUR', current_date, 'Bank transfer', 'REF-1') as r`, [projA, key]);
    const again = await one<{ id: string; duplicate: boolean }>(owner, `select public.owner_record_payment($1, $2, 520000, 'MUR', current_date, 'Bank transfer', 'REF-1') as r`, [projA, key]);
    expect(again).toMatchObject({ id: p1.id, duplicate: true });
    expect(await refused(a, `select amount_minor from public.payments`)).toMatch(/permission denied/);
    expect(await refused(a, `insert into public.payments (project_id, amount_minor, currency, received_on, method, request_key) values ($1, 1, 'MUR', current_date, 'Cash', gen_random_uuid())`, [projA])).toMatch(/permission denied/);
    const m = await one<Record<string, number>>(a, `select public.project_money($1) as r`, [projA]);
    expect(m).toMatchObject({ currency: 'MUR', agreed_minor: 1300000, upfront_minor: 520000, paid_minor: 520000, remaining_minor: 780000 });
    expect(await refused(b, `select public.project_money($1)`, [projA])).toMatch(/^42501/);
    expect(await refused(anon, `select public.project_money($1)`, [projA])).toMatch(/permission denied/);
  });
  it('are corrected by reversal with a reason (kept, not removed); overpayment shows as negative remaining', async () => {
    const wrong = await one<{ id: string }>(owner, `select public.owner_record_payment($1, gen_random_uuid(), 900000, 'MUR', current_date, 'Cash', null) as r`, [projA]);
    expect((await one<Record<string, number>>(owner, `select public.project_money($1) as r`, [projA])).remaining_minor).toBe(-120000);
    expect(await refused(owner, `select public.owner_reverse_payment($1, '')`, [wrong.id])).toMatch(/^23514/);
    await one(owner, `select public.owner_reverse_payment($1, 'Entered twice by mistake') as r`, [wrong.id]);
    expect(await refused(owner, `select public.owner_reverse_payment($1, 'again')`, [wrong.id])).toMatch(/^PT409/);
    expect(await refused(owner, `update public.payments set amount_minor = 1 where id = $1`, [wrong.id])).toMatch(/permission denied/);
    const c = await one<{ payments: { reversal: unknown }[]; money: Record<string, number> }>(owner, `select public.owner_project_commerce($1) as r`, [projA]);
    expect(c.payments).toHaveLength(2);
    expect(c.payments.filter((p) => p.reversal)).toHaveLength(1);
    expect(c.money.remaining_minor).toBe(780000);
  });
});

describe('previews and revision rounds', () => {
  const pv = (n: number) => `00000000-0000-4000-8000-0000000001${String(n).padStart(2, '0')}`;
  const path = (n: number) => `${projA}/${pv(n)}.jpg`;
  const share = async (n: number) => {
    await run(owner, `insert into storage.objects (bucket_id, name) values ('project-previews', $1)`, [path(n)]);
    return one<{ version: number }>(owner, `select public.owner_add_preview($1, $2, $3, 'image/jpeg', 'Preview note') as r`, [projA, pv(n), path(n)]);
  };
  it('storage: only the owner uploads; only the assigned customer (and owner) can read', async () => {
    expect(await refused(a, `insert into storage.objects (bucket_id, name) values ('project-previews', $1)`, [path(1)])).toMatch(/row-level security/);
    expect(await refused(weak, `insert into storage.objects (bucket_id, name) values ('project-previews', $1)`, [path(1)])).toMatch(/row-level security/);
    expect((await share(1)).version).toBe(1);
    expect((await as(a, `select name from storage.objects where bucket_id = 'project-previews'`)).map((r) => r.name)).toEqual([path(1)]);
    expect(await as(b, `select name from storage.objects where bucket_id = 'project-previews'`)).toEqual([]);
    expect(await as(anon, `select name from storage.objects where bucket_id = 'project-previews'`)).toEqual([]);
    expect(await as(b, `select id from public.previews`)).toEqual([]);
    expect(await refused(owner, `select public.owner_add_preview($1, $2, $3, 'image/jpeg', '')`, [projA, pv(9), `${projB}/${pv(9)}.jpg`])).toMatch(/^23514/);
  });
  it('a consolidated change request opens the included round; the next preview fulfils it', async () => {
    expect(await refused(a, `select public.customer_decide_preview($1, 'changes', '')`, [pv(1)])).toMatch(/check constraint|23514/);
    const r = await one<{ round: { number: number; included: boolean; status: string } }>(a, `select public.customer_decide_preview($1, 'changes', 'Please change the date to 24 Dec and the music.') as r`, [pv(1)]);
    expect(r.round).toEqual({ number: 1, included: true, status: 'open' });
    expect(await refused(a, `select public.customer_decide_preview($1, 'approved', '')`, [pv(1)])).toMatch(/^PT409/);
    expect(await refused(b, `select public.customer_decide_preview($1, 'approved', '')`, [pv(1)])).toMatch(/^PT404/);
    await one(owner, `select public.owner_respond_preview($1, 'Thanks, both changes are in the next version.') as r`, [pv(1)]);
    await share(2);
    expect((await as(a, `select status, fulfilled_by_preview from public.revision_rounds`))[0]).toEqual({ status: 'fulfilled', fulfilled_by_preview: pv(2) });
    expect(await refused(a, `select public.customer_decide_preview($1, 'approved', '')`, [pv(1)])).toMatch(/^PT409.*newer preview/);
  });
  it('approval belongs to one version; a newer version needs its own approval', async () => {
    expect((await one<{ kind: string }>(a, `select public.customer_decide_preview($1, 'approved', '') as r`, [pv(2)])).kind).toBe('approved');
    await share(3);
    const decided = await as<{ preview_id: string; kind: string }>(a, `select preview_id, kind from public.preview_decisions order by created_at`);
    expect(decided).toEqual([{ preview_id: pv(1), kind: 'changes' }, { preview_id: pv(2), kind: 'approved' }]);
  });
  it('a request beyond the included round waits for a separately agreed quote; a production fix is free', async () => {
    const r = await one<{ round: { number: number; included: boolean; status: string } }>(a, `select public.customer_decide_preview($1, 'changes', 'Another change to the wording.') as r`, [pv(3)]);
    expect(r.round).toEqual({ number: 2, included: false, status: 'needs_quote' });
    const round = (await as<{ id: string }>(a, `select id from public.revision_rounds where number = 2`))[0].id;
    expect(await refused(owner, `select public.owner_update_round($1, 'revision', true)`, [round])).toMatch(/^23514.*separately agreed quote/);
    expect(await refused(a, `select public.owner_update_round($1, 'fix', true)`, [round])).toMatch(/^42501/);
    const fix = await one<{ kind: string; status: string; included: boolean }>(owner, `select public.owner_update_round($1, 'fix', false) as r`, [round]);
    expect(fix).toMatchObject({ kind: 'fix', status: 'open', included: false });
    expect(await refused(a, `update public.revision_rounds set status = 'fulfilled'`)).toMatch(/permission denied/);
  });
});
