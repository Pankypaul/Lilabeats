/**
 * LilaBeats · Música completa y legal desde el Internet Archive
 *
 * - Sin clave ni registro.
 * - Con JSONP, así que funciona incluso abriendo index.html con doble clic
 *   (los <script> no están sujetos a CORS como los fetch()).
 * - Catálogo de dominio público y Creative Commons: canciones COMPLETAS,
 *   no vistas previas.
 * - Cada ítem puede traer varias pistas: se devuelven todas con su título,
 *   artista, álbum, duración y portada reales.
 *
 * Lo que NO hay aquí (a propósito): música comercial (Milo J, Bad Bunny...).
 * Ese catálogo no se puede ofrecer legalmente por una API pública; para eso
 * están los archivos propios en la carpeta music/.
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

  /* ---------------- Internet Archive ---------------- */

  /** El Archive devuelve textos con entidades HTML (", &...): limpia. */
  const ENT_Q = '&' + 'quot;';   // se construye asi para que sobreviva la edicion
  const ENT_LT = '&' + 'lt;';
  const ENT_GT = '&' + 'gt;';
  const ENT_N = '&' + '#39;';
  const ENT_AP = '&' + 'apos;';
  const ENT_AM = '&' + 'amp;';

  function decodeEntities(str) {
    let s = String(str == null ? '' : str);
    s = s.split(ENT_Q).join('"');
    s = s.split(ENT_N).join("'");
    s = s.split(ENT_AP).join("'");
    s = s.split(ENT_LT).join('<');
    s = s.split(ENT_GT).join('>');
    s = s.split(ENT_AM).join('&');   // al final, para no deshacer las otras
    return s;
  }
  
  function archiveIds(term, rows) {
    // El filtro de formato evita ítems sin audio reproducible (solo videos).
    const q = 'mediatype:audio AND title:(' + (term || '').replace(/["()]/g, ' ') + ') AND format:(VBR MP3)';
    const url = 'https://archive.org/advancedsearch.php?q=' + encodeURIComponent(q) +
      '&fl[]=identifier&rows=' + (rows || 12) + '&output=json';
    return jsonp(url);
  }

  /** Archivos reproducibles del ítem, en MP3 de preferencia. */
  function archiveFiles(files) {
    const audio = (files || []).filter(f =>
      f && f.name && /\.(mp3|ogg|m4a|flac)$/i.test(f.name) &&
      parseFloat(f.length) >= 45 && parseFloat(f.length) <= 900 &&
      Number(f.size) < 80000000
    );
    const byExt = ext => audio.filter(f => new RegExp('\\.' + ext + '$', 'i').test(f.name));
    const mp3 = byExt('mp3');
    return mp3.length ? mp3 : audio;
  }

  /** Título legible: el del archivo, o el del ítem + nº de pista. */
  function trackTitle(f, item) {
    const t = decodeEntities(f.title || '').trim();
    const junk = !t || t.length > 60 || /[a-z0-9]{14,}/i.test(t) || /\.(mp3|ogg|m4a|flac)$/i.test(t);
    if (junk) {
      const n = f.track ? String(f.track).split('/')[0] : '';
      return decodeEntities(item.title || 'Pista') + (n ? ' (' + n + ')' : '');
    }
    return t;
  }

  function songsFromItem(meta, identifier) {
    const item = (meta && meta.metadata) || {};
    const out = [];
    archiveFiles(meta && meta.files).slice(0, 6).forEach(f => {
      const length = parseFloat(f.length) || 0;
      out.push({
        id: 'ia_' + identifier + '_' + String(f.name).replace(/[^\w.-]/g, '_'),
        title: trackTitle(f, item),
        artistName: decodeEntities(f.artist || item.artist || item.creator || 'Artista desconocido'),
        albumName: decodeEntities(f.album || item.title || 'Internet Archive'),
        artwork: 'https://archive.org/services/img/' + identifier,
        duration: Math.round(length) || 30,
        src: 'https://archive.org/download/' + identifier + '/' + encodeURIComponent(f.name),
        genre: 'Archivo libre'
      });
    });
    return out;
  }

  /**
   * Busca canciones completas.
   * @param {string} term
   * @returns {Promise<{provider: string, songs: Array}>}
   */
  async function search(term) {
    const q = (term || '').trim();
    if (!q) throw new Error('Escribe algo para buscar');

    const found = await archiveIds(q, 12);
    const ids = (((found || {}).response || {}).docs || []).map(d => d.identifier).filter(Boolean);
    if (!ids.length) return { provider: 'Internet Archive', songs: [] };

    // Si algún metadato falla (límite de peticiones, ítem caído), se ignora
    // ese ítem y se queda con el resto en lugar de perder toda la búsqueda.
    const metas = await Promise.all(
      ids.map(id => jsonp('https://archive.org/metadata/' + id).catch(() => null))
    );

    const songs = [];
    metas.forEach((meta, i) => {
      songsFromItem(meta, ids[i]).forEach(s => songs.push(s));
    });

    const seen = {};
    return {
      provider: 'Internet Archive',
      songs: songs.filter(s => (seen[s.src] ? false : (seen[s.src] = true))).slice(0, 24)
    };
  }

  return { search };
})();