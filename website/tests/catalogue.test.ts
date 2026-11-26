import { describe, expect, it } from 'vitest';
import { OCCASIONS, TEMPLATES, AVAILABILITY_HINT, filterTemplates, countByOccasion } from '../src/content/catalogue';

describe('catalogue data', () => {
  it('has unique template slugs that are safe in URLs', () => {
    const slugs = TEMPLATES.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    slugs.forEach((s) => expect(s).toMatch(/^[a-z0-9-]+$/));
  });

  it('assigns every template to a known occasion', () => {
    const known = new Set(OCCASIONS.map((o) => o.slug));
    TEMPLATES.forEach((t) => expect(known.has(t.occasion), t.slug).toBe(true));
  });

  it('marks only Christmas Magic as available (the only template that exists)', () => {
    expect(TEMPLATES.filter((t) => t.availability === 'available').map((t) => t.slug)).toEqual(['christmas-magic']);
  });

  it('labels every non-available design as a concept in its image and note', () => {
    TEMPLATES.filter((t) => t.availability !== 'available').forEach((t) => {
      expect(t.card.caption).toMatch(/concept/i);
      expect(t.previewNote).toMatch(/concept illustration/i);
      expect(t.previewNote).toMatch(/in the making/);
      expect(AVAILABILITY_HINT[t.availability]).toMatch(/not orderable/);
      expect(t.gallery).toHaveLength(0);
    });
  });

  it('gives every preview image a description', () => {
    TEMPLATES.flatMap((t) => [t.card, ...t.gallery]).forEach((img) => expect(img.alt.length).toBeGreaterThan(20));
  });

  it('never describes a static preview as playable', () => {
    const text = JSON.stringify(TEMPLATES).toLowerCase();
    expect(text).not.toMatch(/\bplay now\b|\bplay (the )?(demo|preview)\b|click to play/);
  });

  it('does not publish prices, turnaround or revision promises', () => {
    const text = JSON.stringify(TEMPLATES);
    expect(text).not.toMatch(/MUR|Rs\.?\s?\d|\d+\s*(working )?days|revision round/i);
  });
});

describe('filterTemplates', () => {
  it('returns available designs first', () => {
    expect(filterTemplates(TEMPLATES, {})[0].slug).toBe('christmas-magic');
  });

  it('filters by occasion, availability and type', () => {
    expect(filterTemplates(TEMPLATES, { occasion: 'christmas' }).map((t) => t.slug)).toEqual(['christmas-magic']);
    expect(filterTemplates(TEMPLATES, { availability: 'concept' }).every((t) => t.availability === 'concept')).toBe(true);
    expect(filterTemplates(TEMPLATES, { kind: 'wish' }).every((t) => t.kinds.includes('wish'))).toBe(true);
  });

  it('returns an empty list (honest empty state) for an occasion without designs', () => {
    expect(countByOccasion(TEMPLATES, 'ganesh-chaturthi')).toBe(0);
    expect(filterTemplates(TEMPLATES, { occasion: 'ganesh-chaturthi' })).toEqual([]);
  });
});

