// Personal invitation studio: the shapes a signed-in customer's private studio will show, and the pure rules for
// stages and next actions. No sign-in, storage or project system exists yet (docs/project/ACCOUNT-BACKEND-
// REQUIREMENTS.md): production shows only the visitor's real device-saved designs and honest empty states. Sample
// data for owner review lives in ./demo-data.ts and is loaded by the development server only.

/** Customer-facing stages, in order. Names follow the owner's brief of 29 November 2026; the finer production
 *  checklist (docs/product/CLIENT-REVIEW-AND-DELIVERY.md) is pending approval and appears only inside "Creation". */
export const STAGES = [
  { id: 'brief', label: 'Brief', text: 'We confirm your event details, wording and choices.' },
  { id: 'quote', label: 'Quote', text: 'You receive a written quote with the exact upfront payment and remaining balance.' },
  { id: 'creation', label: 'Creation', text: 'We personalise your invitation after the upfront payment is confirmed.' },
  { id: 'preview', label: 'Preview review', text: 'You check the private preview, then approve it or send one collected list of changes.' },
  { id: 'ready', label: 'Ready to share', text: 'After the remaining balance, we email your guest link. It stays available for one week.' },
] as const;

export type StageId = (typeof STAGES)[number]['id'];

export interface StudioProfile {
  displayName: string;
  /** Optional. Private: profiles are never public. */
  username?: string;
  avatarUrl?: string;
  coverUrl?: string;
}

export interface Revision {
  /** One collected list of changes is included per order. */
  includedUsed: boolean;
  /** Extra rounds, each quoted separately before work starts. */
  extraRounds: number;
}

export interface Hosting {
  /** ISO dates agreed in the quote. */
  start: string;
  end: string;
  /** Only present once the guest link genuinely exists. */
  link?: string;
}

export interface StudioProject {
  id: string;
  name: string;
  occasion: string;
  /** Catalogue slug used for the thumbnail. */
  templateSlug: string;
  stage: StageId;
  completed?: boolean;
  /** Who the next step depends on. Set by the owner. */
  waitingOn: 'you' | 'us';
  revision: Revision;
  hosting?: Hosting;
  /** Production checklist inside Creation: completed / total (step names pending approval). */
  checklist?: { done: number; total: number };
  updated: string;
}

export interface StudioSettings {
  email: string;
  platform: string;
  language: string;
  notifications: { progress: boolean; preview: boolean; hosting: boolean };
}

/** Discussion platforms and languages offered by the approved enquiry survey (docs/briefs/enquiry-survey/). */
export const PLATFORMS = ['WhatsApp', 'Instagram', 'Telegram', 'VKontakte (VK)', 'X', 'TikTok', 'Email only'] as const;
export const LANGUAGES = ['English', 'French', 'Mauritian Creole'] as const;

export const stageIndex = (id: StageId): number => STAGES.findIndex((s) => s.id === id);
export const stageLabel = (id: StageId): string => STAGES[stageIndex(id)].label;

export interface NextAction {
  /** Short sentence for the card. */
  text: string;
  /** Button label, when the customer has something to do. */
  action?: string;
}

/** The clear next step for a project, from its stage and who it is waiting on. */
export function nextAction(p: StudioProject): NextAction {
  if (p.completed) return { text: 'Completed. Hosting has ended.' };
  const yours = p.waitingOn === 'you';
  switch (p.stage) {
    case 'brief':
      return yours ? { text: 'We need a few details to prepare your quote.', action: 'Add details' } : { text: 'We are reading your brief and will reply on your chosen platform.' };
    case 'quote':
      return yours ? { text: 'Your quote is ready. Check it, then accept it by email.', action: 'View quote' } : { text: 'We are preparing your written quote.' };
    case 'creation':
      return yours ? { text: 'We are waiting for your upfront payment or details before we begin.', action: 'See what is needed' } : { text: 'We are creating your invitation.' };
    case 'preview':
      return yours ? { text: 'Your preview is ready to review.', action: 'Review preview' } : { text: 'We are making your requested changes.' };
    case 'ready':
      return p.hosting?.link ? { text: 'Your guest link is ready to share.', action: 'Share invitation' } : { text: 'We are preparing your guest link after the remaining balance.' };
  }
}

export function revisionSummary(r: Revision): string {
  const included = r.includedUsed ? 'Included revision round used' : 'Included revision round available';
  if (!r.extraRounds) return included;
  return `${included} · ${r.extraRounds} extra round${r.extraRounds > 1 ? 's' : ''} quoted separately`;
}

/** Usernames are optional and private: 3–20 lowercase letters, numbers, dots or underscores. */
export function usernameError(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  if (v.length < 3 || v.length > 20) return 'Use 3 to 20 characters.';
  if (!/^[a-z0-9._]+$/.test(v)) return 'Use lowercase letters, numbers, dots or underscores only.';
  return null;
}

export function displayNameError(value: string): string | null {
  const v = value.trim();
  if (!v) return 'Enter the name you would like us to use.';
  if (v.length > 40) return 'Use 40 characters or fewer.';
  return null;
}

/** Images accepted for the profile picture and cover (checked on the device before any future upload). */
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export function imageError(file: { type: string; size: number }): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return 'Choose a JPEG, PNG or WebP image.';
  if (file.size > IMAGE_MAX_BYTES) return 'Choose an image smaller than 5 MB.';
  return null;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0][0]).toUpperCase();
}

const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const formatDate = (iso: string): string => DATE.format(new Date(iso + 'T00:00:00Z'));
