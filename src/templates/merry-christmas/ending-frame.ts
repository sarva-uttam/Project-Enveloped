// Merry Christmas template: the Christmas border that closes the journey (refinement direction, 17 November
// 2026: "the final fireside scene should clearly feel like the journey has concluded"). A light interface
// overlay, not scene geometry: pixel-art SVG drawn in code after the supplied reference sheets (garland,
// holly and berries, cranberry bows with gold edging, brass bells, warm lights), around the portrait's edges.
//
//  - restrained: garland strips about 5 % of the width per side, a bow at the top centre (Sound and Share keep
//    the top-right corner), holly and bells at the bottom corners; the centre, the fire and the three ending
//    controls stay clear; inset by the safe areas
//  - calm: the warm lights are static (no twinkle: nothing small sparkles or flickers)
//  - comes in gently once the ending has settled; stands aside while the letter or the attendance
//    demonstration is open; gone on replay
// Template-specific decoration: the workflow's reusable rule is only "a template may close with its own
// ending frame" (docs/templates/TEMPLATE-WORKFLOW.md).

const PAL: Record<string, string> = {
  g: '#1d5229', G: '#2f7a3e', l: '#4f9a4a', r: '#c41e2c', R: '#ff6060', c: '#8e1426', C: '#b8283a', d: '#5a0c18',
  y: '#e2b452', Y: '#f7dc8c', b: '#a8772a', w: '#fff0b0', k: '#3c2410',
};

/** Garland tile (horizontal, top edge): needles, a berry pair, one warm light; '.' is clear. */
const GARLAND = [
  'gGgGlGgGgGlGgGgGgGlGgGgG',
  'GgGlGgGgGgGlGgGgGlGgGgGl',
  'gGlGgrRgGgGgGlGgGgGgwGlG',
  'lGgGgrrGgGlGgGgGlGgGyGgl',
  'gG.GlGgG.gGlGgG.GgGgG.gG',
  '.g..G.g...g.G.g...g..G..',
  '....g.......l.......g...',
];

/** Cranberry bow with gold edging (top corners). */
const BOW = [
  '..cc..........cc..',
  '.cCCc........cCCc.',
  'cCYCCc......cCCYCc',
  'cCCCCCc.yy.cCCCCCc',
  'cCCCCCCcyYcCCCCCCc',
  '.cCCCCCcyycCCCCCc.',
  '..dccccCddCccccd..',
  '....dd.cCCc.dd....',
  '......cCddCc......',
  '.....cCd..dCc.....',
  '....cCd....dCc....',
  '....cd......dc....',
  '.....d......d.....',
];

/** Holly sprig with two brass bells (bottom corners). */
const BELLS = [
  '..gG.......Gg.....',
  '.gGGg.rR.gGGg.....',
  'gGlGGgrrgGGlGg....',
  '.gGGg.kk.gGGg.....',
  '..g..kyyk..g......',
  '....kyYyyk.kyyk...',
  '....kYyyyk.kYyyk..',
  '...kYyyyyykYyyyyk.',
  '...kyyyyyykyyyyyk.',
  '..kbbbbbbbbbbbbbbk',
  '......by.....by...',
];

function svg(rows: readonly string[], ns = false): string {
  const h = rows.length, w = Math.max(...rows.map((r) => r.length));
  let body = '';
  for (const ch of Object.keys(PAL)) {
    let d = '';
    rows.forEach((r, y) => { let x = 0; while (x < r.length) { if (r[x] !== ch) { x++; continue; } let e = x; while (e < r.length && r[e] === ch) e++; d += `M${x} ${y}h${e - x}v1h${x - e}z`; x = e; } });
    if (d) body += `<path fill="${PAL[ch]}" d="${d}"/>`;
  }
  return `<svg${ns ? ' xmlns="http://www.w3.org/2000/svg"' : ''} viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${body}</svg>`;
}
const transpose = (rows: readonly string[]): string[] => Array.from({ length: Math.max(...rows.map((r) => r.length)) }, (_, x) => rows.map((r) => r[x] ?? '.').join(''));
const dataUri = (s: string): string => `url("data:image/svg+xml;utf8,${encodeURIComponent(s)}")`;

/** Art pixel size (CSS px) of the frame. */
export const FRAME_PX = 3;

export class EndingFrame {
  readonly el: HTMLElement;
  private on = false;
  constructor(container: HTMLElement) {
    const el = document.createElement('div');
    el.className = 'mcFrame';
    el.setAttribute('aria-hidden', 'true');
    const P = FRAME_PX, tw = GARLAND[0].length * P, th = GARLAND.length * P;
    el.style.setProperty('--fr-top', dataUri(svg(GARLAND, true)));
    el.style.setProperty('--fr-side', dataUri(svg(transpose(GARLAND), true)));
    el.style.setProperty('--fr-tw', `${tw}px`); el.style.setProperty('--fr-th', `${th}px`);
    el.innerHTML = `<i class="frE frT"></i><i class="frE frB"></i><i class="frE frL"></i><i class="frE frR"></i>`
      + `<b class="frC frTop">${svg(BOW)}</b><b class="frC frBL">${svg(BELLS)}</b><b class="frC frBR">${svg(BELLS)}</b>`;
    container.append(el);
    this.el = el;
  }
  /** Shown (fades in over CSS's transition) or not; `instant` changes without the fade (replay). */
  set(show: boolean, instant = false): void {
    if (show === this.on && !instant) return;
    this.on = show;
    this.el.classList.toggle('instant', instant);
    this.el.classList.toggle('on', show);
  }
  get shown(): boolean { return this.on; }
}
