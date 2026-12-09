/**
 * LilaBeats · Búsqueda de música en línea (vistas previas de 30 s)
 *
 * Proveedor principal: Deezer (JSONP).
 *   - No necesita clave ni registro.
 *   - JSONP funciona incluso abriendo index.html con doble clic (file://),
 *     porque se carga como <script> y no está sujeto a CORS.
 *   - Devuelve fragmentos de 30 segundos en MP3.
 *
 * Proveedor de respaldo: iTunes (Apple).
 *   - Tampoco necesita clave, pero usa fetch() y por tanto necesita que la
 *     app se abra por http (servidor local o GitHub Pages).
 *   - Vistas previas de 30 s en AAC y portadas reales.
 *
 * Lo que devuelven son PREVIEWS de 30 segundos, no las canciones completas:
 * es material que las propias plataformas habilitan para este uso.
 */
window.LB = window.LB || {};

LB.api = (function () {
  'use strict';

  const TIMEOUT = 12000;
  let counter = 0;

  /* ---------------- JSONP ---------------- */

  function jsonp(url) {
    return new Promise((resolve, reject) => {
      const cb = 'lb_jsonp_' + (++counter);
      const script = document.createElement('script');
      let done = false;

      function cleanup() {
        clearTimeout(timer);
        delete window[cb];
        if (script.parentNode) script.parentNode.removeChild(script);
      }
      const timer = setTimeout(() => {
        if (done) return;
        done = true;
        cleanup();
        reject(new Error('El servicio tardó demasiado en responder'));
      }, TIMEOUT);

      window[cb] = data => {
        if (done) return;
        done = true;
        cleanup();
        resolve(data);
      };

      script.src = url + (url.indexOf('?') >= 0 ? '&' : '?') + 'callback=' + cb;
      script.onerror = () => {
        if (done) return;
        done = true;
        cleanup();
        reject(new Error('No se pudo contactar al servicio de música'));
      };
      document.head.appendChild(script);
    });
  }

  /* ---------------- Normalización ---------------- */

  function fromDeezer(t) {
    if (!t || !t.preview) return null;
    return {
      id: 'dz_' + t.id,
      title: t.title_short || t.title || 'Sin título',
      artistName: (t.artist && t.artist.name) || 'Artista desconocido',
      albumName: (t.album && t.album.title) || 'Sencillo',
      artwork: (t.album && (t.album.cover_xl || t.album.cover_big)) ||
               (t.artist && t.artist.picture_xl) || null,
      duration: 30,                                  // la vista previa dura 30 s
      fullDuration: t.duration || 0,                 // duración de la canción real
      src: t.preview,
      genre: 'Vista previa'
    };
  }

  function fromItunes(t) {
    if (!t || !t.previewUrl) return null;
    const art = (t.artworkUrl100 || '').replace('100x100', '300x300');
    return {
      id: 'it_' + t.trackId,
      title: t.trackName || t.trackCensoredName || 'Sin título',
      artistName: t.artistName || 'Artista desconocido',
      albumName: t.collectionName || t.collectionCensoredName || 'Sencillo',
      artwork: art || null,
      duration: 30,
      fullDuration: t.trackTimeMillis ? Math.round(t.trackTimeMillis / 1000) : 0,
      src: t.previewUrl,
      genre: t.primaryGenreName || 'Vista previa'
    };
  }

  /* ---------------- Proveedores ---------------- */

  async function searchDeezer(term) {
    const url = 'https://api.deezer.com/search?limit=25&output=jsonp&q=' + encodeURIComponent(term);
    const data = await jsonp(url);
    const list = (data && data.data) || [];
    return list.map(fromDeezer).filter(Boolean);
  }

  async function searchItunes(term, country) {
    const url = 'https://itunes.apple.com/search?media=music&entity=song&limit=25&country=' +
      (country || 'CL') + '&term=' + encodeURIComponent(term);
    const res = await fetch(url);
    if (!res.ok) throw new Error('iTunes respondió ' + res.status);
    const data = await res.json();
    return (data.results || []).map(fromItunes).filter(Boolean);
  }

  /**
   * Busca en Deezer y, si falla, en iTunes.
   * @returns {Promise<{provider: string, songs: Array}>}
   */
  async function search(term, country) {
    const q = (term || '').trim();
    if (!q) throw new Error('Escribe algo para buscar');
    try {
      return { provider: 'Deezer', songs: await searchDeezer(q) };
    } catch (e1) {
      try {
        return { provider: 'iTunes', songs: await searchItunes(q, country) };
      } catch (e2) {
        throw e1; // el error del proveedor principal es el más informativo
      }
    }
  }

  return { search, searchDeezer, searchItunes };
})();