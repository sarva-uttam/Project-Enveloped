// Inline icons (stroke-based, currentColor). Decorative: callers provide accessible labels.
const svg = (body: string, extra = '') => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"${extra}>${body}</svg>`;

export const ICON = {
  heart: svg('<path d="M12 20.3s-7.6-4.6-9.2-9.4C1.7 7.4 3.9 4.2 7.3 4.2c2 0 3.6 1.1 4.7 2.8 1.1-1.7 2.7-2.8 4.7-2.8 3.4 0 5.6 3.2 4.5 6.7-1.6 4.8-9.2 9.4-9.2 9.4z" class="heart-path"/>'),
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  user: svg('<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.2-3.7 4-5.6 7.5-5.6s6.3 1.9 7.5 5.6"/>'),
  chat: svg('<path d="M4.5 18.5l1.1-3.3A7.6 7.6 0 1 1 8.7 18z"/><path d="M9 10.5h6M9 13.5h4"/>'),
  envelope: svg('<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.8 6.5L12 13l8.2-6.5"/>'),
  arrowLeft: svg('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
  arrowRight: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  filter: svg('<path d="M4 6h16M7 12h10M10 18h4"/>'),
  check: svg('<path d="M5 12.5l4.2 4.2L19 7"/>'),
  external: svg('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  sparkle: svg('<path d="M12 3l1.8 5.6L19.5 10l-5.7 1.6L12 17l-1.8-5.4L4.5 10l5.7-1.4z"/>'),
  pencil: svg('<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>'),
  lock: svg('<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
  /** WhatsApp: the speech-bubble-and-handset symbol, drawn in the site's stroke style (filled variant below for buttons). */
  whatsapp: svg('<path d="M4.3 19.7l1.1-3.9A8 8 0 1 1 8.4 18.8z"/><path d="M9.2 8.4c-.4.9-.2 2.2.9 3.6 1.2 1.5 2.6 2.4 3.7 2.6.8.1 1.4-.3 1.7-.9l-1.4-1-.8.6c-.7-.3-1.5-1-2-1.8l.6-.8-1-1.4c-.7.1-1.3.4-1.7 1.1z" fill="currentColor" stroke="none"/>'),
  link: svg('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/>'),
  door: svg('<path d="M6 20.5V4.5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v16"/><path d="M4 20.5h16"/><path d="M6 3.8l7 2v14.7l-7-1.2"/><circle cx="11" cy="12.5" r=".6" fill="currentColor"/>'),
  music: svg('<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>'),
  calendar: svg('<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>'),
  reply: svg('<path d="M10 8L5 12.5l5 4.5"/><path d="M5.5 12.5H14a5 5 0 0 1 5 5V19"/>'),
  form: svg('<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>'),
  info: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>'),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/><circle cx="12" cy="12" r="6.6"/>'),
  copy: svg('<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>'),
  share: svg('<path d="M12 15V4M8 8l4-4 4 4"/><path d="M6.5 11.5H6a1.5 1.5 0 0 0-1.5 1.5v6A1.5 1.5 0 0 0 6 20.5h12a1.5 1.5 0 0 0 1.5-1.5v-6a1.5 1.5 0 0 0-1.5-1.5h-.5"/>'),
  camera: svg('<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.5-2h5.6l1.5 2h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.5"/>'),
  crop: svg('<path d="M7 3v14h14"/><path d="M3 7h14v14"/>'),
  trash: svg('<path d="M4.5 7h15M10 7V4.5h4V7M6.5 7l1 13h9l1-13"/><path d="M10.5 11v5.5M13.5 11v5.5"/>'),
  image: svg('<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17l5-4.5 3.5 3 2.5-2 5 4"/>'),
};

/** Occasion tile icons (simple original glyphs). */
export const OCCASION_ICON: Record<string, string> = {
  christmas: svg('<path d="M12 3l5 7h-3l4 6H6l4-6H7z"/><path d="M12 16v4"/>'),
  divali: svg('<path d="M4 15c2.5 3 13.5 3 16 0"/><path d="M12 13c-2-2-1.5-4.5 0-7 1.5 2.5 2 5 0 7z"/>'),
  'eid-ul-fitr': svg('<path d="M15.5 4.5A7.5 7.5 0 1 0 19.5 16 6 6 0 0 1 15.5 4.5z"/><path d="M18 5l.6 1.6L20 7l-1.4.5L18 9l-.6-1.5L16 7l1.4-.4z"/>'),
  'chinese-spring-festival': svg('<path d="M12 3v2"/><ellipse cx="12" cy="11.5" rx="5.5" ry="6"/><path d="M8 7.5h8M8 15.5h8M12 17.5V21"/>'),
  'ganesh-chaturthi': svg('<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.5M12 18v2.5M3.5 12H6M18 12h2.5M6 6l1.8 1.8M16.2 16.2L18 18M6 18l1.8-1.8M16.2 7.8L18 6"/>'),
  'thaipoosam-cavadee': svg('<path d="M4 11c2-5 14-5 16 0"/><path d="M12 4v16M8 20h8"/>'),
  weddings: svg('<circle cx="9" cy="14" r="5"/><circle cx="15" cy="14" r="5"/><path d="M10 5l2-2 2 2"/>'),
  'new-year': svg('<path d="M12 12V21"/><path d="M12 12l-5-5M12 12l5-5M12 12V4M12 12H5M12 12h7"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>'),
  graduation: svg('<path d="M2.5 9.5L12 5l9.5 4.5L12 14z"/><path d="M6.5 11.5v4c1.5 1.5 3.4 2.2 5.5 2.2s4-.7 5.5-2.2v-4"/><path d="M21.5 9.5v5"/>'),
  birthdays: svg('<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M5 15c2 1.5 4.5 1.5 7 0s5-1.5 7 0M12 11V7.5"/><path d="M12 3.5c1 1.2 1 2.4 0 3.5-1-1.1-1-2.3 0-3.5z"/>'),
};

