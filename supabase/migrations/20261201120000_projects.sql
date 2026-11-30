-- Owner-managed customer projects (1 December 2026). Local development only until the owner approves a provider.
--
-- What customers can do: read the customer-visible fields of projects assigned to them, and those projects' stage
-- history (stage and time only). Nothing else: no writes of any kind, and no access to internal notes, to who made a
-- change, or to anyone else's projects.
-- What the owner can do: everything below, only through the owner_* functions, and only when signed in as the owner
-- with two-step verification in this session (public.is_owner(), from the accounts migration).
--
-- Every owner change states the version it was based on; if the project has changed since, the function refuses with
-- SQLSTATE PT409 ("stale") instead of overwriting the newer change. Stage changes are recorded with who and when.
-- Projects are archived, never deleted. There is no payment information in these tables.

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  -- The customer account the owner assigned (by exact email, manually; no automatic matching of form responses).
  -- restrict: a customer account with projects cannot be deleted by accident; the owner archives the work first.
  customer_id uuid not null references auth.users (id) on delete restrict,
  title text not null check (char_length(title) between 1 and 80 and title = btrim(title)),
  -- A catalogue design (website/src/content/catalogue.ts), or null for a custom design.
  template_slug text check (template_slug is null or (template_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(template_slug) <= 80)),
  stage text not null default 'brief' check (stage in ('brief', 'quote', 'creation', 'preview', 'ready')),
  -- Short update the customer sees. Internal notes live in project_notes.
  customer_update text not null default '' check (char_length(customer_update) <= 280 and customer_update = btrim(customer_update)),
  target_date date,
  archived_at timestamptz,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
create index projects_customer_idx on public.projects (customer_id, archived_at, updated_at desc);

-- Internal notes: owner only. Not readable by any customer query (no grant, no policy).
create table public.project_notes (
  project_id uuid primary key references public.projects (id) on delete cascade,
  body text not null default '' check (char_length(body) <= 4000),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

create table public.project_stage_history (
  id bigint generated always as identity primary key,
  project_id uuid not null references public.projects (id) on delete cascade,
  stage text not null check (stage in ('brief', 'quote', 'creation', 'preview', 'ready')),
  changed_at timestamptz not null default now(),
  changed_by uuid references auth.users (id) on delete set null
);
create index project_stage_history_project_idx on public.project_stage_history (project_id, changed_at);

alter table public.projects enable row level security;
alter table public.project_notes enable row level security;
alter table public.project_stage_history enable row level security;

-- Customers: read own projects, customer-visible columns only.
create policy "projects: customer reads own" on public.projects for select to authenticated using (customer_id = (select auth.uid()));
create policy "history: customer reads own" on public.project_stage_history for select to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and p.customer_id = (select auth.uid())));

revoke all on public.projects, public.project_notes, public.project_stage_history from anon, authenticated;
grant select (id, customer_id, title, template_slug, stage, customer_update, target_date, archived_at, created_at, updated_at)
  on public.projects to authenticated;
grant select (project_id, stage, changed_at) on public.project_stage_history to authenticated;
-- project_notes: nothing for anon or authenticated.

-- ── Owner functions ───────────────────────────────────────────────────────────────────────────────────────────────
create function public.require_owner() returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_owner() then
    raise exception 'Owner access with two-step sign-in is required.' using errcode = '42501';
  end if;
end $$;

-- One project as the owner sees it (includes the internal note and the customer's email).
create function public.owner_project_json(p public.projects) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id, 'customer_id', p.customer_id,
    'customer_email', (select u.email from auth.users u where u.id = p.customer_id),
    'customer_name', (select pr.display_name from public.profiles pr where pr.user_id = p.customer_id),
    'title', p.title, 'template_slug', p.template_slug, 'stage', p.stage, 'customer_update', p.customer_update,
    'target_date', p.target_date, 'archived_at', p.archived_at, 'version', p.version,
    'created_at', p.created_at, 'updated_at', p.updated_at,
    'note', coalesce((select n.body from public.project_notes n where n.project_id = p.id), ''),
    'history', coalesce((select jsonb_agg(jsonb_build_object('stage', h.stage, 'changed_at', h.changed_at,
        'changed_by_email', (select u.email from auth.users u where u.id = h.changed_by)) order by h.changed_at, h.id)
      from public.project_stage_history h where h.project_id = p.id), '[]'::jsonb)
  );
$$;

-- Finds an existing customer account by exact email (no listing or partial search of accounts).
create function public.owner_find_customer(p_email text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r record;
begin
  perform public.require_owner();
  select u.id, u.email, coalesce(pr.display_name, '') as display_name into r
    from auth.users u left join public.profiles pr on pr.user_id = u.id
    where lower(u.email) = lower(btrim(p_email)) limit 1;
  if r.id is null then return null; end if;
  return jsonb_build_object('id', r.id, 'email', r.email, 'display_name', r.display_name);
end $$;

create function public.owner_list_projects(p_include_archived boolean default false) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_owner();
  return coalesce((select jsonb_agg(public.owner_project_json(p) order by p.archived_at nulls first, p.updated_at desc)
    from public.projects p where p_include_archived or p.archived_at is null), '[]'::jsonb);
end $$;

create function public.owner_get_project(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare p public.projects;
begin
  perform public.require_owner();
  select * into p from public.projects where id = p_id;
  if p.id is null then raise exception 'Project not found.' using errcode = 'PT404'; end if;
  return public.owner_project_json(p);
end $$;

create function public.owner_create_project(p_customer uuid, p_title text, p_template_slug text, p_stage text,
    p_customer_update text, p_target_date date, p_note text) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare p public.projects;
begin
  perform public.require_owner();
  if not exists (select 1 from auth.users u where u.id = p_customer) then
    raise exception 'Customer account not found.' using errcode = 'PT404';
  end if;
  insert into public.projects (customer_id, title, template_slug, stage, customer_update, target_date, created_by, updated_by)
    values (p_customer, btrim(p_title), nullif(btrim(coalesce(p_template_slug, '')), ''), coalesce(p_stage, 'brief'),
            btrim(coalesce(p_customer_update, '')), p_target_date, (select auth.uid()), (select auth.uid()))
    returning * into p;
  insert into public.project_notes (project_id, body, updated_by) values (p.id, coalesce(p_note, ''), (select auth.uid()));
  insert into public.project_stage_history (project_id, stage, changed_by) values (p.id, p.stage, (select auth.uid()));
  return public.owner_project_json(p);
end $$;

-- Updates every editable field at once, based on p_version. Refuses (PT409) if the project changed since.
create function public.owner_update_project(p_id uuid, p_version integer, p_title text, p_template_slug text, p_stage text,
    p_customer_update text, p_target_date date, p_note text) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare old public.projects; p public.projects;
begin
  perform public.require_owner();
  select * into old from public.projects where id = p_id for update;
  if old.id is null then raise exception 'Project not found.' using errcode = 'PT404'; end if;
  if old.version <> p_version then
    raise exception 'This project was changed by someone else. Reload it to see the latest version.' using errcode = 'PT409';
  end if;
  update public.projects set
      title = btrim(p_title), template_slug = nullif(btrim(coalesce(p_template_slug, '')), ''), stage = p_stage,
      customer_update = btrim(coalesce(p_customer_update, '')), target_date = p_target_date,
      version = old.version + 1, updated_at = now(), updated_by = (select auth.uid())
    where id = p_id returning * into p;
  insert into public.project_notes (project_id, body, updated_at, updated_by) values (p_id, coalesce(p_note, ''), now(), (select auth.uid()))
    on conflict (project_id) do update set body = excluded.body, updated_at = excluded.updated_at, updated_by = excluded.updated_by
    where public.project_notes.body is distinct from excluded.body;
  if p.stage <> old.stage then
    insert into public.project_stage_history (project_id, stage, changed_by) values (p_id, p.stage, (select auth.uid()));
  end if;
  return public.owner_project_json(p);
end $$;

-- Archive or restore (never delete), based on p_version.
create function public.owner_set_archived(p_id uuid, p_version integer, p_archived boolean) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare old public.projects; p public.projects;
begin
  perform public.require_owner();
  select * into old from public.projects where id = p_id for update;
  if old.id is null then raise exception 'Project not found.' using errcode = 'PT404'; end if;
  if old.version <> p_version then
    raise exception 'This project was changed by someone else. Reload it to see the latest version.' using errcode = 'PT409';
  end if;
  update public.projects set archived_at = case when p_archived then coalesce(old.archived_at, now()) else null end,
      version = old.version + 1, updated_at = now(), updated_by = (select auth.uid())
    where id = p_id returning * into p;
  return public.owner_project_json(p);
end $$;

-- Only signed-in callers can even attempt these (each still checks for the owner with two-step sign-in).
revoke execute on function public.require_owner(), public.owner_project_json(public.projects), public.owner_find_customer(text),
  public.owner_list_projects(boolean), public.owner_get_project(uuid),
  public.owner_create_project(uuid, text, text, text, text, date, text),
  public.owner_update_project(uuid, integer, text, text, text, text, date, text),
  public.owner_set_archived(uuid, integer, boolean) from public, anon;
grant execute on function public.owner_find_customer(text), public.owner_list_projects(boolean), public.owner_get_project(uuid),
  public.owner_create_project(uuid, text, text, text, text, date, text),
  public.owner_update_project(uuid, integer, text, text, text, text, date, text),
  public.owner_set_archived(uuid, integer, boolean) to authenticated;
-- owner_project_json and require_owner are internal helpers (called inside the functions above as their owner).
revoke execute on function public.owner_project_json(public.projects), public.require_owner() from authenticated;
