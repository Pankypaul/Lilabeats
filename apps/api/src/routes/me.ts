import { Router } from 'express';
import { asyncHandler, HttpError } from '../middleware/error.js';
import { requireAuth } from '../middleware/auth.js';
import { getSupabaseAdmin } from '../lib/supabase.js';

export const meRouter = Router();

meRouter.use(requireAuth);

function asNullableString(value: unknown): string | null {
  if (value == null || value === '') return null;
  return typeof value === 'string' ? value : null;
}

function asGenres(value: unknown): string[] | null {
  if (value == null) return null;
  if (Array.isArray(value)) {
    return value.filter((v): v is string => typeof v === 'string').map((v) => v.trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value.split(',').map((v) => v.trim()).filter(Boolean);
  }
  return null;
}

meRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const userId = req.userId;
    if (!userId) throw new HttpError(401, 'Unauthorized');

    const supabase = getSupabaseAdmin();
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    // If the profile row/table is not available yet, still return the authenticated user id.
    if (error) {
      res.json({ userId, profile: null });
      return;
    }

    res.json({ userId, profile: profile ?? null });
  }),
);

meRouter.patch(
  '/',
  asyncHandler(async (req, res) => {
    const userId = req.userId;
    if (!userId) throw new HttpError(401, 'Unauthorized');

    const body = (req.body ?? {}) as Record<string, unknown>;
    const updates: Record<string, unknown> = {};

    if ('display_name' in body) updates.display_name = asNullableString(body.display_name);
    if ('bio' in body) updates.bio = asNullableString(body.bio);
    if ('avatar_url' in body) updates.avatar_url = asNullableString(body.avatar_url);
    if ('favorite_genres' in body) {
      const genres = asGenres(body.favorite_genres);
      if (genres !== null) updates.favorite_genres = genres;
    }
    if ('email' in body) {
      const email = asNullableString(body.email);
      if (email) updates.email = email;
    }

    if (Object.keys(updates).length === 0) {
      throw new HttpError(400, 'No valid fields to update');
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('profiles')
      .upsert({ id: userId, ...updates }, { onConflict: 'id' })
      .select('*')
      .maybeSingle();

    if (error) throw new HttpError(500, `Failed to update profile: ${error.message}`);
    res.json({ item: data ?? null });
  }),
);
