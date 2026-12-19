export type TrackSource = 'youtube';

export interface TrackRef {
  videoId: string;
  title: string;
  channel: string;
  channelId: string;
  thumbnail: string | null;
  durationSeconds: number | null;
  source: TrackSource;
  publishedAt: string | null;
}

export interface ApiErrorBody {
  error: string;
  details?: unknown;
}

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      authToken?: string;
    }
  }
}

export {};
