import { Injectable } from '@angular/core';
import { ApiService } from './api.service';
import { TrackRef } from '../models/track.model';

interface SearchResponse {
  provider: 'youtube';
  items: TrackRef[];
}

interface VideoResponse {
  provider: 'youtube';
  item: TrackRef;
}

/**
 * YouTube data access via OUR backend proxy.
 * The YouTube API key lives on the server (apps/api) and is never exposed here.
 */
@Injectable({ providedIn: 'root' })
export class YoutubeService {
  constructor(private readonly api: ApiService) {}

  /** Search YouTube (music category) through the backend proxy. */
  async search(query: string, max = 12): Promise<TrackRef[]> {
    const q = query.trim();
    if (!q) return [];
    const res = await this.api.get<SearchResponse>('/youtube/search', { q, max });
    return res.items ?? [];
  }

  /** Fetch metadata for a single YouTube video through the backend proxy. */
  async getVideo(videoId: string): Promise<TrackRef | null> {
    const id = (videoId || '').trim();
    if (!id) return null;
    const res = await this.api.get<VideoResponse>(`/youtube/videos/${encodeURIComponent(id)}`);
    return res.item ?? null;
  }
}
