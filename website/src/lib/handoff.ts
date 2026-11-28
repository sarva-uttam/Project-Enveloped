// External handoff links. These only build addresses: opening WhatsApp or a form never means a message was sent or a
// survey was received, and the interface must say so.
import type { ContactSettings } from '../config/contact';

export interface EnquirySubject {
  /** Template display name, or null for a general / custom enquiry. */
  templateName: string | null;
  occasionName?: string | null;
  /** A design concept (not a finished template): messages say "design", never "template". */
  concept?: boolean;
  custom?: boolean;
  surveyKind?: 'quick' | 'detailed';
}

export const CUSTOM_REQUEST_LABEL = 'Custom request';

export function whatsappMessage(subject: EnquirySubject): string {
  if (subject.custom) {
    return 'Hello Enveloped, I would like to ask about a custom interactive invitation or wish that is not in your collection. Could we discuss my idea?';
  }
  if (subject.templateName) {
    const occasion = subject.occasionName ? ` (${subject.occasionName})` : '';
    return `Hello Enveloped, I am interested in the "${subject.templateName}" ${subject.concept ? 'design' : 'template'}${occasion}. Could we discuss my event?`;
  }
  return 'Hello Enveloped, I would like to know more about your interactive invitations and wishes.';
}

/** https://wa.me/<digits>?text=<encoded>, or null when no business number is configured. */
export function whatsappUrl(settings: ContactSettings, subject: EnquirySubject): string | null {
  if (!settings.whatsappNumber) return null;
  return `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(whatsappMessage(subject))}`;
}

/**
 * Survey address. Custom requests use the separate custom form when configured; otherwise the main survey.
 * The template name (or "Custom request") is pre-filled only when a field id is configured and the address is a
 * docs.google.com viewform link (short forms.gle links cannot carry pre-fill parameters reliably).
 */
export function surveyUrl(settings: ContactSettings, subject: EnquirySubject): string | null {
  if (subject.surveyKind === 'quick') return settings.shortSurveyUrl ?? null;
  const useCustomForm = subject.custom && settings.customRequestUrl;
  const base = useCustomForm ? settings.customRequestUrl : settings.surveyUrl;
  if (!base) return null;
  const value = subject.custom ? CUSTOM_REQUEST_LABEL : subject.templateName;
  if (useCustomForm || !value || !settings.surveyTemplateField) return base;
  const url = new URL(base);
  if (url.hostname !== 'docs.google.com' || !url.pathname.endsWith('/viewform')) return base;
  url.searchParams.set('usp', 'pp_url');
  url.searchParams.set(settings.surveyTemplateField, value);
  return url.toString();
}

/** Whether the selected template name actually travels into the survey (so the interface can say so honestly). */
export function surveyCarriesTemplate(settings: ContactSettings, subject: EnquirySubject): boolean {
  const url = surveyUrl(settings, subject);
  return !!url && !!settings.surveyTemplateField && url.includes(encodeURIComponent(settings.surveyTemplateField));
}

