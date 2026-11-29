// Owner decision, 29 November 2026: public copy describes "a small upfront payment" and "the remaining balance"; the
// internal 40%/60% split (docs/product/SERVICE-TERMS-PACKAGE-5.md) and any superseded split never appear publicly.
// Scans the customer-facing text sources (content, views, UI and public policy markdown), not stylesheets.
import { describe, expect, it } from 'vitest';

const SOURCES = import.meta.glob(['../src/content/**/*.{ts,md}', '../src/views/**/*.ts', '../src/ui/**/*.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const PERCENT = /\b(30|40|60|70)\s?%/;

// Code comments may record the internal rule; customer-visible strings may not.
const withoutComments = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('public commercial wording', () => {
  it('shows no payment percentage on any public page source', () => {
    expect(Object.keys(SOURCES).length).toBeGreaterThan(20);
    const hits = Object.entries(SOURCES).filter(([, src]) => PERCENT.test(withoutComments(src))).map(([f]) => f);
    expect(hits).toEqual([]);
  });
  it('describes the upfront payment, balance, one revision round and one week of hosting', () => {
    const site = SOURCES['../src/content/site.ts'];
    const terms = SOURCES['../src/content/policies/service-terms.md'];
    expect(site).toContain('small upfront payment');
    expect(site).toContain('remaining balance');
    expect(site).toMatch(/One round of changes is included/);
    expect(site).toMatch(/One week\. The start and end dates are written in your quote/);
    expect(terms).toContain('exact upfront amount and remaining balance');
    expect(terms).toContain('one revision round');
  });
});
