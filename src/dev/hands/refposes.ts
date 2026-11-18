// Hands demo: the reference poses compared in the review (timestamp-labelled), and an optional local video
// viewer. The owner may pick either reference MP4 from their own disk; it is played from a local object URL
// only: the footage is never served, copied or bundled. Demo-only.
export interface RefPose { ref: 'A' | 'B'; t: number; pose: string; clip: string; at: number }

/** Same poses and times as e2e/hands-review.mjs (compare/model-*.png) and the comparison sheets. */
export const REF_POSES: RefPose[] = [
  { ref: 'A', t: 0.04, pose: 'loose claw', clip: 'openSpread', at: 0.1 },
  { ref: 'A', t: 1.0, pose: 'spread', clip: 'openSpread', at: 1.3 },
  { ref: 'A', t: 2.0, pose: 'fist', clip: 'curlReopen', at: 0.5 },
  { ref: 'A', t: 4.5, pose: 'palms down, fingers inward', clip: 'wristRotation', at: 0.74 },
  { ref: 'A', t: 5.0, pose: 'palms to the camera', clip: 'wristRotation', at: 1.5 },
  { ref: 'B', t: 0.04, pose: 'resting beside the box', clip: 'fullSequence', at: 0.3 },
  { ref: 'B', t: 1.5, pose: 'reaching', clip: 'fullSequence', at: 1.5 },
  { ref: 'B', t: 2.5, pose: 'gripping the sides', clip: 'fullSequence', at: 2.6 },
  { ref: 'B', t: 4.5, pose: 'holding up', clip: 'fullSequence', at: 4.6 },
  { ref: 'B', t: 7.0, pose: 'lowered, still gripping', clip: 'fullSequence', at: 7.1 },
  { ref: 'B', t: 7.75, pose: 'releasing', clip: 'fullSequence', at: 7.75 },
];

export const REF_FILES = { A: 'gemini_generated_video_a05a9db7.mp4', B: 'gemini_generated_video_62d5a376.mp4' } as const;

/** A small floating viewer for a locally chosen reference video (nothing leaves the browser). */
export class LocalReference {
  readonly box = document.createElement('figure');
  private readonly video = document.createElement('video');
  private readonly caption = document.createElement('figcaption');
  private urls: Partial<Record<'A' | 'B', string>> = {};
  constructor() {
    this.box.className = 'hpRef';
    this.box.hidden = true;
    this.video.muted = true;
    this.video.playsInline = true;
    this.video.setAttribute('aria-label', 'Reference video frame (local file)');
    const close = document.createElement('button');
    close.type = 'button'; close.textContent = 'Close'; close.addEventListener('click', () => { this.box.hidden = true; });
    this.box.append(this.video, this.caption, close);
    document.body.append(this.box);
  }
  /** Remember a locally chosen file for reference A or B. */
  setFile(ref: 'A' | 'B', f: File): void {
    if (this.urls[ref]) URL.revokeObjectURL(this.urls[ref]!);
    this.urls[ref] = URL.createObjectURL(f);
  }
  has(ref: 'A' | 'B'): boolean { return !!this.urls[ref]; }
  /** Show the reference frame at t seconds (if that reference file was chosen). */
  show(p: RefPose): void {
    const url = this.urls[p.ref];
    if (!url) return;
    this.caption.textContent = `Reference ${p.ref} ${p.t.toFixed(2)} s (generated video): ${p.pose}`;
    this.box.hidden = false;
    const seek = (): void => { this.video.currentTime = p.t; };
    if (this.video.src !== url) { this.video.src = url; this.video.addEventListener('loadeddata', seek, { once: true }); } else seek();
  }
}
