# LilaBeats API (Node + Express)

REST API segura para una plataforma de descubrimiento musical basada en YouTube.

- La clave de YouTube Data API vive solo en el servidor (`YOUTUBE_API_KEY`).
- El frontend nunca recibe la clave ni descarga/redirige audio.
- La API solo consulta metadatos y expone operaciones de biblioteca en Supabase.

## Arranque

```bash
cp .env.example .env
# edita .env con Supabase URL, service role key y YouTube API key
npm install
npm run dev
```

La API queda en `http://localhost:3001/api`.

## Endpoints

Públicos:

- `GET /api/health`
- `GET /api/youtube/search?q=...&max=...`
- `GET /api/youtube/videos/:videoId`

Autenticados (Bearer token de Supabase):

- `GET /api/me`, `PATCH /api/me`
- `GET/POST /api/library/favorites`, `DELETE /api/library/favorites/:videoId`
- `GET/POST /api/library/playlists`, `PATCH/DELETE /api/library/playlists/:id`
- `POST /api/library/playlists/:id/songs`, `DELETE /api/library/playlists/:id/songs/:videoId`
- `GET/POST /api/library/history`

## Seguridad

- Autenticación JWT con JWKS de Supabase y fallback a `auth.getUser()`.
- Service role key solo en el servidor.
- Las rutas filtran además por `user_id`.
- RLS en Supabase como segunda barrera.
