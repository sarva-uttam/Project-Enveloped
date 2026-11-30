// DEVELOPMENT ONLY: an in-memory stand-in for the account service, used to check the account screens (states,
// layouts, keyboard) without Docker. It is loaded only on the development server with VITE_ACCOUNT_BACKEND=memory
// (account/backend.ts) and is removed from production builds. It proves nothing about security: the real access
// rules are in supabase/migrations/ and are tested by tests/db-policies.test.ts and e2e/account-stack.mjs.
// Data lives in this browser's localStorage under "enveloped.dev.memoryAccounts"; codes are exposed to tests on
// window.__accountTest instead of being emailed.
import { AccountError, type AccountBackend, type AccountProfile, type AccountUser, type OwnerStatus, type PublicSettings, type SessionChange } from './backend';
import type { PhotoKind } from './model';

interface Stored {
  users: Record<string, { id: string; profile: Omit<AccountProfile, 'avatarUrl' | 'coverUrl'>; photos: Partial<Record<PhotoKind, string>>; saved: string[]; owner?: boolean; twoStep?: boolean }>;
  settings: PublicSettings;
}
interface TestHooks { codes: Record<string, string>; expire(): void; failNext(n: number): void; makeOwner(email: string): void; delayMs: number }

const DATA = 'enveloped.dev.memoryAccounts';
const AUTH = 'enveloped.auth';
const blank = (): Omit<AccountProfile, 'avatarUrl' | 'coverUrl'> => ({ displayName: '', username: null, contactEmail: null, platform: 'WhatsApp', language: 'English', notify: { progress: true, preview: true, hosting: true } });

const noProjects = (): never => { throw new AccountError('unavailable', 'Projects need the local account service.'); };

export function createMemoryBackend(): AccountBackend {
  const read = (): Stored => {
    try { const v = JSON.parse(localStorage.getItem(DATA) ?? 'null') as Stored | null; if (v) return v; } catch { /* fresh */ }
    return { users: {}, settings: { publicEmail: null, whatsappNumber: '23058037538', quickSurveyUrl: 'https://forms.gle/yhWxfbwxGxMbo9Lv8', detailedSurveyUrl: 'https://forms.gle/8JgB2FGb8UYp9Fqn7' } };
  };
  const write = (s: Stored) => localStorage.setItem(DATA, JSON.stringify(s));
  const listeners = new Set<(c: SessionChange, u: AccountUser | null) => void>();
  const emit = (c: SessionChange, u: AccountUser | null) => listeners.forEach((fn) => setTimeout(() => fn(c, u), 0));
  // Simulated failures survive a reload (sessionStorage) so the error state on page load can be checked.
  let failures = Number(sessionStorage.getItem('enveloped.dev.memoryFail') ?? '0');
  let verified = false;
  const hooks: TestHooks = {
    codes: {},
    expire() { const s = session(); if (s) { localStorage.setItem(AUTH, JSON.stringify({ ...s, revoked: true })); emit('expired', null); } },
    failNext(n) { failures = n; sessionStorage.setItem('enveloped.dev.memoryFail', String(n)); },
    makeOwner(email) { const d = read(); if (d.users[email]) { d.users[email].owner = true; write(d); } },
    delayMs: 150,
  };
  (window as unknown as { __accountTest: TestHooks }).__accountTest = hooks;

  const session = (): { email: string; revoked?: boolean } | null => {
    try { return JSON.parse(localStorage.getItem(AUTH) ?? 'null'); } catch { return null; }
  };
  const step = async (signal?: AbortSignal) => {
    await new Promise<void>((res, rej) => {
      const t = setTimeout(res, hooks.delayMs);
      signal?.addEventListener('abort', () => { clearTimeout(t); rej(new AccountError('cancelled', 'Upload cancelled.')); });
    });
    if (failures > 0) { failures--; sessionStorage.setItem('enveloped.dev.memoryFail', String(failures)); throw new AccountError('offline', 'We could not reach the account service. Check your connection and try again.'); }
  };
  const me = () => {
    const s = session();
    if (!s || s.revoked) throw new AccountError('session', 'Your session has ended. Please sign in again.');
    const d = read();
    const u = d.users[s.email];
    if (!u) throw new AccountError('session', 'Your session has ended. Please sign in again.');
    return { d, u, email: s.email };
  };
  const view = (u: Stored['users'][string]): AccountProfile => ({ ...u.profile, avatarUrl: u.photos.avatar ?? null, coverUrl: u.photos.cover ?? null });

  return {
    async restore() {
      const s = session();
      if (!s) return null;
      await step();
      if (s.revoked) { localStorage.removeItem(AUTH); throw new AccountError('session', 'Your session has ended. Please sign in again.'); }
      const u = read().users[s.email];
      return u ? { id: u.id, email: s.email } : null;
    },
    onChange(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; },
    async requestCode(email) {
      await step();
      hooks.codes[email.trim().toLowerCase()] = String(Math.floor(100000 + Math.random() * 900000));
    },
    async verifyCode(email, code) {
      await step();
      const e = email.trim().toLowerCase();
      if (!hooks.codes[e] || hooks.codes[e] !== code.trim()) throw new AccountError('bad-code', 'That code is incorrect or has expired. Check it, or ask for a new code.');
      delete hooks.codes[e];
      const d = read();
      d.users[e] ??= { id: crypto.randomUUID(), profile: blank(), photos: {}, saved: [] };
      write(d);
      localStorage.setItem(AUTH, JSON.stringify({ email: e }));
      verified = false;
      const user = { id: d.users[e].id, email: e };
      emit('signed-in', user);
      return user;
    },
    async signOut() { localStorage.removeItem(AUTH); verified = false; emit('signed-out', null); },
    async loadProfile() { await step(); return view(me().u); },
    async saveProfile(patch) {
      await step();
      const { d, u } = me();
      if (patch.username && Object.values(d.users).some((x) => x !== u && x.profile.username?.toLowerCase() === patch.username!.toLowerCase())) {
        throw new AccountError('username-taken', 'This username is already taken. Try another.');
      }
      u.profile = { ...u.profile, ...patch, notify: patch.notify ?? u.profile.notify };
      write(d);
      return view(u);
    },
    async listSaved() { await step(); return [...me().u.saved]; },
    async addSaved(slugs) { if (!slugs.length) return; await step(); const { d, u } = me(); u.saved = [...u.saved, ...slugs.filter((s) => !u.saved.includes(s))]; write(d); },
    async removeSaved(slugs) { if (!slugs.length) return; await step(); const { d, u } = me(); u.saved = u.saved.filter((s) => !slugs.includes(s)); write(d); },
    async uploadPhoto(kind, jpeg, signal) {
      await step(signal);
      const { d, u } = me();
      const url = await new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.readAsDataURL(jpeg); });
      u.photos[kind] = url;
      write(d);
      return url;
    },
    async removePhoto(kind, signal) { await step(signal); const { d, u } = me(); delete u.photos[kind]; write(d); },
    async ownerStatus(): Promise<OwnerStatus> {
      await step();
      const { u } = me();
      if (!u.owner) return { owner: false, twoStep: 'none' };
      return { owner: true, twoStep: verified ? 'verified' : u.twoStep ? 'enrolled' : 'none' };
    },
    async enrolTwoStep() {
      await step();
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#fff"/><path d="M1 1h3v3H1zM6 1h3v3H6zM1 6h3v3H1zM6 6h1v1H6zM8 8h1v1H8z"/></svg>`;
      return { factorId: 'memory-factor', qr: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`, secret: 'MEMORYSTANDINONLY' };
    },
    async verifyTwoStep(code) {
      await step();
      if (code !== '123456') throw new AccountError('bad-code', 'That code did not match. Use the current code from your authenticator app.');
      const { d, u } = me(); u.twoStep = true; write(d); verified = true;
    },
    async loadPublicSettings() { await step(); return { ...read().settings }; },
    async savePublicSettings(s) {
      await step();
      const { d, u } = me();
      if (!u.owner || !verified) throw new AccountError('forbidden', 'This change was not allowed.');
      d.settings = { ...s }; write(d);
      return { ...s };
    },
    // Projects are not simulated: accounts here have none (the real empty state). Owner project tools need the real
    // local service (supabase start), where the database enforces who may do what.
    async listProjects() { await step(); me(); return []; },
    async loadProject() { await step(); me(); return null; },
    async ownerFindCustomer() { return noProjects(); },
    async ownerListProjects() { return noProjects(); },
    async ownerGetProject() { return noProjects(); },
    async ownerCreateProject() { return noProjects(); },
    async ownerUpdateProject() { return noProjects(); },
    async ownerSetArchived() { return noProjects(); },
    async loadCommerce() { return noProjects(); },
    async decideQuote() { return noProjects(); },
    async decidePreview() { return noProjects(); },
    async ownerCommerce() { return noProjects(); },
    async ownerSaveQuoteDraft() { return noProjects(); },
    async ownerIssueQuote() { return noProjects(); },
    async ownerWithdrawQuote() { return noProjects(); },
    async ownerRecordPayment() { return noProjects(); },
    async ownerReversePayment() { return noProjects(); },
    async ownerAddPreview() { return noProjects(); },
    async ownerRespondPreview() { return noProjects(); },
    async ownerUpdateRound() { return noProjects(); },
  };
}
