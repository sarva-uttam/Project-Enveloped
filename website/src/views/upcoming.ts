// Next fixed-date occasions, used to choose designs for the homepage rail. (The separate "Coming up" section that
// listed them under the marquee was removed on 30 Nov 2026: the marquee and rail already show these occasions.)
export function upcomingOccasions(now = new Date()): Array<{ slug: string; name: string }> {
  const fixed = [['christmas', 'Christmas', 11, 25], ['new-year', 'New Year', 0, 1], ['valentines-day', 'Valentine’s Day', 1, 14]] as const;
  return fixed.map(([slug, name, month, day]) => {
    const next = new Date(now.getFullYear(), month, day, 23, 59, 59);
    if (next < now) next.setFullYear(next.getFullYear() + 1);
    return { slug, name, time: next.getTime() };
  }).sort((a,b) => a.time-b.time).filter((o) => o.time-now.getTime() < 120*86400000).slice(0,3);
}
