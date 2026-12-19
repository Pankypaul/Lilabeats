# Supabase migrations (VibeTunes)

This folder contains ordered PostgreSQL migrations for the VibeTunes YouTube-based music discovery app.

## What this schema stores

- **Metadata only.** The database stores YouTube metadata and `video_id` references (title, channel, thumbnail, duration, timestamps, playlist/profile info).
- **No audio/video files are ever stored** in Supabase/Postgres. Playback is streamed from YouTube using the saved `video_id`.

## Tables

- `public.profiles` — one row per `auth.users` user (display name, avatar, bio, favorite genres)
- `public.favorites` — user-saved tracks (`user_id`, `video_id`, metadata)
- `public.playlists` — user-owned playlists
- `public.playlist_songs` — songs inside playlists (includes `position`)
- `public.history` — played track history (`played_at`)

## Migration files (run in order)

1. `migrations/001_profiles.sql`
2. `migrations/002_favorites.sql`
3. `migrations/003_playlists.sql`
4. `migrations/004_playlist_songs.sql`
5. `migrations/005_history.sql`
6. `migrations/006_triggers_policies.sql`

## How to run (Supabase SQL Editor)

1. Open your Supabase project dashboard.
2. Go to **SQL Editor**.
3. Run each migration file **in order** (001 → 006).
   - Create a new query, paste the contents of the migration file, and click **Run**.
   - Confirm it succeeds before moving to the next file.
4. (Optional) If you use the Supabase CLI locally, you can also place these in `supabase/migrations/` and run `supabase db push` / your usual migration workflow.

## RLS (Row Level Security)

RLS is enabled on all app tables. Policies restrict access to the authenticated owner:

- `profiles`: a user can **select/insert/update only their own row** (`auth.uid() = id`). No public select policy is included.
- `favorites`, `playlists`, `playlist_songs`, `history`: a user can perform **select/insert/update/delete only on rows they own** (`auth.uid() = user_id`).
- `playlist_songs` inserts/updates additionally require the referenced `playlist_id` to belong to the same user (ownership check against `public.playlists`).

This means anon/authenticated clients can only access their own data when using Supabase client keys. The `service_role` key bypasses RLS (server-side only; never expose it to the browser).

## Triggers / automation

- `profiles.updated_at` and `playlists.updated_at` are auto-updated on row updates.
- A trigger on `auth.users` insert auto-creates a `public.profiles` row.
  - `display_name` defaults to `raw_user_meta_data->>'name'`, then the email local-part, then `User`.

## Notes

- Uses `gen_random_uuid()` for playlist IDs (pgcrypto enabled defensively in `001_profiles.sql`).
- Uses `auth.uid()` in RLS policies (Supabase Auth).
- Unique constraints prevent duplicate favorites per user/video and duplicate songs per playlist/video.
