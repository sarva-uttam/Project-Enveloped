-- Enveloped customer accounts, first milestone (30 November 2026). Local development only until the owner approves
-- a provider: nothing here has been applied to any hosted project.
--
-- Access rules live in the database (row-level security), never only in the website:
--   * customers read and change only their own profile and saved designs (user_id = auth.uid());
--   * nobody can make themselves the owner: owner_accounts has no write policy, and roles never come from
--     user_metadata (which customers can edit themselves);
--   * owner-only writes also need two-step sign-in (aal2) on the current session;
--   * public business settings are readable by everyone because every value in them is meant for visitors;
--     credentials never go in this table;
--   * profile pictures and covers sit in a private bucket. Customers can read only their own folder (signed URLs)
--     and cannot write to it directly: uploads go through the profile-photo function, which validates and
--     cleans each image first.

-- ── Profiles ──────────────────────────────────────────────────────────────────────────────────────────────────
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- Same rules as website/src/account/model.ts (displayNameError, usernameError).
  display_name text not null default '' check (char_length(display_name) <= 40 and display_name = btrim(display_name)),
  username text check (username ~ '^[a-z0-9._]{3,20}$'),
  -- Where quotes and the guest link are sent; empty means "use my sign-in email".
  contact_email text check (contact_email is null or (char_length(contact_email) <= 254 and contact_email ~ '^[^\s@<>"'']+@[^\s@<>"'']+\.[^\s@<>"'']+$')),
  platform text not null default 'WhatsApp' check (platform in ('WhatsApp', 'Instagram', 'Telegram', 'VKontakte (VK)', 'X', 'TikTok', 'Email only')),
  language text not null default 'English' check (language in ('English', 'French', 'Mauritian Creole')),
  notify_progress boolean not null default true,
  notify_preview boolean not null default true,
  notify_hosting boolean not null default true,
  -- Object paths in the private profile-photos bucket, written only by the profile-photo function.
  avatar_path text,
  cover_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Usernames are private but unique, ignoring case.
create unique index profiles_username_key on public.profiles (lower(username)) where username is not null;

alter table public.profiles enable row level security;
create policy "profiles: read own" on public.profiles for select to authenticated using (user_id = (select auth.uid()));
create policy "profiles: update own" on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- No insert or delete policy: the row is created by the sign-up trigger and removed with the account.

-- Customers may change their own settings, but never the photo paths (the function owns those) or timestamps.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, username, contact_email, platform, language, notify_progress, notify_preview, notify_hosting)
  on public.profiles to authenticated;

create function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

-- Every new sign-in account gets an empty private profile.
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ── Saved designs ─────────────────────────────────────────────────────────────────────────────────────────────
create table public.saved_designs (
  user_id uuid not null references auth.users (id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  -- Keeps the order designs were saved in (account order first when merging, see lib/account.ts).
  saved_at timestamptz not null default now(),
  primary key (user_id, slug)
);
alter table public.saved_designs enable row level security;
create policy "saved: read own" on public.saved_designs for select to authenticated using (user_id = (select auth.uid()));
create policy "saved: add own" on public.saved_designs for insert to authenticated with check (user_id = (select auth.uid()));
create policy "saved: remove own" on public.saved_designs for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.saved_designs from anon, authenticated;
grant select, insert, delete on public.saved_designs to authenticated;

-- ── Owner role ────────────────────────────────────────────────────────────────────────────────────────────────
-- Added by hand (see docs/project/ACCOUNT-SETUP.md): there is no policy that lets anyone insert, update or delete.
create table public.owner_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.owner_accounts enable row level security;
revoke all on public.owner_accounts from anon, authenticated;

-- Is the signed-in person the owner (whatever the sign-in strength)? Used to show the "set up two-step sign-in" step.
create function public.is_owner_account() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.owner_accounts o where o.user_id = (select auth.uid()));
$$;
-- Owner with two-step sign-in completed in this session: required for every owner-only write.
create function public.is_owner() returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_owner_account() and coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2';
$$;
revoke execute on function public.is_owner_account() from public, anon;
revoke execute on function public.is_owner() from public, anon;
grant execute on function public.is_owner_account() to authenticated;
grant execute on function public.is_owner() to authenticated;

-- ── Public business settings (one row) ───────────────────────────────────────────────────────────────────────
create table public.public_settings (
  id boolean primary key default true check (id),
  -- Unset until the domain email exists (owner decision, deferred).
  public_email text check (public_email is null or (char_length(public_email) <= 254 and public_email ~ '^[^\s@<>"'']+@[^\s@<>"'']+\.[^\s@<>"'']+$')),
  whatsapp_number text check (whatsapp_number is null or whatsapp_number ~ '^[1-9][0-9]{7,14}$'),
  quick_survey_url text check (quick_survey_url is null or quick_survey_url ~ '^https://(forms\.gle/[A-Za-z0-9]+|docs\.google\.com/forms/d/e/[A-Za-z0-9_-]+/viewform)$'),
  detailed_survey_url text check (detailed_survey_url is null or detailed_survey_url ~ '^https://(forms\.gle/[A-Za-z0-9]+|docs\.google\.com/forms/d/e/[A-Za-z0-9_-]+/viewform)$'),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
-- Current values, already public in website/.env (supplied and verified 30 November 2026).
insert into public.public_settings (public_email, whatsapp_number, quick_survey_url, detailed_survey_url)
values (null, '23058037538', 'https://forms.gle/yhWxfbwxGxMbo9Lv8', 'https://forms.gle/8JgB2FGb8UYp9Fqn7');

alter table public.public_settings enable row level security;
create policy "public settings: anyone reads" on public.public_settings for select to anon, authenticated using (true);
create policy "public settings: owner updates" on public.public_settings for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
revoke all on public.public_settings from anon, authenticated;
-- id is included because the website's update filters on it (where id = true); it is always true.
grant select (id, public_email, whatsapp_number, quick_survey_url, detailed_survey_url, updated_at) on public.public_settings to anon, authenticated;
grant update (public_email, whatsapp_number, quick_survey_url, detailed_survey_url) on public.public_settings to authenticated;

create function public.stamp_public_settings() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  return new;
end $$;
create trigger public_settings_stamp before update on public.public_settings for each row execute function public.stamp_public_settings();

-- The profile-photo function uses the server role. Its access is granted explicitly rather than relying on project
-- defaults (it bypasses row-level security by design; it is never exposed to browsers).
grant select, update on public.profiles to service_role;
grant select on public.public_settings, public.saved_designs, public.owner_accounts to service_role;

-- ── Profile photos (private bucket) ──────────────────────────────────────────────────────────────────────────
-- Limits are repeated on the bucket as a second barrier; the function checks exact type, size and dimensions.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-photos', 'profile-photos', false, 2097152, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Read only inside your own folder ("<user id>/..."), which is what signed URLs need. No insert, update or delete
-- policy for customers: the profile-photo function writes and removes with the server key after validation.
create policy "profile photos: read own folder" on storage.objects for select to authenticated
  using (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
