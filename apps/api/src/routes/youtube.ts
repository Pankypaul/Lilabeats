import { Router } from 'express';
import { asyncHandler, HttpError } from '../middleware/error.js';
import { getYouTubeTrackById, isValidVideoId, normalizeMax, searchYouTubeTracks } from '../lib/youtube.js';

export const youtubeRouter = Router();

youtubeRouter.get(
  '/search',
  asyncHandler(async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!q) {
      throw new HttpError(400, 'Query parameter "q" is required');
    }
    if (q.length > 120) {
      throw new HttpError(400, 'Query parameter "q" is too long (max 120 characters)');
    }

    const max = normalizeMax(req.query.max, 10);
    const items = await searchYouTubeTracks(q, max);
    res.json({ provider: 'youtube' as const, items });
  }),
);

youtubeRouter.get(
  '/videos/:videoId',
  asyncHandler(async (req, res) => {
    const rawId = req.params.videoId;
    const videoId = Array.isArray(rawId) ? rawId[0] : rawId;
    if (!videoId || !isValidVideoId(videoId)) {
      throw new HttpError(400, 'Invalid videoId (expected 11-char YouTube id)');
    }

    const track = await getYouTubeTrackById(videoId);
    if (!track) {
      throw new HttpError(404, 'Video not found');
    }
    res.json({ provider: 'youtube' as const, item: track });
  }),
);
