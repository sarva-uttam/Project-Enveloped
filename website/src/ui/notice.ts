// Toast notices (polite live region). Used for favourites and external handoffs; never claims an outcome that
// happened outside this site.
let region: HTMLElement | null = null;
let timer = 0;

export function notify(message: string, opts: { link?: { href: string; label: string } } = {}): void {
  if (!region) {
    region = document.createElement('div');
    region.className = 'toast';
    region.setAttribute('role', 'status');
    region.setAttribute('aria-live', 'polite');
    document.body.append(region);
  }
  region.innerHTML = '';
  const p = document.createElement('p');
  p.textContent = message;
  region.append(p);
  if (opts.link) {
    const a = document.createElement('a');
    a.href = opts.link.href;
    a.textContent = opts.link.label;
    region.append(a);
  }
  region.classList.add('is-on');
  clearTimeout(timer);
  timer = window.setTimeout(() => region?.classList.remove('is-on'), 4200);
}

