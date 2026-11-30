// Profile picture and cover photo editor (review demonstration only; no uploads exist yet). A bottom sheet offers:
// choose from gallery or files, take a photo (only offered where the browser provides camera access, and the camera is
// requested only after that choice), adjust the position of the current photo, or remove it. The crop step shows the
// final shape (a circle for the picture, a wide 3 : 1 band for the cover); drag, the zoom slider or the arrow keys
// reposition it. The original image is kept, so adjusting again never loses quality. Everything stays on this device:
// the result is a local preview URL, never an upload.
import { closeDialog } from '../lib/dialog';
import { esc } from '../lib/dom';
import { ICON } from '../ui/icons';
import { PHOTO_OUTPUT, ZOOM_MAX, fitJpeg, ZOOM_MIN, cameraError, clampFrame, cropRect, imageError, type PhotoKind, type PhotoSource } from './model';

export interface PhotoResult { url: string; source: PhotoSource }
export interface PhotoSheetOptions {
  kind: PhotoKind;
  /** The current original and framing, when a photo is set. */
  source?: PhotoSource | null;
  onSave: (r: PhotoResult) => void;
  onRemove: () => void;
  /** Every object URL created, so the caller can release unsaved ones. */
  track: (url: string) => void;
  /** A picture is set even without a kept original (a saved account picture): offers Remove but not Adjust. */
  hasPhoto?: boolean;
  /** Photo-handling details for the help disclosure (real accounts explain what is uploaded; default: local preview). */
  help?: string;
}

const TITLE: Record<PhotoKind, string> = { avatar: 'Profile picture', cover: 'Cover photo' };
const LOCAL_NOTE = 'Local preview only: nothing is uploaded or saved permanently.';
const PAN_STEP = 0.03;

export const cameraSupported = (): boolean => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

let dialog: HTMLDialogElement | null = null;

export function openPhotoSheet(o: PhotoSheetOptions): void {
  dialog?.remove();
  const d = document.createElement('dialog');
  dialog = d;
  d.className = 'sheet photo-sheet';
  d.setAttribute('aria-labelledby', 'photo-title');
  document.body.append(d);
  let stream: MediaStream | null = null;
  const stopCamera = () => { stream?.getTracks().forEach((t) => t.stop()); stream = null; };
  const close = () => { stopCamera(); closeDialog(d); };
  d.addEventListener('close', () => { stopCamera(); d.remove(); if (dialog === d) dialog = null; });
  d.addEventListener('cancel', stopCamera);
  d.addEventListener('click', (e) => { if (e.target === d || (e.target as Element).closest('[data-photo-close]')) close(); });

  const frame = (title: string, body: string, actions: string) => {
    d.innerHTML = `<div class="sheet__inner">
      <div class="sheet__grip" aria-hidden="true"></div>
      <div class="sheet__head"><h2 id="photo-title">${title}</h2>
        <button type="button" class="icon-btn" data-photo-close aria-label="Close" data-tip="Close" data-tip-align="end">${ICON.close}</button></div>
      <div class="sheet__body">${body}<p class="field__error photo-sheet__error" role="alert" data-photo-error hidden></p></div>
      ${actions ? `<div class="sheet__actions sheet__actions--pair">${actions}</div>` : ''}
    </div>`;
  };
  const showError = (msg: string) => { const e = d.querySelector<HTMLElement>('[data-photo-error]'); if (e) { e.textContent = msg; e.hidden = false; } };

  // ── Menu ──
  const menu = (error?: string) => {
    stopCamera();
    const has = !!o.source;
    const removable = has || !!o.hasPhoto;
    frame(esc(TITLE[o.kind]), `<ul class="photo-menu">
        <li><label class="photo-menu__item" data-photo-pick>${ICON.image}<span>${has ? 'Choose a new photo' : 'Choose from gallery or files'}</span><input class="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" data-photo-file></label></li>
        ${cameraSupported() ? `<li><button type="button" class="photo-menu__item" data-photo-camera>${ICON.camera}<span>Take a photo</span></button></li>` : ''}
        ${has ? `<li><button type="button" class="photo-menu__item" data-photo-adjust>${ICON.crop}<span>Adjust position</span></button></li>` : ''}
        ${removable ? `<li><button type="button" class="photo-menu__item photo-menu__item--danger" data-photo-remove>${ICON.trash}<span>Remove photo</span></button></li>` : ''}
      </ul>
      <p class="small muted">JPEG, PNG or WebP, up to 5 MB.</p>
      <details class="photo-help"><summary>${ICON.info}<span>How your photo is handled</span></summary><p>${esc(o.help ?? LOCAL_NOTE)} <a href="/privacy">Privacy</a></p></details>`, '');
    if (error) showError(error);
    const input = d.querySelector<HTMLInputElement>('[data-photo-file]')!;
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      if (!file) return; // selection cancelled: stay on the menu
      const err = imageError(file);
      if (err) { input.value = ''; showError(err); return; }
      const url = URL.createObjectURL(file);
      o.track(url);
      void loadThenCrop(url);
    });
    d.querySelector('[data-photo-camera]')?.addEventListener('click', () => void camera());
    d.querySelector('[data-photo-adjust]')?.addEventListener('click', () => { if (o.source) crop(o.source); });
    d.querySelector('[data-photo-remove]')?.addEventListener('click', () => { o.onRemove(); close(); });
  };

  const loadThenCrop = async (url: string) => {
    const img = new Image();
    img.src = url;
    try { await img.decode(); } catch { menu('This image could not be opened. Please try another photo.'); return; }
    crop({ url, width: img.naturalWidth, height: img.naturalHeight, zoom: 1, x: 0, y: 0 });
  };

  // ── Camera (requested only now, after the visitor chose it) ──
  const camera = async () => {
    frame('Take a photo', `<div class="photo-camera"><video playsinline muted autoplay data-photo-video></video><p class="photo-camera__wait" data-photo-wait>Starting the camera…</p></div>`,
      `<button type="button" class="btn btn--ghost" data-photo-back>Back</button><button type="button" class="btn btn--primary" data-photo-shoot disabled>${ICON.camera}Take photo</button>`);
    d.querySelector('[data-photo-back]')!.addEventListener('click', () => menu());
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: o.kind === 'avatar' ? 'user' : 'environment' }, audio: false });
    } catch (e) {
      if (d.open) menu(cameraError((e as { name?: string })?.name ?? ''));
      return;
    }
    const video = d.querySelector<HTMLVideoElement>('[data-photo-video]');
    if (!d.open || !video) { stopCamera(); return; } // closed or went back while the browser was asking
    video.srcObject = stream;
    await video.play().catch(() => { /* the autoplay attribute covers it */ });
    d.querySelector<HTMLElement>('[data-photo-wait]')!.hidden = true;
    const shoot = d.querySelector<HTMLButtonElement>('[data-photo-shoot]')!;
    shoot.disabled = false;
    shoot.focus();
    shoot.addEventListener('click', () => {
      const c = document.createElement('canvas');
      c.width = video.videoWidth || 1280; c.height = video.videoHeight || 720;
      c.getContext('2d')!.drawImage(video, 0, 0, c.width, c.height);
      stopCamera();
      c.toBlob((blob) => {
        if (!blob) { menu('The photo could not be taken. Please try again.'); return; }
        const url = URL.createObjectURL(blob);
        o.track(url);
        crop({ url, width: c.width, height: c.height, zoom: 1, x: 0, y: 0 });
      }, 'image/jpeg', 0.92);
    });
  };

  // ── Crop ──
  const crop = (src: PhotoSource) => {
    let f = { zoom: src.zoom, x: src.x, y: src.y };
    frame('Adjust position', `<div class="photo-crop photo-crop--${o.kind}" tabindex="0" role="group" aria-label="Photo position. Drag, or use the arrow keys, to move it." aria-describedby="photo-crop-hint" data-photo-frame>
        <img src="${esc(src.url)}" alt="" draggable="false" data-photo-img>
      </div>
      <p class="small muted photo-crop__hint" id="photo-crop-hint">Drag to reposition. ${o.kind === 'avatar' ? 'The circle shows your picture.' : 'The band shows your cover.'}</p>
      <label class="field photo-zoom"><span class="field__label">Zoom</span><input type="range" min="${ZOOM_MIN}" max="${ZOOM_MAX}" step="0.01" value="${f.zoom}" data-photo-zoom></label>`,
      `<button type="button" class="btn btn--ghost" data-photo-cancel>Cancel</button><button type="button" class="btn btn--primary" data-photo-save>Use photo</button>`);
    const box = d.querySelector<HTMLElement>('[data-photo-frame]')!;
    const img = d.querySelector<HTMLImageElement>('[data-photo-img]')!;
    const zoom = d.querySelector<HTMLInputElement>('[data-photo-zoom]')!;
    const size = () => ({ w: box.clientWidth, h: box.clientHeight });
    const paint = () => {
      const fr = size();
      f = clampFrame(src, fr, f);
      const scale = Math.max(fr.w / src.width, fr.h / src.height) * f.zoom;
      img.style.width = `${src.width * scale}px`;
      img.style.height = `${src.height * scale}px`;
      img.style.transform = `translate(-50%, -50%) translate(${f.x * fr.w}px, ${f.y * fr.h}px)`;
      zoom.value = String(f.zoom);
    };
    let drag: { id: number; x: number; y: number } | null = null;
    box.addEventListener('pointerdown', (e) => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; box.setPointerCapture(e.pointerId); box.classList.add('is-dragging'); });
    box.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const fr = size();
      f = { ...f, x: f.x + (e.clientX - drag.x) / fr.w, y: f.y + (e.clientY - drag.y) / fr.h };
      drag = { ...drag, x: e.clientX, y: e.clientY };
      paint();
    });
    const end = () => { drag = null; box.classList.remove('is-dragging'); };
    box.addEventListener('pointerup', end);
    box.addEventListener('pointercancel', end);
    box.addEventListener('keydown', (e) => {
      const step = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.key];
      if (!step) return;
      e.preventDefault();
      f = { ...f, x: f.x + step[0] * PAN_STEP, y: f.y + step[1] * PAN_STEP };
      paint();
    });
    zoom.addEventListener('input', () => { f = { ...f, zoom: +zoom.value }; paint(); });
    d.querySelector('[data-photo-cancel]')!.addEventListener('click', () => menu());
    d.querySelector('[data-photo-save]')!.addEventListener('click', () => {
      const out = PHOTO_OUTPUT[o.kind];
      const r = cropRect(src, size(), f);
      const c = document.createElement('canvas');
      c.width = out.w; c.height = out.h;
      c.getContext('2d')!.drawImage(img, r.sx, r.sy, r.sw, r.sh, 0, 0, out.w, out.h);
      const save = d.querySelector<HTMLButtonElement>('[data-photo-save]')!;
      save.disabled = true;
      // Re-encoded at a lower quality if needed so the processed picture fits the 2 MB upload limit.
      void fitJpeg((q) => new Promise((res) => c.toBlob(res, 'image/jpeg', q))).then((blob) => {
        save.disabled = false;
        if (!blob) { showError('This photo is too detailed to save at this size. Try zooming in, or choose another photo.'); return; }
        const url = URL.createObjectURL(blob);
        o.track(url);
        o.onSave({ url, source: { ...src, ...f } });
        close();
      });
    });
    const ready = () => { paint(); box.focus(); };
    if (img.complete) requestAnimationFrame(ready); else img.addEventListener('load', ready, { once: true });
  };

  menu();
  d.showModal();
}
