// "Made personal" and "For your guests" (homepage and How it works), redesigned 30 Nov 2026.
// Made personal: one example invitation that visibly changes when a choice is selected. The choices come from the
// approved service scope for Christmas Magic (content/catalogue.ts → personalised): wording and event details (and
// which detail lines appear), music from our collection or a checked track of the client's own, and the reply method.
// It is a demonstration of what we personalise for the client, not an editor; planned capabilities say so in place.
// For your guests: four short, verified benefits with symbols; the device caveat stays as one honest line.
import { esc } from '../lib/dom';
import { ICON } from '../ui/icons';

type Part = 'words' | 'music' | 'reply';
interface Choice { id: string; label: string; badge?: string }

const PARTS: { id: Part; label: string; hint: string; choices: Choice[] }[] = [
  { id: 'words', label: 'Message', hint: 'Your wording, names and only the event details you need.', choices: [{ id: 'dinner', label: 'Dinner' }, { id: 'party', label: 'Party' }] },
  { id: 'music', label: 'Music', hint: 'Plays softly in the background. Every word stays on screen.', choices: [{ id: 'collection', label: 'Our collection' }, { id: 'own', label: 'Your track' }] },
  { id: 'reply', label: 'Replies', hint: 'Guests reply on WhatsApp today. A built-in reply form is planned.', choices: [{ id: 'whatsapp', label: 'WhatsApp' }, { id: 'form', label: 'Form', badge: 'Planned' }] },
];

// Two sample wordings. Fictional example content, shown on an "Example" letter.
const WORDS = {
  dinner: { kicker: 'You are warmly invited', names: 'Maya &amp; Arjun', occasion: 'Christmas dinner with the family', lines: [['When', 'Saturday 19 December · 7 pm'], ['Where', 'At our home, Curepipe']] },
  party: { kicker: 'Join us to celebrate', names: 'The Laval family', occasion: 'A Christmas evening party', lines: [['When', 'Friday 18 December · 8 pm'], ['Where', 'The garden terrace, Grand Baie'], ['Dress code', 'Something red or gold']] },
} as const;

const MUSIC = {
  collection: { title: 'A track from our collection', note: 'Chosen with you' },
  own: { title: 'A track you supply', note: 'We check it is suitable to use' },
} as const;

function letterWords(id: keyof typeof WORDS): string {
  const w = WORDS[id];
  return `<p class="pl__kicker">${w.kicker}</p>
    <p class="pl__names">${w.names}</p>
    <p class="pl__occasion">${w.occasion}</p>
    <dl class="pl__details">${w.lines.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
}
function letterMusic(id: keyof typeof MUSIC): string {
  const m = MUSIC[id];
  return `<span class="pl__eq" aria-hidden="true"><i></i><i></i><i></i></span><span><strong>${m.title}</strong><span>${m.note}</span></span>`;
}
function letterReply(id: 'whatsapp' | 'form'): string {
  if (id === 'whatsapp') return `<span class="pl__wa">${ICON.whatsapp}Reply on WhatsApp</span>`;
  return `<span class="pl__form"><span class="pl__planned">Planned</span><span class="pl__form-q">Will you join us?</span><span class="pl__form-a"><span>Yes</span><span>No</span><span>Guests: 2</span></span></span>`;
}

export function anatomySection(): string {
  return `<section class="section persona" aria-labelledby="persona-title" data-persona>
    <div class="container persona__inner">
      <div class="persona__head" data-reveal>
        <p class="eyebrow">Made personal</p>
        <h2 id="persona-title">The scene is ours. The words are yours.</h2>
        <p class="lead">Choose a part to see how this example changes.</p>
      </div>
      <div class="persona__stage" data-reveal>
        <article class="pl" aria-label="Example invitation letter" data-persona-letter data-focus="words">
          <span class="pl__tag">Example</span>
          <span class="pl__star" aria-hidden="true">✦</span>
          <div class="pl__zone pl__zone--words" data-zone="words" aria-live="polite">${letterWords('dinner')}</div>
          <div class="pl__zone pl__zone--music" data-zone="music">${letterMusic('collection')}</div>
          <div class="pl__zone pl__zone--reply" data-zone="reply">${letterReply('whatsapp')}</div>
        </article>
      </div>
      <div class="persona__picker" data-reveal>
        <div class="persona__parts" role="tablist" aria-label="Personalised parts">${PARTS.map((p, i) => `<button type="button" role="tab" id="pp-${p.id}" class="persona__part${i === 0 ? ' is-on' : ''}" aria-selected="${i === 0}" aria-controls="persona-options" tabindex="${i === 0 ? 0 : -1}" data-part="${p.id}">${p.label}</button>`).join('')}<span class="persona__ink" aria-hidden="true" data-persona-ink></span></div>
        <div class="persona__options" id="persona-options" role="tabpanel" aria-labelledby="pp-words" data-persona-options>${options('words', 'dinner')}</div>
      </div>
    </div>
    <p class="container persona__foot" data-reveal>We prepare every change with you; the setting and story stay as designed. Something different in mind? <a href="/custom">Ask for a custom design</a>.</p>
  </section>`;
}

function options(part: Part, selected: string): string {
  const p = PARTS.find((x) => x.id === part)!;
  return `<div class="persona__choices" role="radiogroup" aria-label="${esc(p.label)}">${p.choices.map((c) => `<button type="button" role="radio" class="persona__choice" aria-checked="${c.id === selected}" data-choice="${c.id}">${esc(c.label)}${c.badge ? `<span class="persona__badge">${c.badge}</span>` : ''}</button>`).join('')}</div>
    <p class="persona__hint">${esc(p.hint)}</p>`;
}

export function mountAnatomy(root: HTMLElement): () => void {
  const section = root.querySelector<HTMLElement>('[data-persona]');
  if (!section) return () => {};
  const letter = section.querySelector<HTMLElement>('[data-persona-letter]')!;
  const host = section.querySelector<HTMLElement>('[data-persona-options]')!;
  const tabs = Array.from(section.querySelectorAll<HTMLButtonElement>('[data-part]'));
  const ink = section.querySelector<HTMLElement>('[data-persona-ink]')!;
  const chosen: Record<Part, string> = { words: 'dinner', music: 'collection', reply: 'whatsapp' };
  let part: Part = 'words';
  const timers = new Set<number>();

  const placeInk = () => {
    const on = tabs.find((t) => t.dataset.part === part)!;
    ink.style.transform = `translateX(${on.offsetLeft}px)`;
    ink.style.width = `${on.offsetWidth}px`;
  };
  const showPart = (next: Part, focus = false) => {
    part = next;
    tabs.forEach((t) => { const on = t.dataset.part === next; t.classList.toggle('is-on', on); t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    host.setAttribute('aria-labelledby', `pp-${next}`);
    host.innerHTML = options(next, chosen[next]);
    letter.dataset.focus = next;
    placeInk();
  };
  const render: Record<Part, (id: string) => string> = {
    words: (id) => letterWords(id as keyof typeof WORDS),
    music: (id) => letterMusic(id as keyof typeof MUSIC),
    reply: (id) => letterReply(id as 'whatsapp' | 'form'),
  };
  const choose = (id: string) => {
    if (chosen[part] === id) return;
    chosen[part] = id;
    host.querySelectorAll<HTMLElement>('[data-choice]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.choice === id)));
    const zone = letter.querySelector<HTMLElement>(`[data-zone="${part}"]`)!;
    const p = part;
    zone.classList.add('is-swapping');
    const t = window.setTimeout(() => { timers.delete(t); zone.innerHTML = render[p](chosen[p]); zone.classList.remove('is-swapping'); }, 160);
    timers.add(t);
  };

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => showPart(t.dataset.part as Part));
    t.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      const c = tabs.length;
      const j = e.key === 'Home' ? 0 : e.key === 'End' ? c - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + c) % c;
      showPart(tabs[j].dataset.part as Part, true);
    });
  });
  host.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-choice]'); if (b) choose(b.dataset.choice!); });
  host.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    const radios = Array.from(host.querySelectorAll<HTMLElement>('[data-choice]'));
    const i = radios.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    e.preventDefault();
    const next = radios[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + radios.length) % radios.length];
    next.focus(); choose(next.dataset.choice!);
  });
  // Letter zones are buttons too in spirit: tapping a part of the example selects that part.
  letter.addEventListener('click', (e) => { const z = (e.target as Element).closest<HTMLElement>('[data-zone]'); if (z && z.dataset.zone !== part) showPart(z.dataset.zone as Part); });
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(placeInk) : null;
  ro?.observe(tabs[0].parentElement!);
  placeInk();
  return () => { ro?.disconnect(); timers.forEach((t) => clearTimeout(t)); };
}

const BENEFITS = [
  { icon: ICON.link, title: 'Open through a link', text: 'No app and no sign-up.' },
  { icon: ICON.door, title: 'Step into the celebration', text: 'A guided 3D scene in the browser.' },
  { icon: ICON.envelope, title: 'Read your message', text: 'Every word on screen, sound on or off.' },
  { icon: ICON.whatsapp, title: 'Reply easily', text: 'On WhatsApp, where the design offers it.' },
];

/** What guests experience: four verified benefits; one honest line on devices. */
export function guestSection(): string {
  return `<section class="section guestx" aria-labelledby="guests-title">
    <div class="container"><div class="guestx__inner">
      <div class="guestx__head" data-reveal>
        <p class="eyebrow">For your guests</p>
        <h2 id="guests-title">Simple to open, lovely to read.</h2>
      </div>
      <ol class="guestx__path" data-stagger>${BENEFITS.map((b, i) => `<li class="guestx__step"><span class="guestx__icon" aria-hidden="true">${b.icon}</span><span class="guestx__n" aria-hidden="true">${i + 1}</span><h3>${b.title}</h3><p>${b.text}</p></li>`).join('')}</ol>
      <p class="guestx__note" data-reveal>Made for recent phones. Checks on a range of real phones are still to come.</p>
    </div></div>
  </section>`;
}
