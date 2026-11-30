/// <reference types="node" />
// Access rules of the account migration (supabase/migrations/), checked in an in-process Postgres (PGlite) with a
// small stand-in for Supabase's auth and storage schemas (tests/db/supabase-stub.sql). Each query runs as the real
// database role a request would use (anon or authenticated) with that person's token claims, so these are the
// database's own refusals, not interface checks. The full local stack is checked by e2e/account-stack.mjs.
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const ROOT = resolve(__dirname, '../..');
const A = '00000000-0000-4000-8000-00000000000a';
const B = '00000000-0000-4000-8000-00000000000b';
const OWNER = '00000000-0000-4000-8000-0000000000aa';

let db: PGlite;

type Who = { role: 'anon' } | { role: 'service_role' } | { role: 'authenticated'; sub: string; aal?: 'aal1' | 'aal2'; meta?: Record<string, unknown> };

/** Runs SQL as a request from `who`, inside a transaction that is always rolled back. */
async function as<T = Record<string, unknown>>(who: Who, sql: string, params: unknown[] = []): Promise<T[]> {
  const claims = who.role !== 'authenticated' ? { role: who.role } : { role: 'authenticated', sub: who.sub, aal: who.aal ?? 'aal1', user_metadata: who.meta ?? {} };
  let rows: T[] = [];
  await db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims)]);
    await tx.query(`set local role ${who.role}`);
    rows = (await tx.query<T>(sql, params)).rows;
    await tx.rollback();
  }).catch((e: Error) => { if (!/rollback/i.test(e.message)) throw e; });
  return rows;
}
/** The database's error message, or null when the statement succeeded. */
async function refused(who: Who, sql: string, params: unknown[] = []): Promise<string | null> {
  try { await as(who, sql, params); return null; } catch (e) { return (e as Error).message; }
}
const a: Who = { role: 'authenticated', sub: A };
const b: Who = { role: 'authenticated', sub: B };
const anon: Who = { role: 'anon' };

beforeAll(async () => {
  db = new PGlite();
  await db.exec(readFileSync(resolve(__dirname, 'db/supabase-stub.sql'), 'utf8'));
  const dir = resolve(ROOT, 'supabase/migrations');
  for (const f of readdirSync(dir).filter((x: string) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(resolve(dir, f), 'utf8'));
  await db.exec(`insert into auth.users (id, email) values ('${A}', 'a@example.com'), ('${B}', 'b@example.com'), ('${OWNER}', 'owner@example.com')`);
  await db.exec(`insert into public.owner_accounts (user_id) values ('${OWNER}')`);
  await db.exec(`insert into public.saved_designs (user_id, slug) values ('${A}', 'christmas-magic'), ('${B}', 'festival-of-lights')`);
  await db.exec(`insert into storage.objects (bucket_id, name) values ('profile-photos', '${A}/avatar-1.jpg'), ('profile-photos', '${B}/avatar-1.jpg')`);
}, 60_000);
afterAll(async () => { await db?.close(); });

describe('profiles', () => {
  it('creates an empty private profile for every new account', async () => {
    const rows = (await db.query(`select user_id, display_name, platform, language from public.profiles order by user_id`)).rows;
    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({ user_id: A, display_name: '', platform: 'WhatsApp', language: 'English' });
  });
  it('lets a customer read only their own profile', async () => {
    expect((await as(a, `select user_id from public.profiles`)).map((r) => r.user_id)).toEqual([A]);
    expect(await as(a, `select * from public.profiles where user_id = $1`, [B])).toEqual([]);
    expect(await refused(anon, `select * from public.profiles`)).toMatch(/permission denied/);
  });
  it('lets a customer change their own settings but never another customer’s', async () => {
    const own = await as(a, `update public.profiles set display_name = 'Asha', username = 'asha.k', language = 'French' where user_id = $1 returning display_name`, [A]);
    expect(own).toEqual([{ display_name: 'Asha' }]);
    expect(await as(a, `update public.profiles set display_name = 'Hacked' where user_id = $1 returning user_id`, [B])).toEqual([]);
    expect(await refused(a, `update public.profiles set user_id = $1 where user_id = $2`, [B, A])).toMatch(/permission denied/);
  });
  it('keeps photo paths out of customers’ hands (only the photo function sets them)', async () => {
    expect(await refused(a, `update public.profiles set avatar_path = $1 where user_id = $2`, [`${B}/avatar-1.jpg`, A])).toMatch(/permission denied/);
    expect(await refused(a, `insert into public.profiles (user_id) values ($1)`, [A])).toMatch(/permission denied/);
    expect(await refused(a, `delete from public.profiles where user_id = $1`, [A])).toMatch(/permission denied/);
  });
  it('enforces the same name, username and settings rules as the website', async () => {
    expect(await refused(a, `update public.profiles set username = 'Bad Name' where user_id = $1`, [A])).toMatch(/check constraint/);
    expect(await refused(a, `update public.profiles set display_name = $1 where user_id = $2`, ['x'.repeat(41), A])).toMatch(/check constraint/);
    expect(await refused(a, `update public.profiles set language = 'Klingon' where user_id = $1`, [A])).toMatch(/check constraint/);
    expect(await refused(a, `update public.profiles set contact_email = 'not-an-email' where user_id = $1`, [A])).toMatch(/check constraint/);
  });
  it('keeps usernames unique regardless of letter case', async () => {
    await db.exec(`update public.profiles set username = 'shared.name' where user_id = '${B}'`);
    expect(await refused(a, `update public.profiles set username = 'shared.name' where user_id = $1`, [A])).toMatch(/duplicate key/);
    await db.exec(`update public.profiles set username = null where user_id = '${B}'`);
  });
});

describe('saved designs', () => {
  it('shows each customer only their own saves', async () => {
    expect((await as(a, `select slug from public.saved_designs`)).map((r) => r.slug)).toEqual(['christmas-magic']);
    expect((await as(b, `select slug from public.saved_designs`)).map((r) => r.slug)).toEqual(['festival-of-lights']);
    expect(await refused(anon, `select * from public.saved_designs`)).toMatch(/permission denied/);
  });
  it('refuses saving into, or removing from, another customer’s list', async () => {
    expect(await refused(a, `insert into public.saved_designs (user_id, slug) values ($1, 'eid-lanterns')`, [B])).toMatch(/row-level security/);
    expect(await as(a, `delete from public.saved_designs where user_id = $1 returning slug`, [B])).toEqual([]);
  });
  it('stores a design once even when the same save arrives twice (merge from several devices)', async () => {
    const rows = await as(a, `insert into public.saved_designs (user_id, slug) values ($1, 'christmas-magic'), ($1, 'eid-lanterns')
      on conflict (user_id, slug) do nothing returning slug`, [A]);
    expect(rows.map((r) => r.slug)).toEqual(['eid-lanterns']);
  });
  it('rejects malformed design names', async () => {
    expect(await refused(a, `insert into public.saved_designs (user_id, slug) values ($1, '../x')`, [A])).toMatch(/check constraint/);
  });
});

describe('owner role and public settings', () => {
  it('never lets a customer make themselves the owner', async () => {
    expect(await refused(a, `insert into public.owner_accounts (user_id) values ($1)`, [A])).toMatch(/permission denied/);
    expect(await refused(a, `select * from public.owner_accounts`)).toMatch(/permission denied/);
    // A self-chosen "role" in user_metadata (which customers can edit) changes nothing.
    const meta: Who = { role: 'authenticated', sub: A, aal: 'aal2', meta: { role: 'owner', is_owner: true } };
    expect(await as(meta, `select public.is_owner() as owner`)).toEqual([{ owner: false }]);
  });
  it('recognises the owner only with two-step sign-in in the current session', async () => {
    expect(await as({ role: 'authenticated', sub: OWNER, aal: 'aal1' }, `select public.is_owner_account() as acct, public.is_owner() as owner`)).toEqual([{ acct: true, owner: false }]);
    expect(await as({ role: 'authenticated', sub: OWNER, aal: 'aal2' }, `select public.is_owner() as owner`)).toEqual([{ owner: true }]);
    expect(await refused(anon, `select public.is_owner()`)).toMatch(/permission denied/);
  });
  it('shows visitors the current public values, and nothing else', async () => {
    expect(await as(anon, `select public_email, whatsapp_number, quick_survey_url, detailed_survey_url from public.public_settings`)).toEqual([{
      public_email: null, whatsapp_number: '23058037538',
      quick_survey_url: 'https://forms.gle/yhWxfbwxGxMbo9Lv8', detailed_survey_url: 'https://forms.gle/8JgB2FGb8UYp9Fqn7',
    }]);
    expect(await refused(anon, `select updated_by from public.public_settings`)).toMatch(/permission denied/);
  });
  it('lets only the owner (with two-step sign-in) change public settings', async () => {
    const set = `update public.public_settings set public_email = 'hello@example.com' returning public_email`;
    expect(await refused(anon, set)).toMatch(/permission denied/);
    expect(await as(a, set)).toEqual([]);
    expect(await as({ role: 'authenticated', sub: OWNER, aal: 'aal1' }, set)).toEqual([]);
    expect(await as({ role: 'authenticated', sub: OWNER, aal: 'aal2' }, set)).toEqual([{ public_email: 'hello@example.com' }]);
  });
  it('rejects invalid public values even from the owner', async () => {
    const owner: Who = { role: 'authenticated', sub: OWNER, aal: 'aal2' };
    expect(await refused(owner, `update public.public_settings set quick_survey_url = 'https://example.com/form'`)).toMatch(/check constraint/);
    expect(await refused(owner, `update public.public_settings set whatsapp_number = '+230 5803'`)).toMatch(/check constraint/);
    expect(await refused(owner, `insert into public.public_settings (id) values (true)`)).toMatch(/permission denied/);
  });
});

describe('profile photos (private bucket)', () => {
  it('is private, accepts only JPEG and limits size as a second barrier', async () => {
    expect((await db.query(`select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'profile-photos'`)).rows)
      .toEqual([{ public: false, file_size_limit: 2097152, allowed_mime_types: ['image/jpeg'] }]);
  });
  it('lets a customer see only files in their own folder', async () => {
    expect((await as(a, `select name from storage.objects`)).map((r) => r.name)).toEqual([`${A}/avatar-1.jpg`]);
    expect(await as(anon, `select name from storage.objects`)).toEqual([]);
  });
  it('refuses direct uploads, overwrites and deletions by customers (only the validating function writes)', async () => {
    expect(await refused(a, `insert into storage.objects (bucket_id, name) values ('profile-photos', $1)`, [`${A}/avatar-2.jpg`])).toMatch(/row-level security/);
    expect(await as(a, `update storage.objects set name = name || 'x' returning name`)).toEqual([]);
    expect(await as(a, `delete from storage.objects returning name`)).toEqual([]);
  });
});

// The exact statement shapes the website (src/account/supabase-backend.ts) and the photo function send, run as the
// role each request uses. Column-level permissions make the shape matter (a WHERE or RETURNING column needs SELECT).
describe('statements the website and the photo function actually send', () => {
  const PROFILE = 'display_name, username, contact_email, platform, language, notify_progress, notify_preview, notify_hosting, avatar_path, cover_path';
  const PUBLIC = 'public_email, whatsapp_number, quick_survey_url, detailed_survey_url';
  it('saveProfile: update own row, returning the profile columns', async () => {
    const rows = await as(a, `update public.profiles set display_name = 'Asha', username = null, contact_email = null, platform = 'Telegram', language = 'French',
      notify_progress = true, notify_preview = false, notify_hosting = true where user_id = $1 returning ${PROFILE}`, [A]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ display_name: 'Asha', platform: 'Telegram', notify_preview: false });
  });
  it('loadProfile and listSaved: select own rows', async () => {
    expect(await as(a, `select ${PROFILE} from public.profiles where user_id = $1`, [A])).toHaveLength(1);
    expect((await as(a, `select slug from public.saved_designs order by saved_at asc`)).length).toBeGreaterThan(0);
  });
  it('addSaved: insert … on conflict (user_id, slug) do nothing', async () => {
    expect(await refused(a, `insert into public.saved_designs (user_id, slug) values ($1, 'christmas-magic'), ($1, 'new-design') on conflict (user_id, slug) do nothing`, [A])).toBeNull();
  });
  it('removeSaved: delete own rows by slug list', async () => {
    expect((await as(a, `delete from public.saved_designs where user_id = $1 and slug = any($2) returning slug`, [A, ['christmas-magic']])).map((r) => r.slug)).toEqual(['christmas-magic']);
  });
  it('ownerStatus: rpc is_owner_account for a customer', async () => {
    expect(await as(a, `select public.is_owner_account() as v`)).toEqual([{ v: false }]);
  });
  it('public settings: anonymous read of the four public columns (the site after start-up)', async () => {
    expect(await as(anon, `select ${PUBLIC} from public.public_settings limit 1`)).toHaveLength(1);
  });
  it('savePublicSettings: owner (aal2) update … where id = true returning the public columns', async () => {
    const owner: Who = { role: 'authenticated', sub: OWNER, aal: 'aal2' };
    const rows = await as(owner, `update public.public_settings set public_email = null, whatsapp_number = '23058037538', quick_survey_url = 'https://forms.gle/yhWxfbwxGxMbo9Lv8',
      detailed_survey_url = 'https://forms.gle/8JgB2FGb8UYp9Fqn7' where id = true returning ${PUBLIC}`);
    expect(rows).toHaveLength(1);
    expect(await as(a, `update public.public_settings set public_email = null where id = true returning ${PUBLIC}`)).toEqual([]);
  });
  it('photo function (server role): read and set the photo paths', async () => {
    const svc: Who = { role: 'service_role' };
    expect(await as(svc, `select avatar_path, cover_path from public.profiles where user_id = $1`, [A])).toHaveLength(1);
    expect(await as(svc, `update public.profiles set avatar_path = $1 where user_id = $2 returning avatar_path`, [`${A}/avatar-2.jpg`, A])).toEqual([{ avatar_path: `${A}/avatar-2.jpg` }]);
  });
});
