import { Router } from 'express';
import { asyncHandler, HttpError } from '../middleware/error.js';
import { requireAuth } from '../middleware/auth.js';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { isValidVideoId } from '../lib/youtube.js';

export const libraryRouter = Router();

// All library routes require authentication.
libraryRouter.use(requireAuth);

function requireUserId(req: { userId?: string }): string {
  if (!req.userId) throw new HttpError(401, 'Unauthorized');
  return req.userId;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function asOptionalString(value: unknown): string | null {
  if (value == null) return null;
  return typeof value === 'string' ? value : null;
}

function asOptionalNumber(value: unknown): number | null {
  if (value == null || value === '') return null;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  return null;
}

function parseVideoIdParam(raw: string | string[] | undefined): string {
  const videoId = Array.isArray(raw) ? raw[0] : raw;
  if (!videoId || !isValidVideoId(videoId)) {
    throw new HttpError(400, 'Invalid videoId (expected 11-char YouTube id)');
  }
  return videoId;
}

function parseIdParam(raw: string | string[] | undefined, name = 'id'): string {
  const id = Array.isArray(raw) ? raw[0] : raw;
  if (!id || typeof id !== 'string' || id.trim() === '') {
    throw new HttpError(400, `Invalid ${name}`);
  }
  // Basic guard against injection into path-shaped filters; UUIDs/numeric ids are fine.
  if (id.length > 128) throw new HttpError(400, `Invalid ${name}`);
  return id;
}

function normalizeTrackInput(body: unknown): {
  video_id: string;
  title: string;
  channel: string | null;
  thumbnail: string | null;
  duration_seconds: number | null;
} {
  if (!body || typeof body !== 'object') {
    throw new HttpError(400, 'Invalid JSON body');
  }
  const b = body as Record<string, unknown>;
  const videoId = asString(b.videoId);
  if (!videoId || !isValidVideoId(videoId)) {
    throw new HttpError(400, 'Invalid or missing videoId');
  }
  const title = asString(b.title)?.trim();
  if (!title) {
    throw new HttpError(400, 'Missing title');
  }
  const channel = asOptionalString(b.channel)?.trim() ?? null;
  const thumbnail = asOptionalString(b.thumbnail)?.trim() ?? null;
  const durationSeconds = asOptionalNumber(b.durationSeconds);
  if (b.durationSeconds != null && durationSeconds == null) {
    throw new HttpError(400, 'durationSeconds must be a number when provided');
  }

  return {
    video_id: videoId,
    title,
    channel,
    thumbnail,
    duration_seconds: durationSeconds,
  };
}

// ---------- Favorites ----------
libraryRouter.get(
  '/favorites',
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('favorites')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw new HttpError(500, `Failed to load favorites: ${error.message}`);
    res.json({ items: data ?? [] });
  }),
);

libraryRouter.post(
  '/favorites',
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const track = normalizeTrackInput(req.body);
    const supabase = getSupabaseAdmin();

    const payload = {
      user_id: userId,
      video_id: track.video_id,
      title: track.title,
      channel: track.channel,
      thumbnail: track.thumbnail,
      duration_seconds: track.duration_seconds,
    };

    const { data, error } = await supabase
      .from('favorites')
      .upsert(payload, { onConflict: 'user_id,video_id' })
      .select('*')
      .single();

    if (error) throw new HttpError(500, `Failed to save favorite: ${error.message}`);
    res.status(201).json({ item: data });
  }),
);

libraryRouter.delete(
  '/favorites/:videoId',
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const videoId = parseVideoIdParam(req.params.videoId);
    const supabase = getSupabaseAdmin();

    const { error } = await supabase
      .from('favorites')
      .delete()
      .eq('user_id', userId)
      .eq('video_id', videoId);

    if (error) throw new HttpError(500, `Failed to delete favorite: ${error.message}`);
    res.status(204).send();
  }),
);

// ---------- Playlists ----------
libraryRouter.get(
  '/playlists',
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const supabase = getSupabaseAdmin();

    // Nested select returns playlist_songs for each playlist. RLS/service filter on playlists owner.
    const { data, error } = await supabase
      .from('playlists')
      .select('*, playlist_songs(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw new HttpError(500, `Failed to load playlists: ${error.message}`);
    res.json({ items: data ?? [] });
  }),
);

libraryRouter.post(
  '/playlists',
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const title = asString(body.title)?.trim();
    if (!title) throw new HttpError(400, 'Missing title');
    if (title.length > 120) throw new HttpError(400, 'Title is too long (max 120 characters)');
    const description = asOptionalString(body.description)?.trim() ?? null;
    if (description && description.length > 500) throw new HttpError(400, 'Description is too long (max 500 characters)');

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('playlists')
      .insert({ user_id: userId, title, description })
      .select('*')
      .single();

    if (error) throw new HttpError(500, `Failed to create playlist: ${error.message}`);
    res.status(201).json({ item: data });
  }),
);

libraryRouter.patch(
  '/playlists/:id',
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const id = parseIdParam(req.params.id, 'playlist id');
    const body = (req.body ?? {}) as Record<string, unknown>;

    const updates: Record<string, unknown> = {};
    if ('title' in body) {
      const title = asString(body.title)?.trim();
      if (!title) throw new HttpError(400, 'Title cannot be empty');
      if (title.length > 120) throw new HttpError(400, 'Title is too long (max 120 characters)');
      updates.title = title;
    }
    if ('description' in body) {
      const description = asOptionalString(body.description);
      if (description && description.length > 500) throw new HttpError(400, 'Description is too long (max 500 characters)');
      updates.description = description?.trim() ?? null;
    }

    if (Object.keys(updates).length === 0) {
      throw new HttpError(400, 'No valid fields to update (allowed: title, description)');
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('playlists')
      .update(updates)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .maybeSingle();

    if (error) throw new HttpError(500, `Failed to update playlist: ${error.message}`);
    if (!data) throw new HttpError(404, 'Playlist not found');
    res.json({ item: data });
  }),
);

libraryRouter.delete(
  '/playlists/:id',
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const id = parseIdParam(req.params.id, 'playlist id');
    const supabase = getSupabaseAdmin();

    // Ensure ownership and return 404 when not found/owned.
    const { data, error } = await supabase
      .from('playlists')
      .delete()
      .eq('id', id)
      .eq('user_id', userId)
      .select('id')
      .maybeSingle();

    if (error) throw new HttpError(500, `Failed to delete playlist: ${error.message}`);
    if (!data) throw new HttpError(404, 'Playlist not found');
    res.status(204).send();
  }),
);

libraryRouter.post(
  '/playlists/:id/songs',
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const playlistId = parseIdParam(req.params.id, 'playlist id');
    const track = normalizeTrackInput(req.body);
    const supabase = getSupabaseAdmin();

    // Confirm playlist ownership before inserting a song (service role bypasses RLS).
    const { data: playlist, error: playlistError } = await supabase
      .from('playlists')
      .select('id')
      .eq('id', playlistId)
      .eq('user_id', userId)
      .maybeSingle();

    if (playlistError) throw new HttpError(500, `Failed to verify playlist: ${playlistError.message}`);
    if (!playlist) throw new HttpError(404, 'Playlist not found');

    const payload = {
      playlist_id: playlistId,
      user_id: userId,
      video_id: track.video_id,
      title: track.title,
      channel: track.channel,
      thumbnail: track.thumbnail,
      duration_seconds: track.duration_seconds,
    };

    const { data, error } = await supabase
      .from('playlist_songs')
      .insert(payload)
      .select('*')
      .single();

    if (error) throw new HttpError(500, `Failed to add song to playlist: ${error.message}`);
    res.status(201).json({ item: data });
  }),
);

libraryRouter.delete(
  '/playlists/:id/songs/:videoId',
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const playlistId = parseIdParam(req.params.id, 'playlist id');
    const videoId = parseVideoIdParam(req.params.videoId);
    const supabase = getSupabaseAdmin();

    // Scope by user_id and playlist_id for ownership safety.
    const { data, error } = await supabase
      .from('playlist_songs')
      .delete()
      .eq('playlist_id', playlistId)
      .eq('user_id', userId)
      .eq('video_id', videoId)
      .select('id');

    if (error) throw new HttpError(500, `Failed to remove song from playlist: ${error.message}`);
    if (!data || data.length === 0) throw new HttpError(404, 'Playlist song not found');
    res.status(204).send();
  }),
);

// ---------- History ----------
libraryRouter.get(
  '/history',
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('history')
      .select('*')
      .eq('user_id', userId)
      .order('played_at', { ascending: false })
      .limit(100);

    if (error) throw new HttpError(500, `Failed to load history: ${error.message}`);
    res.json({ items: data ?? [] });
  }),
);

libraryRouter.post(
  '/history',
  asyncHandler(async (req, res) => {
    const userId = requireUserId(req);
    const track = normalizeTrackInput(req.body);
    const supabase = getSupabaseAdmin();

    const payload = {
      user_id: userId,
      video_id: track.video_id,
      title: track.title,
      channel: track.channel,
      thumbnail: track.thumbnail,
      duration_seconds: track.duration_seconds,
      // played_at defaults to now() in DB; omit to use DB default.
    };

    const { data, error } = await supabase
      .from('history')
      .insert(payload)
      .select('*')
      .single();

    if (error) throw new HttpError(500, `Failed to save history entry: ${error.message}`);
    res.status(201).json({ item: data });
  }),
);
