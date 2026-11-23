import { describe, it, expect } from 'vitest';
import { DEFAULT_CONFIG, parseConfig, PALETTES, TEXT_MAX } from '../src/config/template';

describe('invitation configuration', () => {
  it('accepts the default configuration and each palette', () => {
    expect(parseConfig(DEFAULT_CONFIG).ok).toBe(true);
    for (const p of PALETTES) expect(parseConfig({ ...DEFAULT_CONFIG, paletteId: p.id }).ok).toBe(true);
  });

  it('rejects unsupported fields (customers cannot reach scene details)', () => {
    const r = parseConfig({ ...DEFAULT_CONFIG, objects: [{ type: 'lamp' }] });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toContain('unsupported field: objects');
    const r2 = parseConfig({ ...DEFAULT_CONFIG, text: { ...DEFAULT_CONFIG.text, fontSize: 40 } });
    expect(r2.ok).toBe(false);
  });

  it('rejects unknown palette, music, treatment and template version', () => {
    for (const bad of [{ paletteId: 'neon' }, { musicId: 'x' }, { treatment: 'raytraced' }, { templateVersion: '9.9.9' }]) {
      expect(parseConfig({ ...DEFAULT_CONFIG, ...bad }).ok).toBe(false);
    }
  });

  it('limits text length', () => {
    const r = parseConfig({ ...DEFAULT_CONFIG, text: { ...DEFAULT_CONFIG.text, hosts: 'x'.repeat(TEXT_MAX + 1) } });
    expect(r.ok).toBe(false);
  });
});

describe('sample runtime configuration file', () => {
  it('src/config/sample-invitation.json is a valid configuration', async () => {
    const sample = (await import('../src/config/sample-invitation.json')).default;
    expect(parseConfig(sample)).toMatchObject({ ok: true });
  });
});
