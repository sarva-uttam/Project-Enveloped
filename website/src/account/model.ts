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
  /** The cropped picture shown in the studio. */
  avatarUrl?: string;
  coverUrl?: string;
  /** The untouched original and its crop, so the picture can be repositioned again without losing quality. */
  avatarSource?: PhotoSource;
  coverSource?: PhotoSource;
}

/** An original photo plus how it is framed: zoom (1 = just covers the frame) and the image centre's offset from the
 *  frame centre, as a fraction of the frame (so it survives different preview sizes). */
export interface PhotoSource { url: string; width: number; height: number; zoom: number; x: number; y: number }

export type PhotoKind = 'avatar' | 'cover';
/** Output shapes: a square (shown as a circle) and a wide 3 : 1 band. */
export const PHOTO_OUTPUT: Record<PhotoKind, { w: number; h: number }> = { avatar: { w: 512, h: 512 }, cover: { w: 1500, h: 500 } };
export const ZOOM_MIN = 1, ZOOM_MAX = 4;

/** Keeps the framing valid: zoom within limits, and the image always covering the whole frame (no empty edges). */
export function clampFrame(img: { width: number; height: number }, frame: { w: number; h: number }, f: { zoom: number; x: number; y: number }): { zoom: number; x: number; y: number } {
  const zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, f.zoom));
  const scale = Math.max(frame.w / img.width, frame.h / img.height) * zoom;
  const maxX = Math.max(0, (img.width * scale - frame.w) / 2) / frame.w;
  const maxY = Math.max(0, (img.height * scale - frame.h) / 2) / frame.h;
  return { zoom, x: Math.min(maxX, Math.max(-maxX, f.x)), y: Math.min(maxY, Math.max(-maxY, f.y)) };
}

/** The part of the original image (in image pixels) that the frame shows. */
export function cropRect(img: { width: number; height: number }, frame: { w: number; h: number }, f: { zoom: number; x: number; y: number }): { sx: number; sy: number; sw: number; sh: number } {
  const c = clampFrame(img, frame, f);
  const scale = Math.max(frame.w / img.width, frame.h / img.height) * c.zoom;
  const sw = frame.w / scale, sh = frame.h / scale;
  return { sx: (img.width - sw) / 2 - (c.x * frame.w) / scale, sy: (img.height - sh) / 2 - (c.y * frame.h) / scale, sw, sh };
}

/** Plain-language messages for camera failures (getUserMedia error names). */
export function cameraError(name: string): string {
  switch (name) {
    case 'NotAllowedError': case 'SecurityError': return 'Camera access was not allowed. You can choose a photo from your gallery or files instead.';
    case 'NotFoundError': case 'OverconstrainedError': case 'DevicesNotFoundError': return 'No camera was found on this device. You can choose a photo from your gallery or files instead.';
    case 'NotReadableError': case 'TrackStartError': case 'AbortError': return 'The camera could not be started. It may be in use by another app. You can choose a photo instead.';
    default: return 'The camera is not available here. You can choose a photo from your gallery or files instead.';
  }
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

export interface ProjectSummary {
  /** One concise current status for the overview card, e.g. "Ready for review". */
  status: string;
  /** One clear next action for the card (it opens the project), e.g. "Review preview". */
  action: string;
  /** True only when the customer genuinely has something to do; only these cards are emphasised. */
  needsYou: boolean;
}

const STATUS: Record<StageId, { you: string; us: string }> = {
  brief: { you: 'Details needed', us: 'Brief received' },
  quote: { you: 'Quote ready', us: 'Preparing quote' },
  creation: { you: 'Waiting for you', us: 'In creation' },
  preview: { you: 'Ready for review', us: 'Making changes' },
  ready: { you: 'Ready to share', us: 'Ready to share' },
};

/** Overview card wording: one status and one action. The full timeline stays on the project page. */
export function projectSummary(p: StudioProject): ProjectSummary {
  if (p.completed) return { status: 'Completed', action: 'View details', needsYou: false };
  const next = nextAction(p);
  if (p.stage === 'ready') {
    return p.hosting?.link ? { status: 'Ready to share', action: next.action ?? 'Share invitation', needsYou: false } : { status: 'Preparing guest link', action: 'View details', needsYou: false };
  }
  const yours = p.waitingOn === 'you';
  return { status: yours ? STATUS[p.stage].you : STATUS[p.stage].us, action: next.action ?? 'View details', needsYou: yours };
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
/**
 * Largest processed picture the server accepts (PHOTO_MAX_BYTES in supabase/functions/_shared/photo.ts; a test keeps
 * them equal). The 5 MB limit above is for the photo the customer chooses; the editor then crops it to 512 × 512 or
 * 1500 × 500 and re-encodes it, which is normally a few hundred kilobytes.
 */
export const PHOTO_UPLOAD_MAX_BYTES = 2 * 1024 * 1024;
/** JPEG qualities tried in turn until the processed picture fits PHOTO_UPLOAD_MAX_BYTES: bounded (five attempts) and
 *  never below 0.7, so a picture is either kept at good quality or the customer is asked for another photo. */
export const JPEG_QUALITIES = [0.9, 0.85, 0.8, 0.75, 0.7] as const;
/** Shown when even the lowest quality cannot fit the upload limit. */
export const PHOTO_TOO_LARGE = 'This photo can’t be saved at the required size. Please choose another photo.';

/**
 * Encodes at the highest quality that fits the upload limit. Returns null when even the lowest quality is too large
 * (an exceptionally detailed photo) or encoding failed, so the editor can say so instead of uploading a refusal.
 */
export async function fitJpeg(encode: (quality: number) => Promise<Blob | null>, max = PHOTO_UPLOAD_MAX_BYTES): Promise<Blob | null> {
  for (const q of JPEG_QUALITIES) {
    const blob = await encode(q);
    if (!blob) return null;
    if (blob.size <= max) return blob;
  }
  return null;
}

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

/** A timestamp as a day in the visitor's own time zone, e.g. "1 Dec 2026". */
export const formatDay = (ts: string): string => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(ts));
/** A timestamp with the time, for the owner's history, e.g. "1 Dec 2026, 14:05". */
export const formatWhen = (ts: string): string => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(ts));

/** Limits shared with supabase/migrations/20261201120000_projects.sql. */
export const PROJECT_LIMITS = { title: 80, update: 280, note: 4000 } as const;

export interface ProjectFields { title: string; update: string; note: string; targetDate: string }
/** Field problems for the owner's project form, or an empty object when it can be saved. */
export function projectErrors(f: ProjectFields): Partial<Record<keyof ProjectFields, string>> {
  const out: Partial<Record<keyof ProjectFields, string>> = {};
  const title = f.title.trim();
  if (!title) out.title = 'Enter a project title.';
  else if (title.length > PROJECT_LIMITS.title) out.title = `Use ${PROJECT_LIMITS.title} characters or fewer.`;
  if (f.update.trim().length > PROJECT_LIMITS.update) out.update = `Use ${PROJECT_LIMITS.update} characters or fewer.`;
  if (f.note.length > PROJECT_LIMITS.note) out.note = `Use ${PROJECT_LIMITS.note} characters or fewer.`;
  if (f.targetDate && !/^\d{4}-\d{2}-\d{2}$/.test(f.targetDate)) out.targetDate = 'Choose a date, or leave it empty.';
  return out;
}
