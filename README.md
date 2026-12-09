# 🎵 LilaBeats

Reproductor de música estilo Spotify, **100 % local** y sin dependencias:
solo HTML + CSS + JavaScript. Todo funciona abriendo `index.html` con doble clic.

## Cómo usarla

1. Abre `index.html` en tu navegador (Chrome, Edge o Firefox).
2. Crea una cuenta (o entra como **invitado** con un clic).
3. Empieza a reproducir: la música se sintetiza en el navegador con la
   Web Audio API, así que **no necesita archivos MP3 ni internet**.

> Si el navegador bloquea `localStorage` en `file://`, la app sigue
> funcionando con respaldo en memoria (los datos se pierden al cerrar).

## Qué incluye

- **Login / registro simulado** con validación, sesión persistente y acceso
  rápido como invitado.
- **Inicio** con saludo según la hora, accesos rápidos, estantes de álbumes y
  artistas, y "Escuchado recientemente".
- **Buscador** instantáneo por canción, artista, álbum o género, con búsquedas
  recientes y explorar por género.
- **Biblioteca** con tres pestañas: Listas, Artistas y Canciones gustadas.
- **Playlists**: crea, renombra, elimina, añade y quita canciones.
- **Reproductor completo**: play/pausa, anterior/siguiente, barra de
  progreso arrastrable (seek), volumen, aleatorio, repetir (off / todo / una),
  cola de reproducción con "reproducir siguiente", visualizador de barras y
  duración real de cada pista.
- **Atajos de teclado**: `Espacio` play/pausa · `←/→` ±5 s · `N` siguiente ·
  `P` anterior · `M` silenciar · `S` buscar · `H` inicio.
- Datos por usuario (likes, listas, cola, volumen) en `localStorage`.
- Diseño oscuro responsive (funciona en pantallas chicas).

## Estructura

```
spofiy fake/
├── index.html          Pantalla de acceso (login/registro)
├── app.html            Aplicación principal
├── css/
│   ├── login.css       Estilos de la pantalla de acceso
│   └── app.css         Estilos de la app (sidebar, vistas, reproductor)
└── js/
    ├── data.js         Catálogo: artistas, álbumes, canciones y listas
    ├── store.js        Persistencia en localStorage (usuarios y datos)
    ├── auth.js         Lógica del login/registro
    ├── api.js          Búsqueda de música en línea (Deezer / iTunes)
    ├── audio.js        Motor de audio: archivos reales o sintetizador
    └── app.js          Vistas, reproductor, cola, listas y eventos
```

## Descubrir música en línea (API)

La pestaña **Descubrir** tiene dos modos:

**1) Vistas previas (30 s)** — música comercial legal:
- **Deezer (JSONP)** como proveedor principal: sin clave, sin registro, y
  funciona incluso abriendo `index.html` con doble clic.
- **iTunes** como respaldo: también sin clave; usa `fetch()`, así que
  necesita que la app se abra por http (servidor local o GitHub Pages).

**2) Canciones completas** — música libre y entera:
- **Internet Archive** (dominio público y Creative Commons): sin clave, sin
  registro y también por JSONP, así que funciona con doble clic.
- Cada búsqueda devuelve canciones **completas** (suelen durar minutos),
  con su título, artista, álbum y portada reales.

En ambos modos las canciones se integran al catálogo al vuelo: puedes darles
like, añadirlas a una lista, ponerlas en la cola y abrir su página de artista
como cualquier otra. Los resultados son temporales (viven en la sesión).

Para usarlo: abre la app → **Descubrir** → elige el modo → escribe (por
ejemplo "chill", "jazz" para el Archive; "Milo j" o "Bad Bunny" para vistas
previas).

> Las canciones comerciales completas (Milo J, Bad Bunny…) no están
> disponibles legalmente por ninguna API pública: para esas usa tus propios
> archivos en `music/`. Spotify y YouTube Music no permiten rellenar
> reproductores ajenos, y las apps que "enlazan" audio de YouTube infringen
> sus términos y caen por DMCA.

## Cómo se genera la música

Cada canción de `js/data.js` lleva una *partitura*: una escala, un tempo y un
patrón de 32 pasos (corcheas). `js/audio.js` la interpreta con osciladores:
melodía, bajo, hi-hat y un pad cada dos compases. La barra de progreso usa la
duración declarada en la canción, y el patrón se repite en bucle.

## Usar música real (tus archivos)

El motor es **híbrido**: si una canción tiene archivo, suena ese audio; si no,
suena el sintetizador. Pasos:

1. Copia tus archivos en la carpeta `music/`. Formatos válidos: `.mp3`,
   `.ogg`, `.wav`, `.m4a` y también `.webm` / `.mp4` (un video descargado
   funciona: solo se usa su pista de audio).
2. En `js/data.js`, pon la ruta en el campo `src` de la canción:
   `src: 'music/mi-cancion.webm'` (rutas relativas, minúsculas, sin espacios).
3. Recarga la app.

Estado actual: 5 canciones reales conectadas (Xavi, HUMBE y un archivo suelto),
agrupadas en la lista **"Mi música"** del inicio. Detalles y cómo renombrar
metadatos: `music/LEEME.txt`. Si un archivo no se encuentra, la app avisa y
sigue con el sonido sintetizado, así que nunca se queda en silencio.

## Notas

- Proyecto de demostración educativa: las contraseñas se guardan tal cual en
  el navegador (sin hash), porque nunca salen del equipo.
- Catálogo y letras ficticios.