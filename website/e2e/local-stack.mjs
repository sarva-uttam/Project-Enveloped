// Shared helpers for checks against the LOCAL account service (supabase start): reads the local keys from
// `supabase status` at run time (never written to files), signs synthetic example.com accounts in with the emailed code
// from the local mail catcher, and computes authenticator codes. Refuses to run against anything that is not local.
// Used by e2e/account-projects.mjs and e2e/account-projects-recording.mjs.
import { createClient } from '@supabase/supabase-js';
import { execFileSync } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { resolve } from 'node:path';
import { deflateSync } from 'node:zlib';

const status = execFileSync('supabase', ['status', '-o', 'env'], { cwd: resolve('..'), encoding: 'utf8' });
const env = Object.fromEntries(status.split('\n').map((l) => l.match(/^([A-Z_]+)="?(.*?)"?$/)).filter(Boolean).map((m) => [m[1], m[2]]));
export const API = env.API_URL;
export const ANON = env.PUBLISHABLE_KEY || env.ANON_KEY;
const SERVICE = env.SECRET_KEY || env.SERVICE_ROLE_KEY;
const MAIL = env.MAILPIT_URL || env.INBUCKET_URL || 'http://127.0.0.1:54324';
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(API ?? '')) throw new Error('Refusing to run: the API is not local.');
/** Server-key client for one-time local setup only (adding the owner role). Never used by the website. */
export const admin = createClient(API, SERVICE, { auth: { persistSession: false } });

export async function latestCode(email, after = 0) {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
      if (r.ok) {
        const j = await r.json();
        const m = (j.messages ?? []).filter((x) => Date.parse(x.Created) >= after).sort((a, b) => Date.parse(b.Created) - Date.parse(a.Created))[0];
        if (m) { const full = await (await fetch(`${MAIL}/api/v1/message/${m.ID}`)).json(); const code = (full.Text || full.HTML || '').match(/\b(\d{6})\b/); if (code) return code[1]; }
      }
    } catch { /* mail not there yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`No sign-in code arrived for ${email}`);
}

export async function signedInClient(email) {
  const c = createClient(API, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  const t = Date.now() - 1000;
  const { error } = await c.auth.signInWithOtp({ email });
  if (error) throw error;
  const { data, error: e2 } = await c.auth.verifyOtp({ email, token: await latestCode(email, t), type: 'email' });
  if (e2) throw e2;
  return { c, user: data.user, session: data.session };
}

export function totp(secret, t = Date.now()) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = ''; for (const ch of secret.replace(/=+$/, '').toUpperCase()) bits += alphabet.indexOf(ch).toString(2).padStart(5, '0');
  const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(Math.floor(t / 30000)));
  const h = createHmac('sha1', key).update(counter).digest(); const o = h[h.length - 1] & 15;
  return String(((h.readUInt32BE(o) & 0x7fffffff) % 1e6)).padStart(6, '0');
}

/** An authenticator code not used before in this run (the service may refuse a code used twice in one window). */
const used = new Set();
export async function freshTotp(secret) {
  for (;;) {
    const key = `${secret}:${Math.floor(Date.now() / 30000)}`;
    if (!used.has(key)) { used.add(key); return totp(secret); }
    await new Promise((r) => setTimeout(r, 30000 - (Date.now() % 30000) + 200));
  }
}

/** Creates the owner: signs in, adds the owner role (documented one-time setup), enrols and verifies two-step sign-in. */
export async function makeOwner(email) {
  const O = await signedInClient(email);
  await admin.from('owner_accounts').insert({ user_id: O.user.id });
  const enrol = await O.c.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'test' });
  if (enrol.error) throw enrol.error;
  const ver = await O.c.auth.mfa.challengeAndVerify({ factorId: enrol.data.id, code: await freshTotp(enrol.data.totp.secret) });
  if (ver.error) throw ver.error;
  return { ...O, secret: enrol.data.totp.secret };
}

/** Signs in through the website's own sign-in page with the emailed code. */
export async function uiSignIn(p, base, email) {
  await p.goto(`${base}/account/sign-in`); await p.waitForTimeout(500);
  await p.fill('input[name="email"]', email);
  const t = Date.now() - 1000;
  await p.keyboard.press('Enter');
  await p.waitForSelector('input[name="code"]:visible', { timeout: 10000 });
  await p.fill('input[name="code"]', await latestCode(email, t)); await p.keyboard.press('Enter');
  await p.waitForURL(/\/account$/, { timeout: 10000 }); await p.waitForSelector('[data-studio-head]', { timeout: 10000 }); await p.waitForTimeout(600);
}

/** On an owner page: completes "Confirm it's you" with a fresh authenticator code if asked. */
export async function uiOwnerVerify(p, secret) {
  await p.waitForSelector('[data-two-step], [data-project-form], [data-owner-list], [data-owner-empty]', { timeout: 10000 });
  if (await p.locator('[data-two-step]').count()) {
    await p.fill('[data-two-step] input[name="code"]', await freshTotp(secret));
    await p.click('[data-two-step] button');
    await p.waitForSelector('[data-project-form], [data-owner-list], [data-owner-empty]', { timeout: 10000 });
  }
}

/** A real w×h PNG (a soft gradient with a tint), for synthetic preview images. */
export function png(w, h, tint = 0) {
  const crc = (buf) => { let c, k = -1; for (const byte of buf) { c = (k ^ byte) & 0xff; for (let i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; k = (k >>> 8) ^ c; } return (k ^ -1) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td)); return Buffer.concat([len, td, cr]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const rows = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * (w * 3 + 1) + 1 + x * 3; rows[o] = 120 + ((x * 100) / w + tint) % 135; rows[o + 1] = 40 + (y * 80) / h; rows[o + 2] = 60 + tint % 120; }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}
