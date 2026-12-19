-- 003_playlists.sql
-- Playlists table: user-owned playlist containers (metadata only).

begin;

create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.playlists is 'User playlists. Contains playlist metadata; songs are in playlist_songs.';
comment on column public.playlists.user_id is 'Owner of the playlist; must match auth.uid() under RLS.';
comment on column public.playlists.title is 'Playlist title (1-80 chars).';
comment on column public.playlists.updated_at is 'Row last-update timestamp (UTC), maintained by trigger.';

create index if not exists playlists_user_id_idx on public.playlists (user_id);

commit;
