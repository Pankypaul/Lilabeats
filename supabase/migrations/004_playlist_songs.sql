-- 004_playlist_songs.sql
-- Playlist songs: ordered YouTube track entries within a playlist (metadata only).

begin;

create table if not exists public.playlist_songs (
  id bigint generated always as identity primary key,
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  video_id text not null,
  title text not null,
  channel text,
  thumbnail text,
  duration_seconds integer,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  -- Prevent the same video from being added twice to the same playlist.
  constraint playlist_songs_playlist_video_unique unique (playlist_id, video_id)
);

comment on table public.playlist_songs is 'Songs inside playlists. Stores only YouTube metadata/videoId, never media files.';
comment on column public.playlist_songs.playlist_id is 'Parent playlist.';
comment on column public.playlist_songs.user_id is 'Denormalized owner for simple RLS checks; must match playlist owner.';
comment on column public.playlist_songs.position is 'Display/order position within the playlist (0-based or 1-based by app convention).';
comment on column public.playlist_songs.video_id is 'YouTube video ID (source of playback).';

-- Supports listing songs in playlist order.
create index if not exists playlist_songs_playlist_position_idx on public.playlist_songs (playlist_id, position);
-- Supports per-user queries.
create index if not exists playlist_songs_user_id_idx on public.playlist_songs (user_id);

commit;
