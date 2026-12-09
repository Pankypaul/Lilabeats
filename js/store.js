/**
 * LilaBeats · Almacenamiento local
 * Todo se guarda en localStorage con prefijo "lilabeats.".
 *Los datos de cada usuario (likes, listas, cola, recientes) viven
 * bajo su propio namespace, así varias cuentas no se mezclan.
 * Si el navegador bloquea localStorage (modo privato estricto),
 * se usa un respaldo en memoria para que la app nunca se caiga.
 */
window.LB = window.LB || {};

LB.store = (function () {
  'use strict';

  const NS = 'lilabeats.';
  const memory = {}; // respaldo si localStorage no está disponible

  function available() {
    try {
      localStorage.setItem('__lb_test__', '1');
      localStorage.removeItem('__lb_test__');
      return true;
    } catch (e) {
      return false;
    }
  }
  const HAS_LS = available();

  function read(key) {
    if (HAS_LS) {
      try { return localStorage.getItem(NS + key); } catch (e) { /* sigue abajo */ }
    }
    return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : null;
  }

  function write(key, value) {
    if (HAS_LS) {
      try { localStorage.setItem(NS + key, value); return; } catch (e) { /* sigue abajo */ }
    }
    memory[key] = value;
  }

  function getJSON(key, fallback) {
    const raw = read(key);
    if (raw == null) return fallback;
    try { return JSON.parse(raw); } catch (e) { return fallback; }
  }

  function setJSON(key, value) {
    write(key, JSON.stringify(value));
  }

  /* ---------------- Usuarios y sesión ---------------- */

  const users = {
    list() { return getJSON('users', []); },
    save(list) { setJSON('users', list); },
    add({ name, email, pass }) {
      const list = users.list();
      const user = {
        id: 'u_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        name: name.trim(),
        email: email.trim().toLowerCase(),
        pass, // app de demostración: sin hash
        createdAt: Date.now()
      };
      list.push(user);
      users.save(list);
      return user;
    },
    findByEmail(email) {
      const e = (email || '').trim().toLowerCase();
      return users.list().find(u => u.email === e) || null;
    },
    byId(id) {
      return users.list().find(u => u.id === id) || null;
    },
    update(id, patch) {
      const list = users.list().map(u => (u.id === id ? Object.assign({}, u, patch) : u));
      users.save(list);
    }
  };

  const session = {
    get() { return getJSON('session', null); },
    set(userId) { setJSON('session', { userId, at: Date.now() }); },
    clear() { write('session', ''); }
  };

  function currentUser() {
    const s = session.get();
    return s ? users.byId(s.userId) : null;
  }

  /* ---------------- Datos por usuario ---------------- */

  function userKey(key) {
    const u = currentUser();
    return u ? 'u.' + u.id + '.' + key : 'anon.' + key;
  }

  const likes = {
    all() { return getJSON(userKey('likes'), []); },
    has(id) { return likes.all().indexOf(id) !== -1; },
    add(id) { const l = likes.all(); if (l.indexOf(id) === -1) { l.unshift(id); setJSON(userKey('likes'), l); } },
    remove(id) { setJSON(userKey('likes'), likes.all().filter(x => x !== id)); },
    toggle(id) { likes.has(id) ? likes.remove(id) : likes.add(id); return likes.has(id); }
  };

  const playlists = {
    all() { return getJSON(userKey('playlists'), []); },
    save(list) { setJSON(userKey('playlists'), list); },
    create(title) {
      const list = playlists.all();
      const pl = {
        id: 'up_' + Date.now().toString(36),
        title: title.trim(),
        songs: [],
        createdAt: Date.now()
      };
      list.unshift(pl);
      playlists.save(list);
      return pl;
    },
    byId(id) { return playlists.all().find(p => p.id === id) || null; },
    rename(id, title) {
      playlists.save(playlists.all().map(p => (p.id === id ? Object.assign({}, p, { title: title.trim() }) : p)));
    },
    remove(id) {
      playlists.save(playlists.all().filter(p => p.id !== id));
    },
    addSong(id, songId) {
      const list = playlists.all();
      const pl = list.find(p => p.id === id);
      if (!pl || pl.songs.indexOf(songId) !== -1) return;
      pl.songs.push(songId);
      playlists.save(list);
    },
    removeSong(id, songId) {
      const list = playlists.all();
      const pl = list.find(p => p.id === id);
      if (!pl) return;
      pl.songs = pl.songs.filter(s => s !== songId);
      playlists.save(list);
    }
  };

  const recents = {
    all() { return getJSON(userKey('recents'), []); },
    push(songId, ctx) {
      const list = recents.all().filter(r => r.id !== songId);
      list.unshift({ id: songId, ctx: ctx || null, at: Date.now() });
      setJSON(userKey('recents'), list.slice(0, 24));
    },
    clear() { setJSON(userKey('recents'), []); }
  };

  const searches = {
    all() { return getJSON(userKey('searches'), []); },
    push(q) {
      const query = (q || '').trim();
      if (!query) return;
      const list = searches.all().filter(s => s.toLowerCase() !== query.toLowerCase());
      list.unshift(query);
      setJSON(userKey('searches'), list.slice(0, 8));
    },
    clear() { setJSON(userKey('searches'), []); }
  };

  const prefs = {
    get(key, fallback) { const v = getJSON(userKey('pref.' + key), null); return v === null ? fallback : v; },
    set(key, value) { setJSON(userKey('pref.' + key), value); }
  };

  return { users, session, currentUser, likes, playlists, recents, searches, prefs };
})();