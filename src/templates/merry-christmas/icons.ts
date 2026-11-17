// Merry Christmas template: pixel-art interface buttons (refinement direction, 17 November 2026: follow the
// supplied "Christmas pixel icon reference sheet"). Each control is one inline SVG drawn on a 24 x 24 art-pixel
// grid with crisp edges: a dark offset shadow, a stepped gold border with a lighter top-left edge, a cranberry
// face with a darker lower band, an ivory symbol with a small gold highlight, and a holly sprig (two leaves,
// two berries) on the top-right corner. Built in code (no image files, no copy of the sheet): the sheet's cream
// background and neighbouring symbols can never appear in a button. Decorative (aria-hidden): every button
// carries its own accessible name. Pressed, toggled, focused and disabled states are styled in page.css.

/** Symbols: '#' ivory, 'o' gold (the attendance check's ring). Up to 16 x 14, centred on the face. */
const MAPS = {
  pause: [
    '###...###',
    '###...###',
    '###...###',
    '###...###',
    '###...###',
    '###...###',
    '###...###',
    '###...###',
    '###...###',
    '###...###',
  ],
  play: [
    '##.......',
    '####.....',
    '######...',
    '########.',
    '#########',
    '#########',
    '########.',
    '######...',
    '####.....',
    '##.......',
  ],
  sound: [
    '.....#.....#..',
    '....##..#...#.',
    '...###...#..#.',
    '#####.#..#...#',
    '#####..#..#..#',
    '#####..#..#..#',
    '#####.#..#...#',
    '...###...#..#.',
    '....##..#...#.',
    '.....#.....#..',
  ],
  muted: [
    '.....#........',
    '....##........',
    '...###........',
    '#####..#...#..',
    '#####...#.#...',
    '#####....#....',
    '#####...#.#...',
    '...###.#...#..',
    '....##........',
    '.....#........',
  ],
  share: [
    '..........###.',
    '.........#####',
    '.......#######',
    '.###..#..#####',
    '#####.....###.',
    '#####.........',
    '#####.....###.',
    '.###..#..#####',
    '.......#######',
    '.........#####',
    '..........###.',
  ],
  replay: [
    '.....######...',
    '...##......#.#',
    '..#.........##',
    '.#.........###',
    '#.............',
    '#.............',
    '#.............',
    '#.............',
    '.#..........#.',
    '..#........#..',
    '...##....##...',
    '.....####.....',
  ],
  eye: [
    '.....######.....',
    '...##......##...',
    '..#....##....#..',
    '.#....####....#.',
    '#....######....#',
    '#....######....#',
    '.#....####....#.',
    '..#....##....#..',
    '...##......##...',
    '.....######.....',
  ],
  attend: [
    '##############..',
    '###........###..',
    '#.##......##.#..',
    '#...##..##...#..',
    '#.....##.....#..',
    '#...........ooooo',
    '#..........o....o',
    '#..........o...#o',
    '##########.o.##.o',
    '...........o#...o',
    '............ooooo',
  ],
  close: [
    '##......##',
    '###....###',
    '.###..###.',
    '..######..',
    '...####...',
    '...####...',
    '..######..',
    '.###..###.',
    '###....###',
    '##......##',
  ],
} as const;

export type IconName = keyof typeof MAPS;

const C = { shadow: '#3c0710', goldDark: '#a8772a', gold: '#e2b452', goldLight: '#f7dc8c', face: '#8e1426', faceDark: '#741020', ivory: '#fbf0dc', leaf: '#2f7a3e', leafDark: '#1d5229', berry: '#d8232f', berryLight: '#ff6a6a' } as const;

/** Run-length rects for every cell of `rows` equal to `ch`, offset by (ox, oy). */
function rects(rows: readonly string[], ch: string, ox: number, oy: number): string {
  let d = '';
  rows.forEach((r, y) => {
    let x = 0;
    while (x < r.length) {
      if (r[x] !== ch) { x++; continue; }
      let e = x; while (e < r.length && r[e] === ch) e++;
      d += `M${ox + x} ${oy + y}h${e - x}v1h${x - e}z`;
      x = e;
    }
  });
  return d;
}

/** A stepped (two-pixel corner) rectangle path from (x, y), w x h. */
function stepped(x: number, y: number, w: number, h: number): string {
  return `M${x + 2} ${y}h${w - 4}v1h1v1h1v${h - 4}h-1v1h-1v1h${-(w - 4)}v-1h-1v-1h-1v${-(h - 4)}h1v-1h1z`;
}

/** The symbol alone (ivory pixels), e.g. for compact uses. */
export function pixelIcon(name: IconName): string {
  const rows = MAPS[name], h = rows.length, w = Math.max(...rows.map((r) => r.length));
  return `<svg viewBox="-1 -1 ${w + 2} ${h + 2}" aria-hidden="true" shape-rendering="crispEdges" focusable="false"><path fill="currentColor" d="${rects(rows, '#', 0, 0)}"/></svg>`;
}

/** A complete pixel-art button face (24 x 24 art pixels) for `name`. `holly` adds the corner sprig. */
export function pixelButton(name: IconName, holly = true): string {
  const rows = MAPS[name], h = rows.length, w = Math.max(...rows.map((r) => r.length));
  const ox = Math.round((22 - w) / 2), oy = Math.round((22 - h) / 2) + 1;
  // gold highlight on the symbol's first lit pixel run (its top-left), as on the sheet's symbols
  const first = rows.findIndex((r) => r.includes('#')), fx = rows[first].indexOf('#');
  const sprig = holly
    ? `<g class="pbHolly"><path fill="${C.leafDark}" d="M17 0h3v1h1v1h-1v1h-2v-1h-1zM21 0h2v1h1v2h-2v-1h-1z"/><path fill="${C.leaf}" d="M18 0h2v1h-2zM21 1h2v1h-2z"/><path fill="${C.berry}" d="M19 2h2v2h-2zM21 3h2v2h-2z"/><path fill="${C.berryLight}" d="M19 2h1v1h-1zM21 3h1v1h-1z"/></g>`
    : '';
  return `<svg class="pb" viewBox="0 0 24 24" aria-hidden="true" shape-rendering="crispEdges" focusable="false">`
    + `<path class="pbShadow" fill="${C.shadow}" d="${stepped(2, 2, 22, 22)}"/>`
    + `<path class="pbRim" fill="${C.goldDark}" d="${stepped(0, 0, 22, 22)}"/>`
    + `<path fill="${C.gold}" d="${stepped(0, 0, 21, 21)}"/>`
    + `<path fill="${C.goldLight}" d="M2 0h17v1h-17zM0 2h1v17h-1z"/>`
    + `<path class="pbFace" fill="${C.face}" d="${stepped(2, 2, 18, 18)}"/>`
    + `<path class="pbFaceLow" fill="${C.faceDark}" d="M3 14h16v4h-1v1h-14v-1h-1z"/>`
    + `<path class="pbSym" fill="${C.ivory}" d="${rects(rows, '#', ox, oy)}"/>`
    + `<path fill="${C.gold}" d="${rects(rows, 'o', ox, oy)}"/>`
    + (first >= 0 ? `<path fill="${C.goldLight}" d="M${ox + fx} ${oy + first}h1v1h-1z"/>` : '')
    + sprig
    + `</svg>`;
}
