// An in-page confirmation sheet (same look as the photo editor's sheet) for consequential choices: discarding unsaved
// profile changes and clearing saved designs. Native <dialog>: focus moves into it and returns afterwards, Escape and
// a tap outside cancel. Resolves true only when the visitor chooses the confirming action.
import { esc } from '../lib/dom';
import { closeDialog } from '../lib/dialog';
import { ICON } from './icons';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirm: string;
  cancel?: string;
}

export function confirmDialog(o: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const d = document.createElement('dialog');
    d.className = 'sheet confirm-sheet';
    d.setAttribute('aria-labelledby', 'confirm-title');
    d.setAttribute('aria-describedby', 'confirm-text');
    d.innerHTML = `<div class="sheet__inner">
      <div class="sheet__grip" aria-hidden="true"></div>
      <div class="sheet__head"><h2 id="confirm-title">${esc(o.title)}</h2>
        <button type="button" class="icon-btn" data-confirm-no aria-label="Close" data-tip="Close" data-tip-align="end">${ICON.close}</button></div>
      <div class="sheet__body"><p id="confirm-text">${esc(o.message)}</p></div>
      <div class="sheet__actions sheet__actions--pair">
        <button type="button" class="btn btn--ghost" data-confirm-no>${esc(o.cancel ?? 'Cancel')}</button>
        <button type="button" class="btn btn--primary" data-confirm-yes>${esc(o.confirm)}</button>
      </div>
    </div>`;
    let answer = false;
    const back = document.activeElement as HTMLElement | null;
    d.addEventListener('click', (e) => {
      const t = e.target as Element;
      if (t.closest('[data-confirm-yes]')) { answer = true; closeDialog(d); }
      else if (t === d || t.closest('[data-confirm-no]')) closeDialog(d);
    });
    d.addEventListener('close', () => { d.remove(); back?.focus?.({ preventScroll: true }); resolve(answer); });
    document.body.append(d);
    d.showModal();
    d.querySelector<HTMLButtonElement>('.sheet__actions [data-confirm-no]')?.focus();
  });
}
