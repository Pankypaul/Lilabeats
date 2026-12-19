import { env } from './env.js';
import type { TrackRef } from '../types.js';

const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;

export function isValidVideoId(value: string): boolean {
  return VIDEO_ID_RE.test(value);
}

export function normalizeMax(value: unknown, fallback = 10): number {
  const n = typeof value === 'string' ? Number(value) : typeof value === 'number' ? value : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(25, Math.max(1, Math.floor(n)));
}

export function parseIso8601DurationToSeconds(iso: string | undefined | null): number | null {
  if (!iso) return null;
  // Examples: PT4M13S, PT1H2M3S, PT30S, P1DT2H
  const m = iso.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!m) return null;
  const days = Number(m[1] ?? 0);
  const hours = Number(m[2] ?? 0);
  const minutes = Number(m[3] ?? 0);
  const seconds = Number(m[4] ?? 0);
  const total = days * 86400 + hours * 3600 + minutes * 60 + seconds;
  return Number.isFinite(total) ? total : null;
}

interface YouTubeSearchItem {
  id?: { videoId?: string };
  snippet?: {
    title?: string;
    channelTitle?: string;
    channelId?: string;
    publishedAt?: string;
    thumbnails?: {
      high?: { url?: string };
      medium?: { url?: string };
      default?: { url?: string };
    };
  };
}

interface YouTubeSearchResponse {
  items?: YouTubeSearchItem[];
  error?: { message?: string; errors?: Array<{ reason?: string; message?: string }> };
}

interface YouTubeVideoItem {
  id?: string;
  snippet?: {
    title?: string;
    channelTitle?: string;
    channelId?: string;
    publishedAt?: string;
    thumbnails?: {
      high?: { url?: string };
      medium?: { url?: string };
      default?: { url?: string };
    };
  };
  contentDetails?: {
    duration?: string;
  };
}

interface YouTubeVideosResponse {
  items?: YouTubeVideoItem[];
  error?: { message?: string; errors?: Array<{ reason?: string; message?: string }> };
}

function pickThumbnail(snippet: YouTubeVideoItem['snippet'] | YouTubeSearchItem['snippet']): string | null {
  return (
    snippet?.thumbnails?.high?.url ??
    snippet?.thumbnails?.medium?.url ??
    snippet?.thumbnails?.default?.url ??
    null
  );
}

async function ytFetch<T>(path: string, params: Record<string, string>): Promise<T> {
  const base = env.youtubeApiBaseUrl().replace(/\/$/, '');
  const url = new URL(`${base}${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set('key', env.youtubeApiKey());

  const res = await fetch(url.toString(), {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: { message?: string } };
  if (!res.ok) {
    const msg = (data as { error?: { message?: string } })?.error?.message || `YouTube API request failed (${res.status})`;
    const err = new Error(msg) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  if ((data as { error?: { message?: string } })?.error?.message) {
    const err = new Error((data as { error?: { message?: string } }).error!.message) as Error & { status?: number };
    err.status = 502;
    throw err;
  }
  return data;
}

function mapVideoItemToTrack(item: YouTubeVideoItem): TrackRef | null {
  const videoId = item.id;
  if (!videoId || !isValidVideoId(videoId)) return null;
  const snippet = item.snippet;
  return {
    videoId,
    title: snippet?.title ?? 'Untitled',
    channel: snippet?.channelTitle ?? 'Unknown channel',
    channelId: snippet?.channelId ?? '',
    thumbnail: pickThumbnail(snippet),
    durationSeconds: parseIso8601DurationToSeconds(item.contentDetails?.duration),
    source: 'youtube',
    publishedAt: snippet?.publishedAt ?? null,
  };
}

export async function searchYouTubeTracks(query: string, maxResults: number): Promise<TrackRef[]> {
  const q = query.trim();
  if (!q) return [];

  const search = await ytFetch<YouTubeSearchResponse>('/search', {
    part: 'snippet',
    type: 'video',
    videoCategoryId: '10', // Music
    maxResults: String(normalizeMax(maxResults)),
    q,
  });

  const ids = (search.items ?? [])
    .map((item) => item.id?.videoId)
    .filter((id): id is string => typeof id === 'string' && isValidVideoId(id));

  if (ids.length === 0) return [];

  // Fetch content details (duration) for the returned IDs.
  const videos = await ytFetch<YouTubeVideosResponse>('/videos', {
    part: 'contentDetails,snippet',
    id: ids.join(','),
  });

  const byId = new Map<string, YouTubeVideoItem>();
  for (const item of videos.items ?? []) {
    if (item.id) byId.set(item.id, item);
  }

  // Preserve search order.
  const tracks: TrackRef[] = [];
  for (const id of ids) {
    const item = byId.get(id);
    if (!item) continue;
    const track = mapVideoItemToTrack(item);
    if (track) tracks.push(track);
  }
  return tracks;
}

export async function getYouTubeTrackById(videoId: string): Promise<TrackRef | null> {
  if (!isValidVideoId(videoId)) return null;
  const videos = await ytFetch<YouTubeVideosResponse>('/videos', {
    part: 'contentDetails,snippet',
    id: videoId,
  });
  const item = (videos.items ?? [])[0];
  if (!item) return null;
  return mapVideoItemToTrack(item);
}
