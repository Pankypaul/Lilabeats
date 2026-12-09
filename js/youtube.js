/**
 * LilaBeats · YouTube (API oficial)
 *
 * - Búsqueda con la YouTube Data API v3 (necesita una clave gratuita de
 *   Google Cloud; se guarda solo en este navegador).
 * - Reproducción con el reproductor OFICIAL de YouTube (IFrame Player API),
 *   siempre visible y con sus controles y marca: no se oculta el video, no
 *   se extrae audio, no se descarga ni se reemite nada.
 * - La app solo organiza: busca, muestra metadatos y arma la cola.
 */
window.LB = window.LB || {};

LB.yt = (function () {
  'use strict';

  const KEY = 'ytApiKey';

  let apiReady = false;
  let apiLoading = false;
  let player = null;
  let active = false;          // hay un video de YouTube sonando
  let playing = false;
  let queue = [];
  let index = -1;
  const listeners = {};

  /* ---------------- clave de API ---------------- */

  function getKey() {
    try { return LB.store.prefs.get(KEY, '') || ''; } catch (e) { return ''; }
  }
  function setKey(k) {
    try { LB.store.prefs.set(KEY, String(k || '').trim()); } catch (e) { /* ignora */ }
  }
  function clearKey() { setKey(''); }
  function hasKey() { return getKey().length > 10; }

  /* ---------------- eventos ---------------- */

  function on(evt, fn) { (listeners[evt] = listeners[evt] || []).push(fn); }
  function emit(evt, data) { (listeners[evt] || []).forEach(fn => fn(data || {})); }

  /* ---------------- búsqueda ---------------- */

  function parseDuration(iso) {
    const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso || '');
    if (!m) return 0;
    return ((+m[1] || 0) * 3600) + ((+m[2] || 0) * 60) + (+m[3] || 0);
  }

  async function search(term, max) {
    const key = getKey();
    if (!key) throw new Error('Configura tu clave de API de YouTube primero');

    const q = encodeURIComponent(term);
    const url = 'https://www.googleapis.com/youtube/v3/search' +
      '?part=snippet&type=video&videoCategoryId=10' + // categoría Música
      '&maxResults=' + (max || 15) + '&q=' + q + '&key=' + key;

    const res = await fetch(url);
    const data = await res.json();
    if (data.error) throw new Error(data.error.message || 'La API de YouTube rechazó la búsqueda');

    const items = (data.items || []).filter(i => i.id && i.id.videoId);
    if (!items.length) return { provider: 'YouTube', songs: [] };

    // Las duraciones viven en otro endpoint
    const ids = items.map(i => i.id.videoId).join(',');
    const dres = await fetch('https://www.googleapis.com/youtube/v3/videos' +
      '?part=contentDetails&id=' + ids + '&key=' + key);
    const ddata = await dres.json();
    const durs = {};
    (ddata.items || []).forEach(v => {
      durs[v.id] = parseDuration(v.contentDetails && v.contentDetails.duration);
    });

    const songs = items.map(i => {
      const vid = i.id.videoId;
      const sn = i.snippet || {};
      const th = sn.thumbnails || {};
      const img = th.high || th.medium || th.default || {};
      return {
        id: 'yt_' + vid,
        title: sn.title || 'Video de YouTube',
        artistName: sn.channelTitle || 'YouTube',
        albumName: 'YouTube',
        artwork: img.url || null,
        duration: durs[vid] || 0,
        src: null,
        youtube: vid,
        remote: true,
        genre: 'Video musical'
      };
    });
    return { provider: 'YouTube', songs: songs };
  }

  /* ---------------- reproductor oficial ---------------- */

  function loadApi() {
    if (apiReady) return Promise.resolve();
    if (apiLoading) return new Promise(r => { on('api-ready', r); });
    apiLoading = true;
    return new Promise((resolve, reject) => {
      if (window.YT && window.YT.Player) { apiReady = true; apiLoading = false; resolve(); return; }
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = () => {
        apiLoading = false;
        reject(new Error('No se pudo cargar el reproductor de YouTube'));
      };
      document.head.appendChild(s);
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prev === 'function') prev();
        apiReady = true;
        apiLoading = false;
        emit('api-ready', {});
        resolve();
      };
    });
  }

  function ensurePlayer(done) {
    loadApi().then(() => {
      if (player) { done && done(); return; }
      document.body.classList.add('yt-on'); // el contenedor debe ser visible
      if (!window.YT || !window.YT.Player || !document.getElementById('yt-stage')) {
        done && done(new Error('No se pudo iniciar el reproductor'));
        return;
      }
      player = new window.YT.Player('yt-stage', {
        host: 'https://www.youtube.com',
        width: '100%',
        height: '100%',
        playerVars: { controls: 1, rel: 0, playsinline: 1 },
        events: {
          onStateChange: state => {
            playing = state.data === 1;
            if (state.data === 0) emit('ended', {});          // fin del video
            else if (state.data === 1) emit('playing', {});
            else if (state.data === 2) emit('paused', {});
          },
          onError: () => emit('error', {})
        }
      });
      done && done();
    }).catch(err => done && done(err));
  }

  function playAt(i) {
    if (i < 0 || i >= queue.length) return;
    index = i;
    const song = queue[i];
    active = true;
    document.body.classList.add('yt-on');
    ensurePlayer(err => {
      if (err || !player || !player.loadVideoById) {
        emit('error', {});
        return;
      }
      player.loadVideoById(song.youtube);
      emit('play', { song: song, index: i });
    });
  }

  function playList(songs, startIndex) {
    queue = songs.slice();
    playAt(startIndex || 0);
  }

  function toggle() {
    if (!active || !player || !player.getPlayerState) return;
    const st = player.getPlayerState();
    if (st === 1) player.pauseVideo();
    else player.playVideo();
  }

  function next(auto) {
    if (index + 1 < queue.length) playAt(index + 1);
    else if (!auto) playAt(0);
    else stop();
  }

  function prev() {
    if (index > 0) playAt(index - 1);
    else if (queue.length) playAt(0);
  }

  function stop() {
    active = false;
    playing = false;
    if (player && player.stopVideo) { try { player.stopVideo(); } catch (e) { /* ignora */ } }
    document.body.classList.remove('yt-on');
    emit('stop', {});
  }

  function current() {
    return index >= 0 && index < queue.length ? queue[index] : null;
  }
  function isActive() { return active; }
  function isPlaying() { return playing; }
  function getQueue() { return queue; }
  function getIndex() { return index; }

  return {
    getKey, setKey, clearKey, hasKey,
    search, playList, playAt, toggle, next, prev, stop,
    current, isActive, isPlaying, getQueue, getIndex,
    on
  };
})();