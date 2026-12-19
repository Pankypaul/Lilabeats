-- 005_history.sql
-- Play history: records when a user plays a YouTube track (metadata only).

begin;

create table if not exists public.history (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  video_id text not null,
  title text not null,
  channel text,
  thumbnail text,
  duration_seconds integer,
  played_at timestamptz not null default now()
);

comment on table public.history is 'User playback history. Stores only YouTube metadata/videoId, never media files.';
comment on column public.history.user_id is 'Owner of the history entry; must match auth.uid() under RLS.';
comment on column public.history.played_at is 'When the track was played (UTC).';
comment on column public.history.video_id is 'YouTube video ID (source of playback).';

-- Supports "recent plays" queries per user.
create index if not exists history_user_played_at_idx on public.history (user_id, played_at desc);
create index if not exists history_user_id_idx on public.history (user_id);

commit;
