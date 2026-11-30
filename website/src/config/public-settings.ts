// Owner-managed public business settings (public email, WhatsApp, survey links). The build's values from
// website/.env stay the starting point; when accounts are configured, the website reads the owner's current values
// from the public_settings table once after start-up, with a plain request and the publishable key (no extra code is
// downloaded). Every value is validated by the same rules as .env before use; anything invalid or unreachable leaves
// the build value in place. Only values meant for visitors are in that table.
import { ACCOUNT_CONFIG } from '../account/backend';
import type { PublicSettings } from '../account/backend';
import { CONTACT, cleanEmail, cleanFormUrl, cleanWhatsappNumber, type ContactSettings } from './contact';

/** Applies owner values to the shared settings (validated; a stored null means the owner cleared it). */
export function applyPublicSettings(s: PublicSettings, target: ContactSettings = CONTACT): void {
  target.contactEmail = s.publicEmail === null ? null : cleanEmail(s.publicEmail) ?? target.contactEmail;
  target.whatsappNumber = s.whatsappNumber === null ? null : cleanWhatsappNumber(s.whatsappNumber) ?? target.whatsappNumber;
  target.shortSurveyUrl = s.quickSurveyUrl === null ? null : cleanFormUrl(s.quickSurveyUrl) ?? target.shortSurveyUrl;
  target.surveyUrl = s.detailedSurveyUrl === null ? null : cleanFormUrl(s.detailedSurveyUrl) ?? target.surveyUrl;
}

interface Row { public_email: string | null; whatsapp_number: string | null; quick_survey_url: string | null; detailed_survey_url: string | null }

/** Reads the owner's values once. Never throws: on any problem the build values stay. */
export async function refreshPublicSettings(fetcher: typeof fetch = fetch): Promise<boolean> {
  if (!ACCOUNT_CONFIG || ACCOUNT_CONFIG.url.endsWith(':0')) return false;
  try {
    const res = await fetcher(`${ACCOUNT_CONFIG.url}/rest/v1/public_settings?select=public_email,whatsapp_number,quick_survey_url,detailed_survey_url&limit=1`, {
      headers: { apikey: ACCOUNT_CONFIG.key, Accept: 'application/json' },
    });
    if (!res.ok) return false;
    const rows = (await res.json()) as Row[];
    const r = rows[0];
    if (!r) return false;
    applyPublicSettings({ publicEmail: r.public_email, whatsappNumber: r.whatsapp_number, quickSurveyUrl: r.quick_survey_url, detailedSurveyUrl: r.detailed_survey_url });
    return true;
  } catch {
    return false;
  }
}
