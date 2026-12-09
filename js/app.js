/**
 * LilaBeats · Lógica principal de la aplicación (app.html)
 * Depende de: data.js, store.js, audio.js
 */
(function () {
  'use strict';

  /* ============================================================
     Utilidades
     ============================================================ */

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));

  const ESC_MAP = {
    '&': '&' + 'amp;',
    '<': '&' + 'lt;',
    '>': '&' + 'gt;',
    '"': '&' + 'quot;',
    "'": '&' + '#39;'
  };
  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, c => ESC_MAP[c]);
  }

  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function fmtLong(sec) {
    const min = Math.round((sec || 0) / 60);
    return min + ' min';
  }

  function fmtCount(n) {
    return (n || 0).toLocaleString('es-CL');
  }

  function totalDuration(list) {
    return list.reduce((acc, s) => acc + (s ? s.duration : 0), 0);
  }

  function initials(text) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return '♪';
    if (words.length === 1) return words[0].slice(0, 1).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
  }

  function coverHTML(colors, text, cls, inner, image) {
    const c1 = colors && colors[0] ? colors[0] : '#3b3b4f';
    const c2 = colors && colors[1] ? colors[1] : '#1b1b26';
    const style = image
      ? '--c1:' + c1 + ';--c2:' + c2 + ';background-image:url(' + esc(image) + ')'
      : '--c1:' + c1 + ';--c2:' + c2;
    return '<div class="cover ' + (cls || '') + (image ? ' has-img' : '') + '" style="' + style + '" ' +
      'data-letter="' + esc(initials(text)) + '"' + (inner ? '' : ' aria-hidden="true"') + '>' +
      (inner || '') + '</div>';
  }

  function debounce(fn, ms) {
    let t = null;
    return function () {
      const args = arguments;
      clearTimeout(t);
      t = setTimeout(() => fn.apply(null, args), ms);
    };
  }

  /* ============================================================
     Iconos SVG
     ============================================================ */

  const S = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  const F = 'fill="currentColor"';

  const icons = {
    home: '<svg viewBox="0 0 24 24" ' + S + '><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.8V21h5v-6h4v6h5V9.8"/></svg>',
    search: '<svg viewBox="0 0 24 24" ' + S + '><circle cx="11" cy="11" r="7"/><path d="m16.6 16.6 4.4 4.4"/></svg>',
    library: '<svg viewBox="0 0 24 24" ' + S + '><path d="M3 20h18"/><path d="M6 20V9.5"/><path d="M12 20V4"/><path d="M18 20v-6.5"/></svg>',
    plus: '<svg viewBox="0 0 24 24" ' + S + '><path d="M12 5v14M5 12h14"/></svg>',
    heart: '<svg viewBox="0 0 24 24" ' + S + '><path d="M12 20.4S4.6 15.8 2.8 11.4A5.1 5.1 0 0 1 12 6.7a5.1 5.1 0 0 1 9.2 4.7C19.4 15.8 12 20.4 12 20.4z"/></svg>',
    play: '<svg viewBox="0 0 24 24" ' + F + '><path d="M7 4.6v14.8L20 12z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" ' + F + '><rect x="6" y="4.6" width="4" height="14.8" rx="1.2"/><rect x="14" y="4.6" width="4" height="14.8" rx="1.2"/></svg>',
    next: '<svg viewBox="0 0 24 24" ' + F + '><path d="M5 4.6v14.8L15 12z"/><rect x="16.4" y="4.6" width="3.2" height="14.8" rx="1.2"/></svg>',
    prev: '<svg viewBox="0 0 24 24" ' + F + '><path d="M19 4.6v14.8L9 12z"/><rect x="4.4" y="4.6" width="3.2" height="14.8" rx="1.2"/></svg>',
    shuffle: '<svg viewBox="0 0 24 24" ' + S + '><path d="M16 3h5v5"/><path d="M21 3 10 14"/><path d="M8 21H3v-5"/><path d="M3 21l11-11"/><path d="M16 21h5v-5"/><path d="m14 14 7 7"/></svg>',
    repeat: '<svg viewBox="0 0 24 24" ' + S + '><path d="M17 2l4 4-4 4"/><path d="M21 6H7a4 4 0 0 0-4 4v1"/><path d="M7 22l-4-4 4-4"/><path d="M3 18h14a4 4 0 0 0 4-4v-1"/></svg>',
    repeatOne: '<svg viewBox="0 0 24 24" ' + S + '><path d="M17 2l4 4-4 4"/><path d="M21 6H7a4 4 0 0 0-4 4v1"/><path d="M7 22l-4-4 4-4"/><path d="M3 18h14a4 4 0 0 0 4-4v-1"/><path d="M11.5 9.5v4.2l3 1.8"/></svg>',
    volume: '<svg viewBox="0 0 24 24" ' + S + '><path d="M4 9.5v5h3L12 19V5L7 9.5z"/><path d="M15.8 9a4.8 4.8 0 0 1 0 6"/><path d="M18.6 6.4a8.4 8.4 0 0 1 0 11.2"/></svg>',
    volumeMute: '<svg viewBox="0 0 24 24" ' + S + '><path d="M4 9.5v5h3L12 19V5L7 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
    queue: '<svg viewBox="0 0 24 24" ' + S + '><path d="M4 6h11"/><path d="M4 12h7"/><path d="M4 18h7"/><path d="M15 13.6v4.8l4-2.4z"/></svg>',
    close: '<svg viewBox="0 0 24 24" ' + S + '><path d="M6 6l12 12M18 6 6 18"/></svg>',
    more: '<svg viewBox="0 0 24 24" ' + F + '><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>',
    trash: '<svg viewBox="0 0 24 24" ' + S + '><path d="M4 7h16"/><path d="M9.5 7V4.5h5V7"/><path d="M6.5 7l1 13h9l1-13"/><path d="M10 11v6M14 11v6"/></svg>',
    clock: '<svg viewBox="0 0 24 24" ' + S + '><circle cx="12" cy="12" r="8.6"/><path d="M12 7.2V12l3.4 2"/></svg>',
    music: '<svg viewBox="0 0 24 24" ' + S + '><path d="M9 17.5V6l10-2v11"/><circle cx="6.4" cy="17.6" r="2.6"/><circle cx="16.4" cy="15.6" r="2.6"/></svg>'
  };

  function hydrateIcons(root) {
    $$('[data-icon]', root || document).forEach(el => {
      const name = el.getAttribute('data-icon');
      if (icons[name]) el.innerHTML = icons[name];
    });
  }

  function setBtnIcon(id, name) {
    const el = document.getElementById(id);
    if (el && icons[name]) el.innerHTML = icons[name];
  }

  /* ============================================================
     Estado
     ============================================================ */

  const D = LB.data;
  const store = LB.store;

  const state = {
    route: { name: 'home', param: null },
    query: '',
    lastSearchSongs: [],
    libTab: 'playlists',
    homeList: null,          // canciones que se muestran/listan en el inicio
    discover: [],            // ids de las canciones encontradas en línea
    discoverQuery: '',
    discoverProvider: null,
    discoverLoading: false,
    discoverError: null,
    ytQuery: '',
    ytResults: [],
    ytLoading: false,
    ytError: null,
    ytProvider: null
  };

  const player = {
    queue: [],
    index: -1,
    shuffle: false,
    repeat: 'off',
    context: null
  };

  let dragging = false;
  let toastTimer = null;

  /* ============================================================
     Contextos de reproducción
     ============================================================ */

  function ctxLabel(ctx) {
    if (!ctx) return 'queue';
    if (ctx === 'liked' || ctx === 'search' || ctx === 'queue') return ctx;
    const parts = ctx.split(':');
    return parts[0];
  }

  function resolveSongs(ctx) {
    if (!ctx || ctx === 'queue') return player.queue.slice();
    if (ctx === 'home') return (state.homeList || []).slice();
    if (ctx === 'discover') return (state.discover || []).slice();
    if (ctx === 'liked') return store.likes.all().slice();
    if (ctx === 'search') return state.lastSearchSongs.slice();
    const parts = ctx.split(':');
    const kind = parts[0];
    const id = parts.slice(1).join(':');
    if (kind === 'playlist') {
      const curated = D.playlistById(id);
      if (curated) return curated.songs.slice();
      const own = store.playlists.byId(id);
      if (own) return own.songs.slice();
      return [];
    }
    if (kind === 'artist') return D.songsByArtist(id).map(s => s.id);
    if (kind === 'album') return D.albumSongs(id).map(s => s.id);
    return [];
  }

  function songKey(song) {
    return song ? song.id : '';
  }

  /* ============================================================
     Persistencia del reproductor
     ============================================================ */

  function saveQueue() {
    store.prefs.set('queue', {
      ids: player.queue,
      index: player.index,
      context: player.context
    });
  }

  function loadQueue() {
    const saved = store.prefs.get('queue', null);
    if (saved && saved && saved.ids && saved.ids.length) {
      player.queue = saved.ids.filter(id => D.songById(id));
      player.index = typeof saved.index === 'number' ? Math.min(saved.index, player.queue.length - 1) : 0;
      player.context = saved.context || null;
      saveQueue();
    }
    player.shuffle = !!store.prefs.get('shuffle', false);
    player.repeat = store.prefs.get('repeat', 'off');
  }

  /* ============================================================
     Control del reproductor
     ============================================================ */

  function playFromContext(songId, ctx) {
    if (LB.yt.isActive()) LB.yt.stop();   // pasa del video al motor local
    let list = resolveSongs(ctx);
    if (list.indexOf(songId) === -1) list = [songId].concat(list);
    player.queue = list;
    player.index = list.indexOf(songId);
    player.context = ctx;
    saveQueue();
    playCurrent();
  }

  function playShuffled(ctx) {
    const list = resolveSongs(ctx);
    if (!list.length) return;
    const shuffled = list.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = tmp;
    }
    player.queue = shuffled;
    player.index = 0;
    player.context = ctx;
    saveQueue();
    playCurrent();
  }

  function playCurrent() {
    const id = player.queue[player.index];
    const song = id ? D.songById(id) : null;
    if (!song) return;
    LB.audio.play(song, 0);
    store.recents.push(song.id, ctxLabel(player.context));
    updateNowPlaying();
    renderQueuePanel();
    refreshView();
  }

  function next(auto) {
    if (auto && player.repeat === 'one') {
      const s = LB.audio.currentSong();
      if (s) LB.audio.play(s, 0);
      return;
    }
    if (!player.queue.length) return;
    if (player.index < player.queue.length - 1) {
      player.index++;
      saveQueue();
      playCurrent();
      return;
    }
    if (player.repeat === 'all') {
      player.index = 0;
      saveQueue();
      playCurrent();
      return;
    }
    if (auto) {
      const s = LB.audio.currentSong();
      LB.audio.stop();
      if (s) updateNowPlaying();
      showToast('Fin de la cola');
    }
  }

  function prev() {
    if (!player.queue.length) return;
    const s = LB.audio.currentSong();
    if (s && LB.audio.position() > 4) { LB.audio.seek(0); return; }
    if (player.index > 0) {
      player.index--;
      saveQueue();
      playCurrent();
    } else if (s) {
      LB.audio.seek(0);
    }
  }

  function togglePlay() {
    if (LB.audio.currentSong()) {
      LB.audio.toggle();
      return;
    }
    if (player.queue.length) {
      if (player.index < 0) player.index = 0;
      saveQueue();
      playCurrent();
      return;
    }
    showToast('Elige una canción para empezar');
  }

  function seekBy(delta) {
    const s = LB.audio.currentSong();
    if (!s) return;
    LB.audio.seek(LB.audio.position() + delta);
  }

  function toggleMute() {
    const current = LB.audio.getVolume();
    const nextVol = current > 0 ? 0 : 0.8;
    LB.audio.setVolume(nextVol);
    setVolumeUI(nextVol);
    store.prefs.set('volume', nextVol);
  }

  function setVolumeUI(v) {
    const input = $('#p-volume');
    if (input) input.value = Math.round(v * 100);
    const icon = $('.player-right .vol-icon');
    if (icon) icon.setAttribute('data-icon', v > 0 ? 'volume' : 'volumeMute');
    hydrateIcons($('.player-right'));
  }

  function cycleRepeat() {
    player.repeat = player.repeat === 'off' ? 'all' : (player.repeat === 'all' ? 'one' : 'off');
    store.prefs.set('repeat', player.repeat);
    updateControlButtons();
    showToast(player.repeat === 'off' ? 'Repetición desactivada'
      : player.repeat === 'all' ? 'Repetir la cola' : 'Repetir esta canción');
  }

  function toggleShuffle() {
    player.shuffle = !player.shuffle;
    store.prefs.set('shuffle', player.shuffle);
    if (player.shuffle && player.queue.length > 1) {
      const cur = player.queue[player.index];
      const rest = player.queue.filter((_, i) => i !== player.index);
      for (let i = rest.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = rest[i]; rest[i] = rest[j]; rest[j] = tmp;
      }
      player.queue = cur != null ? [cur].concat(rest) : rest;
      player.index = cur != null ? 0 : Math.max(0, player.index);
      saveQueue();
      renderQueuePanel();
    }
    updateControlButtons();
    showToast(player.shuffle ? 'Modo aleatorio activado' : 'Modo aleatorio desactivado');
  }

  function updateControlButtons() {
    const sh = $('#p-shuffle');
    if (sh) sh.classList.toggle('active', player.shuffle);
    const rp = $('#p-repeat');
    if (rp) {
      rp.classList.toggle('active', player.repeat !== 'off');
      rp.innerHTML = player.repeat === 'one' ? icons.repeatOne : icons.repeat;
      rp.title = player.repeat === 'one' ? 'Repetir esta canción' : 'Repetir';
    }
  }

  /* ============================================================
     Barra del reproductor
     ============================================================ */

  function setPlayIcon(playing) {
    const btn = $('#p-play');
    if (!btn) return;
    btn.innerHTML = playing ? icons.pause : icons.play;
    btn.title = playing ? 'Pausar' : 'Reproducir';
  }

  function setProgress(ratio) {
    const pct = Math.max(0, Math.min(1, ratio || 0)) * 100;
    const fill = $('#p-fill');
    const knob = $('#p-knob');
    if (fill) fill.style.width = pct + '%';
    if (knob) knob.style.left = pct + '%';
  }

  function updateNowPlaying() {
    // Modo YouTube: el reproductor oficial lleva su propia barra
    if (LB.yt.isActive()) {
      const ytSong = LB.yt.current();
      if (ytSong) {
        const cover = $('#p-cover');
        const titleEl = $('#p-title');
        const artistEl = $('#p-artist');
        const likeBtn = $('#p-like');
        const totalEl = $('#p-total');
        const ytArtist = D.artistById(ytSong.artist);
        if (cover) {
          const c = ytArtist ? ytArtist.colors : ['#3b3b4f', '#1b1b26'];
          cover.style.setProperty('--c1', c[0]);
          cover.style.setProperty('--c2', c[1]);
          if (ytSong.artwork) cover.style.backgroundImage = 'url(' + ytSong.artwork + ')';
          cover.setAttribute('data-letter', initials(ytSong.title));
        }
        if (titleEl) titleEl.textContent = ytSong.title;
        if (artistEl) {
          artistEl.textContent = ytSong.artistName + ' · YouTube';
          if (ytArtist) artistEl.setAttribute('href', '#/artist/' + ytArtist.id);
        }
        if (likeBtn) {
          likeBtn.classList.toggle('liked', store.likes.has(ytSong.id));
          likeBtn.setAttribute('data-id', ytSong.id);
        }
        if (totalEl) totalEl.textContent = fmtTime(ytSong.duration);
        setPlayIcon(LB.yt.isPlaying());
        const credit = $('.yt-credit');
        if (credit) credit.hidden = false;
        return;
      }
    }
    const audioSong = LB.audio.currentSong();
    const fallbackId = player.index >= 0 ? player.queue[player.index] : null;
    const song = audioSong || (fallbackId ? D.songById(fallbackId) : null);

    const cover = $('#p-cover');
    const titleEl = $('#p-title');
    const artistEl = $('#p-artist');
    const likeBtn = $('#p-like');
    const totalEl = $('#p-total');
    const currentEl = $('#p-current');

    if (!song) {
      if (cover) { cover.style.removeProperty('--c1'); cover.style.removeProperty('--c2'); cover.setAttribute('data-letter', '♪'); }
      if (titleEl) titleEl.textContent = 'Nada por aquí';
      if (artistEl) { artistEl.textContent = 'Elige una canción'; artistEl.removeAttribute('href'); }
      if (likeBtn) { likeBtn.classList.remove('liked'); likeBtn.removeAttribute('data-id'); }
      if (totalEl) totalEl.textContent = '0:00';
      if (currentEl) currentEl.textContent = '0:00';
      setProgress(0);
      setPlayIcon(false);
      return;
    }

    const artist = D.artistById(song.artist);
    if (cover) {
      const c = artist ? artist.colors : ['#3b3b4f', '#1b1b26'];
      cover.style.setProperty('--c1', c[0]);
      cover.style.setProperty('--c2', c[1]);
      cover.setAttribute('data-letter', initials(song.title));
    }
    if (titleEl) titleEl.textContent = song.title;
    if (artistEl) {
      artistEl.textContent = artist ? artist.name : 'Artista desconocido';
      if (artist) artistEl.setAttribute('href', '#/artist/' + artist.id);
    }
    if (likeBtn) {
      likeBtn.classList.toggle('liked', store.likes.has(song.id));
      likeBtn.setAttribute('data-id', song.id);
    }
    if (totalEl) totalEl.textContent = fmtTime(song.duration);

    if (audioSong) {
      const pos = LB.audio.position();
      if (currentEl) currentEl.textContent = fmtTime(pos);
      setProgress(song.duration ? pos / song.duration : 0);
      setPlayIcon(LB.audio.isPlaying());
    } else {
      if (currentEl) currentEl.textContent = '0:00';
      setProgress(0);
      setPlayIcon(false);
    }
  }

  /* ============================================================
     Panel de cola
     ============================================================ */

  function renderQueuePanel() {
    const panel = $('#queue-panel');
    if (panel) panel.hidden = !store.prefs.get('queueOpen', false);
    const list = $('#queue-list');
    if (!list) return;

    if (!player.queue.length) {
      list.innerHTML = '<p class="empty">La cola está vacía.<br>Reproduce algo para llenarla.</p>';
      return;
    }

    list.innerHTML = player.queue.map((sid, i) => {
      const song = D.songById(sid);
      if (!song) return '';
      const artist = D.artistById(song.artist);
      const isCur = i === player.index;
      const sub = isCur ? 'Sonando ahora' : (artist ? artist.name : '');
      return '<div class="queue-item' + (isCur ? ' current' : '') + '" data-action="queue-jump" data-index="' + i + '">' +
        coverHTML(artist ? artist.colors : null, song.title, 'xs') +
        '<div class="qi-text"><div class="qi-title">' + esc(song.title) + '</div>' +
        '<div class="qi-sub">' + esc(sub) + '</div></div>' +
        '<button class="icon-btn" data-action="queue-remove" data-index="' + i + '" title="Quitar de la cola" aria-label="Quitar de la cola">' + icons.close + '</button>' +
        '</div>';
    }).join('');
  }

  /* ============================================================
     Listas de canciones y tarjetas
     ============================================================ */

  function songRowHTML(song, num, ctx, opts) {
    opts = opts || {};
    const artist = D.artistById(song.artist);
    const album = D.albumById(song.album);
    const liked = store.likes.has(song.id);
    const playing = LB.audio.currentSong() && LB.audio.currentSong().id === song.id;
    const ctxAttr = ctx ? ' data-ctx="' + esc(ctx) + '"' : '';

    let html = '<div class="song-row' + (playing ? ' playing' : '') + '" data-action="play-song" data-id="' + song.id + '"' + ctxAttr + '>' +
      '<div class="sr-index"><span class="sr-index-text">' + num + '</span><span class="sr-play"></span></div>' +
      '<div class="sr-main">' +
      coverHTML(artist ? artist.colors : null, song.title, 'xs', null, song.artwork) +
      '<div class="sr-text"><span class="sr-title">' + esc(song.title) + '</span>' +
      '<span class="sr-sub"><a href="#/artist/' + song.artist + '">' + esc(artist ? artist.name : '?') + '</a></span></div>' +
      '</div>' +
      '<div class="sr-album"><a href="#/album/' + song.album + '">' + esc(album ? album.title : 'Sencillo') + '</a></div>' +
      '<button class="icon-btn' + (liked ? ' liked' : '') + '" data-action="toggle-like" data-id="' + song.id + '" title="' + (liked ? 'Quitar de tu biblioteca' : 'Guardar en tu biblioteca') + '" aria-label="Me gusta">' + icons.heart + '</button>' +
      '<div class="sr-dur">' + fmtTime(song.duration) + '</div>';

    if (opts.canRemove) {
      html += '<button class="icon-btn" data-action="remove-from-playlist" data-id="' + song.id + '" data-playlist="' + esc(opts.playlistId) + '" title="Quitar de esta lista" aria-label="Quitar de esta lista">' + icons.close + '</button>';
    } else {
      html += '<button class="icon-btn" data-action="song-menu" data-id="' + song.id + '" data-ctx="' + esc(ctx || 'queue') + '" title="Más opciones" aria-label="Más opciones">' + icons.more + '</button>';
    }
    html += '</div>';
    return html;
  }

  function songListHTML(songIds, ctx, opts) {
    opts = opts || {};
    const songs = songIds.map(id => D.songById(id)).filter(Boolean);
    if (!songs.length) {
      return '<div class="empty-state"><h3>No hay canciones</h3><p>Esta lista está vacía por ahora.</p></div>';
    }
    let html = '<div class="songlist">' +
      '<div class="song-head"><div>#</div><div>Título</div><div class="col-album">Álbum</div>' +
      '<div title="Me gusta"></div><div>Duración</div><div></div></div>';
    html += songs.map((s, i) => songRowHTML(s, i + 1, ctx, opts)).join('');
    html += '</div>';
    if (opts.footer) html += opts.footer;
    return html;
  }

  function playlistCardHTML(pl, isUser) {
    const colors = pl.colors || D.pickColors(pl.id);
    const count = pl.songs.length;
    return '<a class="card" href="#/playlist/' + pl.id + '">' +
      coverHTML(colors, pl.title, 'lg',
        '<button class="play-fab sm" data-action="play-pl" data-ctx="playlist:' + pl.id + '" title="Reproducir ' + esc(pl.title) + '" aria-label="Reproducir">' + icons.play + '</button>') +
      '<h3>' + esc(pl.title) + '</h3>' +
      '<p>' + esc(isUser ? 'Lista tuya' : (pl.curator || 'LilaBeats')) + ' · ' + count + (count === 1 ? ' canción' : ' canciones') + '</p>' +
      '</a>';
  }

  function albumCardHTML(al) {
    const artist = D.artistById(al.artist);
    const songs = D.albumSongs(al.id);
    return '<a class="card" href="#/album/' + al.id + '">' +
      coverHTML(artist ? artist.colors : null, al.title, 'lg',
        '<button class="play-fab sm" data-action="play-pl" data-ctx="album:' + al.id + '" title="Reproducir ' + esc(al.title) + '" aria-label="Reproducir">' + icons.play + '</button>') +
      '<h3>' + esc(al.title) + '</h3>' +
      '<p>' + esc(artist ? artist.name : '') + ' · ' + al.year + ' · ' + songs.length + ' canciones</p>' +
      '</a>';
  }

  function artistCardHTML(ar) {
    const songs = D.songsByArtist(ar.id);
    return '<a class="card" href="#/artist/' + ar.id + '">' +
      '<div class="cover lg round" style="--c1:' + ar.colors[0] + ';--c2:' + ar.colors[1] + '" data-letter="' + esc(initials(ar.name)) + '">' +
      '<button class="play-fab sm" data-action="play-pl" data-ctx="artist:' + ar.id + '" title="Reproducir ' + esc(ar.name) + '" aria-label="Reproducir">' + icons.play + '</button>' +
      '</div>' +
      '<h3>' + esc(ar.name) + '</h3>' +
      '<p>' + esc(ar.genre) + ' · ' + songs.length + (songs.length === 1 ? ' canción' : ' canciones') + '</p>' +
      '</a>';
  }

  /* ============================================================
     Vistas
     ============================================================ */

  function shelf(contentHTML) {
    return '<div class="shelf">' + contentHTML + '</div>';
  }

  function section(title, contentHTML, moreHref) {
    return '<section class="section"><div class="section-head"><h2>' + esc(title) + '</h2>' +
      (moreHref ? '<button class="link-btn" data-action="goto" data-href="' + moreHref + '">Ver todo</button>' : '') +
      '</div>' + contentHTML + '</section>';
  }

  function heroHTML(opts) {
    return '<div class="hero ' + (opts.coverCls || 'hero-xxl') + '">' +
      coverHTML(opts.colors, opts.title, 'lg') +
      '<div class="hero-info">' +
      '<p class="hero-kind">' + esc(opts.kind) + '</p>' +
      '<h1 class="hero-title">' + esc(opts.title) + '</h1>' +
      '<div class="hero-meta">' + (opts.meta || '') + '</div>' +
      (opts.note ? '<p class="hero-note">' + esc(opts.note) + '</p>' : '') +
      '</div></div>';
  }

  /* ---------------- YouTube (API oficial) ---------------- */

  function viewYouTube() {
    let html = '<h1 class="greeting">YouTube</h1>';

    if (!LB.yt.hasKey()) {
      html += '<div class="yt-setup">' +
        '<h2>Conecta tu clave de YouTube</h2>' +
        '<p>La app busca canciones con la <strong>API oficial de YouTube</strong> y las reproduce con el ' +
        '<strong>reproductor oficial</strong>, siempre visible y con sus controles. La música sigue siendo de ' +
        'YouTube: la app solo la organiza. Nada se descarga ni se reemite.</p>' +
        '<ol class="yt-steps">' +
        '<li>Entra a <a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank" rel="noopener">Google Cloud</a> ' +
        '(con tu cuenta de Google) y pulsa <em>Habilitar</em>.</li>' +
        '<li>Ve a <em>Credenciales</em> → <em>Crear credenciales</em> → <em>Clave de API</em> y cópiala.</li>' +
        '<li>Pégala aquí abajo y guarda. Se guarda <strong>solo en este navegador</strong>.</li>' +
        '</ol>' +
        '<form class="yt-key-form" id="yt-key-form">' +
        '<input type="text" id="yt-key-input" placeholder="AIza... (tu clave de API)" autocomplete="off" aria-label="Clave de API de YouTube">' +
        '<button class="btn btn-primary" type="submit">Guardar clave</button>' +
        '</form>' +
        '<p class="yt-note">La clave es gratuita (cuota diaria de unas 100 búsquedas). Si algún día quieres ' +
        'quitarla, borra los datos del navegador o usa el botón «Quitar clave» que aparecerá arriba.</p>' +
        '</div>';
      return html;
    }

    html += '<div class="yt-head">' +
      '<p class="yt-note">Busca con la API oficial y reproduce con el reproductor de YouTube (visible, con su ' +
      'marca y controles). La app no guarda ni redistribuye la música.</p>' +
      '<button class="link-btn" data-action="yt-clear-key">Quitar clave</button>' +
      '</div>';

    html += '<form class="discover-form" id="yt-form" autocomplete="off">' +
      '<input type="search" id="yt-input" placeholder="Canción o artista..." ' +
      'value="' + esc(state.ytQuery) + '" aria-label="Buscar en YouTube">' +
      '<button class="btn btn-primary" type="submit">Buscar</button>' +
      '</form>';

    html += '<div class="chips discover-chips">' +
      ['Lisa', 'Milo j', 'Bad Bunny', 'Feid', 'Los Bunkers', 'Gepe', 'jazz']
      .map(q => '<button class="chip" data-action="yt-quick" data-q="' + esc(q) + '">' + esc(q) + '</button>').join('') +
      '</div>';

    html += '<div id="yt-results"></div>';
    return html;
  }

  function renderYtResults() {
    const box = $('#yt-results');
    if (!box) return;

    if (state.ytLoading) {
      box.innerHTML = '<div class="discover-loading"><span class="spinner" aria-hidden="true"></span>' +
        'Buscando en YouTube…</div>';
      return;
    }
    if (state.ytError) {
      box.innerHTML = '<div class="discover-error"><strong>No se pudo buscar.</strong><br>' +
        esc(state.ytError) + '<br><span class="muted">Revisa que la clave sea correcta y que la API de ' +
        'YouTube esté habilitada en tu proyecto de Google Cloud.</span></div>';
      return;
    }
    if (!state.ytResults.length) {
      box.innerHTML = '<div class="empty-state"><h3>Busca en YouTube</h3>' +
        '<p>Escribe una canción o artista: te traigo el video oficial para reproducirlo aquí.</p></div>';
      return;
    }

    let html = '<div class="section-head"><h2>' + state.ytResults.length + ' videos' +
      (state.ytProvider ? ' · ' + esc(state.ytProvider) : '') + '</h2></div>';

    html += '<div class="songlist">' + state.ytResults.map((s, i) => {
      const isCur = LB.yt.isActive() && LB.yt.getIndex() === i && LB.yt.getQueue().length === state.ytResults.length;
      return '<div class="song-row' + (isCur ? ' playing' : '') + '" data-action="yt-play" data-index="' + i + '">' +
        '<div class="sr-index"><span class="sr-index-text">' + (i + 1) + '</span><span class="sr-play"></span></div>' +
        '<div class="sr-main">' +
        coverHTML(D.artistById(s.artist) ? D.artistById(s.artist).colors : null, s.title, 'xs', null, s.artwork) +
        '<div class="sr-text"><span class="sr-title">' + esc(s.title) + '</span>' +
        '<span class="sr-sub"><a href="#/artist/' + s.artist + '">' + esc(s.artistName) + '</a></span></div>' +
        '</div>' +
        '<div class="sr-album">' + esc(s.albumName) + '</div>' +
        '<button class="icon-btn" data-action="toggle-like" data-id="' + s.id + '" title="Guardar" aria-label="Me gusta">' + icons.heart + '</button>' +
        '<div class="sr-dur">' + fmtTime(s.duration) + '</div>' +
        '<button class="icon-btn" data-action="yt-open" data-index="' + i + '" title="Abrir en YouTube" aria-label="Abrir en YouTube">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>' +
        '</button>' +
        '</div>';
    }).join('') + '</div>';

    box.innerHTML = html;
  }

  function doYtSearch(term) {
    const q = (term || '').trim();
    if (!q) return;
    state.ytQuery = q;
    state.ytLoading = true;
    state.ytError = null;
    renderYtResults();

    LB.yt.search(q, 15).then(res => {
      const ids = D.registerRemote(res.songs);
      state.ytResults = ids;
      state.ytProvider = res.provider;
      state.ytLoading = false;
      renderYtResults();
      hydrateIcons($('#yt-results'));
      showToast(ids.length ? ids.length + ' videos encontrados' : 'Sin resultados en YouTube');
    }).catch(err => {
      state.ytResults = [];
      state.ytLoading = false;
      state.ytError = (err && err.message) || 'Error desconocido';
      renderYtResults();
    });
  }

  function playYoutubeAt(i) {
    const songs = state.ytResults.map(id => D.songById(id)).filter(Boolean);
    if (!songs.length || i < 0 || i >= songs.length) return;
    if (LB.audio.currentSong()) LB.audio.stop();   // silencia el motor local
    LB.yt.playList(songs, i);
  }

function view404() {
    return '<div class="empty-state"><h3>No encontramos esa página</h3>' +
      '<p>Puede que el enlace haya cambiado de lugar.</p>' +
      '<a class="btn btn-primary" href="#/home">Ir al inicio</a></div>';
  }

  /* ---------------- Descubrir (música en línea) ---------------- */

  function viewDiscover() {
    let html = '<h1 class="greeting">Descubrir</h1>';

    html += '<div class="discover-note">' +
      '<strong>Canciones completas y legales</strong> del Internet Archive: material de dominio publico ' +
      'y Creative Commons. Suena la cancion entera, sin limite de tiempo. ' +
      'Para musica comercial (Milo J, Bad Bunny...) usa tus propios archivos en <code>music/</code>.' +
      '</div>';

    html += '<form class="discover-form" id="discover-form" autocomplete="off">' +
      '<input type="search" id="discover-input" placeholder="Artista, cancion o album..." ' +
      'value="' + esc(state.discoverQuery) + '" aria-label="Buscar musica completa">' +
      '<button class="btn btn-primary" type="submit">Buscar</button>' +
      '</form>';

    html += '<div class="chips discover-chips">' +
      ['chill', 'jazz', 'classical', 'ambient', 'blues', 'folk', 'guitar', 'piano']
      .map(q => '<button class="chip" data-action="discover-quick" data-q="' + esc(q) + '">' + esc(q) + '</button>').join('') +
      '</div>';

    html += '<div id="discover-results"></div>';
    return html;
  }

  function renderDiscoverResults() {
    const box = $('#discover-results');
    if (!box) return;

    if (state.discoverLoading) {
      box.innerHTML = '<div class="discover-loading"><span class="spinner" aria-hidden="true"></span>' +
        'Buscando en el Internet Archive…</div>';
      return;
    }
    if (state.discoverError) {
      box.innerHTML = '<div class="discover-error">' +
        '<strong>No se pudo completar la búsqueda.</strong><br>' + esc(state.discoverError) +
        '<br><span class="muted">Si abriste la app con doble clic, Deezer debería funcionar igual; ' +
        'iTunes necesita que la app se abra por http (servidor local o GitHub Pages).</span></div>';
      return;
    }
    if (!state.discover.length) {
      box.innerHTML = '<div class="empty-state"><h3>Busca música para escuchar</h3>' +
        '<p>Escribe un artista o canción: te traigo vistas previas de 30 segundos.</p></div>';
      return;
    }

    const who = state.discoverProvider ? ' · resultados de ' + state.discoverProvider : '';
    box.innerHTML = '<div class="section-head"><h2>' + state.discover.length + ' canciones' + who + '</h2></div>' +
      songListHTML(state.discover, 'discover');
  }

    function doDiscover(term) {
    const q = (term || '').trim();
    if (!q) return;
    state.discoverQuery = q;
    state.discoverLoading = true;
    state.discoverError = null;
    renderDiscoverResults();

    LB.api.search(q).then(res => {
      const ids = D.registerRemote(res.songs);
      state.discover = ids;
      state.discoverProvider = res.provider;
      state.discoverLoading = false;
      renderDiscoverResults();
      hydrateIcons($('#view'));
      showToast(ids.length
        ? ids.length + ' canciones completas listas (' + res.provider + ')'
        : 'Sin resultados en ' + res.provider);
    }).catch(err => {
      state.discover = [];
      state.discoverLoading = false;
      state.discoverError = (err && err.message) || 'Error desconocido';
      renderDiscoverResults();
    });
  }

  

  function viewHome() {
    const user = store.currentUser();
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Buenos días' : (hour < 20 ? 'Buenas tardes' : 'Buenas noches');
    const first = (user && user.name ? user.name : 'Oyente').split(' ')[0];

    const own = store.playlists.all();
    const quick = D.playlists.slice(0, 6).map(p => {
      return { id: p.id, title: p.title, colors: p.colors, href: '#/playlist/' + p.id };
    }).concat(own.slice(0, 2).map(p => {
      return { id: p.id, title: p.title, colors: D.pickColors(p.id), href: '#/playlist/' + p.id };
    }));

    const recents = store.recents.all().map(r => D.songById(r.id)).filter(Boolean).slice(0, 8).map(s => s.id);
    state.homeList = recents.length ? recents : D.songs.slice(0, 8).map(s => s.id);

    let html = '<h1 class="greeting">' + esc(greeting) + ', ' + esc(first) + '</h1>';

    html += '<div class="quick-grid">' + quick.map(q =>
      '<a class="quick-card" href="' + q.href + '">' +
      '<div class="cover quick-cover" style="--c1:' + q.colors[0] + ';--c2:' + q.colors[1] + '" data-letter="' + esc(initials(q.title)) + '" aria-hidden="true"></div>' +
      '<h3>' + esc(q.title) + '</h3>' +
      '<button class="play-fab sm" data-action="play-pl" data-ctx="playlist:' + q.id + '" title="Reproducir ' + esc(q.title) + '" aria-label="Reproducir">' + icons.play + '</button>' +
      '</a>').join('') + '</div>';

    html += section('Nuevos lanzamientos', shelf(D.albums.map(albumCardHTML).join('')), '#/library');
    html += section('Artistas para ti', shelf(D.artists.map(artistCardHTML).join('')), '#/library');

    const heading = recents.length ? 'Escuchado recientemente' : 'Para empezar';
    html += '<section class="section"><div class="section-head"><h2>' + esc(heading) + '</h2></div>' +
      songListHTML(state.homeList, 'home') + '</section>';

    return html;
  }

  function recentSearchRows() {
    const recents = store.searches.all();
    if (!recents.length) return '';
    return '<div class="recent-searches">' + recents.map(q =>
      '<div class="search-item" data-action="search-chip" data-q="' + esc(q) + '">' +
      '<span class="nav-icon">' + icons.clock + '</span>' +
      '<div class="si-text"><div class="si-title">' + esc(q) + '</div></div></div>').join('') + '</div>';
  }

  function viewSearch() {
    const q = (state.query || '').trim();
    let html = '';

    if (!q) {
      html += '<h1 class="greeting">Buscar</h1>';
      html += recentSearchRows();
      html += '<p class="search-hint">Explora por género</p>';
      html += '<div class="chips">' + D.genres.map(g =>
        '<button class="chip" data-action="search-chip" data-q="' + esc(g) + '">' + esc(g) + '</button>').join('') + '</div>';
      html += section('Explorar álbumes', shelf(D.albums.map(albumCardHTML).join('')));
      html += section('Explorar artistas', shelf(D.artists.map(artistCardHTML).join('')));
      return html;
    }

    const res = D.searchAll(q);
    state.lastSearchSongs = res.songs.map(s => s.id);

    html += '<h1 class="greeting">Resultados para “' + esc(q) + '”</h1>';

    if (res.songs.length) html += section('Canciones', songListHTML(state.lastSearchSongs, 'search'));
    if (res.artists.length) html += section('Artistas', shelf(res.artists.map(artistCardHTML).join('')));
    if (res.playlists.length) html += section('Listas', shelf(res.playlists.map(p => playlistCardHTML(p, false)).join('')));
    if (res.albums.length) html += section('Álbumes', shelf(res.albums.map(albumCardHTML).join('')));

    if (!res.songs.length && !res.artists.length && !res.playlists.length && !res.albums.length) {
      html += '<div class="empty-state"><h3>Sin resultados</h3>' +
        '<p>No encontramos nada para “' + esc(q) + '”. Prueba con otro artista, álbum o canción.</p></div>';
    }
    return html;
  }

  function viewLibrary() {
    const user = store.currentUser();
    let html = '<h1 class="greeting">Biblioteca</h1>';

    const tabs = [['playlists', 'Listas'], ['artists', 'Artistas'], ['liked', 'Canciones gustadas']];
    html += '<div class="chips lib-tabs">' + tabs.map(t =>
      '<button class="chip' + (state.libTab === t[0] ? ' active' : '') + '" data-action="lib-tab" data-tab="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';

    if (state.libTab === 'playlists') {
      const createCard =
        '<div class="card create-card" role="button" tabindex="0" data-action="create-playlist">' +
        '<span class="create-icon">' + icons.plus + '</span>' +
        '<h3>Crear lista</h3><p>Arma tu propia selección de canciones.</p></div>';
      const ownCards = store.playlists.all().map(p => playlistCardHTML(p, true)).join('');
      const curated = D.playlists.map(p => playlistCardHTML(p, false)).join('');
      html += '<div class="grid">' + createCard + ownCards + curated + '</div>';
      return html;
    }

    if (state.libTab === 'artists') {
      html += '<div class="grid">' + D.artists.map(artistCardHTML).join('') + '</div>';
      return html;
    }

    // Canciones gustadas
    const ids = store.likes.all();
    const songs = ids.map(id => D.songById(id)).filter(Boolean);
    html += heroHTML({
      kind: 'Lista',
      title: 'Canciones que te gustan',
      meta: '<strong>' + esc(user ? user.name : 'Tú') + '</strong><span class="dot"></span>' +
        songs.length + (songs.length === 1 ? ' canción' : ' canciones') +
        (songs.length ? '<span class="dot"></span>' + fmtLong(totalDuration(songs)) : ''),
      colors: ['#a855f7', '#3b82f6']
    });
    html += '<div class="hero-actions">' +
      '<button class="play-fab" data-action="play-pl" data-ctx="liked" title="Reproducir">' + icons.play + '</button>' +
      '<button class="icon-btn" data-action="play-shuffle" data-ctx="liked" title="Aleatorio">' + icons.shuffle + '</button></div>';
    if (!songs.length) {
      html += '<div class="empty-state"><h3>Aún no tienes canciones guardadas</h3>' +
        '<p>Toca el corazón en cualquier canción para guardarla aquí.</p>' +
        '<a class="btn btn-primary" href="#/search">Buscar música</a></div>';
    } else {
      html += songListHTML(ids, 'liked');
    }
    return html;
  }

  function viewPlaylistView(id) {
    if (!id) return view404();
    let pl = D.playlistById(id);
    const isUser = !pl;
    if (isUser) pl = store.playlists.byId(id);
    if (!pl) return view404();

    const user = store.currentUser();
    const songs = pl.songs.map(sid => D.songById(sid)).filter(Boolean);
    const owner = isUser ? (user ? user.name : 'Tú') : (pl.curator || 'LilaBeats');
    const colors = isUser ? D.pickColors(pl.id) : pl.colors;

    let html = heroHTML({
      kind: isUser ? 'Lista privada' : 'Lista',
      title: pl.title,
      meta: '<strong>' + esc(owner) + '</strong><span class="dot"></span>' +
        songs.length + (songs.length === 1 ? ' canción' : ' canciones') +
        (songs.length ? '<span class="dot"></span>' + fmtLong(totalDuration(songs)) : ''),
      colors: colors
    });

    html += '<div class="hero-actions">' +
      '<button class="play-fab" data-action="play-pl" data-ctx="playlist:' + id + '" title="Reproducir">' + icons.play + '</button>' +
      '<button class="icon-btn" data-action="play-shuffle" data-ctx="playlist:' + id + '" title="Aleatorio">' + icons.shuffle + '</button>' +
      (isUser ? '<button class="icon-btn" data-action="playlist-menu" data-id="' + id + '" title="Más opciones">' + icons.more + '</button>' : '') +
      '</div>';

    html += songListHTML(pl.songs, 'playlist:' + id, isUser ? { canRemove: true, playlistId: id } : {});
    return html;
  }

  function viewLiked() {
    const user = store.currentUser();
    const ids = store.likes.all();
    const songs = ids.map(id => D.songById(id)).filter(Boolean);

    let html = heroHTML({
      kind: 'Lista',
      title: 'Canciones que te gustan',
      meta: '<strong>' + esc(user ? user.name : 'Tú') + '</strong><span class="dot"></span>' +
        songs.length + (songs.length === 1 ? ' canción' : ' canciones') +
        (songs.length ? '<span class="dot"></span>' + fmtLong(totalDuration(songs)) : ''),
      colors: ['#a855f7', '#3b82f6']
    });
    html += '<div class="hero-actions">' +
      '<button class="play-fab" data-action="play-pl" data-ctx="liked" title="Reproducir">' + icons.play + '</button>' +
      '<button class="icon-btn" data-action="play-shuffle" data-ctx="liked" title="Aleatorio">' + icons.shuffle + '</button></div>';

    if (!songs.length) {
      html += '<div class="empty-state"><h3>Guarda tus primeras canciones</h3>' +
        '<p>Toca el corazón en cualquier canción y aparecerá aquí.</p>' +
        '<a class="btn btn-primary" href="#/search">Buscar música</a></div>';
    } else {
      html += songListHTML(ids, 'liked');
    }
    return html;
  }

  function viewArtistView(id) {
    const ar = D.artistById(id);
    if (!ar) return view404();
    const songs = D.songsByArtist(ar.id);
    const albums = D.albums.filter(a => a.artist === ar.id);

    let html = heroHTML({
      kind: 'Artista',
      title: ar.name,
      coverCls: 'hero-lg',
      colors: ar.colors,
      meta: fmtCount(ar.listeners) + ' oyentes mensuales<span class="dot"></span>' +
        songs.length + (songs.length === 1 ? ' canción' : ' canciones'),
      note: ar.bio
    });
    html += '<div class="hero-actions">' +
      '<button class="play-fab" data-action="play-pl" data-ctx="artist:' + ar.id + '" title="Reproducir">' + icons.play + '</button>' +
      '<button class="icon-btn" data-action="play-shuffle" data-ctx="artist:' + ar.id + '" title="Aleatorio">' + icons.shuffle + '</button></div>';

    html += '<section class="section"><div class="section-head"><h2>Populares</h2></div>' +
      songListHTML(songs.map(s => s.id), 'artist:' + ar.id) + '</section>';
    if (albums.length) html += section('Álbumes', shelf(albums.map(albumCardHTML).join('')));
    return html;
  }

  function viewAlbumView(id) {
    const al = D.albumById(id);
    if (!al) return view404();
    const artist = D.artistById(al.artist);
    const songs = D.albumSongs(al.id);

    let html = heroHTML({
      kind: 'Álbum',
      title: al.title,
      colors: artist ? artist.colors : null,
      meta: (artist ? '<a href="#/artist/' + al.artist + '">' + esc(artist.name) + '</a>' : '') +
        '<span class="dot"></span>' + al.year +
        '<span class="dot"></span>' + songs.length + (songs.length === 1 ? ' canción' : ' canciones')
    });
    html += '<div class="hero-actions">' +
      '<button class="play-fab" data-action="play-pl" data-ctx="album:' + al.id + '" title="Reproducir">' + icons.play + '</button>' +
      '<button class="icon-btn" data-action="play-shuffle" data-ctx="album:' + al.id + '" title="Aleatorio">' + icons.shuffle + '</button></div>';
    html += songListHTML(songs.map(s => s.id), 'album:' + al.id);
    return html;
  }

  /* ============================================================
     Render y navegación
     ============================================================ */

  const NAV_MAP = { home: 'home', search: 'search', discover: 'discover', youtube: 'youtube', library: 'library', playlist: 'library', liked: 'library', artist: 'library', album: 'library' };

  function parseHash() {
    const raw = (location.hash || '').replace(/^#\/?/, '');
    const parts = raw.split('/').filter(Boolean).map(p => {
      try { return decodeURIComponent(p); } catch (e) { return p; }
    });
    if (!parts.length) return { name: 'home', param: null };
    const known = ['home', 'search', 'discover', 'youtube', 'library', 'playlist', 'liked', 'artist', 'album'];
    const name = known.indexOf(parts[0]) !== -1 ? parts[0] : '404';
    return { name: name, param: parts[1] || null };
  }

  let lastRouteName = null;

  function render(keepScroll) {
    const route = parseHash();
    const viewChanged = route.name !== lastRouteName;
    lastRouteName = route.name;
    state.route = route;

    const searchBox = $('#topbar-search');
    if (route.name === 'search') {
      if (searchBox) searchBox.hidden = false;
      const q = route.param || '';
      if (q !== state.query) {
        state.query = q;
        const input = $('#search-input');
        if (input && input.value !== q) input.value = q;
      }
    } else if (searchBox) {
      searchBox.hidden = true;
    }

    if (route.name === 'library' && route.param && ['playlists', 'artists', 'liked'].indexOf(route.param) !== -1) {
      state.libTab = route.param;
      store.prefs.set('libTab', state.libTab);
    }

    $$('.nav-item').forEach(a => {
      a.classList.toggle('active', a.getAttribute('data-nav') === (NAV_MAP[route.name] || 'home'));
    });

    renderSidebar();
    hydrateIcons(document);
    renderQueuePanel();
    updateControlButtons();
    updateNowPlaying();

    const view = $('#view');
    // Solo se vuelve al inicio cuando cambia de vistas; al escribir en el
    // buscador (misma vista) se conserva la posición del scroll.
    const scrollTop = (keepScroll || !viewChanged) ? view.scrollTop : 0;
    switch (route.name) {
      case 'home': view.innerHTML = viewHome(); break;
      case 'search': view.innerHTML = viewSearch(); break;
      case 'discover': view.innerHTML = viewDiscover(); renderDiscoverResults(); break;
      case 'youtube': view.innerHTML = viewYouTube(); renderYtResults(); break;
      case 'library': view.innerHTML = viewLibrary(); break;
      case 'playlist': view.innerHTML = viewPlaylistView(route.param); break;
      case 'liked': view.innerHTML = viewLiked(); break;
      case 'artist': view.innerHTML = viewArtistView(route.param); break;
      case 'album': view.innerHTML = viewAlbumView(route.param); break;
      default: view.innerHTML = view404();
    }
    hydrateIcons(view);
    view.scrollTop = scrollTop;
    const queueBtn = $('#p-queue-btn');
    if (queueBtn) queueBtn.classList.toggle('active', !!store.prefs.get('queueOpen', false));
  }

  function refreshView() { render(true); }

  function renderUserChip() {
    const user = store.currentUser();
    if (!user) return;
    const avatar = $('#user-avatar');
    const name = $('#user-name');
    if (avatar) avatar.textContent = (user.name || '?').trim().charAt(0).toUpperCase();
    if (name) name.textContent = user.name;
  }

  function renderSidebar() {
    const list = $('#sidebar-playlists');
    if (!list) return;
    const own = store.playlists.all();
    if (!own.length) {
      list.innerHTML = '<li class="empty">Aún no creas listas.</li>';
      return;
    }
    list.innerHTML = own.map(p =>
      '<li><a href="#/playlist/' + p.id + '">' +
      coverHTML(D.pickColors(p.id), p.title, 'xs') +
      '<span class="mini-text">' + esc(p.title) + '</span></a></li>').join('');
  }

  /* ============================================================
     Modales
     ============================================================ */

  function openModal(html) {
    const m = $('#modal');
    if (!m) return;
    $('#modal-box').innerHTML = html;
    m.hidden = false;
  }

  function closeModal() {
    const m = $('#modal');
    if (!m) return;
    m.hidden = true;
    $('#modal-box').innerHTML = '';
  }

  function openCreatePlaylistModal(songId) {
    openModal(
      '<h2>Nueva lista</h2>' +
      '<p class="modal-sub">' + (songId ? 'Se creará con la canción que elegiste dentro.' : 'Ponle un nombre a tu lista.') + '</p>' +
      '<form id="new-pl-form"' + (songId ? ' data-song="' + songId + '"' : '') + ' novalidate>' +
      '<div class="field"><label for="pl-name">Nombre</label>' +
      '<input type="text" id="pl-name" maxlength="40" autocomplete="off" placeholder="Mi lista #' + (store.playlists.all().length + 1) + '"></div></form>' +
      '<div class="modal-actions">' +
      '<button class="btn btn-ghost" data-action="close-modal">Cancelar</button>' +
      '<button class="btn btn-primary" data-action="do-create-playlist"' + (songId ? ' data-song="' + songId + '"' : '') + '>Crear</button>' +
      '</div>');
    setTimeout(() => { const i = $('#pl-name'); if (i) i.focus(); }, 40);
  }

  function doCreatePlaylist(songId) {
    const input = $('#pl-name');
    let name = input ? input.value.trim() : '';
    if (!name) name = 'Mi lista #' + (store.playlists.all().length + 1);
    const pl = store.playlists.create(name);
    if (songId) store.playlists.addSong(pl.id, songId);
    closeModal();
    renderSidebar();
    refreshView();
    showToast('Lista “' + pl.title + '” creada');
    location.hash = '#/playlist/' + pl.id;
  }

  function openAddToPlaylistModal(songId) {
    const song = D.songById(songId);
    const own = store.playlists.all();
    openModal(
      '<h2>Añadir a una lista</h2>' +
      '<p class="modal-sub">' + esc(song ? song.title : '') + (song ? ' · ' + esc(D.artistName(song)) : '') + '</p>' +
      '<div class="modal-list">' +
      (own.length
        ? own.map(p => {
          const has = p.songs.indexOf(songId) !== -1;
          return '<button class="modal-row" data-action="choose-playlist" data-id="' + p.id + '" data-song="' + songId + '"' +
            (has ? ' disabled style="opacity:.55;cursor:default"' : '') + '>' +
            coverHTML(D.pickColors(p.id), p.title, 'xs') +
            '<span>' + esc(p.title) + (has ? ' · ya está' : '') + '</span></button>';
        }).join('')
        : '<p class="modal-sub">Todavía no tienes listas propias. Crea una nueva.</p>') +
      '<div class="user-menu-sep"></div>' +
      '<button class="modal-row" data-action="new-playlist-for" data-song="' + songId + '">' + icons.plus + '<span>Nueva lista</span></button>' +
      '</div>' +
      '<div class="modal-actions"><button class="btn btn-ghost" data-action="close-modal">Cerrar</button></div>');
  }

  function openSongMenuModal(songId, ctx) {
    const song = D.songById(songId);
    if (!song) return;
    const liked = store.likes.has(songId);
    const artist = D.artistById(song.artist);
    const album = D.albumById(song.album);

    const rows = [];
    rows.push('<button class="modal-row" data-action="toggle-like" data-id="' + songId + '">' + icons.heart +
      '<span>' + (liked ? 'Quitar de tu biblioteca' : 'Guardar en tu biblioteca') + '</span></button>');
    rows.push('<button class="modal-row" data-action="add-to-queue" data-id="' + songId + '">' + icons.queue +
      '<span>Añadir a la cola</span></button>');
    rows.push('<button class="modal-row" data-action="play-next" data-id="' + songId + '">' + icons.music +
      '<span>Reproducir siguiente</span></button>');
    rows.push('<button class="modal-row" data-action="add-to-playlist" data-id="' + songId + '">' + icons.plus +
      '<span>Añadir a una lista</span></button>');
    if (artist) rows.push('<a class="modal-row" href="#/artist/' + artist.id + '">' + icons.music + '<span>Ir al artista</span></a>');
    if (album) rows.push('<a class="modal-row" href="#/album/' + album.id + '">' + icons.music + '<span>Ir al álbum</span></a>');

    const plMatch = /^playlist:(.+)$/.exec(ctx || '');
    if (plMatch && store.playlists.byId(plMatch[1])) {
      rows.push('<button class="modal-row danger" data-action="remove-from-playlist" data-id="' + songId +
        '" data-playlist="' + plMatch[1] + '">' + icons.trash + '<span>Quitar de esta lista</span></button>');
    }

    openModal('<h2>' + esc(song.title) + '</h2>' +
      '<p class="modal-sub">' + esc(artist ? artist.name : '') + '</p>' +
      '<div class="modal-list">' + rows.join('') + '</div>' +
      '<div class="modal-actions"><button class="btn btn-ghost" data-action="close-modal">Cerrar</button></div>');
  }

  function openPlaylistMenuModal(id) {
    const pl = store.playlists.byId(id);
    if (!pl) return;
    openModal('<h2>' + esc(pl.title) + '</h2>' +
      '<p class="modal-sub">Lista tuya · ' + pl.songs.length + (pl.songs.length === 1 ? ' canción' : ' canciones') + '</p>' +
      '<div class="modal-list">' +
      '<button class="modal-row" data-action="rename-playlist" data-id="' + id + '">' + icons.music + '<span>Cambiar nombre</span></button>' +
      '<button class="modal-row danger" data-action="delete-playlist" data-id="' + id + '">' + icons.trash + '<span>Eliminar lista</span></button>' +
      '</div>' +
      '<div class="modal-actions"><button class="btn btn-ghost" data-action="close-modal">Cerrar</button></div>');
  }

  function openRenameModal(id) {
    const pl = store.playlists.byId(id);
    if (!pl) return;
    openModal('<h2>Cambiar nombre</h2>' +
      '<form id="rename-pl-form" data-id="' + id + '" novalidate>' +
      '<div class="field"><label for="rename-input">Nombre de la lista</label>' +
      '<input type="text" id="rename-input" maxlength="40" value="' + esc(pl.title) + '"></div></form>' +
      '<div class="modal-actions">' +
      '<button class="btn btn-ghost" data-action="close-modal">Cancelar</button>' +
      '<button class="btn btn-primary" data-action="do-rename" data-id="' + id + '">Guardar</button></div>');
    setTimeout(() => { const i = $('#rename-input'); if (i) { i.focus(); i.select(); } }, 40);
  }

  function doRename(id) {
    const input = $('#rename-input');
    const name = input ? input.value.trim() : '';
    if (!name) return;
    store.playlists.rename(id, name);
    closeModal();
    renderSidebar();
    refreshView();
    showToast('Lista actualizada');
  }

  function openDeleteModal(id) {
    const pl = store.playlists.byId(id);
    if (!pl) return;
    openModal('<h2>¿Eliminar lista?</h2>' +
      '<p class="modal-sub">Se borrará “' + esc(pl.title) + '”. Las canciones no se eliminan de LilaBeats.</p>' +
      '<div class="modal-actions">' +
      '<button class="btn btn-ghost" data-action="close-modal">Cancelar</button>' +
      '<button class="btn btn-danger" data-action="confirm-delete" data-id="' + id + '">Eliminar</button></div>');
  }

  function doDeletePlaylist(id) {
    const pl = store.playlists.byId(id);
    const title = pl ? pl.title : '';
    store.playlists.remove(id);
    closeModal();
    renderSidebar();
    if (state.route.name === 'playlist') location.hash = '#/library';
    refreshView();
    showToast('Lista “' + title + '” eliminada');
  }

  /* ============================================================
     Avisos
     ============================================================ */

  function showToast(msg) {
    const t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
  }

  function hideUserMenu() {
    const m = $('#user-menu');
    if (m) m.hidden = true;
  }

  function currentSongId() {
    const s = LB.audio.currentSong();
    if (s) return s.id;
    return player.index >= 0 ? player.queue[player.index] : null;
  }

  /* ============================================================
     Eventos
     ============================================================ */

  function bindEvents() {
    const back = $('#btn-back');
    const fwd = $('#btn-forward');
    if (back) back.addEventListener('click', () => history.back());
    if (fwd) fwd.addEventListener('click', () => history.forward());

    const searchInput = $('#search-input');
    if (searchInput) {
      const onInput = debounce(() => {
        const q = searchInput.value.trim();
        state.query = q;
        location.hash = q ? '#/search/' + encodeURIComponent(q) : '#/search';
      }, 250);
      searchInput.addEventListener('input', onInput);
      searchInput.addEventListener('change', () => {
        const q = searchInput.value.trim();
        if (q) store.searches.push(q);
      });
      searchInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const q = searchInput.value.trim();
          if (q) {
            store.searches.push(q);
            state.query = q;
            location.hash = '#/search/' + encodeURIComponent(q);
          }
        } else if (e.key === 'Escape') {
          searchInput.blur();
        }
      });
    }

    const vol = $('#p-volume');
    if (vol) {
      vol.addEventListener('input', function () {
        const v = (+this.value) / 100;
        LB.audio.setVolume(v);
        store.prefs.set('volume', v);
        setVolumeUI(v);
      });
    }

    const prog = $('#p-progress');
    if (prog) {
      const ratioFrom = e => {
        const rect = prog.getBoundingClientRect();
        const clientX = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX;
        return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      };
      const preview = e => {
        const song = LB.audio.currentSong();
        if (!song) return;
        const r = ratioFrom(e);
        setProgress(r);
        const cur = $('#p-current');
        if (cur) cur.textContent = fmtTime(r * LB.audio.duration());
      };
      const seekToRatio = e => {
        const song = LB.audio.currentSong();
        if (!song) return;
        LB.audio.seek(ratioFrom(e) * LB.audio.duration());
      };
      let justDragged = 0;

      prog.addEventListener('pointerdown', e => {
        const song = LB.audio.currentSong() ||
          (player.index >= 0 && player.queue[player.index] ? D.songById(player.queue[player.index]) : null);
        if (!song) return;
        e.preventDefault(); // no selecciona ni "arrastra" la página
        dragging = true;
        prog.classList.add('dragging');
        try { prog.setPointerCapture(e.pointerId); } catch (err) { /* sin captura también funciona */ }
        preview(e);
      });
      prog.addEventListener('pointermove', e => { if (dragging) preview(e); });
      const finish = e => {
        if (!dragging) return;
        dragging = false;
        justDragged = Date.now();
        prog.classList.remove('dragging');
        seekToRatio(e);
      };
      prog.addEventListener('pointerup', finish);
      prog.addEventListener('pointercancel', () => { dragging = false; prog.classList.remove('dragging'); });
      // Respaldo: un clic simple también adelanta (por si el puntero no
      // llegara a disparar pointer events en algún navegador).
      prog.addEventListener('click', e => {
        if (Date.now() - justDragged < 400) return; // ya se buscó al soltar
        seekToRatio(e);
      });
      // Teclado: flechas mueven 5 segundos
      prog.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight') { e.preventDefault(); seekBy(5); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); seekBy(-5); }
      });
    }

    const modal = $('#modal');
    if (modal) modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

    document.addEventListener('click', onDocumentClick);

    document.addEventListener('submit', e => {
      const f = e.target;
      if (f.id === 'yt-key-form') {
        e.preventDefault();
        const k = $('#yt-key-input') ? $('#yt-key-input').value.trim() : '';
        if (k.length < 10) { showToast('Pega una clave válida de API'); return; }
        LB.yt.setKey(k);
        render(false);
        showToast('Clave guardada. ¡Ya puedes buscar!');
        return;
      }
      if (f.id === 'yt-form') {
        e.preventDefault();
        doYtSearch($('#yt-input') ? $('#yt-input').value : '');
        return;
      }
      if (f.id === 'discover-form') {
        e.preventDefault();
        doDiscover($('#discover-input').value);
      }
      if (f.id === 'new-pl-form') { e.preventDefault(); doCreatePlaylist(f.getAttribute('data-song')); }
      if (f.id === 'rename-pl-form') { e.preventDefault(); doRename(f.getAttribute('data-id')); }
    });

    document.addEventListener('keydown', onKeyDown);
  }

  function onDocumentClick(e) {
    const target = e.target;
    if (!target || !target.closest) return;

    if (!target.closest('.topbar-user')) hideUserMenu();

    const modal = $('#modal');
    if (modal && !modal.hidden && target === modal) { closeModal(); return; }

    const el = target.closest('[data-action]');
    if (!el) return;
    // Las acciones navegan por código: evita que el <a> que las contiene
    // (tarjetas con botón de play) también salte de página.
    if (el.tagName === 'A' || el.closest('a')) e.preventDefault();
    const action = el.getAttribute('data-action');
    const id = el.dataset.id || null;
    const ctx = el.dataset.ctx || el.getAttribute('data-ctx') || null;

    switch (action) {
      case 'play-song': playFromContext(id, ctx); break;
      case 'play-pl': {
        const useCtx = ctx || (id ? 'playlist:' + id : null);
        const list = resolveSongs(useCtx);
        if (!list.length) { showToast('No hay canciones para reproducir'); break; }
        playFromContext(list[0], useCtx);
        break;
      }
      case 'play-shuffle': playShuffled(ctx); break;
      case 'toggle-like': {
        const sid = id || currentSongId();
        if (!sid) { showToast('Nada que guardar todavía'); break; }
        const liked = store.likes.toggle(sid);
        updateNowPlaying();
        refreshView();
        showToast(liked ? 'Guardada en tu biblioteca' : 'Quitada de tu biblioteca');
        break;
      }
      case 'song-menu': openSongMenuModal(id, ctx); break;
      case 'playlist-menu': openPlaylistMenuModal(id); break;
      case 'create-playlist': openCreatePlaylistModal(null); break;
      case 'do-create-playlist': doCreatePlaylist(el.dataset.song || null); break;
      case 'new-playlist-for': openCreatePlaylistModal(el.dataset.song || null); break;
      case 'choose-playlist': {
        if (el.disabled) break;
        store.playlists.addSong(id, el.dataset.song);
        closeModal();
        renderSidebar();
        refreshView();
        showToast('Añadida a la lista');
        break;
      }
      case 'add-to-playlist': openAddToPlaylistModal(id); break;
      case 'add-to-queue': {
        if (id && player.queue.indexOf(id) === -1) {
          player.queue.push(id);
          if (player.index < 0) player.index = 0;
          saveQueue();
          renderQueuePanel();
        }
        showToast('Añadida a la cola');
        break;
      }
      case 'play-next': {
        if (!id) break;
        const existing = player.queue.indexOf(id);
        if (existing !== -1) player.queue.splice(existing, 1);
        const at = player.index >= 0 ? player.index + 1 : 0;
        player.queue.splice(at, 0, id);
        if (player.index < 0) player.index = 0;
        saveQueue();
        renderQueuePanel();
        showToast('Sonará a continuación');
        break;
      }
      case 'remove-from-playlist': {
        store.playlists.removeSong(el.dataset.playlist, id);
        refreshView();
        renderSidebar();
        showToast('Quitada de la lista');
        break;
      }
      case 'rename-playlist': openRenameModal(id); break;
      case 'do-rename': doRename(id); break;
      case 'delete-playlist': openDeleteModal(id); break;
      case 'confirm-delete': doDeletePlaylist(id); break;
      case 'lib-tab': location.hash = '#/library/' + el.dataset.tab; break;
      case 'search-chip': {
        const q = el.dataset.q || '';
        state.query = q;
        location.hash = '#/search/' + encodeURIComponent(q);
        break;
      }
      case 'discover-quick': {
        const q = el.dataset.q || '';
        const input = $('#discover-input');
        if (input) input.value = q;
        doDiscover(q);
        break;
      }
      case 'clear-searches': store.searches.clear(); refreshView(); break;
      case 'goto': location.hash = el.dataset.href; break;
      case 'queue-jump': {
        const idx = +el.dataset.index;
        if (isNaN(idx) || idx < 0 || idx >= player.queue.length) break;
        player.index = idx;
        saveQueue();
        playCurrent();
        break;
      }
      case 'queue-remove': {
        const idx = +el.dataset.index;
        if (isNaN(idx) || idx < 0 || idx >= player.queue.length) break;
        const wasCurrent = idx === player.index;
        player.queue.splice(idx, 1);
        if (idx < player.index) player.index--;
        if (wasCurrent) player.index = player.queue.length ? Math.min(idx, player.queue.length - 1) : -1;
        saveQueue();
        renderQueuePanel();
        updateNowPlaying();
        refreshView();
        break;
      }
      case 'queue-clear': {
        player.queue = [];
        player.index = -1;
        LB.audio.stop();
        saveQueue();
        renderQueuePanel();
        updateNowPlaying();
        refreshView();
        break;
      }
      case 'toggle-queue': {
        store.prefs.set('queueOpen', !store.prefs.get('queueOpen', false));
        renderQueuePanel();
        render(false);
        break;
      }
      case 'shuffle': toggleShuffle(); break;
      case 'prev': LB.yt.isActive() ? LB.yt.prev() : prev(); break;
      case 'next': LB.yt.isActive() ? LB.yt.next(false) : next(false); break;
      case 'playpause': LB.yt.isActive() ? LB.yt.toggle() : togglePlay(); break;
      case 'repeat': cycleRepeat(); break;
      case 'user-menu': {
        const menu = $('#user-menu');
        if (menu) menu.hidden = !menu.hidden;
        break;
      }
      case 'go-library': location.hash = '#/library'; break;
      case 'go-liked': location.hash = '#/liked'; break;
      case 'logout': store.session.clear(); location.href = 'index.html'; break;
      case 'yt-play': playYoutubeAt(+el.dataset.index); break;
      case 'yt-open': {
        const s = state.ytResults[+el.dataset.index];
        if (s && s.youtube) window.open('https://www.youtube.com/watch?v=' + s.youtube, '_blank', 'noopener');
        break;
      }
      case 'yt-quick': {
        const q = el.dataset.q || '';
        const input = $('#yt-input');
        if (input) input.value = q;
        doYtSearch(q);
        break;
      }
      case 'yt-clear-key': {
        LB.yt.clearKey();
        LB.yt.stop();
        state.ytResults = [];
        render(false);
        showToast('Clave de YouTube eliminada');
        break;
      }
      case 'close-modal': closeModal(); break;
      default: break;
    }
  }

  function onKeyDown(e) {
    const t = e.target;
    const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);

    if (e.key === 'Escape') { closeModal(); hideUserMenu(); if (typing && t.blur) t.blur(); return; }
    if (typing) return;

    // Si el foco está en un control, el navegador ya genera el clic con Espacio
    const onControl = t && (t.tagName === 'BUTTON' || t.tagName === 'A' || t.tagName === 'SELECT');
    if (onControl && e.code === 'Space') return;

    if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); seekBy(5); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); seekBy(-5); }
    else if (e.key === 'n' || e.key === 'N') { next(false); }
    else if (e.key === 'p' || e.key === 'P') { prev(); }
    else if (e.key === 'm' || e.key === 'M') { toggleMute(); }
    else if (e.key === 's' || e.key === 'S') { location.hash = '#/search'; }
    else if (e.key === 'h' || e.key === 'H') { location.hash = '#/home'; }
  }

  /* ============================================================
     Visualizador
     ============================================================ */

  function vizLoop() {
    const canvas = $('#viz');
    if (canvas && canvas.getContext) {
      const c = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      c.clearRect(0, 0, w, h);
      const playing = LB.audio.isPlaying();
      const values = playing ? LB.audio.bars(18) : new Array(18).fill(0.05);
      const bw = 4;
      const gap = 2.6;
      for (let i = 0; i < values.length; i++) {
        const v = values[i] || 0;
        const bh = Math.max(2, v * (h - 4));
        const x = 2 + i * (bw + gap);
        const grad = c.createLinearGradient(0, h, 0, h - bh);
        grad.addColorStop(0, '#a855f7');
        grad.addColorStop(1, '#3b82f6');
        c.fillStyle = grad;
        c.fillRect(x, h - bh - 2, bw, bh);
      }
    }
    requestAnimationFrame(vizLoop);
  }

  /* ============================================================
     Inicio
     ============================================================ */

  function init() {
    if (!store.session.get() || !store.currentUser()) {
      location.replace('index.html');
      return;
    }

    state.libTab = store.prefs.get('libTab', 'playlists');
    loadQueue();

    const savedVol = store.prefs.get('volume', 0.8);
    LB.audio.setVolume(savedVol);
    setVolumeUI(savedVol);

    renderUserChip();
    setBtnIcon('btn-back', 'prev');
    setBtnIcon('btn-forward', 'next');
    setBtnIcon('p-shuffle', 'shuffle');
    setBtnIcon('p-prev', 'prev');
    setBtnIcon('p-next', 'next');
    setBtnIcon('p-like', 'heart');
    setBtnIcon('p-queue-btn', 'queue');
    setPlayIcon(false);
    hydrateIcons(document);

    bindEvents();

    LB.audio.on('tick', function (d) {
      if (dragging) return;
      const cur = $('#p-current');
      const song = LB.audio.currentSong();
      if (cur && song) cur.textContent = fmtTime(d.position);
      // la duración real del archivo reemplaza al estimado del catálogo
      const tot = $('#p-total');
      if (tot && d.duration && tot.textContent !== fmtTime(d.duration)) tot.textContent = fmtTime(d.duration);
      setProgress(d.duration ? d.position / d.duration : 0);
    });
    LB.audio.on('play', function () { setPlayIcon(true); updateNowPlaying(); refreshView(); });
    LB.audio.on('pause', function () { setPlayIcon(false); updateNowPlaying(); });
    LB.audio.on('ended', function () { next(true); });
    LB.audio.on('stop', function () { setPlayIcon(false); });

    /* --- Eventos del reproductor de YouTube --- */
    LB.yt.on('play', function (d) {
      if (d.song) store.recents.push(d.song.id, 'youtube');
      updateNowPlaying();
      refreshView();
    });
    LB.yt.on('playing', function () { setPlayIcon(true); updateNowPlaying(); });
    LB.yt.on('paused', function () { setPlayIcon(false); updateNowPlaying(); });
    LB.yt.on('ended', function () { LB.yt.next(true); });
    LB.yt.on('stop', function () {
      const credit = $('.yt-credit');
      if (credit) credit.hidden = true;
      setPlayIcon(false);
      updateNowPlaying();
      refreshView();
    });
    LB.yt.on('error', function () { showToast('YouTube no pudo reproducir este video'); });
    LB.audio.on('error', function (d) {
      showToast(d && d.message ? d.message : 'No se pudo cargar el audio');
    });
    LB.audio.on('blocked', function () {
      showToast('El navegador necesita otro clic para arrancar el audio');
    });

    window.addEventListener('hashchange', function () { render(false); });

    render(false);
    updateNowPlaying();
    renderQueuePanel();
    vizLoop();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();