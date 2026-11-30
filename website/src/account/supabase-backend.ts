// Supabase implementation of AccountBackend (loaded on demand by ./backend.ts). It holds no secrets: it uses the
// public project address and publishable key, and every rule about who may read or change what is enforced by the
// database and the profile-photo function (supabase/). Sessions are kept by supabase-js in this browser's storage
// under "enveloped.auth" and refreshed automatically.
import { createClient, type AuthError, type PostgrestError, type SupabaseClient } from '@supabase/supabase-js';
import { AccountError, type AccountBackend, type AccountConfig, type AccountProfile, type AccountUser, type CustomerProject, type MoneySummary, type OwnerProject, type Payment, type Quote, type RevisionRound, type OwnerStatus, type ProfilePatch, type ProjectInput, type PublicSettings, type SessionChange } from './backend';
import type { PhotoKind, StageId } from './model';
import { PROFILE_LOAD, withShortRetry } from './short-retry';

export const AUTH_STORAGE_KEY = 'enveloped.auth';
const BUCKET = 'profile-photos';
const SIGNED_URL_SECONDS = 60 * 60;
const PROFILE_COLUMNS = 'display_name, username, contact_email, platform, language, notify_progress, notify_preview, notify_hosting, avatar_path, cover_path';
const PUBLIC_COLUMNS = 'public_email, whatsapp_number, quick_survey_url, detailed_survey_url';

interface ProfileRow {
  display_name: string; username: string | null; contact_email: string | null; platform: string; language: string;
  notify_progress: boolean; notify_preview: boolean; notify_hosting: boolean; avatar_path: string | null; cover_path: string | null;
}
const PROJECT_COLUMNS = 'id, title, template_slug, stage, customer_update, target_date, archived_at, updated_at';
interface ProjectRow { id: string; title: string; template_slug: string | null; stage: StageId; customer_update: string; target_date: string | null; archived_at: string | null; updated_at: string }
interface OwnerProjectJson extends ProjectRow {
  customer_id: string; customer_email: string | null; customer_name: string | null; note: string; version: number;
  history: { stage: StageId; changed_at: string; changed_by_email: string | null }[];
}
const toProject = (r: ProjectRow): CustomerProject => ({ id: r.id, title: r.title, templateSlug: r.template_slug, stage: r.stage, update: r.customer_update, targetDate: r.target_date, archived: !!r.archived_at, updatedAt: r.updated_at });
const toOwnerProject = (r: OwnerProjectJson): OwnerProject => ({
  ...toProject(r), customerId: r.customer_id, customerEmail: r.customer_email ?? '', customerName: r.customer_name ?? '', note: r.note, version: r.version,
  history: r.history.map((h) => ({ stage: h.stage, changedAt: h.changed_at, changedBy: h.changed_by_email })),
});
const projectArgs = (i: ProjectInput) => ({ p_title: i.title, p_template_slug: i.templateSlug, p_stage: i.stage, p_customer_update: i.update, p_target_date: i.targetDate, p_note: i.note });

// ── Quotes, payments, previews (supabase/migrations/20261202120000_quotes_payments_previews.sql) ──
const PREVIEW_BUCKET = 'project-previews';
const QUOTE_COLUMNS = 'id, project_id, version, status, scope, exclusions, currency, total_minor, upfront_minor, balance_minor, valid_until, included_revisions, hosting_terms, issued_at, closed_at';
type Row = Record<string, unknown>;
const num = (v: unknown): number => Number(v ?? 0);
const str = (v: unknown): string => (v == null ? '' : String(v));
const strOrNull = (v: unknown): string | null => (v == null ? null : String(v));
const today = (): string => new Date().toISOString().slice(0, 10);
const toQuote = (r: Row): Quote => ({
  id: str(r.id), version: num(r.version), status: r.status as Quote['status'],
  expired: r.expired != null ? !!r.expired : r.status === 'issued' && !!r.valid_until && str(r.valid_until) < today(),
  scope: str(r.scope), exclusions: str(r.exclusions), currency: str(r.currency),
  totalMinor: num(r.total_minor), upfrontMinor: num(r.upfront_minor), balanceMinor: num(r.balance_minor),
  validUntil: strOrNull(r.valid_until), includedRevisions: num(r.included_revisions), hostingTerms: str(r.hosting_terms),
  issuedAt: strOrNull(r.issued_at), closedAt: strOrNull(r.closed_at), rowVersion: r.row_version != null ? num(r.row_version) : undefined,
});
const toMoney = (r: Row): MoneySummary => ({ currency: strOrNull(r.currency), agreedMinor: num(r.agreed_minor), upfrontMinor: num(r.upfront_minor), paidMinor: num(r.paid_minor), remainingMinor: num(r.remaining_minor), acceptedQuotes: num(r.accepted_quotes) });
const toPayment = (r: Row): Payment => {
  const rev = r.reversal as Row | null | undefined;
  return { id: str(r.id), amountMinor: num(r.amount_minor), currency: str(r.currency), receivedOn: str(r.received_on), method: str(r.method), reference: strOrNull(r.reference), recordedAt: str(r.recorded_at), reversal: rev ? { reason: str(rev.reason), reversedAt: str(rev.reversed_at) } : null, duplicate: !!r.duplicate };
};
const toDecision = (d: Row | null | undefined) => (d ? { kind: d.kind as 'approved' | 'changes', feedback: str(d.feedback), createdAt: str(d.created_at), ownerResponse: strOrNull(d.owner_response), respondedAt: strOrNull(d.responded_at) } : null);
const toRound = (r: Row): RevisionRound => ({ id: str(r.id), number: num(r.number), kind: r.kind as RevisionRound['kind'], included: !!r.included, status: r.status as RevisionRound['status'], openedByPreview: str(r.opened_by_preview), openedAt: str(r.opened_at), fulfilledByPreview: strOrNull(r.fulfilled_by_preview), fulfilledAt: strOrNull(r.fulfilled_at) });
const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

interface PublicRow { public_email: string | null; whatsapp_number: string | null; quick_survey_url: string | null; detailed_survey_url: string | null }

const OFFLINE = 'We could not reach the account service. Check your connection and try again.';

/** Customer wording for sign-in errors (Supabase Auth error codes). */
function authError(e: AuthError | null | undefined, fallback: string): AccountError {
  const code = e?.code ?? '';
  if (e && e.name === 'AuthRetryableFetchError') return new AccountError('offline', OFFLINE);
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || e?.status === 429) {
    return new AccountError('rate-limited', 'Too many attempts. Please wait a minute, then try again.');
  }
  if (code === 'otp_expired' || code === 'invalid_credentials') return new AccountError('bad-code', 'That code is incorrect or has expired. Check it, or ask for a new code.');
  if (code === 'email_address_invalid' || code === 'validation_failed') return new AccountError('bad-email', 'Enter an email address such as name@example.com.');
  if (code === 'email_address_not_authorized') return new AccountError('email-unavailable', 'Sign-in emails cannot be sent yet. Please try again later.');
  if (code === 'mfa_verification_failed' || code === 'mfa_challenge_expired') return new AccountError('bad-code', 'That code did not match. Use the current code from your authenticator app.');
  if (code === 'session_not_found' || code === 'refresh_token_not_found' || code === 'bad_jwt') return new AccountError('session', 'Your session has ended. Please sign in again.');
  return new AccountError(code || 'auth', fallback);
}

function dbError(e: PostgrestError | null, fallback: string): AccountError {
  if (!e) return new AccountError('unknown', fallback);
  if (e.code === 'PT409') return new AccountError('stale', /project was changed/i.test(e.message) || !e.message ? 'This project was changed elsewhere. Reload it to see the latest version, then make your change again.' : e.message);
  if (e.code === 'PT404') return new AccountError('not-found', e.message || 'Not found.');
  if (e.code === '23505') return new AccountError('username-taken', 'This username is already taken. Try another.');
  if (e.code === '23514') return new AccountError('invalid', /check constraint/i.test(e.message) ? 'One of the values is not accepted. Check the highlighted fields.' : e.message);
  if (e.code === 'PGRST301' || e.code === '42501') return new AccountError('forbidden', 'You do not have permission to change this.');
  if (e.code === 'PGRST116') return new AccountError('forbidden', 'This change was not allowed.');
  if (!e.code && /fetch|network/i.test(e.message)) return new AccountError('offline', OFFLINE);
  return new AccountError('db', fallback);
}

const toUser = (u: { id: string; email?: string | null } | null | undefined): AccountUser | null => (u ? { id: u.id, email: u.email ?? '' } : null);

export function createSupabaseBackend(cfg: AccountConfig): AccountBackend {
  const sb: SupabaseClient = createClient(cfg.url, cfg.key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: AUTH_STORAGE_KEY, flowType: 'pkce' },
  });
  let signingOut = false;
  let userId: string | null = null;

  const uid = async (): Promise<string> => {
    if (userId) return userId;
    const { data } = await sb.auth.getSession();
    if (!data.session) throw new AccountError('session', 'Your session has ended. Please sign in again.');
    userId = data.session.user.id;
    return userId;
  };
  const token = async (): Promise<string> => {
    const { data } = await sb.auth.getSession();
    if (!data.session) throw new AccountError('session', 'Your session has ended. Please sign in again.');
    return data.session.access_token;
  };
  const signed = async (paths: (string | null)[]): Promise<(string | null)[]> => {
    const real = paths.filter((p): p is string => !!p);
    if (!real.length) return paths.map(() => null);
    const { data, error } = await sb.storage.from(BUCKET).createSignedUrls(real, SIGNED_URL_SECONDS);
    if (error || !data) return paths.map(() => null); // the profile still loads; pictures fall back to initials
    const byPath = new Map(data.map((d) => [d.path, d.signedUrl]));
    return paths.map((p) => (p ? byPath.get(p) ?? null : null));
  };
  /** Short-lived signed addresses for private preview images (the storage rules decide who may have them). */
  const previewUrls = async (paths: string[]): Promise<(string | null)[]> => {
    if (!paths.length) return [];
    const { data, error } = await sb.storage.from(PREVIEW_BUCKET).createSignedUrls(paths, SIGNED_URL_SECONDS);
    if (error || !data) return paths.map(() => null);
    const byPath = new Map(data.map((d) => [d.path, d.signedUrl]));
    return paths.map((p) => byPath.get(p) ?? null);
  };
  const toProfile = async (r: ProfileRow): Promise<AccountProfile> => {
    const [avatarUrl, coverUrl] = await signed([r.avatar_path, r.cover_path]);
    return {
      displayName: r.display_name, username: r.username, contactEmail: r.contact_email, platform: r.platform, language: r.language,
      notify: { progress: r.notify_progress, preview: r.notify_preview, hosting: r.notify_hosting }, avatarUrl, coverUrl,
    };
  };
  const fromPublic = (r: PublicRow): PublicSettings => ({
    publicEmail: r.public_email, whatsappNumber: r.whatsapp_number, quickSurveyUrl: r.quick_survey_url, detailedSurveyUrl: r.detailed_survey_url,
  });

  return {
    async restore() {
      const hadSession = (() => { try { return !!localStorage.getItem(AUTH_STORAGE_KEY); } catch { return false; } })();
      const { data, error } = await sb.auth.getSession();
      if (error && hadSession) throw authError(error, 'Your session has ended. Please sign in again.');
      userId = data.session?.user.id ?? null;
      return toUser(data.session?.user);
    },

    onChange(fn) {
      const { data } = sb.auth.onAuthStateChange((event, session) => {
        userId = session?.user.id ?? null;
        let change: SessionChange | null = null;
        if (event === 'SIGNED_IN') change = 'signed-in';
        else if (event === 'TOKEN_REFRESHED') change = 'refreshed';
        else if (event === 'SIGNED_OUT') change = signingOut ? 'signed-out' : 'expired';
        if (change) setTimeout(() => fn(change, toUser(session?.user)), 0); // never call back into supabase-js inside its own callback
      });
      return () => data.subscription.unsubscribe();
    },

    async requestCode(email) {
      const { error } = await sb.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
      if (error) throw authError(error, 'The code could not be sent. Please try again.');
    },

    async verifyCode(email, code) {
      const { data, error } = await sb.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
      if (error || !data.user) throw authError(error, 'That code could not be checked. Please try again.');
      userId = data.user.id;
      return toUser(data.user)!;
    },

    async signOut() {
      signingOut = true;
      try {
        const { error } = await sb.auth.signOut({ scope: 'local' });
        if (error && error.name !== 'AuthSessionMissingError') throw authError(error, 'Signing out failed. Please try again.');
      } finally {
        signingOut = false;
        userId = null;
      }
    },

    async loadProfile() {
      const id = await uid();
      // Time-limited, with one short retry of our own instead of the library's (see short-retry.ts), so an
      // unreachable service shows "Try again" within about 2.5 s. Other requests keep the library's behaviour.
      const res = await withShortRetry(
        (signal) => sb.from('profiles').select(PROFILE_COLUMNS).eq('user_id', id).abortSignal(signal).retry(false).single<ProfileRow>(),
        PROFILE_LOAD,
      );
      if (res.status === 0) throw new AccountError('offline', OFFLINE);
      if (res.error || !res.data) throw dbError(res.error, 'Your profile could not be loaded.');
      return toProfile(res.data);
    },

    async saveProfile(patch: ProfilePatch) {
      const id = await uid();
      const row: Record<string, unknown> = {};
      if (patch.displayName !== undefined) row.display_name = patch.displayName.trim();
      if (patch.username !== undefined) row.username = patch.username?.trim() || null;
      if (patch.contactEmail !== undefined) row.contact_email = patch.contactEmail?.trim() || null;
      if (patch.platform !== undefined) row.platform = patch.platform;
      if (patch.language !== undefined) row.language = patch.language;
      if (patch.notify) { row.notify_progress = patch.notify.progress; row.notify_preview = patch.notify.preview; row.notify_hosting = patch.notify.hosting; }
      const { data, error } = await sb.from('profiles').update(row).eq('user_id', id).select(PROFILE_COLUMNS).single<ProfileRow>();
      if (error || !data) throw dbError(error, 'Your changes could not be saved. Please try again.');
      return toProfile(data);
    },

    async listSaved() {
      const { data, error } = await sb.from('saved_designs').select('slug').order('saved_at', { ascending: true });
      if (error || !data) throw dbError(error, 'Your saved designs could not be loaded.');
      return data.map((r: { slug: string }) => r.slug);
    },

    async addSaved(slugs) {
      if (!slugs.length) return;
      const id = await uid();
      // ON CONFLICT DO NOTHING: a design saved on two devices is stored once.
      const { error } = await sb.from('saved_designs').upsert(slugs.map((slug) => ({ user_id: id, slug })), { onConflict: 'user_id,slug', ignoreDuplicates: true });
      if (error) throw dbError(error, 'Your saved designs could not be updated.');
    },

    async removeSaved(slugs) {
      if (!slugs.length) return;
      const id = await uid();
      const { error } = await sb.from('saved_designs').delete().eq('user_id', id).in('slug', [...slugs]);
      if (error) throw dbError(error, 'Your saved designs could not be updated.');
    },

    async uploadPhoto(kind: PhotoKind, jpeg: Blob, signal?: AbortSignal) {
      const res = await callPhoto('POST', kind, signal, jpeg);
      const path = typeof res.path === 'string' ? res.path : null;
      if (!path) throw new AccountError('storage', 'The picture could not be saved. Please try again.');
      const [url] = await signed([path]);
      if (!url) throw new AccountError('storage', 'The picture was saved but could not be shown. Reload the page.');
      return url;
    },

    async removePhoto(kind: PhotoKind, signal?: AbortSignal) {
      await callPhoto('DELETE', kind, signal);
    },

    async ownerStatus(): Promise<OwnerStatus> {
      const { data, error } = await sb.rpc('is_owner_account');
      if (error) throw dbError(error, 'Owner access could not be checked.');
      if (data !== true) return { owner: false, twoStep: 'none' };
      const [{ data: aal }, { data: factors }] = await Promise.all([sb.auth.mfa.getAuthenticatorAssuranceLevel(), sb.auth.mfa.listFactors()]);
      if (aal?.currentLevel === 'aal2') return { owner: true, twoStep: 'verified' };
      return { owner: true, twoStep: factors?.totp.some((f) => f.status === 'verified') ? 'enrolled' : 'none' };
    },

    async enrolTwoStep() {
      // Remove any half-finished enrolment from an earlier attempt first.
      const { data: list } = await sb.auth.mfa.listFactors();
      for (const f of list?.all ?? []) if (f.status !== 'verified') await sb.auth.mfa.unenroll({ factorId: f.id });
      const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Enveloped owner' });
      if (error || !data) throw authError(error, 'Two-step sign-in could not be started.');
      return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
    },

    async verifyTwoStep(code, factorId) {
      let id = factorId;
      if (!id) {
        const { data } = await sb.auth.mfa.listFactors();
        id = data?.totp.find((f) => f.status === 'verified')?.id;
      }
      if (!id) throw new AccountError('no-factor', 'Set up two-step sign-in first.');
      const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: id, code: code.trim() });
      if (error) throw authError(error, 'That code could not be checked.');
    },

    async loadPublicSettings() {
      const { data, error } = await sb.from('public_settings').select(PUBLIC_COLUMNS).single<PublicRow>();
      if (error || !data) throw dbError(error, 'The settings could not be loaded.');
      return fromPublic(data);
    },

    async savePublicSettings(s) {
      const { data, error } = await sb.from('public_settings')
        .update({ public_email: s.publicEmail, whatsapp_number: s.whatsappNumber, quick_survey_url: s.quickSurveyUrl, detailed_survey_url: s.detailedSurveyUrl })
        .eq('id', true).select(PUBLIC_COLUMNS).single<PublicRow>();
      if (error || !data) throw dbError(error, 'The settings could not be saved.');
      return fromPublic(data);
    },

    async listProjects() {
      const { data, error } = await sb.from('projects').select(PROJECT_COLUMNS).order('updated_at', { ascending: false });
      if (error || !data) throw dbError(error, 'Your invitations could not be loaded.');
      const projects = (data as ProjectRow[]).map(toProject);
      if (!projects.length) return projects;
      // What is waiting for the customer (an issued quote, or a latest preview without a response). Read-only hints;
      // the database decides eligibility when the customer acts.
      const [q, v, d] = await Promise.all([
        sb.from('quotes').select('project_id, status, valid_until').eq('status', 'issued'),
        sb.from('previews').select('id, project_id, version'),
        sb.from('preview_decisions').select('preview_id'),
      ]);
      if (q.error || v.error || d.error) return projects; // the list still shows; hints are optional
      const openQuote = new Set((q.data as Row[]).filter((r) => !r.valid_until || str(r.valid_until) >= today()).map((r) => str(r.project_id)));
      const decided = new Set((d.data as Row[]).map((r) => str(r.preview_id)));
      const latest = new Map<string, Row>();
      for (const r of v.data as Row[]) { const k = str(r.project_id); if (!latest.has(k) || num(latest.get(k)!.version) < num(r.version)) latest.set(k, r); }
      return projects.map((p) => ({ ...p, pending: p.archived ? null : openQuote.has(p.id) ? 'quote' : latest.has(p.id) && !decided.has(str(latest.get(p.id)!.id)) ? 'preview' : null }));
    },

    async loadProject(id) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
      const { data, error } = await sb.from('projects').select(PROJECT_COLUMNS).eq('id', id).maybeSingle<ProjectRow>();
      if (error) throw dbError(error, 'This invitation could not be loaded.');
      if (!data) return null;
      const h = await sb.from('project_stage_history').select('stage, changed_at').eq('project_id', id).order('changed_at', { ascending: true });
      if (h.error) throw dbError(h.error, 'This invitation could not be loaded.');
      return { project: toProject(data), history: (h.data as { stage: StageId; changed_at: string }[]).map((x) => ({ stage: x.stage, changedAt: x.changed_at })) };
    },

    async ownerFindCustomer(email) {
      const { data, error } = await sb.rpc('owner_find_customer', { p_email: email });
      if (error) throw dbError(error, 'The customer could not be looked up.');
      const r = data as { id: string; email: string; display_name: string } | null;
      return r ? { id: r.id, email: r.email, displayName: r.display_name } : null;
    },
    async ownerListProjects(includeArchived) {
      const { data, error } = await sb.rpc('owner_list_projects', { p_include_archived: includeArchived });
      if (error) throw dbError(error, 'Projects could not be loaded.');
      return (data as OwnerProjectJson[]).map(toOwnerProject);
    },
    async ownerGetProject(id) {
      const { data, error } = await sb.rpc('owner_get_project', { p_id: id });
      if (error || !data) throw dbError(error, 'This project could not be loaded.');
      return toOwnerProject(data as OwnerProjectJson);
    },
    async ownerCreateProject(customerId, input) {
      const { data, error } = await sb.rpc('owner_create_project', { p_customer: customerId, ...projectArgs(input) });
      if (error || !data) throw dbError(error, 'The project could not be created.');
      return toOwnerProject(data as OwnerProjectJson);
    },
    async ownerUpdateProject(id, version, input) {
      const { data, error } = await sb.rpc('owner_update_project', { p_id: id, p_version: version, ...projectArgs(input) });
      if (error || !data) throw dbError(error, 'The project could not be saved.');
      return toOwnerProject(data as OwnerProjectJson);
    },
    async loadCommerce(projectId) {
      const [q, m, v, r] = await Promise.all([
        sb.from('quotes').select(QUOTE_COLUMNS).eq('project_id', projectId).order('version', { ascending: false }),
        sb.rpc('project_money', { p_project: projectId }),
        sb.from('previews').select('id, version, note, mime, storage_path, created_at').eq('project_id', projectId).order('version', { ascending: false }),
        sb.from('revision_rounds').select('id, number, kind, included, status, opened_by_preview, opened_at, fulfilled_by_preview, fulfilled_at').eq('project_id', projectId).order('number'),
      ]);
      const err = q.error ?? m.error ?? v.error ?? r.error;
      if (err) throw dbError(err, 'The quote, payment and preview details could not be loaded.');
      const previewRows = v.data as Row[];
      const decisions = previewRows.length ? await sb.from('preview_decisions').select('preview_id, kind, feedback, created_at, owner_response, responded_at').in('preview_id', previewRows.map((x) => str(x.id))) : { data: [], error: null };
      if (decisions.error) throw dbError(decisions.error, 'The preview details could not be loaded.');
      const byPreview = new Map((decisions.data as Row[]).map((x) => [str(x.preview_id), x]));
      const urls = await previewUrls(previewRows.map((x) => str(x.storage_path)));
      return {
        quotes: (q.data as Row[]).map(toQuote), money: toMoney(m.data as Row), payments: [],
        previews: previewRows.map((x, i) => ({ id: str(x.id), version: num(x.version), note: str(x.note), mime: str(x.mime), createdAt: str(x.created_at), url: urls[i], decision: toDecision(byPreview.get(str(x.id))) })),
        rounds: (r.data as Row[]).map(toRound),
      };
    },
    async decideQuote(quoteId, decision) {
      const { error } = await sb.rpc('customer_decide_quote', { p_quote: quoteId, p_decision: decision });
      if (error) throw dbError(error, 'Your decision could not be recorded. Please try again.');
    },
    async decidePreview(previewId, kind, feedback) {
      const { error } = await sb.rpc('customer_decide_preview', { p_preview: previewId, p_kind: kind, p_feedback: feedback });
      if (error) throw dbError(error, 'Your response could not be recorded. Please try again.');
    },

    async ownerCommerce(projectId) {
      const { data, error } = await sb.rpc('owner_project_commerce', { p_project: projectId });
      if (error || !data) throw dbError(error, 'The quote, payment and preview details could not be loaded.');
      const d = data as { quotes: Row[]; payments: Row[]; money: Row; previews: Row[]; rounds: Row[] };
      const urls = await previewUrls(d.previews.map((x) => str(x.storage_path)));
      return {
        quotes: d.quotes.map(toQuote), payments: d.payments.map(toPayment), money: toMoney(d.money), rounds: d.rounds.map(toRound),
        previews: d.previews.map((x, i) => ({ id: str(x.id), version: num(x.version), note: str(x.note), mime: str(x.mime), createdAt: str(x.created_at), url: urls[i], decision: toDecision(x.decision as Row | null) })),
      };
    },
    async ownerSaveQuoteDraft(projectId, quoteId, rowVersion, i) {
      const { data, error } = await sb.rpc('owner_save_quote_draft', { p_project: projectId, p_quote: quoteId, p_row_version: rowVersion, p_scope: i.scope, p_exclusions: i.exclusions, p_currency: i.currency, p_total_minor: i.totalMinor, p_valid_until: i.validUntil });
      if (error || !data) throw dbError(error, 'The quote could not be saved.');
      return toQuote(data as Row);
    },
    async ownerIssueQuote(quoteId, rowVersion) {
      const { data, error } = await sb.rpc('owner_issue_quote', { p_quote: quoteId, p_row_version: rowVersion });
      if (error || !data) throw dbError(error, 'The quote could not be issued.');
      return toQuote(data as Row);
    },
    async ownerWithdrawQuote(quoteId) {
      const { data, error } = await sb.rpc('owner_withdraw_quote', { p_quote: quoteId });
      if (error || !data) throw dbError(error, 'The quote could not be withdrawn.');
      return toQuote(data as Row);
    },
    async ownerRecordPayment(projectId, requestKey, i) {
      const { data, error } = await sb.rpc('owner_record_payment', { p_project: projectId, p_request_key: requestKey, p_amount_minor: i.amountMinor, p_currency: i.currency, p_received_on: i.receivedOn, p_method: i.method, p_reference: i.reference });
      if (error || !data) throw dbError(error, 'The payment could not be recorded.');
      return toPayment(data as Row);
    },
    async ownerReversePayment(paymentId, reason) {
      const { error } = await sb.rpc('owner_reverse_payment', { p_payment: paymentId, p_reason: reason });
      if (error) throw dbError(error, 'The payment could not be reversed.');
    },
    async ownerAddPreview(projectId, file, note) {
      const ext = EXT[file.type];
      if (!ext) throw new AccountError('invalid', 'Choose a JPEG, PNG or WebP image.');
      if (file.size > 5 * 1024 * 1024) throw new AccountError('invalid', 'Choose an image smaller than 5 MB.');
      const id = crypto.randomUUID();
      const path = `${projectId}/${id}.${ext}`;
      const up = await sb.storage.from(PREVIEW_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
      if (up.error) throw new AccountError('storage', 'The image could not be uploaded. Please try again.');
      const { data, error } = await sb.rpc('owner_add_preview', { p_project: projectId, p_preview: id, p_storage_path: path, p_mime: file.type, p_note: note });
      if (error || !data) throw dbError(error, 'The preview could not be shared.');
      const r = data as Row;
      const [url] = await previewUrls([path]);
      return { id: str(r.id), version: num(r.version), note: str(r.note), mime: str(r.mime), createdAt: str(r.created_at), url, decision: null };
    },
    async ownerRespondPreview(previewId, response) {
      const { error } = await sb.rpc('owner_respond_preview', { p_preview: previewId, p_response: response });
      if (error) throw dbError(error, 'The response could not be saved.');
    },
    async ownerUpdateRound(roundId, kind, proceed) {
      const { error } = await sb.rpc('owner_update_round', { p_round: roundId, p_kind: kind, p_proceed: proceed });
      if (error) throw dbError(error, 'The revision round could not be updated.');
    },

    async ownerSetArchived(id, version, archived) {
      const { data, error } = await sb.rpc('owner_set_archived', { p_id: id, p_version: version, p_archived: archived });
      if (error || !data) throw dbError(error, archived ? 'The project could not be archived.' : 'The project could not be restored.');
      return toOwnerProject(data as OwnerProjectJson);
    },
  };

  async function callPhoto(method: 'POST' | 'DELETE', kind: PhotoKind, signal?: AbortSignal, body?: Blob): Promise<Record<string, unknown>> {
    const auth = await token();
    let res: Response;
    try {
      res = await fetch(`${cfg.url}/functions/v1/profile-photo?kind=${kind}`, {
        method, signal, body,
        headers: { Authorization: `Bearer ${auth}`, apikey: cfg.key, ...(body ? { 'Content-Type': 'image/jpeg' } : {}) },
      });
    } catch (e) {
      if ((e as Error).name === 'AbortError') throw new AccountError('cancelled', 'Upload cancelled.');
      throw new AccountError('offline', OFFLINE);
    }
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      const message = typeof json.message === 'string' ? json.message : 'The picture could not be saved. Please try again.';
      throw new AccountError(res.status === 401 ? 'session' : typeof json.error === 'string' ? json.error : 'storage', message);
    }
    return json;
  }
}
