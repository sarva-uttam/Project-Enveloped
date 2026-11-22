// Screen-control symbols for the circular medallions (owner's medallion reference sheets, 22 November 2026): smooth
// shapes on a 100-unit face, drawn with three classes so one drawing serves the symbol and its soft shadow:
//   f  filled ivory shape    s  ivory stroke (round caps)    c / cs  face-coloured cut-outs (fill / stroke)
// Proportions follow the sheets: an almond eye with a ringed iris, a rounded play triangle, an open circular
// arrow with its head at the upper right, an envelope with a tick badge, a speaker with three waves.
export type IconName = 'close' | 'eye' | 'play' | 'replay' | 'rsvp' | 'pause' | 'sound' | 'muted' | 'share' | 'explore' | 'guided';

const ICONS: Record<IconName, string> = {
  close: '<path class="s" d="M35 35L65 65M65 35L35 65" style="stroke-width:8"/>',
  eye: '<path class="f" d="M16 50C28.5 31.5 71.5 31.5 84 50C71.5 68.5 28.5 68.5 16 50Z"/><circle class="c" cx="50" cy="50" r="13.5"/><circle class="f" cx="50" cy="50" r="6.8"/>',
  play: '<path class="f" d="M40.5 29.6C37.4 27.8 35 29.2 35 32.8V67.2C35 70.8 37.4 72.2 40.5 70.4L69.6 53.4C72.7 51.6 72.7 48.4 69.6 46.6Z"/>',
  pause: '<rect class="f" x="34" y="29" width="11.5" height="42" rx="5.5"/><rect class="f" x="54.5" y="29" width="11.5" height="42" rx="5.5"/>',
  replay: '<path class="s" d="M68.4 59.2A19.5 19.5 0 1 1 59.6 34.8" style="stroke-width:9.5"/><path class="f" d="M63.6 25.6L71.3 41.8L53.6 43.6Z" style="stroke-linejoin:round"/>',
  rsvp: '<rect class="f" x="17" y="30" width="52" height="37" rx="4.5"/><path class="cs" d="M20.5 33.5L43 51L65.5 33.5" style="stroke-width:3.6"/><circle class="c" cx="67" cy="64.5" r="17"/><circle class="f" cx="67" cy="64.5" r="13.5"/><path class="cs" d="M60.4 64.6L65.2 69.4L73.8 59.8" style="stroke-width:3.8"/>',
  sound: '<path class="f" d="M22.5 41.5H33L47.5 29.5V70.5L33 58.5H22.5Q19 58.5 19 55V45Q19 41.5 22.5 41.5Z"/><path class="s" d="M56.5 42.5Q61 50 56.5 57.5" style="stroke-width:5.5"/><path class="s" d="M64 36Q72.5 50 64 64" style="stroke-width:5.5"/><path class="s" d="M71.5 29.5Q83.5 50 71.5 70.5" style="stroke-width:5.5"/>',
  muted: '<path class="f" d="M22.5 41.5H33L47.5 29.5V70.5L33 58.5H22.5Q19 58.5 19 55V45Q19 41.5 22.5 41.5Z"/><path class="s" d="M58 41L76 59M76 41L58 59" style="stroke-width:6"/>',
  share: '<path class="s" d="M37 50L63 33.5M37 50L63 66.5" style="stroke-width:6"/><circle class="f" cx="64" cy="32.5" r="9"/><circle class="f" cx="35.5" cy="50" r="9"/><circle class="f" cx="64" cy="67.5" r="9"/>',
  // navigation: a joystick (switch to exploring freely) and footprints along a dotted path (back to the guided walk)
  explore: '<ellipse class="f" cx="50" cy="68" rx="21" ry="7.5"/><rect class="f" x="46.5" y="38" width="7" height="30" rx="3.5"/><circle class="f" cx="50" cy="35" r="11"/>',
  guided: '<path class="s" d="M27 74Q40 62 47 52T70 27" style="stroke-width:4.5;stroke-dasharray:0.1 8.5"/><ellipse class="f" cx="38" cy="45" rx="6.5" ry="9.5" transform="rotate(-18 38 45)"/><circle class="f" cx="41.5" cy="32.5" r="2.6"/><ellipse class="f" cx="61" cy="62" rx="6.5" ry="9.5" transform="rotate(18 61 62)"/><circle class="f" cx="58" cy="49.5" r="2.6"/>',
};

export const iconMarkup = (name: IconName): string => ICONS[name];
