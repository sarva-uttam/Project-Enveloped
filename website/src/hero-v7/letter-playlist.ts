// Hero letter-video playlist (prototype v7). ILLUSTRATIVE FOOTAGE ONLY: these owner-supplied clips decorate the hero
// letter; they are not template previews and must never be presented as available templates (template previews live
// in the catalogue, src/content/catalogue.ts).
//
// Two video elements share the letter: the active one is visible; the standby one prepares the next clip while the
// current one plays. The switch happens only when told the letter is concealed (envelope closed, letter inside), and
// only if the next clip has decoded its first frame. Otherwise the current clip (or its still) is reused and the next
// is tried again at the following closed pause. At most the current and the next clip are ever loaded.
export interface LetterClip {
  id: string;
  /** Short description for the code and the docs (the video itself is decorative and hidden from assistive tech). */
  label: string;
  webm: string;
  mp4: string;
  /** Meaningful still (the invitation wording): reduced motion, no script, failed video. */
  poster: string;
  /** First frame: shown while a clip is about to start, so the start never jumps. */
  first: string;
  /** CSS object-position: which part of the portrait frame the letter opening shows. */
  focus: string;
}

const clip = (id: string, label: string, posterName = `${id}-poster`, firstName = `${id}-first`, focus = '50% 30%'): LetterClip => ({
  id, label, focus,
  webm: `/media/hero-letter/${id}.webm`, mp4: `/media/hero-letter/${id}.mp4`,
  poster: `/media/hero-letter/${posterName}.webp`, first: `/media/hero-letter/${firstName}.webp`,
});

/** Configurable order. Add, remove or reorder entries here; files are produced as in tools/hero-letter-video. */
export const LETTER_PLAYLIST: readonly LetterClip[] = [
  clip('letter', 'Lantern passage, "You\'re Invited" sign, lanterns over the sea'),
  clip('garden', 'Blossom garden, "You\'re Invited / Something beautiful awaits", palace and lanterns', undefined, undefined, '50% 24%'),
  clip('ballroom', 'Ballroom doors open, "Your presence is requested", chandeliers', undefined, undefined, '50% 22%'),
  clip('skyland', 'Path through clouds to a floating castle, "Join us somewhere magical", fireworks', undefined, undefined, '50% 22%'),
];

export interface LetterPlayer {
  /** The visible video element. */
  active(): HTMLVideoElement;
  activeClip(): LetterClip;
  /** Clip ids that have been given to a video element so far (for checks: never more than current + next ahead). */
  requested(): string[];
  /** Start loading the current clip (call once animation is allowed). */
  load(): void;
  /** Start preparing the next available clip on the standby element. */
  prepareNext(): void;
  /** The letter is fully concealed: switch to the prepared next clip if it is ready, else rewind the current one. */
  concealed(): void;
  play(): void;
  pause(): void;
  ended(): boolean;
  failed(): boolean;
  ready(): boolean;
  playing(): boolean;
}

export function createLetterPlayer(videos: [HTMLVideoElement, HTMLVideoElement], clips: readonly LetterClip[] = LETTER_PLAYLIST): LetterPlayer {
  let [a, b] = videos;
  let cur = 0, next = -1, nextReady = false;
  const failed = new Set<number>();
  const elFailed = new WeakMap<HTMLVideoElement, boolean>();
  const requested: string[] = [];

  function assign(el: HTMLVideoElement, i: number) {
    const c = clips[i];
    el.replaceChildren();
    for (const [src, type] of [[c.webm, 'video/webm'], [c.mp4, 'video/mp4']] as const) {
      const s = document.createElement('source'); s.src = src; s.type = type;
      // A source error event does not bubble to the video; the last source failing means the clip is unavailable.
      if (type === 'video/mp4') s.addEventListener('error', () => { elFailed.set(el, true); if (el === b && next === i) { failed.add(i); nextReady = false; } });
      el.appendChild(s);
    }
    el.poster = c.first;
    el.style.backgroundImage = `url('${c.first}')`;
    el.style.objectPosition = c.focus;
    el.style.backgroundPosition = c.focus;
    elFailed.set(el, false);
    el.preload = 'auto';
    requested.push(c.id);
    try { el.load(); } catch { elFailed.set(el, true); }
  }
  function release(el: HTMLVideoElement) {
    el.pause(); el.replaceChildren(); el.removeAttribute('src');
    try { el.load(); } catch { /* nothing to release */ }
  }
  const show = () => { a.classList.remove('e7__video--standby'); b.classList.add('e7__video--standby'); };
  let loaded = false;

  return {
    active: () => a,
    activeClip: () => clips[cur],
    requested: () => [...requested],
    load() { if (loaded) return; loaded = true; assign(a, cur); show(); },
    prepareNext() {
      if (clips.length < 2 || next !== -1) return;
      for (let k = 1; k < clips.length; k++) {
        const j = (cur + k) % clips.length;
        if (failed.has(j)) continue;
        next = j; nextReady = false;
        b.addEventListener('loadeddata', () => { if (next === j && b.readyState >= 2) nextReady = true; }, { once: true });
        assign(b, j);
        return;
      }
    },
    concealed() {
      a.pause();
      if (next !== -1 && nextReady && !elFailed.get(b) && b.readyState >= 2) {
        if (b.currentTime !== 0) { try { b.currentTime = 0; } catch { /* at the start */ } }   // never a needless seek
        const old = a; a = b; b = old; cur = next; next = -1; nextReady = false;
        show();
        release(b);
        return;
      }
      if (next !== -1 && elFailed.get(b)) { next = -1; release(b); }   // unavailable: try the one after it next time
      else if (next !== -1) { /* still loading: keep preparing it, reuse the current clip this time */ }
      try { a.currentTime = 0; } catch { /* not loaded: its still stays */ }
    },
    play() {
      if (elFailed.get(a)) return;
      const p = a.play();
      if (p && typeof p.catch === 'function') p.catch(() => { elFailed.set(a, true); });
    },
    pause() { if (!a.paused) a.pause(); },
    ended: () => a.ended,
    failed: () => !!elFailed.get(a) || !!a.error,
    ready: () => !a.seeking,
    playing: () => !a.paused && !a.ended,
  };
}

