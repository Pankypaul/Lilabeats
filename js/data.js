/**
 * LilaBeats · Catálogo de datos
 * Artistas, álbumes, canciones y listas de reproducción.
 * Cada canción puede llevar "src" con la ruta a un archivo real
 * (music/mi-cancion.mp3 | .webm | .mp4 | .ogg | .wav | .m4a).
 * Si no hay archivo, suena el sintetizador usando su "partitura"
 * (pattern de 32 pasos + scale/root/bpm). Ver music/LEEME.txt.
 */
window.LB = window.LB || {};

LB.data = (function () {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* Artistas                                                            */
  /* ------------------------------------------------------------------ */
  const artists = [
    { id: 'ar_duna',    name: 'Duna Eléctrica', genre: 'Electrónica',   colors: ['#8b5cf6', '#22d3ee'], listeners: 1284930, bio: 'Dúo de sintetizadores que convierte el desierto en pista de baile.' },
    { id: 'ar_orbital', name: 'Orbital',       genre: 'Ambient',       colors: ['#38bdf8', '#a78bfa'], listeners: 842113,  bio: 'Capas de sonido flotante para mirar el techo y pensar demasiado.' },
    { id: 'ar_marlow',  name: 'Marlow',        genre: 'Indie',         colors: ['#f97316', '#ec4899'], listeners: 2104882, bio: 'Guitarras de carretera, coros enormes y letras de madrugada.' },
    { id: 'ar_vera',    name: 'Vera Sol',      genre: 'Lo-fi',         colors: ['#fbbf24', '#34d399'], listeners: 653204,  bio: 'Beats suaves, café frío y tardes de lluvia.' },
    { id: 'ar_novak',   name: 'Nova K',        genre: 'Sintético',     colors: ['#f472b6', '#818cf8'], listeners: 1578301, bio: 'Pop de otro planeta: melodías brillantes y bajos gordos.' },
    { id: 'ar_sable',   name: 'Sable',         genre: 'Alternativo',   colors: ['#cbd5e1', '#64748b'], listeners: 427950,  bio: 'Voz rasposa, pianos de cuarto chico y silencios incómodos.' },
    { id: 'ar_xavi',    name: 'Xavi',          genre: 'Corridos tumbados', colors: ['#d97706', '#7f1d1d'], listeners: 24100877, bio: 'Cantante mexicano de corridos tumbados, voz de la nueva escena regional.' },
    { id: 'ar_humbe',   name: 'HUMBE',         genre: 'Pop alternativo', colors: ['#e11d48', '#7c3aed'], listeners: 1840213,  bio: 'Proyecto pop/alternativo mexicano, vulnerable y muy melódico.' },
    { id: 'ar_suelto',  name: 'Sin artista',   genre: 'Varios',       colors: ['#64748b', '#0f172a'], listeners: 0,        bio: 'Archivo suelto: dime el artista real y lo renombro en js/data.js.' },
    { id: 'ar_lisa',    name: 'Lisa',          genre: 'K-pop',        colors: ['#f472b6', '#fb7185'], listeners: 62000000, bio: 'Cantante tailandesa, exintegrante de BLACKPINK.' }
  ];

  /* ------------------------------------------------------------------ */
  /* Álbumes                                                            */
  /* ------------------------------------------------------------------ */
  const albums = [
    { id: 'al_nocturno',  title: 'Nocturno',   artist: 'ar_duna',    year: 2025 },
    { id: 'al_sinsuelo',  title: 'Sin Suelo',  artist: 'ar_orbital', year: 2024 },
    { id: 'al_carretera', title: 'Carretera',  artist: 'ar_marlow',  year: 2026 },
    { id: 'al_rem',       title: 'Rem',        artist: 'ar_vera',    year: 2025 },
    { id: 'al_ondas',     title: 'Ondas',      artist: 'ar_novak',   year: 2026 },
    { id: 'al_cuaderno',  title: 'Cuaderno',   artist: 'ar_sable',   year: 2023 },
    { id: 'al_xavi',      title: 'Sencillos',  artist: 'ar_xavi',    year: 2026 },
    { id: 'al_humbe',     title: 'Sencillos',  artist: 'ar_humbe',   year: 2026 },
    { id: 'al_sueltos',   title: 'Archivos sueltos', artist: 'ar_suelto', year: 2026 },
    { id: 'al_lisa',     title: 'Sencillos',      artist: 'ar_lisa',   year: 2026 }
  ];

  /* ------------------------------------------------------------------ */
  /* Canciones                                                          */
  /* pattern: 32 pasos (corcheas). Número = grado de la escala,        */
   /* src: ruta a un MP3 real (music/cancion.mp3). Si es null, la canción  */
   /* suena con el sintetizador del navegador. Ver music/LEEME.txt.        */
  /* '-' = silencio. Los grados pueden pasar de octasa (7, 8, 9...).    */
  /* ------------------------------------------------------------------ */
  const songs = [
    { id: 'so_01', title: 'Luz de Neón',        artist: 'ar_duna',    album: 'al_nocturno',  root: 60, bpm: 104, scale: [0, 2, 3, 5, 7, 8, 10], pattern: '0 2 4 3 2 - 0 - 4 5 4 2 0 - - - 7 5 4 2 0 - 2 - 0 2 4 3 2 - 0 -', src: null, duration: 214 },
    { id: 'so_02', title: 'Gravedad Cero',      artist: 'ar_orbital', album: 'al_sinsuelo',  root: 62, bpm: 92,  scale: [0, 2, 4, 7, 9],       pattern: '0 - 2 - 4 - 3 - 2 - 0 - - - 4 - 5 - 4 - 2 - 0 - 2 - 0 - - - - -', src: null, duration: 246 },
    { id: 'so_03', title: 'Kilómetros',         artist: 'ar_marlow',  album: 'al_carretera', root: 57, bpm: 118, scale: [0, 2, 4, 5, 7, 9, 10], pattern: '0 0 2 4 4 2 0 - 5 4 2 0 2 - 4 - 7 7 5 4 4 2 0 - - - 0 0 2 4 4 2', src: null, duration: 198 },
    { id: 'so_04', title: 'Sueño Ligero',       artist: 'ar_vera',    album: 'al_rem',       root: 65, bpm: 84,  scale: [0, 2, 4, 5, 7, 9, 11], pattern: '0 2 - 4 - 5 - 4 - 2 - 0 - - - 6 - 5 - 4 - 2 - 0 - 2 - 4 - 5 - 4', src: null, duration: 233 },
    { id: 'so_05', title: 'Cielo de Cristal',   artist: 'ar_duna',    album: 'al_nocturno',  root: 64, bpm: 110, scale: [0, 2, 4, 7, 9],       pattern: '0 4 7 4 2 - 0 - 4 2 0 - - - 7 5 4 2 0 - - - 0 4 7 4 2 - 0 - 4 2', src: null, duration: 226 },
    { id: 'so_06', title: 'Frecuencia',         artist: 'ar_novak',   album: 'al_ondas',     root: 59, bpm: 122, scale: [0, 2, 3, 5, 7, 8, 10], pattern: '0 - 3 - 5 - 3 - 0 - - - 7 - 5 - 3 - 2 - 0 - - 3 - 5 - 7 - 5 - 3', src: null, duration: 187 },
    { id: 'so_07', title: 'Trueno Blanco',      artist: 'ar_marlow',  album: 'al_carretera', root: 55, bpm: 126, scale: [0, 3, 5, 7, 10],      pattern: '0 0 3 5 5 3 0 - 7 5 3 0 5 - 3 - 10 7 5 3 5 3 0 - - - 0 0 3 5 5 3', src: null, duration: 205 },
    { id: 'so_08', title: 'Puerto',             artist: 'ar_vera',    album: 'al_rem',       root: 67, bpm: 78,  scale: [0, 2, 4, 7, 9],       pattern: '0 - - - 4 - - - 2 - - - 0 - - - - - - - 5 - - - 4 - - - 2 - - -', src: null, duration: 259 },
    { id: 'so_09', title: 'Luces del Sur',      artist: 'ar_novak',   album: 'al_ondas',     root: 61, bpm: 114, scale: [0, 2, 4, 5, 7, 9, 11], pattern: '0 2 4 5 4 2 0 - 7 5 4 2 0 - 2 - 0 2 4 5 4 2 0 - 7 5 4 2 0 - 2 -', src: null, duration: 212 },
    { id: 'so_10', title: 'Papel de Luna',      artist: 'ar_sable',   album: 'al_cuaderno',  root: 60, bpm: 96,  scale: [0, 1, 4, 5, 8],       pattern: '0 - 1 - 4 - 1 - 0 - - - 5 - 4 - 1 - 0 - - - 8 - 5 - 4 - 1 - 0 -', src: null, duration: 241 },
    { id: 'so_11', title: 'Motor',              artist: 'ar_novak',   album: 'al_ondas',     root: 58, bpm: 128, scale: [0, 2, 3, 5, 7, 8, 10], pattern: '0 0 0 3 0 0 5 3 0 0 0 3 0 0 7 5 0 0 0 3 0 0 5 3 7 7 5 3 2 - 0 -', src: null, duration: 179 },
    { id: 'so_12', title: 'Reloj de Arena',     artist: 'ar_sable',   album: 'al_cuaderno',  root: 63, bpm: 88,  scale: [0, 2, 3, 5, 7, 10],    pattern: '0 - - 2 - - 3 - - 2 - - 0 - - - - 5 - - 3 - - 2 - - 0 - - - - -', src: null, duration: 252 },
    { id: 'so_13', title: 'Eco',                artist: 'ar_orbital', album: 'al_sinsuelo',  root: 65, bpm: 74,  scale: [0, 2, 4, 7, 9],       pattern: '0 - - - - - - - 2 - - - - - - - 4 - - - - - - - 2 - - - - - - -', src: null, duration: 268 },
    { id: 'so_14', title: 'Verano Artificial',  artist: 'ar_marlow',  album: 'al_carretera', root: 56, bpm: 120, scale: [0, 2, 4, 5, 7, 9, 10], pattern: '0 4 5 4 2 - 0 - 5 4 2 0 4 - 2 - 7 5 4 2 0 - 2 - 0 4 5 4 2 - 0 -', src: null, duration: 194 },
    { id: 'so_15', title: 'Interferencia',      artist: 'ar_duna',    album: 'al_nocturno',  root: 59, bpm: 108, scale: [0, 2, 3, 5, 7, 8, 10], pattern: '0 3 0 3 5 3 0 3 7 5 3 2 0 2 3 2 7 5 3 2 0 - 2 - 0 3 0 3 5 3 0 3', src: null, duration: 221 },
    { id: 'so_16', title: 'Bajo la Piel',       artist: 'ar_sable',   album: 'al_cuaderno',  root: 62, bpm: 90,  scale: [0, 2, 3, 5, 7, 8, 10], pattern: '0 - - - 3 - - - 5 - 3 - 2 - - - 0 - - - 7 - 5 - 3 - 2 - - - 0 -', src: null, duration: 236 },
    { id: 'so_17', title: 'Órbita Baja',        artist: 'ar_orbital', album: 'al_sinsuelo',  root: 60, bpm: 100, scale: [0, 2, 4, 7, 9],       pattern: '0 2 4 7 4 2 0 - 5 4 2 0 2 - 4 - 7 5 4 2 0 - 2 - 0 2 4 7 4 2 0 -', src: null, duration: 229 },
    { id: 'so_18', title: 'Cintas Viejas',      artist: 'ar_vera',    album: 'al_rem',       root: 64, bpm: 86,  scale: [0, 3, 5, 6, 7, 10],    pattern: '0 - 3 - 5 - 3 - 0 - - - 6 - 5 - 3 - 0 - - - 7 - 6 - 5 - 3 - 0 -', src: null, duration: 247 },
    // --- Tu música real (archivos en music/) ---------------------------------
    // El campo src apunta al archivo; pattern/scale/root/bpm solo se usan como
    // respaldo si el archivo no se encuentra. duration es un estimado: al
    // reproducir se reemplaza por la duración real del archivo.
    { id: 'so_19', title: 'La Víctima',            artist: 'ar_xavi',   album: 'al_xavi',    root: 59, bpm: 96,  scale: [0, 2, 3, 5, 7, 8, 10], pattern: '0 2 3 2 0 - 2 - 3 2 0 - - - 5 3 2 0 2 - 3 - 0 2 3 2 0 - 2 - 3 2', src: 'music/xavi-la-victima.webm',   duration: 194 },
    { id: 'so_20', title: 'Tu Casi Algo',          artist: 'ar_xavi',   album: 'al_xavi',    root: 62, bpm: 92,  scale: [0, 2, 3, 5, 7, 8, 10], pattern: '0 - 3 - 5 - 3 - 2 - 0 - - - 3 - 5 - 3 - 2 - 0 - - - 7 - 5 - 3 -', src: 'music/xavi-tu-casi-algo.webm',  duration: 205 },
    { id: 'so_21', title: 'Modo DND',              artist: 'ar_xavi',   album: 'al_xavi',    root: 57, bpm: 108, scale: [0, 2, 3, 5, 7, 8, 10], pattern: '0 0 3 5 5 3 0 - 7 5 3 0 5 - 3 - 0 0 3 5 5 3 0 - 7 5 3 0 5 - 3 -', src: 'music/xavi-modo-dnd.webm',      duration: 198 },
    { id: 'so_22', title: 'Fantasmas',             artist: 'ar_humbe',   album: 'al_humbe',   root: 65, bpm: 84,  scale: [0, 2, 4, 5, 7, 9, 11], pattern: '0 2 - 4 - 5 - 4 - 2 - 0 - - - 6 - 5 - 4 - 2 - 0 - 2 - 4 - 5 - 4', src: 'music/humbe-fantasmas.webm',    duration: 210 },
    { id: 'so_23', title: 'Pieces',                artist: 'ar_suelto', album: 'al_sueltos', root: 60, bpm: 90,  scale: [0, 2, 4, 5, 7, 9, 10], pattern: '0 - - - 2 - - - 4 - - - 2 - - - 0 - - - - - - - 5 - - - 4 - - -', src: 'music/pieces.mp4',              duration: 186 },
    { id: 'so_24', title: 'Sawadika',              artist: 'ar_lisa',   album: 'al_lisa',    root: 62, bpm: 98,  scale: [0, 2, 3, 5, 7, 8, 10], pattern: '0 2 3 2 0 - 2 - 3 2 0 - - - 5 3 2 0 2 - 3 - 0 2 3 2 0 - 2 - 3 2', src: 'music/sawadika-lisa.mp3',      duration: 198 }
  ];

  /* ------------------------------------------------------------------ */
  /* Listas de reproducción curadas                                     */
  /* ------------------------------------------------------------------ */
  const playlists = [
    { id: 'pl_mimusica', title: 'Mi música',              curator: 'Tú',      colors: ['#d97706', '#7f1d1d'], songs: ['so_21', 'so_19', 'so_20', 'so_22', 'so_23', 'so_24'] },
    { id: 'pl_radial',   title: 'Lila Beats Radial',      curator: 'LilaBeats', colors: ['#a855f7', '#3b82f6'], songs: ['so_01', 'so_05', 'so_15', 'so_09', 'so_11', 'so_06', 'so_03', 'so_14'] },
    { id: 'pl_enfoque',  title: 'Foco Profundo',          curator: 'LilaBeats', colors: ['#0ea5e9', '#6366f1'], songs: ['so_13', 'so_02', 'so_17', 'so_08', 'so_04', 'so_12', 'so_16'] },
    { id: 'pl_clasicos', title: 'Clásicos de Escritorio', curator: 'LilaBeats', colors: ['#f59e0b', '#ef4444'], songs: ['so_03', 'so_07', 'so_14', 'so_10', 'so_12', 'so_16', 'so_18'] },
    { id: 'pl_domingo',  title: 'Fiesta de Domingo',      curator: 'LilaBeats', colors: ['#ec4899', '#8b5cf6'], songs: ['so_11', 'so_09', 'so_06', 'so_01', 'so_05', 'so_07', 'so_15'] },
    { id: 'pl_lofi',     title: 'Lo-fi para estudiar',    curator: 'LilaBeats', colors: ['#34d399', '#0ea5e9'], songs: ['so_04', 'so_08', 'so_18', 'so_12', 'so_16', 'so_13'] },
    { id: 'pl_nuevos',   title: 'Lanzamientos para ti',   curator: 'LilaBeats', colors: ['#818cf8', '#f472b6'], songs: ['so_05', 'so_09', 'so_11', 'so_14', 'so_17', 'so_02'] }
  ];

  const genres = ['Electrónica', 'Ambient', 'Indie', 'Lo-fi', 'Sintético', 'Alternativo', 'Corridos tumbados', 'Pop alternativo', 'K-pop'];

  /* ------------------------------------------------------------------ */
  /* Índices y consultas                                                */
  /* ------------------------------------------------------------------ */
  const songIndex   = {};
  const artistIndex = {};
  const albumIndex  = {};
  songs.forEach(s => { songIndex[s.id] = s; });
  artists.forEach(a => { artistIndex[a.id] = a; });
  albums.forEach(a => { albumIndex[a.id] = a; });

  function normalize(str) {
    return (str || '')
      .toString()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function songById(id) { return songIndex[id] || null; }
  function artistById(id) { return artistIndex[id] || null; }
  function albumById(id) { return albumIndex[id] || null; }
  function playlistById(id) { return playlists.find(p => p.id === id) || null; }

  function songsByArtist(artistId) {
    return songs.filter(s => s.artist === artistId);
  }

  function albumSongs(albumId) {
    return songs.filter(s => s.album === albumId);
  }

  function artistName(song) {
    const a = artistById(song.artist);
    return a ? a.name : 'Artista desconocido';
  }

  function albumTitle(song) {
    const a = albumById(song.album);
    return a ? a.title : 'Sencillo';
  }

  function searchAll(query) {
    const q = normalize(query).trim();
    if (!q) return { songs: [], artists: [], playlists: [], albums: [] };
    return {
      songs: songs.filter(s =>
        normalize(s.title).includes(q) ||
        normalize(artistName(s)).includes(q) ||
        normalize(albumTitle(s)).includes(q) ||
        normalize(artistById(s.artist).genre).includes(q)
      ),
      artists: artists.filter(a =>
        normalize(a.name).includes(q) || normalize(a.genre).includes(q)
      ),
      playlists: playlists.filter(p =>
        normalize(p.title).includes(q) || normalize(p.curator).includes(q)
      ),
      albums: albums.filter(a =>
        normalize(a.title).includes(q) || normalize(artistName({ artist: a.artist })).includes(q)
      )
    };
  }

  /** Adivina colores para portadas de listas del usuario. */
  function pickColors(seed) {
    const palette = [
      ['#a855f7', '#3b82f6'], ['#f97316', '#ec4899'], ['#22d3ee', '#4f46e5'],
      ['#34d399', '#0ea5e9'], ['#fbbf24', '#ef4444'], ['#f472b6', '#818cf8'],
      ['#94a3b8', '#0f172a'], ['#f43f5e', '#8b5cf6']
    ];
    let h = 0;
    const s = String(seed || '');
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return palette[h % palette.length];
  }

  /* ------------------------------------------------------------------ */
  /* Canciones en línea (vistas previas de Deezer / iTunes)             */
  /* Se agregan al catálogo "en caliente" para que todas las vistas     */
  /* (listas, favoritos, cola, artista, álbum) funcionen igual.         */
  /* ------------------------------------------------------------------ */

  function slugId(prefix, str) {
    let h = 0;
    const s = String(str || '').toLowerCase();
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return prefix + h.toString(36);
  }

  function registerRemote(list) {
    list = list || [];
    const ids = [];
    list.forEach(raw => {
      // se aceptan tanto las canciones con archivo (src) como los videos
      // de YouTube (youtube)
      if (!raw || (!raw.src && !raw.youtube)) return;

      const arId = slugId('ar_r_', raw.artistName);
      if (!artistIndex[arId]) {
        const artist = {
          id: arId,
          name: raw.artistName,
          genre: 'Vista previa',
          colors: pickColors(raw.artistName),
          listeners: 0,
          bio: 'Resultado de música en línea: vistas previas de 30 segundos.'
        };
        artists.push(artist);
        artistIndex[arId] = artist;
      }

      const alId = slugId('al_r_', raw.artistName + '|' + raw.albumName);
      if (!albumIndex[alId]) {
        const album = { id: alId, title: raw.albumName, artist: arId, year: 2026 };
        albums.push(album);
        albumIndex[alId] = album;
      }

      if (songIndex[raw.id]) {
        songIndex[raw.id].src = raw.src; // refresca la URL (los previews caducan)
      } else {
        const song = {
          id: raw.id,
          title: raw.title,
          artist: arId,
          album: alId,
          duration: raw.duration || 30,  // duracion real; el archivo la confirma
          src: raw.src,
          artwork: raw.artwork || null,
          remote: true,
          fullDuration: raw.fullDuration || 0
          // pattern/scale/root/bpm los rellena audio.js si hace falta
        };
        songs.push(song);
        songIndex[raw.id] = song;
      }
      ids.push(raw.id);
    });
    // la API puede traer la misma canción dos veces: evita filas repetidas
    return ids.filter((v, i, arr) => arr.indexOf(v) === i);
  }

  return {
    artists, albums, songs, playlists, genres,
    songById, artistById, albumById, playlistById,
    songsByArtist, albumSongs, artistName, albumTitle,
    searchAll, pickColors, registerRemote
  };
})();