// profile-photo: the only way a customer's profile picture or cover reaches storage.
//
//   POST   /functions/v1/profile-photo?kind=avatar|cover   body: the cropped JPEG from the editor (Content-Type image/jpeg)
//   DELETE /functions/v1/profile-photo?kind=avatar|cover   removes it
//
// Every request must carry the customer's sign-in token; the function asks the auth service who it belongs to (it
// does not trust anything the browser says about the user). Uploads are checked and cleaned by ../_shared/photo.ts,
// then written with the server key into the private profile-photos bucket at "<user id>/<kind>-<time>.jpg". The
// profile row is updated and the previous file deleted; if the profile update fails, the new file is removed again
// so nothing is left behind. Customers cannot write to the bucket themselves (see the migration's storage policies).
//
// Environment (provided automatically by Supabase): SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.
// Optional: ALLOWED_ORIGINS, a comma-separated list of website origins allowed to call this function.
import { createClient } from 'npm:@supabase/supabase-js@2.119.2';
import { PHOTO_MAX_BYTES, PhotoError, isPhotoKind, processPhoto, type PhotoKind } from '../_shared/photo.ts';

const URL_ = Deno.env.get('SUPABASE_URL') ?? '';
const ANON = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') ?? 'http://127.0.0.1:5190,http://localhost:5190,http://127.0.0.1:4190')
  .split(',').map((s) => s.trim()).filter(Boolean);
const BUCKET = 'profile-photos';
const COLUMN: Record<PhotoKind, 'avatar_path' | 'cover_path'> = { avatar: 'avatar_path', cover: 'cover_path' };

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0] ?? '',
    'Access-Control-Allow-Methods': 'POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}
const reply = (req: Request, status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(req), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

/** Reads the body but stops as soon as it passes the limit, so a huge upload is never held in memory. */
async function readLimited(req: Request, limit: number): Promise<Uint8Array | null> {
  const declared = Number(req.headers.get('content-length') ?? '0');
  if (declared > limit) return null;
  if (!req.body) return new Uint8Array();
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > limit) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== 'POST' && req.method !== 'DELETE') return reply(req, 405, { error: 'method', message: 'Not allowed.' });
  if (!URL_ || !ANON || !SERVICE) return reply(req, 500, { error: 'config', message: 'Photo storage is not configured.' });

  const kind = new URL(req.url).searchParams.get('kind');
  if (!isPhotoKind(kind)) return reply(req, 400, { error: 'kind', message: 'Unknown picture type.' });

  // Who is asking: verified by the auth service from the bearer token.
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return reply(req, 401, { error: 'session', message: 'Please sign in again.' });
  const asUser = createClient(URL_, ANON, { auth: { persistSession: false } });
  const { data: who, error: whoError } = await asUser.auth.getUser(token);
  if (whoError || !who.user) return reply(req, 401, { error: 'session', message: 'Your session has ended. Please sign in again.' });
  const uid = who.user.id;

  const admin = createClient(URL_, SERVICE, { auth: { persistSession: false } });
  const { data: profile, error: readError } = await admin.from('profiles').select('avatar_path, cover_path').eq('user_id', uid).single();
  if (readError || !profile) return reply(req, 404, { error: 'profile', message: 'Your profile could not be found.' });
  const previous: string | null = profile[COLUMN[kind]];

  if (req.method === 'DELETE') {
    const { error } = await admin.from('profiles').update({ [COLUMN[kind]]: null }).eq('user_id', uid);
    if (error) return reply(req, 500, { error: 'save', message: 'The picture could not be removed. Please try again.' });
    if (previous) await admin.storage.from(BUCKET).remove([previous]);
    return reply(req, 200, { path: null });
  }

  const body = await readLimited(req, PHOTO_MAX_BYTES);
  if (!body) return reply(req, 413, { error: 'too-large', message: 'This picture is too large. Choose it again in the editor.' });
  let clean: Uint8Array;
  try {
    clean = processPhoto(kind, req.headers.get('content-type'), body).bytes;
  } catch (e) {
    if (e instanceof PhotoError) return reply(req, 422, { error: e.code, message: e.message });
    throw e;
  }

  const path = `${uid}/${kind}-${Date.now()}.jpg`;
  const up = await admin.storage.from(BUCKET).upload(path, clean, { contentType: 'image/jpeg', upsert: false, cacheControl: '3600' });
  if (up.error) return reply(req, 502, { error: 'storage', message: 'The picture could not be stored. Please try again.' });
  const { error: saveError } = await admin.from('profiles').update({ [COLUMN[kind]]: path }).eq('user_id', uid);
  if (saveError) {
    await admin.storage.from(BUCKET).remove([path]);
    return reply(req, 500, { error: 'save', message: 'The picture could not be saved. Please try again.' });
  }
  if (previous && previous !== path) await admin.storage.from(BUCKET).remove([previous]);
  return reply(req, 200, { path });
});
