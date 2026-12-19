-- 002_favorites.sql
-- Favorites table: stores a user's saved YouTube tracks (metadata only).

begin;

create table if not exists public.favorites (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  video_id text not null,
  title text not null,
  channel text,
  thumbnail text,
  duration_seconds integer,
  created_at timestamptz not null default now(),
  -- Prevent duplicate saves of the same video by the same user.
  constraint favorites_user_video_unique unique (user_id, video_id)
);

comment on table public.favorites is 'User favorite tracks. Stores only YouTube metadata/videoId, never media files.';
comment on column public.favorites.video_id is 'YouTube video ID (source of playback).';
comment on column public.favorites.user_id is 'Owner of the favorite; must match auth.uid() under RLS.';
comment on column public.favorites.duration_seconds is 'Video duration in seconds, when known.';

-- Supports per-user queries and enforces/accelerates uniqueness lookup.
create index if not exists favorites_user_id_idx on public.favorites (user_id);
-- Unique constraint creates an index on (user_id, video_id), but kept explicit via constraint.

commit;
