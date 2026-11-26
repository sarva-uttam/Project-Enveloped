import { describe, expect, it } from 'vitest';
import { OCCASIONS } from '../src/content/catalogue';
import { cleanFormUrl, readContactSettings } from '../src/config/contact';
import { surveyUrl } from '../src/lib/handoff';
import { upcomingOccasions } from '../src/views/upcoming';
describe('approved integration boundaries', () => {
 it('includes approved home/milestone categories without inventing templates', () => {
  expect(OCCASIONS.map(o => o.slug)).toEqual(expect.arrayContaining(['housewarming','graduation','proposal','mauritius-independence','mens-day','womens-day']));
  expect(new Set(OCCASIONS.map(o=>o.slug)).size).toBe(OCCASIONS.length);
 });
 it('does not accept an editor link as a respondent destination', () => {
  expect(cleanFormUrl('https://docs.google.com/forms/d/FORM/edit')).toBeNull();
 });
 it('keeps quick and detailed form destinations separate', () => {
  const s=readContactSettings({VITE_SURVEY_URL:'https://docs.google.com/forms/d/e/FULL/viewform',VITE_SHORT_SURVEY_URL:'https://forms.gle/SHORT'});
  expect(surveyUrl(s,{templateName:null,surveyKind:'quick'})).toBe('https://forms.gle/SHORT');
  expect(surveyUrl(s,{templateName:null})).toContain('FULL');
  expect(surveyUrl(readContactSettings({}),{templateName:null,surveyKind:'quick'})).toBeNull();
 });
 it('orders fixed upcoming dates across the year boundary', () => {
  expect(upcomingOccasions(new Date(2026,10,27)).map(o=>o.slug)).toEqual(['christmas','new-year','valentines-day']);
  expect(upcomingOccasions(new Date(2027,0,2)).map(o=>o.slug)).toEqual(['valentines-day']);
 });
});
