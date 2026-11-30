/// <reference types="node" />
// Access rules of the projects migration (supabase/migrations/20261201120000_projects.sql), checked in an in-process
// Postgres (PGlite) with the same Supabase stand-in as db-policies.test.ts. Each statement runs as the real database
// role a request would use, with that person's token claims: two customers, the owner (with and without two-step
// sign-in) and an anonymous visitor. The full local stack is checked by e2e/account-projects.mjs.
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const ROOT = resolve(__dirname, '../..');
const A = '00000000-0000-4000-8000-00000000000a';
const B = '00000000-0000-4000-8000-00000000000b';
const OWNER = '00000000-0000-4000-8000-0000000000aa';

let db: PGlite;
type Who = { role: 'anon' } | { role: 'authenticated'; sub: string; aal?: 'aal1' | 'aal2' };
const claims = (who: Who) => (who.role === 'anon' ? { role: 'anon' } : { role: 'authenticated', sub: who.sub, aal: who.aal ?? 'aal1' });

/** Runs SQL as `who`. commit=false rolls the transaction back (checks); commit=true keeps the change (setup steps). */
async function as<T = Record<string, unknown>>(who: Who, sql: string, params: unknown[] = [], commit = false): Promise<T[]> {
  let rows: T[] = [];
  await db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims(who))]);
    await tx.query(`set local role ${who.role}`);
    rows = (await tx.query<T>(sql, params)).rows;
    if (!commit) await tx.rollback();
  }).catch((e: Error) => { if (!/rollback/i.test(e.message)) throw e; });
  return rows;
}
async function refused(who: Who, sql: string, params: unknown[] = []): Promise<string | null> {
  try { await as(who, sql, params); return null; } catch (e) { const x = e as Error & { code?: string }; return `${x.code ?? ''} ${x.message}`; }
}
const a: Who = { role: 'authenticated', sub: A };
const b: Who = { role: 'authenticated', sub: B };
const anon: Who = { role: 'anon' };
const ownerWeak: Who = { role: 'authenticated', sub: OWNER, aal: 'aal1' };
const owner: Who = { role: 'authenticated', sub: OWNER, aal: 'aal2' };

const create = async (customer: string, title: string, note = 'internal: deposit pending') =>
  (await as<{ p: Record<string, unknown> }>(owner, `select public.owner_create_project($1, $2, 'christmas-magic', 'brief', 'We are reading your brief.', '2026-12-20', $3) as p`, [customer, title, note], true))[0].p;

let projA: Record<string, unknown>;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(readFileSync(resolve(__dirname, 'db/supabase-stub.sql'), 'utf8'));
  const dir = resolve(ROOT, 'supabase/migrations');
  for (const f of readdirSync(dir).filter((x: string) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(resolve(dir, f), 'utf8'));
  await db.exec(`insert into auth.users (id, email) values ('${A}', 'a@example.com'), ('${B}', 'b@example.com'), ('${OWNER}', 'owner@example.com')`);
  await db.exec(`insert into public.owner_accounts (user_id) values ('${OWNER}')`);
  projA = await create(A, 'Family Christmas evening');
  await create(B, 'Divali at home');
}, 60_000);
afterAll(async () => { await db?.close(); });

describe('owner writes', () => {
  it('need the owner account with two-step sign-in in this session', async () => {
    expect(await refused(ownerWeak, `select public.owner_list_projects()`)).toMatch(/^42501/);
    expect(await refused(ownerWeak, `select public.owner_create_project($1, 'x', null, 'brief', '', null, '')`, [A])).toMatch(/^42501/);
    expect(await refused(a, `select public.owner_create_project($1, 'x', null, 'brief', '', null, '')`, [A])).toMatch(/^42501/);
    expect(await refused(anon, `select public.owner_list_projects()`)).toMatch(/permission denied/);
  });
  it('create a project for an existing account with its first stage recorded (who and when)', async () => {
    expect(projA).toMatchObject({ customer_email: 'a@example.com', title: 'Family Christmas evening', stage: 'brief', version: 1, note: 'internal: deposit pending' });
    expect((projA.history as { stage: string; changed_by_email: string }[])).toEqual([expect.objectContaining({ stage: 'brief', changed_by_email: 'owner@example.com' })]);
  });
  it('refuse an unknown customer account', async () => {
    expect(await refused(owner, `select public.owner_create_project('00000000-0000-4000-8000-0000000000ff', 'x', null, 'brief', '', null, '')`)).toMatch(/^PT404/);
  });
  it('find customers only by exact email', async () => {
    expect((await as<{ c: { email: string } }>(owner, `select public.owner_find_customer(' A@Example.com ') as c`))[0].c.email).toBe('a@example.com');
    expect((await as<{ c: unknown }>(owner, `select public.owner_find_customer('example.com') as c`))[0].c).toBeNull();
    expect(await refused(a, `select public.owner_find_customer('b@example.com')`)).toMatch(/^42501/);
  });
  it('record a stage change with who and when, but not an edit that keeps the stage', async () => {
    const rows = await as<{ p: { version: number; history: { stage: string }[] } }>(owner,
      `select public.owner_update_project($1, 1, 'Family Christmas evening', 'christmas-magic', 'quote', 'Your quote is on its way.', '2026-12-20', 'note v2') as p`, [projA.id]);
    expect(rows[0].p.version).toBe(2);
    expect(rows[0].p.history.map((h) => h.stage)).toEqual(['brief', 'quote']);
    const same = await as<{ p: { history: unknown[] } }>(owner, `select public.owner_update_project($1, 1, 'Renamed', 'christmas-magic', 'brief', '', null, '') as p`, [projA.id]);
    expect(same[0].p.history).toHaveLength(1);
  });
  it('refuse a stale edit instead of overwriting a newer change', async () => {
    await as(owner, `select public.owner_update_project($1, 1, 'Family Christmas evening', 'christmas-magic', 'creation', 'We are creating it.', null, 'n') `, [projA.id], true);
    expect(await refused(owner, `select public.owner_update_project($1, 1, 'Old tab', null, 'brief', '', null, '')`, [projA.id])).toMatch(/^PT409/);
    expect(await refused(owner, `select public.owner_set_archived($1, 1, true)`, [projA.id])).toMatch(/^PT409/);
    const now = (await as<{ p: { title: string; stage: string; version: number } }>(owner, `select public.owner_get_project($1) as p`, [projA.id]))[0].p;
    expect(now).toMatchObject({ title: 'Family Christmas evening', stage: 'creation', version: 2 });
  });
  it('archive without deleting, and restore', async () => {
    const arch = (await as<{ p: { archived_at: string | null; version: number } }>(owner, `select public.owner_set_archived($1, 2, true) as p`, [projA.id]))[0].p;
    expect(arch.archived_at).not.toBeNull();
    expect(arch.version).toBe(3);
    expect(await refused(owner, `delete from public.projects where id = $1`, [projA.id])).toMatch(/permission denied/);
  });
  it('enforce the field rules', async () => {
    expect(await refused(owner, `select public.owner_update_project($1, 2, 'x', null, 'paid', '', null, '')`, [projA.id])).toMatch(/^23514/);
    expect(await refused(owner, `select public.owner_update_project($1, 2, '', null, 'brief', '', null, '')`, [projA.id])).toMatch(/^23514/);
    expect(await refused(owner, `select public.owner_update_project($1, 2, 'x', null, 'brief', $2, null, '')`, [projA.id, 'u'.repeat(281)])).toMatch(/^23514/);
  });
});

describe('customers', () => {
  it('see only their own projects, and only customer-visible columns', async () => {
    expect((await as(a, `select title from public.projects`)).map((r) => r.title)).toEqual(['Family Christmas evening']);
    expect((await as(b, `select title from public.projects`)).map((r) => r.title)).toEqual(['Divali at home']);
    expect(await as(a, `select id from public.projects where customer_id = $1`, [B])).toEqual([]);
    expect(await refused(a, `select * from public.projects`)).toMatch(/permission denied/);
    expect(await refused(a, `select version, created_by, updated_by from public.projects`)).toMatch(/permission denied/);
  });
  it('can never read internal notes', async () => {
    expect(await refused(a, `select body from public.project_notes`)).toMatch(/permission denied/);
    expect(await refused(a, `select public.owner_get_project($1)`, [projA.id])).toMatch(/^42501/);
  });
  it('see their own stage history (stage and time only)', async () => {
    expect((await as(a, `select stage from public.project_stage_history order by changed_at, stage`)).map((r) => r.stage)).toEqual(['brief', 'creation']);
    expect(await as(b, `select stage from public.project_stage_history where project_id = $1`, [projA.id])).toEqual([]);
    expect(await refused(a, `select changed_by from public.project_stage_history`)).toMatch(/permission denied/);
  });
  it('cannot change stages, ownership or anything else', async () => {
    expect(await refused(a, `update public.projects set stage = 'ready' where id = $1`, [projA.id])).toMatch(/permission denied/);
    expect(await refused(a, `update public.projects set customer_id = $1 where id = $2`, [B, projA.id])).toMatch(/permission denied/);
    expect(await refused(a, `insert into public.projects (customer_id, title) values ($1, 'mine')`, [A])).toMatch(/permission denied/);
    expect(await refused(a, `insert into public.project_stage_history (project_id, stage) values ($1, 'ready')`, [projA.id])).toMatch(/permission denied/);
    expect(await refused(a, `delete from public.projects where id = $1`, [projA.id])).toMatch(/permission denied/);
    expect(await refused(a, `select public.owner_update_project($1, 2, 'x', null, 'ready', '', null, '')`, [projA.id])).toMatch(/^42501/);
  });
  it('anonymous visitors read nothing', async () => {
    expect(await refused(anon, `select title from public.projects`)).toMatch(/permission denied/);
    expect(await refused(anon, `select stage from public.project_stage_history`)).toMatch(/permission denied/);
  });
});
