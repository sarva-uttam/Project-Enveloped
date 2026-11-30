// Regenerates tests/fixtures/photos/ (JPEGs encoded by Chromium's canvas, like the photo editor) plus a copy carrying
// fake EXIF/XMP/comment metadata and trailing bytes. Run: node tools/photo-fixtures.mjs
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const out = process.argv[2] ?? "tests/fixtures/photos";
const b = await chromium.launch(); const p = await b.newPage();
for (const [name, w, h] of [['avatar-512', 512, 512], ['cover-1500x500', 1500, 500], ['wrong-640x480', 640, 480]]) {
  const b64 = await p.evaluate(([w, h]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#b3261e'); g.addColorStop(1, '#f4c37a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fff'; x.font = `${h / 5}px sans-serif`; x.fillText('Test', w / 10, h / 2); return c.toDataURL('image/jpeg', 0.85).split(',')[1]; }, [w, h]);
  writeFileSync(`${out}/${name}.jpg`, Buffer.from(b64, 'base64'));
}
await b.close();
import { readFileSync } from 'node:fs';
// EXIF APP1 with a GPS-like string, an XMP APP1, a comment, then trailing bytes after the end-of-image marker.
const src = readFileSync(`${out}/avatar-512.jpg`);
const seg = (m, payload) => { const h = Buffer.alloc(4); h[0] = 0xff; h[1] = m; h.writeUInt16BE(payload.length + 2, 2); return Buffer.concat([h, payload]); };
const exif = seg(0xe1, Buffer.from('Exif\0\0GPSLatitude=-20.1609;GPSLongitude=57.5012;Make=TestCam', 'latin1'));
const xmp = seg(0xe1, Buffer.from('http://ns.adobe.com/xap/1.0/\0<x:xmpmeta>secret</x:xmpmeta>', 'latin1'));
const com = seg(0xfe, Buffer.from('private comment', 'latin1'));
writeFileSync(`${out}/avatar-512-with-metadata.jpg`, Buffer.concat([src.subarray(0, 2), exif, xmp, com, src.subarray(2), Buffer.from('TRAILING<script>', 'latin1')]));
