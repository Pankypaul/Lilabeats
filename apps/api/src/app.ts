import cors from 'cors';
import express from 'express';
import { youtubeRouter } from './routes/youtube.js';
import { libraryRouter } from './routes/library.js';
import { meRouter } from './routes/me.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';

export function createApp() {
  const app = express();

  // If deployed behind a proxy (Vercel/Render/etc.), trust it for correct protocol/ip handling.
  app.set('trust proxy', 1);

  app.use(
    cors({
      origin: true, // reflect request origin; suitable for this app's dev/prototype setup
      credentials: true,
      allowedHeaders: ['Content-Type', 'Authorization'],
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    }),
  );
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'spofiy-fake-api', ts: new Date().toISOString() });
  });

  app.use('/api/youtube', youtubeRouter);
  app.use('/api/library', libraryRouter);
  app.use('/api/me', meRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
