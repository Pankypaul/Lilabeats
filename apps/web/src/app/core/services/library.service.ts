import { Injectable } from '@angular/core';
import { ApiService } from './api.service';
import { SupabaseService } from './supabase.service';
import {
  ApiItemResponse,
  ApiListResponse,
  Favorite,
  HistoryEntry,
  MeResponse,
  Playlist,
  PlaylistSong,
  Profile,
  TrackRef,
} from '../models/track.model';

/**
 * Library/profile data access.
 * Most operations go through our backend API (which uses Supabase service role).
 * Profile update falls back to a direct Supabase client upsert when the backend
 * does not expose a PATCH /me endpoint (the backend currently exposes GET /me).
 */
@Injectable({ providedIn: 'root' })
export class LibraryService {
  constructor(
    private readonly api: ApiService,
    private readonly supabase: SupabaseService,
  ) {}

  // ---------- Favorites ----------
  async listFavorites(): Promise<Favorite[]> {
    const res = await this.api.get<ApiListResponse<Favorite>>('/library/favorites');
    return res.items ?? [];
  }

  async addFavorite(track: TrackRef): Promise<Favorite> {
    const res = await this.api.post<ApiItemResponse<Favorite>>('/library/favorites', this.trackPayload(track));
    return res.item;
  }

  async removeFavorite(videoId: string): Promise<void> {
    await this.api.delete<void>(`/library/favorites/${encodeURIComponent(videoId)}`);
  }

  // ---------- Playlists ----------
  async listPlaylists(): Promise<Playlist[]> {
    const res = await this.api.get<ApiListResponse<Playlist>>('/library/playlists');
    return res.items ?? [];
  }

  async createPlaylist(title: string, description?: string | null): Promise<Playlist> {
    const res = await this.api.post<ApiItemResponse<Playlist>>('/library/playlists', {
      title,
      description: description ?? null,
    });
    return res.item;
  }

  async updatePlaylist(id: string, changes: { title?: string; description?: string | null }): Promise<Playlist> {
    const res = await this.api.patch<ApiItemResponse<Playlist>>(`/library/playlists/${encodeURIComponent(id)}`, changes);
    return res.item;
  }

  async deletePlaylist(id: string): Promise<void> {
    await this.api.delete<void>(`/library/playlists/${encodeURIComponent(id)}`);
  }

  async addSongToPlaylist(playlistId: string, track: TrackRef): Promise<PlaylistSong> {
    const res = await this.api.post<ApiItemResponse<PlaylistSong>>(
      `/library/playlists/${encodeURIComponent(playlistId)}/songs`,
      this.trackPayload(track),
    );
    return res.item;
  }

  async removeSongFromPlaylist(playlistId: string, videoId: string): Promise<void> {
    await this.api.delete<void>(
      `/library/playlists/${encodeURIComponent(playlistId)}/songs/${encodeURIComponent(videoId)}`,
    );
  }

  // ---------- History ----------
  async listHistory(): Promise<HistoryEntry[]> {
    const res = await this.api.get<ApiListResponse<HistoryEntry>>('/library/history');
    return res.items ?? [];
  }

  async addHistory(track: TrackRef): Promise<HistoryEntry> {
    const res = await this.api.post<ApiItemResponse<HistoryEntry>>('/library/history', this.trackPayload(track));
    return res.item;
  }

  // ---------- Profile ----------
  async getProfile(): Promise<MeResponse> {
    return this.api.get<MeResponse>('/me');
  }

  async updateProfile(userId: string, changes: Partial<Profile>): Promise<Profile | null> {
    // 1) Try backend endpoint (if present in the target deployment).
    try {
      const res = await this.api.patch<ApiItemResponse<Profile>>('/me', changes);
      return res.item ?? null;
    } catch {
      // 2) Fallback: direct Supabase upsert (works when profiles table + RLS allow it).
      const payload: Record<string, unknown> = { id: userId, ...changes, updated_at: new Date().toISOString() };
      // Normalize favorite_genres: accept comma-separated string from the form.
      if (typeof payload['favorite_genres'] === 'string') {
        payload['favorite_genres'] = (payload['favorite_genres'] as string)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }
      const { data, error } = await this.supabase.client
        .from('profiles')
        .upsert(payload, { onConflict: 'id' })
        .select('*')
        .maybeSingle();
      if (error) {
        console.warn('[LibraryService] profile update fallback failed:', error.message);
        throw error;
      }
      return (data as Profile) ?? null;
    }
  }

  /** Payload shape expected by the backend library routes. */
  private trackPayload(track: TrackRef): Record<string, unknown> {
    return {
      videoId: track.videoId,
      title: track.title,
      channel: track.channel ?? null,
      thumbnail: track.thumbnail ?? null,
      durationSeconds: track.durationSeconds ?? null,
      source: 'youtube',
    };
  }
}
