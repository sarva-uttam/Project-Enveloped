// Owner tools for customer projects: a compact list and one editor (create and update). Behind the owner gate
// (./owner.ts): owner account plus two-step sign-in in this session. The database checks again on every call
// (supabase/migrations/20261201120000_projects.sql), including stale edits: a save based on an older version is
// refused instead of overwriting the newer change, and the owner is offered the latest version.
//
// Customers are assigned manually by the exact email of an existing account. Nothing here links form responses to
// accounts automatically. Internal notes are kept apart from the customer-visible update and never reach customers.
import { TEMPLATES, findTemplate } from '../content/catalogue';
import { esc } from '../lib/dom';
import type { RouteContext, View } from '../lib/router';
import { router } from '../state';
import { notify } from '../ui/notice';
import { confirmDialog } from '../ui/confirm';
import { AccountError, type CustomerMatch, type OwnerProject, type ProjectInput } from '../account/backend';
import { PROJECT_LIMITS, STAGES, formatWhen, projectErrors, stageLabel, type StageId } from '../account/model';
import { accountBackend } from '../account/session';
import { guardUnsaved } from './account-live';
import { OWNER_BODY, message, ownerGate, ownerPage } from './owner';
import { mountOwnerCommerce } from './owner-commerce';

export const designName = (slug: string | null): string => (slug ? findTemplate(slug)?.name ?? slug : 'Custom design');
const errText = (e: unknown, fallback: string): string => (e instanceof AccountError ? e.message : fallback);

// ── List ─────────────────────────────────────────────────────────────────────────────────────────────────────────
function row(p: OwnerProject): string {
  return `<li><a class="owner-row${p.archived ? ' is-archived' : ''}" href="/account/owner/projects/${esc(p.id)}">
    <span class="owner-row__main"><span class="owner-row__title">${esc(p.title)}</span>
      <span class="owner-row__meta">${esc(p.customerEmail)} · ${esc(designName(p.templateSlug))}</span></span>
    <span class="owner-row__stage">${p.archived ? 'Archived' : esc(stageLabel(p.stage))}</span>
  </a></li>`;
}

function listHtml(projects: OwnerProject[], showArchived: boolean): string {
  const active = projects.filter((p) => !p.archived);
  const archived = projects.filter((p) => p.archived);
  return `<div class="owner-bar">
      <a class="btn btn--primary btn--sm" href="/account/owner/projects/new">New project</a>
      <label class="switch owner-bar__switch"><input type="checkbox" data-show-archived${showArchived ? ' checked' : ''}><span class="switch__track" aria-hidden="true"></span><span>Show archived</span></label>
    </div>
    ${active.length ? `<ul class="owner-list" data-owner-list>${active.map(row).join('')}</ul>` : '<p class="studio-quiet" data-owner-empty>No active projects. Create one for a customer account.</p>'}
    ${showArchived ? (archived.length ? `<h2 class="studio-label">Archived</h2><ul class="owner-list" data-owner-archived>${archived.map(row).join('')}</ul>` : '<p class="studio-quiet">No archived projects.</p>') : ''}
    <p class="studio-fine"><a href="/account/owner/settings">Business settings</a></p>`;
}

export function ownerProjectsView(): View {
  return {
    title: 'Projects',
    description: 'Owner-only customer projects.',
    html: ownerPage('Projects', { href: '/account/settings', label: 'Back to settings' }, OWNER_BODY()),
    mount(root) {
      return ownerGate(root, '/account/owner', async (body, alive) => {
        let showArchived = false;
        const load = async () => {
          const list = await (await accountBackend()).ownerListProjects(showArchived);
          if (!alive()) return;
          body.innerHTML = listHtml(list, showArchived);
          body.querySelector<HTMLInputElement>('[data-show-archived]')?.addEventListener('change', (e) => {
            showArchived = (e.target as HTMLInputElement).checked;
            void load().catch((x) => { body.innerHTML = message('Projects could not be loaded', errText(x, 'Please try again.')); });
          });
        };
        await load();
      });
    },
  };
}

// ── Editor ───────────────────────────────────────────────────────────────────────────────────────────────────────
const option = (value: string, label: string, selected: boolean) => `<option value="${esc(value)}"${selected ? ' selected' : ''}>${esc(label)}</option>`;

function editorHtml(p: OwnerProject | null): string {
  const stage: StageId = p?.stage ?? 'brief';
  const slug = p ? p.templateSlug ?? '' : '';
  const history = p ? `<section class="owner-history" aria-labelledby="history-title"><h2 id="history-title" class="studio-label">Stage history</h2>
      <ol class="owner-history__list">${p.history.map((h) => `<li><strong>${esc(stageLabel(h.stage))}</strong> <span>${esc(formatWhen(h.changedAt))}${h.changedBy ? ` · ${esc(h.changedBy)}` : ''}</span></li>`).join('')}</ol></section>` : '';
  const customer = p
    ? `<p class="owner-form__customer">For <strong>${esc(p.customerName || p.customerEmail)}</strong>${p.customerName ? ` · ${esc(p.customerEmail)}` : ''}${p.archived ? ' · <span class="owner-badge">Archived</span>' : ''}</p>`
    : `<div class="field"><label class="field__label" for="customer-email">Customer account email</label>
        <div class="owner-find"><input id="customer-email" name="customerEmail" type="email" autocomplete="off" aria-describedby="customer-hint customerEmail-error"><button type="button" class="btn btn--ghost btn--sm" data-find-customer>Find</button></div>
        <span class="field__hint" id="customer-hint" data-customer-hint>The customer must have signed in once. Assignment is manual.</span><span class="field__error" id="customerEmail-error" hidden></span></div>`;
  return `<form class="settings-form owner-form" data-project-form novalidate>
    ${customer}
    <label class="field"><span class="field__label">Project title</span><input name="title" value="${esc(p?.title ?? '')}" maxlength="${PROJECT_LIMITS.title}" aria-describedby="title-error"><span class="field__error" id="title-error" hidden></span></label>
    <label class="field"><span class="field__label">Design</span><select name="design">${option('', 'Custom design', slug === '')}${TEMPLATES.map((t) => option(t.slug, t.name, t.slug === slug)).join('')}</select></label>
    <label class="field"><span class="field__label">Stage</span><select name="stage">${STAGES.map((s) => option(s.id, s.label, s.id === stage)).join('')}</select></label>
    <label class="field"><span class="field__label">Update for the customer</span><textarea name="update" rows="3" maxlength="${PROJECT_LIMITS.update}" aria-describedby="update-hint update-error">${esc(p?.update ?? '')}</textarea><span class="field__hint" id="update-hint">The customer sees this. ${PROJECT_LIMITS.update} characters at most.</span><span class="field__error" id="update-error" hidden></span></label>
    <label class="field"><span class="field__label">Target date <span class="muted">(optional)</span></span><input name="targetDate" type="date" value="${esc(p?.targetDate ?? '')}" aria-describedby="targetDate-error"><span class="field__error" id="targetDate-error" hidden></span></label>
    <label class="field"><span class="field__label">Internal note</span><textarea name="note" rows="3" maxlength="${PROJECT_LIMITS.note}" aria-describedby="note-hint note-error">${esc(p?.note ?? '')}</textarea><span class="field__hint" id="note-hint">Only you can see this. Never shown to the customer.</span><span class="field__error" id="note-error" hidden></span></label>
    <p class="studio-form-status" data-form-status role="status" aria-live="polite"></p>
    <button type="submit" class="btn btn--primary btn--block">${p ? 'Save changes' : 'Create project'}</button>
  </form>
  ${p ? `<div class="owner-actions"><button type="button" class="btn btn--ghost btn--sm" data-archive>${p.archived ? 'Restore project' : 'Archive project'}</button></div>` : ''}
  ${history}
  ${p ? '<div data-owner-commerce aria-busy="true"></div>' : ''}`;
}

export function ownerProjectView(ctx: RouteContext): View {
  const id = ctx.params.id;
  const isNew = id === 'new';
  return {
    title: isNew ? 'New project' : 'Edit project',
    description: 'Owner-only project editor.',
    focused: true,
    html: ownerPage(isNew ? 'New project' : 'Edit project', { href: '/account/owner', label: 'Back to projects' }, OWNER_BODY()),
    mount(root) {
      let unguard = () => {};
      const stop = ownerGate(root, `/account/owner/projects/${id}`, async (body, alive) => {
        const backend = await accountBackend();
        let project: OwnerProject | null = isNew ? null : await backend.ownerGetProject(id);
        if (!alive()) return;
        let customer: CustomerMatch | null = null;

        const render = () => {
          unguard();
          body.innerHTML = editorHtml(project);
          const form = body.querySelector<HTMLFormElement>('[data-project-form]')!;
          const status = form.querySelector<HTMLElement>('[data-form-status]')!;
          const say = (msg: string, kind: 'info' | 'error' = 'info') => { status.textContent = msg; status.dataset.kind = kind; };
          const val = (n: string) => (form.elements.namedItem(n) as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement).value;
          const mark = (n: string, msg: string | undefined) => {
            const input = form.elements.namedItem(n) as HTMLElement | null;
            const el = form.querySelector<HTMLElement>(`#${n}-error`);
            input?.setAttribute('aria-invalid', String(!!msg));
            if (el) { el.hidden = !msg; el.textContent = msg ?? ''; }
          };
          unguard = guardUnsaved(form, () => false, 'Your project changes have not been saved.');
          const commerceHost = body.querySelector<HTMLElement>('[data-owner-commerce]');
          if (commerceHost && project) mountOwnerCommerce(commerceHost, backend, project.id, alive);

          // Customer lookup (new projects only): exact email of an existing account.
          const find = async (): Promise<boolean> => {
            const email = val('customerEmail').trim();
            const hint = form.querySelector<HTMLElement>('[data-customer-hint]')!;
            customer = null;
            if (!email) { mark('customerEmail', 'Enter the customer’s account email.'); return false; }
            try {
              customer = await backend.ownerFindCustomer(email);
            } catch (x) { if (alive()) say(errText(x, 'The customer could not be looked up.'), 'error'); return false; }
            mark('customerEmail', customer ? undefined : 'No account uses this email. Ask the customer to sign in once, then try again.');
            hint.textContent = customer ? `Found: ${customer.displayName || 'no display name yet'} · ${customer.email}` : 'The customer must have signed in once. Assignment is manual.';
            return !!customer;
          };
          form.querySelector('[data-find-customer]')?.addEventListener('click', () => void find());
          form.querySelector('input[name="customerEmail"]')?.addEventListener('input', () => { customer = null; });

          form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const errors = projectErrors({ title: val('title'), update: val('update'), note: val('note'), targetDate: val('targetDate') });
            (['title', 'update', 'note', 'targetDate'] as const).forEach((n) => mark(n, errors[n]));
            if (!project && !customer && !(await find())) { (form.elements.namedItem('customerEmail') as HTMLElement).focus(); return; }
            const first = form.querySelector<HTMLElement>('[aria-invalid="true"]');
            if (first) { first.focus(); return; }
            const input: ProjectInput = {
              title: val('title').trim(), templateSlug: val('design') || null, stage: val('stage') as StageId,
              update: val('update').trim(), targetDate: val('targetDate') || null, note: val('note'),
            };
            const btn = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
            btn.disabled = true; say('Saving…');
            try {
              const saved = project ? await backend.ownerUpdateProject(project.id, project.version, input) : await backend.ownerCreateProject(customer!.id, input);
              if (!alive()) return;
              unguard();
              notify(project ? 'Project saved.' : 'Project created.');
              if (!project) { router().navigate(`/account/owner/projects/${saved.id}`, { replace: true }); return; }
              project = saved;
              render();
              const s = body.querySelector<HTMLElement>('[data-form-status]');
              if (s) { s.textContent = 'Saved. The customer now sees this stage and update.'; s.dataset.kind = 'info'; }
            } catch (x) {
              if (!alive()) return;
              btn.disabled = false;
              if (x instanceof AccountError && x.code === 'stale') {
                say(x.message, 'error');
                const load = document.createElement('button');
                load.type = 'button'; load.className = 'text-link'; load.dataset.loadLatest = ''; load.textContent = 'Load the latest version';
                status.append(' ', load);
                load.addEventListener('click', async () => {
                  const ok = await confirmDialog({ title: 'Load the latest version?', message: 'Your unsaved changes on this page will be replaced.', confirm: 'Load latest', cancel: 'Keep my changes' });
                  if (!ok || !project) return;
                  try { project = await backend.ownerGetProject(project.id); if (alive()) render(); } catch (y) { say(errText(y, 'The project could not be loaded.'), 'error'); }
                });
              } else say(errText(x, 'The project could not be saved.'), 'error');
            }
          });

          body.querySelector('[data-archive]')?.addEventListener('click', async () => {
            if (!project) return;
            const archive = !project.archived;
            const ok = await confirmDialog(archive
              ? { title: 'Archive this project?', message: 'It moves to the customer’s archived group and out of your active list, keeping its stage. Nothing is deleted; you can restore it.', confirm: 'Archive' }
              : { title: 'Restore this project?', message: 'It returns to the active list for you and the customer.', confirm: 'Restore' });
            if (!ok) return;
            try {
              project = await backend.ownerSetArchived(project.id, project.version, archive);
              if (!alive()) return;
              unguard();
              notify(archive ? 'Project archived.' : 'Project restored.');
              render();
            } catch (x) {
              if (!alive()) return;
              say(errText(x, 'That change could not be made.'), 'error');
            }
          });
        };
        render();
      });
      return () => { unguard(); stop(); };
    },
  };
}
