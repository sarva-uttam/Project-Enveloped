// The hero animation: the supplied ivory-and-gold envelope, cleaned (no glitch frames, no lettering), keyed off its
// green screen and baked onto the hero paper colour (tools/hero-video). It is an opaque video on purpose: alpha video
// is not reliable across browsers, so the frame already matches the page and its outer band is faded by a CSS mask.
//
// Behaviour:
// - a still image (the loop's first frame) is always in the page, so nothing is blank if playback fails;
// - the video fades in only once it is actually playing; if play() is refused (data saver, low power) the still stays;
// - it is muted, has no controls and never plays sound;
// - it pauses when off screen or when the tab is hidden, and resumes from where it was after visiting another page;
// - under reduced motion no video is requested at all and the settled (open) still is shown instead.
import { prefersReducedMotion } from '../lib/dom';

const MEDIA = '/media/hero/hero-envelope';
const W = 692;
const H = 676;

/** Playback position kept across page visits, so returning home does not replay the entrance from the start. */
let resumeAt = 0;

export function heroStage(): string {
  const still = prefersReducedMotion() ? `${MEDIA}-open.webp` : `${MEDIA}-closed.webp`;
  return `<div class="hero-stage" data-hero-stage>
    <div class="hero-media" aria-hidden="true" data-hero-media>
      <img class="hero-media__still" src="${still}" width="${W}" height="${H}" alt="" fetchpriority="high" decoding="async">
    </div>
  </div>`;
}

export function mountHero(root: HTMLElement): () => void {
  const media = root.querySelector<HTMLElement>('[data-hero-media]');
  if (!media || prefersReducedMotion()) return () => {};

  const video = document.createElement('video');
  video.className = 'hero-media__video';
  // muted must be set as a property and an attribute before any source, or mobile browsers refuse autoplay.
  video.muted = true;
  video.defaultMuted = true;
  video.setAttribute('muted', '');
  video.playsInline = true;
  video.setAttribute('playsinline', '');
  video.loop = true;
  video.preload = 'auto';
  video.disablePictureInPicture = true;
  video.setAttribute('disableremoteplayback', '');
  video.setAttribute('aria-hidden', 'true');
  video.tabIndex = -1;
  video.width = W;
  video.height = H;
  video.innerHTML = `<source src="${MEDIA}.webm" type="video/webm"><source src="${MEDIA}.mp4" type="video/mp4">`;
  media.append(video);

  let inView = true;
  let disposed = false;
  const shouldPlay = () => inView && document.visibilityState === 'visible' && !disposed;
  const sync = () => {
    if (shouldPlay()) video.play().catch(() => undefined); // refused: the still image simply stays
    else if (!video.paused) video.pause();
  };

  video.addEventListener('loadedmetadata', () => {
    if (resumeAt > 0 && resumeAt < video.duration) video.currentTime = resumeAt;
  }, { once: true });
  video.addEventListener('playing', () => media.classList.add('is-playing'));
  video.addEventListener('error', () => media.classList.remove('is-playing'), true);

  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }, { threshold: 0.05 })
    : null;
  io?.observe(media);
  document.addEventListener('visibilitychange', sync);
  sync();

  return () => {
    disposed = true;
    if (video.readyState > 0) resumeAt = video.currentTime;
    io?.disconnect();
    document.removeEventListener('visibilitychange', sync);
    video.pause();
    video.querySelectorAll('source').forEach((s) => s.remove());
    video.removeAttribute('src');
    video.load(); // release the decoder and connection
  };
}

