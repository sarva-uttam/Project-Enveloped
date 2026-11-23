// The supplied Christmas stationery frame as a separate decorative layer over the full-size scene. It never takes
// input (pointer-events: none) and its opening is genuinely transparent (cleaned asset, see docs).
//
// Responsive treatment without stretching ornaments: the frame is drawn as a nine-slice border image at one
// uniform scale `u` (source px -> CSS px; the frame fits the screen's narrower dimension). The four corner
// slices hold the corner arrangements unchanged; the edge slices are plain strips (evergreen felt, gold edging,
// red line) that tile to any length. The top-centre star and the bottom-centre holly were lifted out of the
// edge strips into their own images and are placed at the centre at the same scale.
import baseUrl from './assets/frame-base.png';
import starUrl from './assets/frame-star.png';
import hollyUrl from './assets/frame-holly.png';

/** Source geometry (px in the supplied 885 x 1778 image). */
export const FRAME_SOURCE = {
  width: 885, height: 1778,
  /** Nine-slice lines: corners include the full corner arrangements and the ends of the red lines. */
  slice: { top: 200, right: 230, bottom: 220, left: 230 },
  /** The transparent opening (inside the inner gold edge). */
  opening: { left: 85, top: 128, right: 85, bottom: 146 },
  star: { x: 397, y: 28, w: 92, h: 86 },
  holly: { x: 372, y: 1648, w: 142, h: 102 },
} as const;

export class DecorativeFrame {
  readonly root = document.createElement('div');
  private readonly host: HTMLElement;

  constructor(host: HTMLElement) {
    this.host = host;
    const S = FRAME_SOURCE, cx = S.width / 2;
    this.root.className = 'xcFrame';
    this.root.setAttribute('aria-hidden', 'true');
    const base = document.createElement('div');
    base.className = 'xcFrameBase';
    base.style.borderImageSource = `url("${baseUrl}")`;
    base.style.borderImageSlice = `${S.slice.top} ${S.slice.right} ${S.slice.bottom} ${S.slice.left}`;
    const star = new Image(), holly = new Image();
    star.src = starUrl; holly.src = hollyUrl; star.alt = holly.alt = '';
    star.className = 'xcFrameStar'; holly.className = 'xcFrameHolly';
    star.style.cssText = `width:calc(${S.star.w} * var(--fu)); left:calc(50% + ${S.star.x - cx} * var(--fu)); top:calc(${S.star.y} * var(--fu))`;
    holly.style.cssText = `width:calc(${S.holly.w} * var(--fu)); left:calc(50% + ${S.holly.x - cx} * var(--fu)); bottom:calc(${S.height - S.holly.y - S.holly.h} * var(--fu))`;
    this.root.append(base, star, holly);
  }

  /** Uniform scale for a stage of w x h CSS px; publishes `--fu` and the opening insets (`--fo-*`) on the host,
   *  so the screen controls can keep clear of the ornament. */
  resize(w: number, h: number): number {
    const S = FRAME_SOURCE, u = Math.min(w / S.width, h / S.height), st = this.host.style;
    st.setProperty('--fu', `${u}px`);
    st.setProperty('--fo-top', `${S.opening.top * u}px`);
    st.setProperty('--fo-side', `${S.opening.left * u}px`);
    st.setProperty('--fo-bottom', `${S.opening.bottom * u}px`);
    return u;
  }

  set opacity(v: number) { this.root.style.opacity = String(v); this.root.style.visibility = v <= 0 ? 'hidden' : 'visible'; }
}
