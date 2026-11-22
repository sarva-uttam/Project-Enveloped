// Share the invitation link: the native share sheet where the browser offers one, otherwise copy the link.
// Never sends anything by itself; a cancelled share sheet is a quiet outcome, not an error.
export type ShareOutcome = 'shared' | 'cancelled' | 'copied' | 'copy-failed';

/** The address to share: the configured invitation URL, or this page without its query and hash (so development
 *  parameters such as ?dev=1 are never shared). */
export function shareTarget(configured: string | null): string {
  return configured ?? `${location.origin}${location.pathname}`;
}

async function copy(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; }
  } catch { /* permission refused or insecure context: try the legacy path below */ }
  const ta = document.createElement('textarea');
  ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
  document.body.append(ta); ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  return ok;
}

export async function shareLink(url: string, title: string): Promise<ShareOutcome> {
  const data = { title, url };
  if (typeof navigator.share === 'function' && (navigator.canShare?.(data) ?? true)) {
    try { await navigator.share(data); return 'shared'; }
    catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return 'cancelled';
      // NotAllowedError and the like: fall back to copying
    }
  }
  return (await copy(url)) ? 'copied' : 'copy-failed';
}
