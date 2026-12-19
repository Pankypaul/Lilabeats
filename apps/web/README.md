# LilaBeats Web (Ionic + Angular)

Frontend de descubrimiento musical con reproducción oficial de YouTube.

## Requisitos

- Backend de `apps/api` corriendo.
- Proyecto de Supabase con las migraciones de `supabase/migrations` aplicadas.
- Variables en `src/environments/environment.ts`: `supabaseUrl` y `supabaseAnonKey`.

## Arranque

```bash
npm install
npm start
```

La app queda en `http://localhost:4200` y el proxy envía `/api` al backend local.

## Reproductor

- Usa YouTube IFrame Player API.
- El iframe es visible y mantiene los controles oficiales.
- La app solo guarda videoId y metadatos; nunca audio ni video.
