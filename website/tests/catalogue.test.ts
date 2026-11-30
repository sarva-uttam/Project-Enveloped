import { describe, expect, it } from 'vitest';
import { OCCASIONS, OCCASION_GROUPS, TEMPLATES, AVAILABILITY_HINT, AVAILABILITY_LABEL, filterTemplates, countByOccasion, designLabel, srcset, defaultSrc } from '../src/content/catalogue';
import { OCCASION_COVERS } from '../src/content/concept-covers';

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

  it('labels every non-available design as a concept whose invitation is not built', () => {
    TEMPLATES.filter((t) => t.availability !== 'available').forEach((t) => {
      expect(t.availability, t.slug).toBe('concept');
      expect(t.card.caption).toMatch(/design concept/i);
      expect(t.previewNote).toMatch(/design concept/i);
      expect(t.previewNote).toMatch(/not built yet/);
      expect(t.gallery).toHaveLength(0);
    });
    expect(AVAILABILITY_LABEL.concept).toBe('Design concept');
    expect(AVAILABILITY_LABEL.available).toBe('Ready to personalise');
    expect(AVAILABILITY_HINT.concept).toMatch(/cannot be ordered/);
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

  it('returns an empty list (honest empty state) when filters exclude everything', () => {
    expect(filterTemplates(TEMPLATES, { occasion: 'thank-you', kind: 'invitation' })).toEqual([]);
  });
});

describe('approved concept covers (28 November 2026)', () => {
  // Every image under public/images, listed by Vite at test time (keys like ../public/images/covers/x-320.webp).
  const shipped = new Set(Object.keys(import.meta.glob('../public/images/**/*.webp')).map((k) => k.replace('../public', '')));

  it('connects all 53 approved covers: one design per occasion, Christmas Magic the only ready template', () => {
    expect(TEMPLATES).toHaveLength(OCCASIONS.length);
    expect(TEMPLATES.filter((t) => t.availability === 'concept')).toHaveLength(53);
    OCCASIONS.forEach((o) => expect(countByOccasion(TEMPLATES, o.slug), o.slug).toBe(1));
    expect(OCCASION_COVERS).toHaveLength(48);
    expect(new Set(OCCASION_COVERS.map((c) => c.slug)).size).toBe(48);
  });

  it('uses the approved cover file for each concept, including the corrected and selected covers', () => {
    TEMPLATES.filter((t) => t.availability === 'concept').forEach((t) => expect(t.card.src).toBe(`/images/covers/${t.slug}`));
    ['raksha-bandhan', 'mauritius-independence', 'proposal', 'pregnancy-announcement'].forEach((slug) =>
      expect(TEMPLATES.find((t) => t.occasion === slug)?.card.src).toBe(`/images/covers/${slug}`));
    expect(OCCASION_COVERS.find((c) => c.slug === 'pregnancy-announcement')?.alt).toMatch(/booties/);
  });

  it('ships every card image size it references', () => {
    TEMPLATES.flatMap((t) => [t.card, ...t.gallery]).forEach((img) => {
      const files = srcset(img) ? img.widths.map((w) => `${img.src}-${w}.webp`) : [defaultSrc(img)];
      files.forEach((f) => expect(shipped.has(f), f).toBe(true));
    });
  });

  it('keeps portrait artwork at 2:3', () => {
    TEMPLATES.forEach((t) => expect(t.card.ratio, t.slug).toBeCloseTo(2 / 3, 5));
  });

  it('orders occasions annual first, then personal and family, then general messages', () => {
    const order = OCCASION_GROUPS.map((g) => g.id);
    expect(order).toEqual(['annual', 'personal', 'message']);
    const ranks = OCCASIONS.map((o) => order.indexOf(o.group));
    expect([...ranks].sort((a, b) => a - b)).toEqual(ranks);
    expect(OCCASIONS.filter((o) => o.group === 'message').map((o) => o.slug)).toEqual(['thank-you', 'congratulations', 'encouragement', 'thinking-of-you', 'get-well']);
  });

  it('gives all 53 concepts a distinct title, selling point and proposed journey', () => {
    const concepts = TEMPLATES.filter((t) => t.availability === 'concept');
    expect(concepts).toHaveLength(53);
    expect(new Set(concepts.map((t) => t.name)).size).toBe(53);
    expect(new Set(concepts.map((t) => t.sellingPoint)).size).toBe(53);
    expect(new Set(concepts.map((t) => t.experience.join(' '))).size).toBe(53);
    concepts.forEach((t) => {
      expect(t.sellingPoint?.length, t.slug).toBeGreaterThan(25);
      expect(t.experience, t.slug).toHaveLength(3);
      expect(t.experience.join(' ')).not.toMatch(/have not been designed yet|cover artwork for a planned/i);
      expect(t.previewNote).toMatch(/not built yet/);
    });
    expect(designLabel(TEMPLATES.find((t) => t.slug === 'christmas-magic')!)).toBe('Christmas Magic');
  });
});

