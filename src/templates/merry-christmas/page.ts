// Merry Christmas template page: the guest-facing invitation (Q43-Q48, Q106-Q119). Mobile first: on a phone
// the stage fills the screen; on a desktop it shows the reference phone portrait.
//
//   Opening   porch view; greeting "A Little Christmas Magic Awaits"; "Step inside" at the doormat
//   Controls  two seconds after the start tap they fade in with a slight downward slide: Pause top left,
//             Sound above Share top right. Pause becomes Play while paused (warm dim overlay, central Play,
//             "Paused"); Sound shows muted / on. Pause is hidden while reading and at the ending.
//   Taps      the closed gift (pickup) and the envelope (reveal): a tap on or near the object; Enter/Space too
//   Reading   the letter (letter.ts); X lowers it
//   Ending    three icon-only controls in the bottom third: a smaller Replay (left), a larger Eye (centre,
//             read again at the previous scroll position) and a smaller attendance button (right) that opens
//             the attendance DEMONSTRATION (rsvp-demo.ts; nothing is sent)
// Lifecycle: loading with progress and a retryable failure, no-WebGL fallback to the readable invitation,
// pause/resume, hidden tab, resize, replay, reduced motion, repeated-tap protection (timeline.ts).
import { MerryExperience, type FrameInfo } from './experience';
import { TemplateAudio, MUSIC_URL, FIRE_URL } from './audio';
import { LetterReader, MERRY_TEXT } from './letter';
import { RsvpDemo } from './rsvp-demo';
import { EndingFrame } from './ending-frame';
import { pixelButton } from './icons';
import { PAPER_FRAME } from './envelope';
import { FIREPLACE, BREAST_FRONT, ROOM } from './plan';
import { atOrAfter, type Beat } from './timeline';
import { SAMPLE_CONTENT, LONG_SAMPLE_CONTENT, type InvitationContent } from '../../config/invitation-content';
import { PauseController } from '../../app/pause';
import { fetchWithProgress, webglAvailable, AssetError } from '../../app/assets';
import { HANDS_URL } from '../../hands/arms';
import { applyFrame, detectFrameMode, REFERENCE, type FrameMode } from '../../app/frame';
import { clearPatternCache } from '../../render/textures';

export const PAGE_TEXT = {
  start: 'Step inside',
  loading: 'Preparing your invitation…',
  failed: 'The invitation could not load.',
  retry: 'Try again',
  noWebgl: 'This device cannot show the 3D invitation.',
  showInvitation: 'Read the invitation',
  tapGift: 'Tap the gift',
  tapEnvelope: 'Tap the envelope',
  pause: 'Pause', play: 'Play', paused: 'Paused',
  soundOn: 'Sound on', soundOff: 'Sound off', share: 'Share',
  replay: 'Replay the invitation', eye: 'Read the invitation again', rsvp: 'Attendance (demonstration)',
  copied: 'Link copied', shareTitle: 'A Little Christmas Magic Awaits',
} as const;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
const ICON = {
  pause: pixelButton('pause'), play: pixelButton('play'), sound: pixelButton('sound'), muted: pixelButton('muted'), share: pixelButton('share'),
  replay: pixelButton('replay'), eye: pixelButton('eye'), rsvp: pixelButton('attend'),
};

/** Scene render rate behind the open reading letter (frames per second). */
export const READING_FPS = 20;
/** Seconds into the ending before its Christmas border fades in. */
export const ENDING_FRAME_AFTER = 1.2;

export interface PageOptions { dev?: boolean; content?: InvitationContent }

export class MerryPage {
  readonly root: HTMLElement;
  readonly stage = el('div'); readonly canvas = el('canvas');
  exp: MerryExperience | null = null;
  audio: TemplateAudio | null = null;
  reader: LetterReader | null = null;
  rsvp: RsvpDemo | null = null;
  /** The Christmas border of the ending (ending-frame.ts). */
  endFrame: EndingFrame | null = null;
  readonly pause = new PauseController();
  readonly frameMode: FrameMode;
  reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private readonly ui = {
    loading: el('div', 'mcLoading'), start: el('div', 'mcStart'), startBtn: el('button', 'mcBtn mcStartBtn'),
    top: el('div', 'mcTop'), pauseBtn: el('button', 'mcBtn mcIcon mcPauseBtn'), soundBtn: el('button', 'mcBtn mcIcon'), shareBtn: el('button', 'mcBtn mcIcon'),
    prompt: el('div', 'mcPrompt'), paused: el('div', 'mcPaused'), playBtn: el('button', 'mcBtn mcPlay'),
    end: el('div', 'mcEnd'), replayBtn: el('button', 'mcBtn mcIcon mcEndSide'), eyeBtn: el('button', 'mcBtn mcIcon mcEndMain'), rsvpBtn: el('button', 'mcBtn mcIcon mcEndSide'),
    fade: el('div', 'mcFade'), toast: el('div', 'mcToast'), dim: el('div', 'mcDim'),
  };
  private controlsAt = -1;
  private last = 0;
  private wall = 0;
  timeScale = 1;
  /** Frame timings (ms) for the review panel. */
  readonly frameTimes: number[] = [];
  private raf = 0;

  constructor(root: HTMLElement, readonly opts: PageOptions = {}) {
    this.root = root;
    this.frameMode = detectFrameMode(!!opts.dev);
    if (new URLSearchParams(location.search).get('reduced') === '1') this.reduced = true;
    this.stage.id = 'stage'; this.stage.tabIndex = -1;
    this.stage.append(this.canvas);
    root.append(this.stage);
    this.buildUi();
    addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => this.pause.set('hidden', document.hidden));
    this.pause.onChange((p) => { this.audio?.setPaused(p); this.syncUi(); });
    void this.load();
  }

  private buildUi(): void {
    const u = this.ui;
    u.loading.innerHTML = `<div class="mcLoadCard"><p>${PAGE_TEXT.loading}</p><div class="mcBar"><span></span></div></div>`;
    u.start.innerHTML = `<h1 class="mcGreeting">${MERRY_TEXT.greeting}</h1>`;
    u.startBtn.type = 'button'; u.startBtn.innerHTML = `<span class="mcStar" aria-hidden="true">✦</span>${PAGE_TEXT.start}`;
    u.start.append(u.startBtn); u.start.hidden = true;
    u.pauseBtn.type = 'button'; u.soundBtn.type = 'button'; u.shareBtn.type = 'button';
    const right = el('div', 'mcTopRight'); right.append(u.soundBtn, u.shareBtn);
    u.top.append(u.pauseBtn, right);
    u.top.classList.add('pre');
    u.prompt.hidden = true; u.prompt.setAttribute('role', 'status');
    u.playBtn.type = 'button'; u.playBtn.innerHTML = ICON.play; u.playBtn.setAttribute('aria-label', PAGE_TEXT.play);
    u.paused.innerHTML = `<p>${PAGE_TEXT.paused}</p>`; u.paused.append(u.playBtn); u.paused.hidden = true;
    for (const [b, icon, label] of [[u.replayBtn, ICON.replay, PAGE_TEXT.replay], [u.eyeBtn, ICON.eye, PAGE_TEXT.eye], [u.rsvpBtn, ICON.rsvp, PAGE_TEXT.rsvp]] as const) { b.type = 'button'; b.innerHTML = icon; b.setAttribute('aria-label', label); b.title = label; }
    u.rsvpBtn.setAttribute('aria-haspopup', 'dialog');
    u.end.append(u.replayBtn, u.eyeBtn, u.rsvpBtn); u.end.hidden = true;
    u.toast.hidden = true; u.toast.setAttribute('role', 'status');
    this.root.append(u.dim, u.fade, u.start, u.top, u.prompt, u.end, u.paused, u.toast, u.loading);
    this.endFrame = new EndingFrame(this.root);
    this.root.insertBefore(this.endFrame.el, u.start);
    u.startBtn.addEventListener('click', (e) => { e.stopPropagation(); this.start(); });
    u.pauseBtn.addEventListener('click', (e) => { e.stopPropagation(); this.pause.set('user', !this.pause.has('user')); });
    u.playBtn.addEventListener('click', (e) => { e.stopPropagation(); this.pause.set('user', false); });
    u.soundBtn.addEventListener('click', (e) => { e.stopPropagation(); if (this.audio) { this.audio.setMuted(!this.audio.muted); this.syncUi(); } });
    u.shareBtn.addEventListener('click', (e) => { e.stopPropagation(); void this.share(); });
    u.replayBtn.addEventListener('click', (e) => { e.stopPropagation(); this.replay(); });
    u.eyeBtn.addEventListener('click', (e) => { e.stopPropagation(); this.reader?.openStatic(); });
    u.rsvpBtn.addEventListener('click', (e) => { e.stopPropagation(); this.rsvp?.show(); this.syncUi(); });
    this.stage.addEventListener('pointerup', (e) => this.stageTap(e));
    this.root.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target === this.stage) { e.preventDefault(); this.tapBeat(); }
    });
  }

  private async load(): Promise<void> {
    const u = this.ui;
    u.loading.hidden = false;
    const content = this.opts.content ?? (new URLSearchParams(location.search).get('content') === 'long' ? LONG_SAMPLE_CONTENT : SAMPLE_CONTENT);
    if (!this.reader) this.reader = new LetterReader(this.root, content, () => this.exp?.close());
    if (!this.rsvp) { this.rsvp = new RsvpDemo(this.root); this.rsvp.closeHook = () => this.syncUi(); }
    if (!webglAvailable()) { this.fallback(PAGE_TEXT.noWebgl); return; }
    try {
      const bar = u.loading.querySelector<HTMLElement>('.mcBar span')!;
      const prog = { h: 0, m: 0, f: 0 };
      const upd = (): void => { bar.style.width = `${Math.round(((prog.h + prog.m + prog.f) / 3) * 100)}%`; };
      const [hands, music, fire] = await Promise.all([
        fetchWithProgress(HANDS_URL, (l, t) => { prog.h = t ? l / t : 0.5; upd(); }),
        fetchWithProgress(MUSIC_URL, (l, t) => { prog.m = t ? l / t : 0.5; upd(); }).catch((e) => { console.warn('music unavailable', e); prog.m = 1; return null; }),
        fetchWithProgress(FIRE_URL, (l, t) => { prog.f = t ? l / t : 0.5; upd(); }).catch((e) => { console.warn('ambience unavailable', e); prog.f = 1; return null; }),
      ]);
      this.exp = new MerryExperience(this.canvas);
      this.exp.reduced = this.reduced;
      await this.exp.attachHands(hands);
      this.audio = new TemplateAudio(music, fire);
      void this.audio.tryEarly();
      this.exp.listeners.push((e) => {
        if (e.type === 'cue') this.audio?.play(e.cue);
        if (e.type === 'beat' && e.beat === 'ending') this.syncUi();
      });
      this.resize();
      void document.fonts?.ready.then(() => this.syncHandover());
      this.exp.pose(); this.exp.render();
      u.loading.hidden = true;
      u.start.hidden = false;
      this.last = performance.now();
      cancelAnimationFrame(this.raf);
      this.loop();
    } catch (e) {
      console.error(e);
      this.failure(e instanceof AssetError ? PAGE_TEXT.failed : PAGE_TEXT.failed);
    }
  }

  private failure(msg: string): void {
    const u = this.ui;
    u.loading.hidden = false;
    u.loading.innerHTML = `<div class="mcLoadCard"><p>${msg}</p><button class="mcBtn" type="button">${PAGE_TEXT.retry}</button> <button class="mcBtn" type="button">${PAGE_TEXT.showInvitation}</button></div>`;
    const [retry, show] = u.loading.querySelectorAll('button');
    retry.addEventListener('click', () => { this.exp?.dispose(); this.exp = null; clearPatternCache(); u.loading.innerHTML = `<div class="mcLoadCard"><p>${PAGE_TEXT.loading}</p><div class="mcBar"><span></span></div></div>`; void this.load(); });
    show.addEventListener('click', () => this.reader?.openStatic());
  }

  private fallback(msg: string): void {
    const u = this.ui;
    u.loading.innerHTML = `<div class="mcLoadCard"><p>${msg}</p><button class="mcBtn" type="button">${PAGE_TEXT.showInvitation}</button></div>`;
    u.loading.querySelector('button')!.addEventListener('click', () => this.reader?.openStatic());
    const tick = (): void => { this.reader?.step(1 / 60); requestAnimationFrame(tick); };
    tick();
  }

  // ------------------------------------------------------------------ actions
  start(): void {
    if (!this.exp || this.exp.timeline.beat !== 'intro') return;
    void this.audio?.start();
    this.audio?.play('start');
    this.exp.tap();
    this.ui.start.hidden = true;
    this.controlsAt = this.wall + 2; // controls fade in two seconds after the start tap
    this.stage.focus({ preventScroll: true });
    this.syncUi();
  }

  private tapBeat(): void {
    const exp = this.exp;
    if (!exp || this.pause.paused) return;
    if (exp.timeline.beat === 'intro') { this.start(); return; }
    if (exp.timeline.isTapBeat()) { exp.tap(); this.ui.prompt.hidden = true; }
  }

  /** A tap on the stage counts at a tap beat when it lands on or near the object (generous radius). */
  private stageTap(e: PointerEvent): void {
    const exp = this.exp;
    if (!exp || this.pause.paused || !exp.timeline.isTapBeat() || exp.timeline.beat === 'intro') return;
    const info = this.lastInfo;
    if (info?.target) {
      const r = this.stage.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 2 - 1, y = 1 - ((e.clientY - r.top) / r.height) * 2;
      const dx = (x - info.target.x) * (r.width / 2), dy = (y - info.target.y) * (r.height / 2);
      const radius = Math.max(r.width, r.height) * 0.22;
      if (Math.hypot(dx, dy) > radius) { this.ui.prompt.classList.remove('nudge'); void this.ui.prompt.offsetWidth; this.ui.prompt.classList.add('nudge'); return; }
    }
    this.tapBeat();
  }

  /** Replay (refinement direction, 17 November 2026): back to the idle opening, NOT straight into the journey.
   *  Closes any open letter or attendance panel, resets the journey, camera, hands, props and transient effects,
   *  brings the music back down, hides the journey controls and restores "Step inside". The journey, the audio
   *  fade-up and the two-second controls delay then start from the guest's fresh tap, exactly as on first load.
   *  Safe to call repeatedly. */
  replay(): void {
    if (!this.exp) return;
    this.reader?.forceHide();
    this.rsvp?.reset();
    this.pause.set('user', false);
    this.exp.replay();
    this.audio?.idle();
    this.controlsAt = -1;
    this.ui.end.hidden = true;
    this.endFrame?.set(false, true);
    this.ui.prompt.hidden = true;
    this.ui.start.hidden = false;
    this.replays++;
    this.frame();
    this.ui.startBtn.focus({ preventScroll: true });
  }
  /** Replays requested (checks). */
  replays = 0;

  private async share(): Promise<void> {
    const url = location.href.split('#')[0];
    try {
      if (navigator.share) { await navigator.share({ title: PAGE_TEXT.shareTitle, url }); return; }
      await navigator.clipboard.writeText(url);
      this.toast(PAGE_TEXT.copied);
    } catch { /* cancelled */ }
  }

  private toast(t: string): void { const u = this.ui.toast; u.textContent = t; u.hidden = false; setTimeout(() => (u.hidden = true), 1800); }

  // ------------------------------------------------------------------ frame
  private lastInfo: FrameInfo | null = null;
  private loop = (): void => {
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    const dtReal = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.frameTimes.push(dtReal * 1000); if (this.frameTimes.length > 120) this.frameTimes.shift();
    const exp = this.exp;
    if (!exp) return;
    if (!this.pause.paused) { this.wall += dtReal; exp.advance(dtReal * this.timeScale); }
    this.reader?.step(dtReal);
    this.frame(false);
  };
  /** Behind the open reading letter the room shows only through dimmed, blurred margins: it is rendered at most
   *  READING_FPS times a second there (the fire keeps moving; any explicit frame request renders at once). */
  private lastRender = 0;
  rendersSkipped = 0;

  /** Pose, render and update the overlay for the current moment (also called after a seek: `force` renders). */
  frame(force = true): void {
    const exp = this.exp;
    if (!exp || !this.reader) return;
    const info = exp.pose();
    this.lastInfo = info;
    const now = performance.now();
    const behindLetter = this.reader.interactive && (info.beat === 'reading' || info.beat === 'ending');
    if (force || !behindLetter || now - this.lastRender >= 1000 / READING_FPS) { exp.render(); this.lastRender = now; } else this.rendersSkipped++;
    // audio: fire level by distance and indoors
    const c = exp.camera.position;
    this.audio?.setFireDistance(Math.hypot(c.x - FIREPLACE.x, c.z - BREAST_FRONT), c.z < ROOM.z1);
    // reading view: the live paper fades in over the 3D letter resting on the same rectangle (the handover)
    this.reader.journey(info.enter, info.lowering);
    const staticDim = this.reader.mode === 'static' ? 0.6 : 0;
    this.ui.dim.style.opacity = String(Math.max(info.dim, staticDim));
    this.ui.dim.classList.toggle('blur', info.dim > 0.3 || staticDim > 0);
    this.ui.fade.style.opacity = String(info.fade);
    this.syncUi(info);
  }

  private syncUi(info: FrameInfo | null = this.lastInfo): void {
    const u = this.ui, exp = this.exp, beat: Beat = exp?.timeline.beat ?? 'intro';
    const started = beat !== 'intro';
    const showControls = started && this.controlsAt >= 0 && this.wall >= this.controlsAt;
    u.top.classList.toggle('pre', !showControls);
    const reading = this.reader?.mode !== 'hidden';
    const ending = beat === 'ending';
    u.pauseBtn.hidden = reading || ending || !started;
    const paused = this.pause.has('user');
    u.pauseBtn.innerHTML = paused ? ICON.play : ICON.pause;
    u.pauseBtn.setAttribute('aria-label', paused ? PAGE_TEXT.play : PAGE_TEXT.pause);
    const muted = this.audio?.muted ?? false;
    u.soundBtn.innerHTML = muted ? ICON.muted : ICON.sound;
    u.soundBtn.setAttribute('aria-label', muted ? PAGE_TEXT.soundOff : PAGE_TEXT.soundOn);
    u.soundBtn.setAttribute('aria-pressed', String(!muted));
    u.shareBtn.innerHTML = ICON.share; u.shareBtn.setAttribute('aria-label', PAGE_TEXT.share);
    u.paused.hidden = !paused;
    const rsvpOpen = this.rsvp?.open ?? false;
    u.end.hidden = !ending || reading || rsvpOpen;
    // the ending's Christmas border: in once the ending has settled; aside while a panel is open
    this.endFrame?.set(ending && !reading && !rsvpOpen && (exp?.timeline.t ?? 0) > ENDING_FRAME_AFTER);
    // tap prompts near the object
    const tapBeat = beat === 'awaitPickup' || beat === 'awaitEnvelope';
    u.prompt.hidden = !tapBeat || paused;
    if (tapBeat && info?.target) {
      u.prompt.textContent = beat === 'awaitPickup' ? PAGE_TEXT.tapGift : PAGE_TEXT.tapEnvelope;
      const W = this.stage.offsetWidth, H = this.stage.offsetHeight;
      const x = (info.target.x * 0.5 + 0.5) * W, y = (1 - (info.target.y * 0.5 + 0.5)) * H;
      u.prompt.style.left = `${Math.min(W - 90, Math.max(90, x))}px`;
      u.prompt.style.top = `${Math.min(H - 120, Math.max(80, y - 96))}px`;
    }
    this.root.classList.toggle('mcStarted', started && atOrAfter(beat, 'approachDoor'));
  }

  /** Measure the reading paper's layout and hand it to the 3D letter (its face and resting rectangle), so the
   *  two coincide at the handover. Run after fonts load and on every resize. */
  syncHandover(): void {
    const l = this.reader?.measureHandover();
    if (!l || !this.exp) return;
    this.exp.reveal.letter.setLayout(l);
    const F = PAPER_FRAME;
    this.exp.reveal.rect = { x0: ((l.left - F) / l.stageW) * 2 - 1, x1: ((l.left + l.width + F) / l.stageW) * 2 - 1, yTop: 1 - ((l.top - F) / l.stageH) * 2 };
    this.handoverLayout = l;
  }
  /** The last measured reading layout (checks). */
  handoverLayout: ReturnType<LetterReader['measureHandover']> = null;

  resize(): void {
    const scale = applyFrame(this.root, this.frameMode);
    const w = this.frameMode === 'portrait' ? REFERENCE.width : this.root.clientWidth;
    const h = this.frameMode === 'portrait' ? REFERENCE.height : this.root.clientHeight;
    this.exp?.resize(w, h, devicePixelRatio * scale);
    if (this.exp && this.reader?.mode === 'hidden') this.syncHandover();
    if (this.exp) this.frame();
  }
}
