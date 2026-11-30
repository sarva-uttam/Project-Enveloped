// Server-side checks and clean-up for profile pictures and covers. Plain TypeScript with no imports, so the same code
// runs in the profile-photo function (Deno) and in the website's unit tests (website/tests/photo-processing.test.ts).
//
// The website's editor (website/src/account/photo-editor.ts) already crops on the device and re-encodes as JPEG at
// exactly 512 × 512 (picture) or 1500 × 500 (cover). The server never trusts that: it checks the declared type, the
// real file signature, the size, the JPEG structure and the exact dimensions, then rebuilds the file keeping only the
// segments needed to display it. Camera details, location (EXIF/GPS), XMP, ICC profiles, comments and anything after
// the end-of-image marker are dropped. Only the cropped result is ever received: the original photo never leaves
// the device.

export type PhotoKind = 'avatar' | 'cover';
/** Must match PHOTO_OUTPUT in website/src/account/model.ts (checked by a unit test). */
export const PHOTO_SIZE: Record<PhotoKind, { w: number; h: number }> = { avatar: { w: 512, h: 512 }, cover: { w: 1500, h: 500 } };
/** Also set on the storage bucket as a second barrier. */
export const PHOTO_MAX_BYTES = 2 * 1024 * 1024;
const PHOTO_MIN_BYTES = 128;

export type PhotoErrorCode = 'type' | 'too-large' | 'too-small' | 'not-jpeg' | 'corrupt' | 'dimensions';
export class PhotoError extends Error {
  readonly code: PhotoErrorCode;
  constructor(code: PhotoErrorCode, message: string) { super(message); this.code = code; }
}

/** Customer-facing wording for each refusal. */
export const PHOTO_MESSAGES: Record<PhotoErrorCode, string> = {
  type: 'Only JPEG pictures from the editor are accepted.',
  'too-large': 'This picture is too large. Choose it again in the editor.',
  'too-small': 'This picture is empty or incomplete. Choose it again.',
  'not-jpeg': 'This file is not a JPEG picture.',
  corrupt: 'This picture could not be read. Choose it again.',
  dimensions: 'This picture is not the expected size. Choose it again in the editor.',
};

const fail = (code: PhotoErrorCode): never => { throw new PhotoError(code, PHOTO_MESSAGES[code]); };

// Segments kept: APP0 (JFIF header) and APP14 (Adobe colour transform, needed to show some JPEGs correctly).
const KEEP_APP = new Set([0xe0, 0xee]);
// Start-of-frame markers carrying the dimensions (C4 = Huffman table, C8 = reserved, CC = arithmetic table).
const isSof = (m: number) => m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc;
const isRst = (m: number) => m >= 0xd0 && m <= 0xd7;

export interface CleanJpeg { bytes: Uint8Array; width: number; height: number; removedSegments: number }

/** Parses a baseline or progressive JPEG and rebuilds it without metadata. Throws PhotoError when it is not one. */
export function cleanJpeg(input: Uint8Array): CleanJpeg {
  if (input.length < 4 || input[0] !== 0xff || input[1] !== 0xd8 || input[2] !== 0xff) fail('not-jpeg');
  const parts: Uint8Array[] = [input.subarray(0, 2)];
  let i = 2, width = 0, height = 0, removed = 0, ended = false;
  while (i < input.length && !ended) {
    if (input[i] !== 0xff) fail('corrupt');
    while (input[i + 1] === 0xff) i++; // fill bytes
    const marker = input[i + 1];
    if (marker === undefined || marker === 0xd9) fail('corrupt'); // truncated, or end of image before any scan
    if (i + 4 > input.length) fail('corrupt');
    const len = (input[i + 2] << 8) | input[i + 3];
    if (len < 2 || i + 2 + len > input.length) fail('corrupt');
    if (isSof(marker)) {
      if (len < 8) fail('corrupt');
      height = (input[i + 5] << 8) | input[i + 6];
      width = (input[i + 7] << 8) | input[i + 8];
    }
    const isApp = marker >= 0xe0 && marker <= 0xef;
    if ((isApp && !KEEP_APP.has(marker)) || marker === 0xfe) removed++;
    else parts.push(input.subarray(i, i + 2 + len));
    i += 2 + len;
    if (marker !== 0xda) continue;
    // Scan data runs until a marker that is not a stuffed byte (FF 00) or a restart marker (FF D0–D7).
    let j = i;
    while (j + 1 < input.length && !(input[j] === 0xff && input[j + 1] !== 0x00 && !isRst(input[j + 1]))) j++;
    if (j + 1 >= input.length) fail('corrupt'); // no end-of-image marker
    parts.push(input.subarray(i, j));
    i = j;
    while (input[i + 1] === 0xff) i++;
    if (input[i + 1] === 0xd9) { parts.push(Uint8Array.of(0xff, 0xd9)); ended = true; } // drop anything after the image
  }
  if (!ended || !width || !height) fail('corrupt');
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return { bytes: out, width, height, removedSegments: removed };
}

/** Full server-side check for one upload: declared type, size, structure and exact dimensions. */
export function processPhoto(kind: PhotoKind, declaredType: string | null, input: Uint8Array): CleanJpeg {
  if ((declaredType ?? '').split(';')[0].trim().toLowerCase() !== 'image/jpeg') fail('type');
  if (input.length > PHOTO_MAX_BYTES) fail('too-large');
  if (input.length < PHOTO_MIN_BYTES) fail('too-small');
  const clean = cleanJpeg(input);
  const want = PHOTO_SIZE[kind];
  if (clean.width !== want.w || clean.height !== want.h) fail('dimensions');
  return clean;
}

export const isPhotoKind = (v: unknown): v is PhotoKind => v === 'avatar' || v === 'cover';
