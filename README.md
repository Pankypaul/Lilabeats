# LilaBeats · Plataforma musical basada en YouTube

Repositorio con la app local original y la nueva plataforma modular.

## Estructura

```txt
index.html / app.html / css / js / music   App local original (se conserva)
apps/api                                  Node + Express REST API
apps/web                                  Ionic + Angular frontend
supabase/migrations                       SQL + RLS
vercel.json                               Config de deployment
```

## Filosofía

YouTube es la fuente oficial de reproducción. La app solo gestiona búsqueda,
usuarios, favoritos, playlists e historial. No almacena, descarga, convierte
ni redistribuye música.

## Desarrollo local

1. Supabase: crear proyecto y ejecutar migraciones en orden.
2. API: `cd apps/api && cp .env.example .env` (rellenar) `&& npm install && npm run dev`.
3. Web: `cd apps/web` (rellenar environments) `&& npm install && npm start`.
4. Abrir `http://localhost:4200`.

## Deploy en Vercel

- `apps/web`: build `npm run build`, output `dist/app`.
- `apps/api`: endpoints serverless (adaptar entry si Vercel lo requiere).
- Variables de entorno: Supabase URL/keys y YOUTUBE_API_KEY.

## Estado

- API compila con `npm run build`.
- Web compila con `npm run build`.
- La app local original no fue modificada.
