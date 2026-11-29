import { describe, expect, it } from 'vitest';
import { STAGES, displayNameError, imageError, initials, nextAction, revisionSummary, stageIndex, usernameError, type StudioProject } from '../src/account/model';
import { activeDemo, demoAvailable } from '../src/account/source';
import { mergeFavourites } from '../src/lib/account';

const base: StudioProject = { id: 'p', name: 'P', occasion: 'Christmas', templateSlug: 'christmas-magic', stage: 'brief', waitingOn: 'us', revision: { includedUsed: false, extraRounds: 0 }, updated: '2026-11-29' };

describe('studio stages', () => {
  it('follows the owner brief: brief, quote, creation, preview review, ready to share', () => {
    expect(STAGES.map((s) => s.label)).toEqual(['Brief', 'Quote', 'Creation', 'Preview review', 'Ready to share']);
    expect(stageIndex('preview')).toBe(3);
  });
  it('gives the customer an action only when the step is theirs', () => {
    expect(nextAction({ ...base, stage: 'quote', waitingOn: 'you' }).action).toBe('View quote');
    expect(nextAction({ ...base, stage: 'quote', waitingOn: 'us' }).action).toBeUndefined();
    expect(nextAction({ ...base, stage: 'preview', waitingOn: 'you' }).action).toBe('Review preview');
  });
  it('offers link sharing only when a guest link genuinely exists', () => {
    expect(nextAction({ ...base, stage: 'ready' }).action).toBeUndefined();
    expect(nextAction({ ...base, stage: 'ready', hosting: { start: '2026-12-01', end: '2026-12-07', link: 'https://example.com/i/x' } }).action).toBe('Share invitation');
    expect(nextAction({ ...base, stage: 'ready', completed: true }).text).toMatch(/Completed/);
  });
  it('states one included revision round and quotes further rounds separately', () => {
    expect(revisionSummary({ includedUsed: false, extraRounds: 0 })).toBe('Included revision round available');
    expect(revisionSummary({ includedUsed: true, extraRounds: 2 })).toBe('Included revision round used · 2 extra rounds quoted separately');
  });
  it('mentions no payment percentage in any stage text', () => {
    expect(STAGES.some((s) => /%/.test(s.text))).toBe(false);
  });
});

describe('profile validation', () => {
  it('keeps the username optional but well formed', () => {
    expect(usernameError('')).toBeNull();
    expect(usernameError('ab')).toMatch(/3 to 20/);
    expect(usernameError('Has Space')).toMatch(/lowercase/);
    expect(usernameError('sample.customer_1')).toBeNull();
  });
  it('requires a display name of reasonable length', () => {
    expect(displayNameError('  ')).toMatch(/Enter/);
    expect(displayNameError('x'.repeat(41))).toMatch(/40/);
    expect(displayNameError('Priya')).toBeNull();
  });
  it('accepts only small JPEG, PNG or WebP pictures', () => {
    expect(imageError({ type: 'image/gif', size: 10 })).toMatch(/JPEG/);
    expect(imageError({ type: 'image/png', size: 6 * 1024 * 1024 })).toMatch(/5 MB/);
    expect(imageError({ type: 'image/webp', size: 1000 })).toBeNull();
  });
  it('builds initials for the default picture', () => {
    expect(initials('Sample Customer')).toBe('SC');
    expect(initials('anya')).toBe('A');
    expect(initials('  ')).toBe('?');
  });
});

describe('honesty boundaries', () => {
  it('has no demonstration data unless the development server registers it', () => {
    expect(demoAvailable()).toBe(false);
    expect(activeDemo()).toBeNull();
  });
  it('keeps the documented merge rule for device and account saves', () => {
    expect(mergeFavourites(['a', 'b'], ['b', 'c'])).toEqual(['a', 'b', 'c']);
  });
});
