/// <reference types="node" />
// Server-side photo checks (supabase/functions/_shared/photo.ts), run against real JPEGs encoded by Chromium's canvas
// the way the photo editor does (regenerate with: node tools/photo-fixtures.mjs).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PHOTO_MAX_BYTES, PHOTO_SIZE, PhotoError, cleanJpeg, processPhoto } from '../../supabase/functions/_shared/photo';
import { IMAGE_MAX_BYTES, PHOTO_OUTPUT, PHOTO_UPLOAD_MAX_BYTES } from '../src/account/model';

const fx = (name: string) => new Uint8Array(readFileSync(resolve(__dirname, 'fixtures/photos', name)));
const code = (f: () => unknown): string | null => { try { f(); return null; } catch (e) { return e instanceof PhotoError ? e.code : `other: ${(e as Error).message}`; } };
const text = (b: Uint8Array) => Buffer.from(b).toString('latin1');

describe('profile photo processing (server side)', () => {
  it('uses the same output sizes as the editor', () => {
    expect(PHOTO_SIZE).toEqual(PHOTO_OUTPUT);
  });
  it('accepts the editor’s picture and cover at their exact sizes', () => {
    expect(processPhoto('avatar', 'image/jpeg', fx('avatar-512.jpg'))).toMatchObject({ width: 512, height: 512 });
    expect(processPhoto('cover', 'image/jpeg', fx('cover-1500x500.jpg'))).toMatchObject({ width: 1500, height: 500 });
  });
  it('removes location, camera details, XMP, comments and anything after the image', () => {
    const dirty = fx('avatar-512-with-metadata.jpg');
    expect(text(dirty)).toMatch(/GPSLatitude/);
    const clean = processPhoto('avatar', 'image/jpeg', dirty);
    const out = text(clean.bytes);
    expect(out).not.toMatch(/Exif|GPS|TestCam|xmpmeta|private comment|TRAILING|<script>/);
    expect(clean.removedSegments).toBeGreaterThanOrEqual(3);
    expect([clean.bytes[0], clean.bytes[1]]).toEqual([0xff, 0xd8]);
    expect([clean.bytes.at(-2), clean.bytes.at(-1)]).toEqual([0xff, 0xd9]);
    // The picture data itself is untouched: cleaning the plain editor output changes nothing that matters.
    expect(clean.bytes.length).toBeLessThanOrEqual(fx('avatar-512.jpg').length);
  });
  it('gives identical bytes for the same picture with or without metadata', () => {
    expect(Buffer.from(cleanJpeg(fx('avatar-512-with-metadata.jpg')).bytes).equals(Buffer.from(cleanJpeg(fx('avatar-512.jpg')).bytes))).toBe(true);
  });
  it('rejects a wrong declared type, a disguised file, the wrong size and a picture for the wrong slot', () => {
    expect(code(() => processPhoto('avatar', 'image/png', fx('avatar-512.jpg')))).toBe('type');
    expect(code(() => processPhoto('avatar', 'image/jpeg', new TextEncoder().encode('<svg onload=alert(1)>'.padEnd(400, ' '))))).toBe('not-jpeg');
    expect(code(() => processPhoto('avatar', 'image/jpeg', fx('wrong-640x480.jpg')))).toBe('dimensions');
    expect(code(() => processPhoto('cover', 'image/jpeg', fx('avatar-512.jpg')))).toBe('dimensions');
  });
  it('rejects oversized, empty and truncated files', () => {
    const big = new Uint8Array(PHOTO_MAX_BYTES + 1); big.set(fx('avatar-512.jpg'));
    expect(code(() => processPhoto('avatar', 'image/jpeg', big))).toBe('too-large');
    expect(code(() => processPhoto('avatar', 'image/jpeg', new Uint8Array(10)))).toBe('too-small');
    const good = fx('avatar-512.jpg');
    expect(code(() => processPhoto('avatar', 'image/jpeg', good.subarray(0, good.length - 200)))).toBe('corrupt');
    expect(code(() => processPhoto('avatar', 'image/jpeg', good.subarray(0, 300)))).toBe('corrupt');
  });
});

describe('photo limits agree between the editor and the server', () => {
  it('the editor fits processed pictures to the same 2 MB limit the server enforces', () => {
    expect(PHOTO_UPLOAD_MAX_BYTES).toBe(PHOTO_MAX_BYTES);
    expect(PHOTO_MAX_BYTES).toBe(2 * 1024 * 1024);
  });
  it('the chosen source photo may be larger (5 MB): it is cropped and re-encoded before upload', () => {
    expect(IMAGE_MAX_BYTES).toBe(5 * 1024 * 1024);
    expect(IMAGE_MAX_BYTES).toBeGreaterThan(PHOTO_MAX_BYTES);
  });
});
