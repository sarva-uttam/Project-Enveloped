// Screen-control icons: one pixel family on a 24-unit grid with two-unit strokes, drawn in the button's icon
// colour (CSS `--b-icon`). Each is SVG markup placed inside the button face (see button.ts). Separate from the
// production Merry Christmas icons (src/templates/merry-christmas/icons.ts), which follow a different sheet.
export type IconName = 'eye' | 'play' | 'replay' | 'rsvp' | 'pause' | 'sound' | 'muted' | 'share';

const r = (x: number, y: number, w: number, h: number): string => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`;

const ICONS: Record<IconName, string> = {
  eye: [r(8, 6, 8, 2), r(5, 8, 3, 2), r(16, 8, 3, 2), r(3, 10, 2, 4), r(19, 10, 2, 4), r(5, 14, 3, 2), r(16, 14, 3, 2), r(8, 16, 8, 2), r(10, 9, 4, 6), r(9, 10, 6, 4)].join(''),
  play: '<polygon points="8,5 19,12 8,19"/>',
  // a circular arrow, open at the upper right, with the head pointing clockwise
  replay: [r(8, 4, 6, 2), r(5, 6, 3, 2), r(4, 8, 2, 8), r(5, 16, 3, 2), r(8, 18, 8, 2), r(16, 16, 3, 2), r(18, 12, 2, 4), '<polygon points="13,1 20,6 13,10"/>'].join(''),
  // an envelope with a tick at its lower right (the tick sits on a patch of the face colour)
  rsvp: [r(2, 5, 16, 2), r(2, 15, 16, 2), r(2, 5, 2, 12), r(16, 5, 2, 12), r(4, 7, 2, 2), r(6, 9, 2, 2), r(8, 10, 4, 2), r(12, 9, 2, 2), r(14, 7, 2, 2),
    '<rect class="bCut" x="12" y="12" width="11" height="10"/>', r(13, 16, 2, 2), r(15, 18, 2, 2), r(17, 16, 2, 2), r(19, 14, 2, 2)].join(''),
  pause: [r(7, 5, 3, 14), r(14, 5, 3, 14)].join(''),
  sound: [r(3, 9, 4, 6), '<polygon points="7,9 12,4 12,20 7,15"/>', r(14, 10, 2, 4), r(16, 7, 2, 2), r(18, 9, 2, 6), r(16, 15, 2, 2)].join(''),
  muted: [r(3, 9, 4, 6), '<polygon points="7,9 12,4 12,20 7,15"/>', r(14, 9, 2, 2), r(18, 9, 2, 2), r(16, 11, 2, 2), r(14, 13, 2, 2), r(18, 13, 2, 2)].join(''),
  share: [r(15, 3, 5, 5), r(3, 10, 5, 5), r(15, 16, 5, 5), r(8, 10, 2, 2), r(10, 9, 2, 2), r(12, 8, 3, 2), r(8, 13, 2, 2), r(10, 14, 2, 2), r(12, 15, 3, 2)].join(''),
};

export const iconMarkup = (name: IconName): string => ICONS[name];
