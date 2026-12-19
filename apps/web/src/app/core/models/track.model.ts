/**
 * Core data models shared across the frontend.
 * These mirror the backend API contracts (apps/api) where applicable.
 */

export type TrackSource = 'youtube';

/** A playable/referenceable track coming from YouTube (metadata only). */
export interface TrackRef {
  videoId: string;
  title: string;
  channel: string;
  channelId?: string;
  thumbnail: string | null;
  durationSeconds: number | null;
  source: TrackSource;
  publishedAt?: string | null;
}

/** A saved favorite row (DB shape). */
export interface Favorite {
  id?: number | string;
  user_id?: string;
  video_id: string;
  title: string;
  channel: string | null;
  thumbnail: string | null;
  duration_seconds: number | null;
  created_at?: string;
}

/** A song inside a playlist (DB shape). */
export interface PlaylistSong {
  id?: number | string;
  playlist_id: string;
  user_id?: string;
  video_id: string;
  title: string;
  channel: string | null;
  thumbnail: string | null;
  duration_seconds: number | null;
  created_at?: string;
}

/** A playlist with its songs. */
export interface Playlist {
  id: string;
  user_id?: string;
  title: string;
  description: string | null;
  created_at?: string;
  updated_at?: string;
  playlist_songs?: PlaylistSong[];
}

/** A playback history entry (DB shape). */
export interface HistoryEntry {
  id?: number | string;
  user_id?: string;
  video_id: string;
  title: string;
  channel: string | null;
  thumbnail: string | null;
  duration_seconds: number | null;
  played_at: string;
}

/** User profile (mirrors Supabase profiles table; fields are optional/tolerant). */
export interface Profile {
  id: string;
  email?: string | null;
  display_name?: string | null;
  bio?: string | null;
  favorite_genres?: string[] | string | null;
  avatar_url?: string | null;
  created_at?: string;
  updated_at?: string;
  [key: string]: unknown;
}

/** Generic API list/item envelopes used by our backend. */
export interface ApiListResponse<T> {
  items: T[];
}

export interface ApiItemResponse<T> {
  item: T;
}

export interface MeResponse {
  userId: string;
  profile: Profile | null;
}

/** Helper: map any DB-like track row to a TrackRef for the player. */
export function toTrackRef(row: {
  video_id?: string;
  videoId?: string;
  title: string;
  channel?: string | null;
  thumbnail?: string | null;
  duration_seconds?: number | null;
  durationSeconds?: number | null;
  source?: TrackSource;
}): TrackRef {
  return {
    videoId: (row.video_id ?? row.videoId ?? '').toString(),
    title: row.title,
    channel: row.channel ?? 'YouTube',
    thumbnail: row.thumbnail ?? null,
    durationSeconds: row.duration_seconds ?? row.durationSeconds ?? null,
    source: row.source ?? 'youtube',
  };
}
