import { esc } from '../lib/dom';
export function upcomingOccasions(now = new Date()): Array<{ slug: string; name: string }> {
  const fixed = [['christmas', 'Christmas', 11, 25], ['new-year', 'New Year', 0, 1], ['valentines-day', 'Valentine’s Day', 1, 14]] as const;
  return fixed.map(([slug, name, month, day]) => {
    const next = new Date(now.getFullYear(), month, day, 23, 59, 59);
    if (next < now) next.setFullYear(next.getFullYear() + 1);
    return { slug, name, time: next.getTime() };
  }).sort((a,b) => a.time-b.time).filter((o) => o.time-now.getTime() < 120*86400000).slice(0,3);
}
export function comingUpSection(): string {
 return `<section class="container upcoming" aria-labelledby="upcoming-title"><h2 id="upcoming-title">Coming up</h2><nav aria-label="Seasonal occasions">${upcomingOccasions().map(o => `<a class="chip" href="/templates?occasion=${o.slug}">${esc(o.name)}</a>`).join('')}<a class="text-link" href="/occasions">All occasions →</a></nav><p class="small muted">Explore a design or ask about a custom invitation or wish.</p></section>`;
}
