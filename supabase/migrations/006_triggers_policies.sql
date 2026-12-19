-- 006_triggers_policies.sql
-- Trigger functions, triggers, RLS enablement, and access policies.
-- Run after 001-005.

begin;

-- ---------------------------------------------------------------------------
-- 1) Generic updated_at trigger function
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

comment on function public.set_updated_at() is 'Sets NEW.updated_at to now() on row updates.';

-- Apply updated_at trigger to profiles
drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
before update on public.profiles
for each row
execute function public.set_updated_at();

-- Apply updated_at trigger to playlists
drop trigger if exists set_playlists_updated_at on public.playlists;
create trigger set_playlists_updated_at
before update on public.playlists
for each row
execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 2) Auto-create profile row when a new auth user is created
-- ---------------------------------------------------------------------------
-- Uses display name from raw_user_meta_data->>'name' when present,
-- otherwise falls back to the email local-part (before '@').
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  display_name_value text;
begin
  display_name_value := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(new.email, '@', 1), ''),
    'User'
  );

  insert into public.profiles (id, display_name)
  values (new.id, display_name_value)
  on conflict (id) do nothing;

  return new;
end;
$$;

comment on function public.handle_new_user() is 'Creates a public.profiles row for each new auth.users row.';

-- Trigger on auth.users (Supabase Auth table)
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 3) Enable Row Level Security (RLS)
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.favorites enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_songs enable row level security;
alter table public.history enable row level security;

-- Force RLS for table owners too is optional; not enabled to keep admin/service roles flexible.

-- ---------------------------------------------------------------------------
-- 4) Profiles policies
--    Users can select/insert/update their own profile. No public select.
-- ---------------------------------------------------------------------------
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
on public.profiles
for select
to authenticated
using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
on public.profiles
for insert
to authenticated
with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
on public.profiles
for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

-- ---------------------------------------------------------------------------
-- 5) Favorites policies (owner-only, all operations)
-- ---------------------------------------------------------------------------
drop policy if exists "favorites_select_own" on public.favorites;
create policy "favorites_select_own"
on public.favorites
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "favorites_insert_own" on public.favorites;
create policy "favorites_insert_own"
on public.favorites
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "favorites_update_own" on public.favorites;
create policy "favorites_update_own"
on public.favorites
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "favorites_delete_own" on public.favorites;
create policy "favorites_delete_own"
on public.favorites
for delete
to authenticated
using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 6) Playlists policies (owner-only, all operations)
-- ---------------------------------------------------------------------------
drop policy if exists "playlists_select_own" on public.playlists;
create policy "playlists_select_own"
on public.playlists
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "playlists_insert_own" on public.playlists;
create policy "playlists_insert_own"
on public.playlists
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "playlists_update_own" on public.playlists;
create policy "playlists_update_own"
on public.playlists
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "playlists_delete_own" on public.playlists;
create policy "playlists_delete_own"
on public.playlists
for delete
to authenticated
using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 7) Playlist songs policies (owner-only, all operations)
--    Also enforces that the referenced playlist belongs to the same user.
-- ---------------------------------------------------------------------------
drop policy if exists "playlist_songs_select_own" on public.playlist_songs;
create policy "playlist_songs_select_own"
on public.playlist_songs
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "playlist_songs_insert_own" on public.playlist_songs;
create policy "playlist_songs_insert_own"
on public.playlist_songs
for insert
to authenticated
with check (
  auth.uid() = user_id
  and exists (
    select 1
    from public.playlists p
    where p.id = playlist_id
      and p.user_id = auth.uid()
  )
);

drop policy if exists "playlist_songs_update_own" on public.playlist_songs;
create policy "playlist_songs_update_own"
on public.playlist_songs
for update
to authenticated
using (auth.uid() = user_id)
with check (
  auth.uid() = user_id
  and exists (
    select 1
    from public.playlists p
    where p.id = playlist_id
      and p.user_id = auth.uid()
  )
);

drop policy if exists "playlist_songs_delete_own" on public.playlist_songs;
create policy "playlist_songs_delete_own"
on public.playlist_songs
for delete
to authenticated
using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 8) History policies (owner-only, all operations)
-- ---------------------------------------------------------------------------
drop policy if exists "history_select_own" on public.history;
create policy "history_select_own"
on public.history
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "history_insert_own" on public.history;
create policy "history_insert_own"
on public.history
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "history_update_own" on public.history;
create policy "history_update_own"
on public.history
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "history_delete_own" on public.history;
create policy "history_delete_own"
on public.history
for delete
to authenticated
using (auth.uid() = user_id);

commit;
