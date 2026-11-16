// Merry Christmas template: pixel icons for the controls (refinement direction, 16 November 2026: icon-only
// ending controls; Pause, Sound and Share in the same system). Each icon is a small pixel map drawn as crisp
// SVG rectangles (one path), coloured by the button's text colour; decorative (aria-hidden) because every
// button carries its own accessible name.

const MAPS = {
  replay: [
    '....#####...',
    '..##.....#.#',
    '.#........##',
    '#........###',
    '#...........',
    '#...........',
    '#...........',
    '#..........#',
    '.#........#.',
    '..##....##..',
    '....####....',
  ],
  eye: [
    '.....#####.....',
    '...##.....##...',
    '..#...###...#..',
    '.#...#####...#.',
    '#....##.##....#',
    '.#...#####...#.',
    '..#...###...#..',
    '...##.....##...',
    '.....#####.....',
  ],
  attend: [
    '...........##',
    '..........###',
    '.........###.',
    '##......###..',
    '###....###...',
    '.###..###....',
    '..######.....',
    '...####......',
    '....##.......',
  ],
  pause: ['###..###', '###..###', '###..###', '###..###', '###..###', '###..###', '###..###', '###..###', '###..###'],
  play: ['##.......', '####.....', '######...', '########.', '#########', '########.', '######...', '####.....', '##.......'],
  sound: [
    '....#.......',
    '...##...#...',
    '..###....#..',
    '####..#...#.',
    '####...#..#.',
    '####...#..#.',
    '####..#...#.',
    '..###....#..',
    '...##...#...',
    '....#.......',
  ],
  muted: [
    '....#.......',
    '...##.......',
    '..###.......',
    '####..#...#.',
    '####...#.#..',
    '####....#...',
    '####...#.#..',
    '..###.#...#.',
    '...##.......',
    '....#.......',
  ],
  share: [
    '.........##.',
    '.......#####',
    '......#.####',
    '.##..#...##.',
    '#####.......',
    '#####.......',
    '.##..#...##.',
    '......#.####',
    '.......#####',
    '.........##.',
  ],
} as const;

export type IconName = keyof typeof MAPS;

/** An inline SVG for a pixel map (rects merged per row run). */
export function pixelIcon(name: IconName): string {
  const rows = MAPS[name], h = rows.length, w = Math.max(...rows.map((r) => r.length));
  let d = '';
  rows.forEach((r, y) => {
    let x = 0;
    while (x < r.length) {
      if (r[x] !== '#') { x++; continue; }
      let e = x; while (e < r.length && r[e] === '#') e++;
      d += `M${x} ${y}h${e - x}v1h${x - e}z`;
      x = e;
    }
  });
  return `<svg viewBox="-1 -1 ${w + 2} ${h + 2}" aria-hidden="true" shape-rendering="crispEdges" focusable="false"><path d="${d}"/></svg>`;
}
