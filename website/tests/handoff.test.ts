import { describe, expect, it } from 'vitest';
import { prefillNote } from '../src/ui/enquiry';
import { readContactSettings, missingSettings, cleanWhatsappNumber, cleanFormUrl } from '../src/config/contact';
import { surveyUrl, whatsappUrl, surveyCarriesTemplate, whatsappMessage } from '../src/lib/handoff';

const FORM = 'https://docs.google.com/forms/d/e/TEST-FORM/viewform';
const subject = { templateName: 'Christmas Magic', occasionName: 'Christmas' };

describe('contact settings', () => {
  it('treats missing configuration as unavailable', () => {
    const s = readContactSettings({});
    expect(whatsappUrl(s, subject)).toBeNull();
    expect(surveyUrl(s, subject)).toBeNull();
    expect(missingSettings(s)).toEqual(['VITE_WHATSAPP_NUMBER', 'VITE_SURVEY_URL', 'VITE_SHORT_SURVEY_URL']);
  });

  it('normalises an international number and rejects malformed ones', () => {
    expect(cleanWhatsappNumber('+230 5123 4567')).toBe('23051234567');
    expect(cleanWhatsappNumber('0051234567')).toBeNull();
    expect(cleanWhatsappNumber('abc')).toBeNull();
    expect(cleanWhatsappNumber('123')).toBeNull();
  });

  it('accepts only https Google Forms addresses', () => {
    expect(cleanFormUrl(FORM)).toBe(FORM);
    expect(cleanFormUrl('https://forms.gle/abc123')).toBe('https://forms.gle/abc123');
    expect(cleanFormUrl('http://docs.google.com/forms/x')).toBeNull();
    expect(cleanFormUrl('https://example.com/forms/x')).toBeNull();
    expect(cleanFormUrl('https://docs.google.com/document/x')).toBeNull();
    expect(cleanFormUrl('javascript:alert(1)')).toBeNull();
  });
});

describe('approved WhatsApp Business number', () => {
  it('accepts the owner-approved number in its written form and builds the wa.me destination', () => {
    expect(cleanWhatsappNumber('+230 58037538')).toBe('23058037538');
    expect(cleanWhatsappNumber('+230 5803 7538')).toBe('23058037538');
    const url = whatsappUrl(readContactSettings({ VITE_WHATSAPP_NUMBER: '+230 58037538' }), { templateName: null })!;
    expect(url.startsWith('https://wa.me/23058037538?text=')).toBe(true);
  });
  it('carries the custom-request context in the prepared message', () => {
    const url = whatsappUrl(readContactSettings({ VITE_WHATSAPP_NUMBER: '23058037538' }), { templateName: null, custom: true })!;
    expect(decodeURIComponent(url.split('text=')[1])).toContain('custom interactive invitation');
  });
});

describe('WhatsApp handoff', () => {
  const s = readContactSettings({ VITE_WHATSAPP_NUMBER: '10000000000' });
  it('names the selected template and encodes the message', () => {
    const url = whatsappUrl(s, subject)!;
    expect(url.startsWith('https://wa.me/10000000000?text=')).toBe(true);
    expect(decodeURIComponent(url.split('text=')[1])).toBe(whatsappMessage(subject));
    expect(whatsappMessage(subject)).toContain('"Christmas Magic" template (Christmas)');
    expect(whatsappMessage({ templateName: 'New Year concept', concept: true })).toContain('"New Year concept" design.');
  });
  it('uses custom-request wording', () => {
    expect(whatsappMessage({ templateName: null, custom: true })).toMatch(/custom/);
  });
});

describe('survey handoff', () => {
  it('pre-fills the template when a field id is configured', () => {
    const s = readContactSettings({ VITE_SURVEY_URL: FORM, VITE_SURVEY_TEMPLATE_FIELD: 'entry.123' });
    const url = new URL(surveyUrl(s, subject)!);
    expect(url.searchParams.get('entry.123')).toBe('Christmas Magic');
    expect(url.searchParams.get('usp')).toBe('pp_url');
    expect(surveyCarriesTemplate(s, subject)).toBe(true);
  });

  it('opens the plain form (and says so) without a field id or with a short link', () => {
    const plain = readContactSettings({ VITE_SURVEY_URL: FORM });
    expect(surveyUrl(plain, subject)).toBe(FORM);
    expect(surveyCarriesTemplate(plain, subject)).toBe(false);
    const short = readContactSettings({ VITE_SURVEY_URL: 'https://forms.gle/abc', VITE_SURVEY_TEMPLATE_FIELD: 'entry.1' });
    expect(surveyUrl(short, subject)).toBe('https://forms.gle/abc');
    expect(surveyCarriesTemplate(short, subject)).toBe(false);
  });

  it('routes custom requests to the custom form when configured, else marks the main survey', () => {
    const both = readContactSettings({ VITE_SURVEY_URL: FORM, VITE_CUSTOM_REQUEST_URL: 'https://forms.gle/custom', VITE_SURVEY_TEMPLATE_FIELD: 'entry.9' });
    expect(surveyUrl(both, { templateName: null, custom: true })).toBe('https://forms.gle/custom');
    const one = readContactSettings({ VITE_SURVEY_URL: FORM, VITE_SURVEY_TEMPLATE_FIELD: 'entry.9' });
    expect(new URL(surveyUrl(one, { templateName: null, custom: true })!).searchParams.get('entry.9')).toBe('Custom request');
  });
});


describe('enquiry pre-fill note', () => {
  it('does not claim the quick enquiry carries the design name', () => {
    expect(prefillNote(true, true, '“Christmas Magic”', '“Christmas Magic”')).toBe('The detailed brief will already mention “Christmas Magic”. In the quick enquiry, please mention it yourself.');
  });
  it('says the form carries it when only the detailed brief is offered', () => {
    expect(prefillNote(true, false, '“Custom request”', 'that this is a custom request')).toBe('The form will already mention “Custom request”.');
  });
  it('asks the visitor to mention it when nothing is pre-filled', () => {
    expect(prefillNote(false, true, '“Holi”', '“Holi”')).toBe('Please mention “Holi” in the form.');
  });
});
