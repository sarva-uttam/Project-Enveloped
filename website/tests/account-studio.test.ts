import { describe, expect, it } from 'vitest';
import { STAGES, ZOOM_MAX, cameraError, clampFrame, cropRect, displayNameError, imageError, initials, fitJpeg, nextAction, projectSummary, revisionSummary, stageIndex, usernameError, type StudioProject } from '../src/account/model';
import { tabFromPath } from '../src/account/studio';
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

describe('overview cards: one status and one action', () => {
  it('matches the owner examples', () => {
    expect(projectSummary({ ...base, stage: 'preview', waitingOn: 'you' })).toEqual({ status: 'Ready for review', action: 'Review preview', needsYou: true });
    expect(projectSummary({ ...base, stage: 'quote', waitingOn: 'you' })).toEqual({ status: 'Quote ready', action: 'View quote', needsYou: true });
  });
  it('emphasises only projects that genuinely need the customer', () => {
    expect(projectSummary({ ...base, stage: 'creation', waitingOn: 'us' })).toEqual({ status: 'In creation', action: 'View details', needsYou: false });
    expect(projectSummary({ ...base, stage: 'ready', completed: true }).needsYou).toBe(false);
    expect(projectSummary({ ...base, stage: 'ready', waitingOn: 'you' }).needsYou).toBe(false);
  });
  it('offers sharing only when a guest link exists', () => {
    expect(projectSummary({ ...base, stage: 'ready', hosting: { start: '2026-12-01', end: '2026-12-07', link: 'https://example.com/i/x' } }).action).toBe('Share invitation');
    expect(projectSummary({ ...base, stage: 'ready' })).toEqual({ status: 'Preparing guest link', action: 'View details', needsYou: false });
  });
  it('never repeats the stage count', () => {
    for (const stage of STAGES.map((s) => s.id)) for (const waitingOn of ['you', 'us'] as const) {
      expect(projectSummary({ ...base, stage, waitingOn }).status).not.toMatch(/stage|of 5/i);
    }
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

describe('photo framing (original kept; the crop is computed from it)', () => {
  const img = { width: 2000, height: 1000 };
  const square = { w: 300, h: 300 };
  it('at zoom 1 the centred crop covers the frame with the shorter side', () => {
    const r = cropRect(img, square, { zoom: 1, x: 0, y: 0 });
    expect(r.sh).toBeCloseTo(1000);
    expect(r.sw).toBeCloseTo(1000);
    expect(r.sx).toBeCloseTo(500);
    expect(r.sy).toBeCloseTo(0);
  });
  it('never leaves empty edges: panning is limited to the image', () => {
    const c = clampFrame(img, square, { zoom: 1, x: 5, y: 5 });
    expect(c.y).toBe(0); // no room vertically at zoom 1
    const r = cropRect(img, square, { zoom: 1, x: 5, y: 0 });
    expect(r.sx).toBeGreaterThanOrEqual(0);
    expect(r.sx + r.sw).toBeLessThanOrEqual(2000 + 1e-9);
  });
  it('zooming in shows a smaller part of the original', () => {
    expect(cropRect(img, square, { zoom: 2, x: 0, y: 0 }).sw).toBeCloseTo(500);
    expect(clampFrame(img, square, { zoom: 99, x: 0, y: 0 }).zoom).toBe(ZOOM_MAX);
  });
  it('the wide cover band crops a 3 : 1 area', () => {
    const r = cropRect({ width: 600, height: 1200 }, { w: 300, h: 100 }, { zoom: 1, x: 0, y: 0 });
    expect(r.sw / r.sh).toBeCloseTo(3);
  });
});

describe('camera problems are explained plainly', () => {
  it('maps browser error names to messages with a gallery fallback', () => {
    expect(cameraError('NotAllowedError')).toMatch(/not allowed/);
    expect(cameraError('NotFoundError')).toMatch(/No camera/);
    expect(cameraError('NotReadableError')).toMatch(/could not be started/);
    for (const n of ['NotAllowedError', 'NotFoundError', 'NotReadableError', 'Whatever']) expect(cameraError(n)).toMatch(/gallery|choose a photo/i);
  });
});

describe('studio tabs', () => {
  it('maps each address to its tab', () => {
    expect(tabFromPath('/account')).toBe('invitations');
    expect(tabFromPath('/account/saved')).toBe('saved');
    expect(tabFromPath('/account/settings')).toBe('settings');
  });
});

describe('processed photo fits the upload limit', () => {
  const blob = (size: number) => ({ size }) as Blob;
  it('keeps the best quality when it already fits', async () => {
    const tried: number[] = [];
    const out = await fitJpeg(async (q) => { tried.push(q); return blob(500_000); });
    expect(out?.size).toBe(500_000);
    expect(tried).toEqual([0.9]);
  });
  it('lowers the quality until the picture fits', async () => {
    const sizes: Record<number, number> = { 0.9: 2_500_000, 0.85: 2_300_000, 0.8: 2_200_000, 0.75: 1_900_000 };
    const out = await fitJpeg(async (q) => blob(sizes[q] ?? 1));
    expect(out?.size).toBe(1_900_000); // the first quality (0.75) that fits
  });
  it('tries a bounded set of qualities, never below 0.7', async () => {
    const tried: number[] = [];
    await fitJpeg(async (q) => { tried.push(q); return blob(3_000_000); });
    expect(tried.length).toBeLessThanOrEqual(5);
    expect(Math.min(...tried)).toBeGreaterThanOrEqual(0.7);
  });
  it('gives up (null) rather than producing an upload the server would refuse', async () => {
    expect(await fitJpeg(async () => blob(3_000_000))).toBeNull();
    expect(await fitJpeg(async () => null)).toBeNull();
  });
});

describe('real projects', async () => {
  const { projectErrors } = await import('../src/account/model');
  const { liveSummary } = await import('../src/account/projects-ui');
  const p = { id: 'x', title: 'T', templateSlug: null, stage: 'quote' as const, update: '', targetDate: null, archived: false, updatedAt: '2026-12-01T10:00:00Z' };
  it('owner form rules match the database limits', () => {
    expect(projectErrors({ title: ' ', update: '', note: '', targetDate: '' }).title).toMatch(/Enter a project title/);
    expect(projectErrors({ title: 'x'.repeat(81), update: '', note: '', targetDate: '' }).title).toMatch(/80/);
    expect(projectErrors({ title: 'ok', update: 'u'.repeat(281), note: '', targetDate: '' }).update).toMatch(/280/);
    expect(projectErrors({ title: 'ok', update: '', note: 'n'.repeat(4001), targetDate: '' }).note).toMatch(/4000/);
    expect(projectErrors({ title: 'ok', update: 'fine', note: '', targetDate: '2026-12-20' })).toEqual({});
  });
  it('customer cards show the stage and only the supported action', () => {
    expect(liveSummary(p)).toEqual({ status: 'Quote', action: 'View details', hash: '' });
    expect(liveSummary({ ...p, update: 'Your quote is on its way.' })).toEqual({ status: 'Quote', action: 'View update', hash: '' });
    expect(liveSummary({ ...p, pending: 'quote', update: 'x' })).toEqual({ status: 'Quote', action: 'View quote', hash: '#quote' });
    expect(liveSummary({ ...p, pending: 'preview' })).toEqual({ status: 'Quote', action: 'Review preview', hash: '#preview' });
    // Archived is not completed: the real stage is kept.
    expect(liveSummary({ ...p, archived: true, pending: 'quote' })).toEqual({ status: 'Archived · Quote', action: 'View details', hash: '' });
  });
});

describe('money (manual quotes; no calculator)', async () => {
  const { parseAmount, formatMoney, splitTotal, amountInput } = await import('../src/account/money');
  it('reads typed amounts into exact minor units', () => {
    expect(parseAmount('12500')).toBe(1250000);
    expect(parseAmount('12,500.5')).toBe(1250050);
    expect(parseAmount(' 12 500.05 ')).toBe(1250005);
    for (const bad of ['', '0', '-5', '12.345', 'abc', '1e5', '12.']) expect(parseAmount(bad)).toBeNull();
  });
  it('shows exact amounts with two decimals and round-trips the owner input', () => {
    expect(formatMoney(1250050, 'MUR')).toBe('MUR 12,500.50');
    expect(formatMoney(-12000, 'EUR')).toBe('−EUR 120.00');
    expect(amountInput(1250005)).toBe('12500.05');
  });
  it('splits 40% upfront rounded half up; balance is the exact rest', () => {
    expect(splitTotal(1250000)).toEqual({ upfront: 500000, balance: 750000 });
    expect(splitTotal(1)).toEqual({ upfront: 0, balance: 1 });
    expect(splitTotal(3)).toEqual({ upfront: 1, balance: 2 }); // 1.2 → 1
    expect(splitTotal(4)).toEqual({ upfront: 2, balance: 2 }); // 1.6 → 2
  });
});
