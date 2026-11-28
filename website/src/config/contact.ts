// Contact destinations come from build-time configuration (.env.local -> import.meta.env). Nothing here is invented:
// a missing or invalid value produces `null`, and the interface shows an honest "not set up yet" state.

export interface ContactSettings {
  /** WhatsApp Business number, digits only with country code. */
  whatsappNumber: string | null;
  /** Google Forms survey address. */
  surveyUrl: string | null;
  shortSurveyUrl?: string | null;
  /** Google Forms pre-fill field id (entry.123...) used to carry the selected template name. */
  surveyTemplateField: string | null;
  /** Separate custom-request form, if configured. */
  customRequestUrl: string | null;
  contactEmail: string | null;
  /** Public site origin for absolute share links. */
  siteUrl: string | null;
}

export type RawContactEnv = Partial<Record<string, string | undefined>>;

const FORM_HOSTS = new Set(['docs.google.com', 'forms.gle']);

/** International number without "+", spaces or a leading 00: 8–15 digits, not starting with 0. */
export function cleanWhatsappNumber(raw: string | undefined): string | null {
  if (!raw) return null;
  const digits = raw.trim().replace(/[\s\-().]/g, '').replace(/^\+/, '');
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : null;
}

/** Accept only https Google Forms addresses, so a typo cannot send visitors somewhere unexpected. */
export function cleanFormUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== 'https:' || !FORM_HOSTS.has(url.hostname)) return null;
    if (url.hostname === 'docs.google.com' && (!url.pathname.startsWith('/forms/') || !url.pathname.endsWith('/viewform'))) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function cleanEntryField(raw: string | undefined): string | null {
  const v = raw?.trim();
  return v && /^entry\.\d+$/.test(v) ? v : null;
}

export function cleanEmail(raw: string | undefined): string | null {
  const v = raw?.trim();
  return v && /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(v) ? v : null;
}

export function cleanSiteUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw.trim());
    return url.protocol === 'https:' ? url.origin : null;
  } catch {
    return null;
  }
}

export function readContactSettings(env: RawContactEnv): ContactSettings {
  return {
    whatsappNumber: cleanWhatsappNumber(env.VITE_WHATSAPP_NUMBER),
    surveyUrl: cleanFormUrl(env.VITE_SURVEY_URL),
    shortSurveyUrl: cleanFormUrl(env.VITE_SHORT_SURVEY_URL),
    surveyTemplateField: cleanEntryField(env.VITE_SURVEY_TEMPLATE_FIELD),
    customRequestUrl: cleanFormUrl(env.VITE_CUSTOM_REQUEST_URL),
    contactEmail: cleanEmail(env.VITE_CONTACT_EMAIL),
    siteUrl: cleanSiteUrl(env.VITE_SITE_URL),
  };
}

/** Names of required settings that are missing (shown on development notices and in the delivery report). */
export function missingSettings(s: ContactSettings): string[] {
  const out: string[] = [];
  if (!s.whatsappNumber) out.push('VITE_WHATSAPP_NUMBER');
  if (!s.surveyUrl) out.push('VITE_SURVEY_URL');
  if (!s.shortSurveyUrl) out.push('VITE_SHORT_SURVEY_URL');
  return out;
}

/** Settings for this build. */
export const CONTACT: ContactSettings = readContactSettings(import.meta.env as RawContactEnv);

