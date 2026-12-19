-- 001_profiles.sql
-- Profiles table: one row per authenticated user.
-- Stores public-ish profile metadata for the app (no sensitive auth secrets).

begin;

-- Required for gen_random_uuid() on some Postgres setups.
-- In Supabase this is typically available, but we enable it defensively.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  -- Ties profile 1:1 to Supabase Auth user.
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  bio text,
  favorite_genres text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'User profile metadata. One row per auth.users record.';
comment on column public.profiles.id is 'FK to auth.users(id). Also the profile primary key.';
comment on column public.profiles.favorite_genres is 'User-selected favorite genres used for discovery personalization.';
comment on column public.profiles.created_at is 'Row creation timestamp (UTC).';
comment on column public.profiles.updated_at is 'Row last-update timestamp (UTC), maintained by trigger.';

-- Helpful index for lookups by id is covered by PK; no extra index needed.

commit;
