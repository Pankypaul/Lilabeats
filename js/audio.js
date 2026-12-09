/**
 * LilaBeats · Motor de audio (híbrido)
 *
 * Dos fuentes de sonido con la misma API:
 *   1. Archivos reales  -> si la canción tiene "src" se usa un <audio>
 *      (MP3/OGG/WAV/M4A). Ideal para música propia en la carpeta music/.
 *   2. Sintetizador     -> si no hay archivo, se genera la melodía con la
 *      Web Audio API a partir de la partitura (patrón de pasos).
 *
 * API pública (la usa app.js):
 *   on(evt, fn), play(song, from), pause(), resume(), toggle(), stop(),
 *   seek(sec), setVolume(v), getVolume(), isPlaying(), currentSong(),
 *   duration(), position(), bars(n)
 * Eventos: 'tick' {position,duration,playing}, 'play', 'pause', 'ended',
 *          'stop', 'error' {message}  (archivo inexistente -> respaldo)
 */
window.LB = window.LB || {};

LB.audio = (function () {
  'use strict';

  const LOOKAHEAD = 0.6;   // segundos programados por adelantado (sintetizador)
  const TICK_MS = 50;      // refresco del reloj (sintetizador)
  const FILE_TICK_MS = 100; // refresco del reloj (archivo)

  /* ---------------- Estado ---------------- */

  let ctx = null;
  let master = null;
  let analyser = null;
  let noiseBuf = null;
  let mediaConnected = false; // el <audio> nunca se enruta por Web Audio (ver connectMedia)

  let el = null;            // <audio> para archivos reales
  let lastSrc = '';         // último src cargado (evita recargar)
  let pendingSeek = null;   // seek esperando metadatos

  let song = null;          // canción actual
  let mode = null;          // 'file' | 'synth' | null

  // sintetizador
  let steps = [];
  let stepDur = 0.3;
  let displayDur = 0;
  let synthPlaying = false;
  let anchorCtx = 0;
  let anchorPos = 0;
  let pausedPos = 0;
  let nextStep = 0;
  let nextStepTime = 0;
  let timer = null;
  let fileTimer = null;

  let volume = 0.8;

  const listeners = {};

  function on(evt, fn) {
    (listeners[evt] = listeners[evt] || []).push(fn);
  }
  function emit(evt, data) {
    (listeners[evt] || []).forEach(fn => {
      try { fn(data || {}); } catch (e) { /* un oyente roto no rompe el motor */ }
    });
  }

  /* ---------------- Contexto de Web Audio ---------------- */

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = volume;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 8;
      comp.attack.value = 0.003;
      comp.release.value = 0.25;

      analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.82;

      master.connect(comp);
      comp.connect(analyser);
      analyser.connect(ctx.destination);

      const len = Math.floor(ctx.sampleRate * 0.25);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }

  /* ---------------- Elemento <audio> ---------------- */

  function ensureEl() {
    if (el) return el;
    el = new Audio();
    el.preload = 'metadata';
    el.addEventListener('play', () => emit('play', { song: song }));
    el.addEventListener('pause', () => emit('pause', {}));
    el.addEventListener('ended', () => { emit('ended', {}); });
    el.addEventListener('error', onElError);
    // Si se pidió una posición antes de que el archivo pudiera buscarse,
    // se aplica en cuanto el navegador tiene rango disponible.
    const flush = () => {
      if (pendingSeek == null || !el) return;
      const target = pendingSeek;
      pendingSeek = null;
      try { el.currentTime = target; } catch (e) { pendingSeek = target; }
    };
    el.addEventListener('canplay', flush);
    el.addEventListener('seekablechanged', flush);
    return el;
  }

  function connectMedia() {
    // A PROPÓSITO no se enruta el <audio> por la Web Audio API.
    // Con archivos locales (file://) el navegador los trata como
    // cross-origin y SILENCIA el elemento al conectarlo con
    // createMediaElementSource (el gráfico queda "tainted").
    // El elemento se manda directo a los parlantes y el volumen se
    // controla con el.volume. El sintetizador sí pasa por el gráfico
    // (lo necesita para sonar), y el visualizador usa las barras
    // animadas de bars() cuando suena un archivo.
    mediaConnected = false;
    if (el) el.volume = volume;
  }

  function onElError() {
    // El archivo no existe o está corrupto -> continuar con el sintetizador
    if (!song || !song.src) return;
    const fallback = song;
    stopFile();
    song = ensureSynthData(fallback);
    buildSteps(song);
    displayDur = song.duration;
    mode = 'synth';
    anchorPos = 0;
    anchorCtx = ctx ? ctx.currentTime : 0;
    synthPlaying = true;
    startClock();
    emit('play', { song: song });
    emit('tick', { position: 0, duration: displayDur, playing: true });
    emit('error', { message: 'No se pudo cargar el archivo de audio. Se usará el sonido sintetizado.' });
  }

  function seekAfterLoad(t) {
    if (!el) return;
    if (el.readyState >= 1) {
      try { el.currentTime = t; } catch (e) { /* ignora */ }
    } else {
      pendingSeek = t;
      const once = () => {
        if (pendingSeek != null) {
          try { el.currentTime = pendingSeek; } catch (e) { /* ignora */ }
          pendingSeek = null;
        }
        el.removeEventListener('loadedmetadata', once);
      };
      el.addEventListener('loadedmetadata', once);
    }
  }

  function stopFile() {
    if (fileTimer) { clearInterval(fileTimer); fileTimer = null; }
    if (el) {
      try { el.pause(); } catch (e) { /* ignora */ }
    }
  }

  function stopSynth() {
    if (timer) { clearInterval(timer); timer = null; }
    synthPlaying = false;
  }

  /* ---------------- Sintetizador: voces ---------------- */

  function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function tone(time, midi, dur, gainVal, type) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.value = midiToFreq(midi);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(Math.max(gainVal, 0.0002), time + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  function hat(time, gainVal) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainVal, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
    src.connect(hp);
    hp.connect(g);
    g.connect(master);
    src.start(time);
    src.stop(time + 0.09);
  }

  function pad(time, midi, dur) {
    const sc = song && song.scale && song.scale.length ? song.scale : [0, 2, 4, 5, 7];
    tone(time, midi, dur, 0.045, 'sine');
    tone(time, midi + sc[2] + 12, dur, 0.03, 'sine');
    tone(time, midi + sc[4] + 12, dur, 0.022, 'sine');
  }

  /* ---------------- Sintetizador: partitura ---------------- */

  // Patrón por defecto (32 pasos) para canciones añadidas a mano que
  // solo traen "src" y no definen partitura.
  const DEFAULT_PATTERN = '0 2 4 2 5 4 2 - 7 5 4 2 0 - 2 - 0 2 4 3 2 - 0 - 0 2 4 2 5 4 2 -';

  /** Completa con valores por defecto lo que falte para sintetizar. */
  function ensureSynthData(s) {
    if (!s.pattern) s.pattern = DEFAULT_PATTERN;
    if (!s.scale || !s.scale.length) s.scale = [0, 2, 4, 5, 7];
    if (s.root == null) s.root = 60;
    if (!s.bpm) s.bpm = 100;
    return s;
  }

  function buildSteps(s) {
    const sc = s.scale && s.scale.length ? s.scale : [0, 2, 4, 5, 7];
    steps = s.pattern.split(/\s+/).map(tok => {
      if (tok === '-' || tok === '' || tok === undefined) return null;
      const i = parseInt(tok, 10);
      if (isNaN(i)) return null;
      const oct = Math.floor(i / sc.length);
      const deg = ((i % sc.length) + sc.length) % sc.length;
      return { midi: s.root + sc[deg] + 12 * oct };
    });
    stepDur = 30 / s.bpm; // corchea
  }

  function scheduleStep(stepIdx, time) {
    const ev = steps[stepIdx % steps.length];
    const loop = Math.floor(stepIdx / steps.length);

    if (ev && ev.midi != null) {
      const octaveLift = loop % 2 === 1 && stepIdx % 8 === 3 ? 12 : 0;
      tone(time, ev.midi + octaveLift, stepDur * 0.92, 0.16, 'triangle');
      tone(time, ev.midi + 12, stepDur * 0.45, 0.045, 'sine');
    }

    // Bajo
    if (stepIdx % 8 === 0) tone(time, song.root - 24, stepDur * 1.7, 0.24, 'sine');
    if (stepIdx % 8 === 4) {
      const fifth = song.scale && song.scale[4] != null ? song.scale[4] : 7;
      tone(time, song.root - 24 + fifth, stepDur * 1.4, 0.16, 'sine');
    }

    // Hi-hat
    if (stepIdx % 2 === 1) hat(time, 0.05);

    // Pad cada 2 compases
    if (stepIdx % 16 === 0) pad(time, song.root + 12, stepDur * 3.4);
  }

  function schedulerTick() {
    if (!synthPlaying || !ctx) return;
    const now = ctx.currentTime;
    while (nextStepTime < now + LOOKAHEAD) {
      scheduleStep(nextStep, nextStepTime);
      nextStep++;
      nextStepTime += stepDur;
    }
    const pos = position();
    emit('tick', { position: pos, duration: displayDur, playing: true });
    if (pos >= displayDur - 0.05) {
      emit('ended', {});
      hardStopSynth();
    }
  }

  function startClock() {
    if (timer) clearInterval(timer);
    const musicPos = anchorPos % (steps.length * stepDur);
    nextStep = Math.floor(musicPos / stepDur);
    nextStepTime = ctx.currentTime + 0.06 + (nextStep * stepDur - musicPos);
    timer = setInterval(schedulerTick, TICK_MS);
  }

  function hardStopSynth() {
    synthPlaying = false;
    if (timer) { clearInterval(timer); timer = null; }
    pausedPos = 0;
  }

  /* ---------------- API pública ---------------- */

  function clampPos(sec) {
    const max = Math.max(0, duration() - 0.1);
    return Math.max(0, Math.min(sec || 0, max));
  }

  function play(songObj, fromSec) {
    if (!songObj) return;
    const same = song && song.id === songObj.id;
    const start = fromSec != null ? fromSec : (same ? pausedPos : 0);
    song = songObj;

    if (song.src) {
      /* ---- Modo archivo real ---- */
      if (!ensureCtx()) return;
      stopSynth();
      ensureEl();
      connectMedia();
      if (lastSrc !== song.src) {
        el.src = song.src;
        lastSrc = song.src;
      }
      displayDur = song.duration;
      mode = 'file';
      el.volume = volume;

      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => emit('blocked', {})); // avisa: hace falta otro clic
      }
      seekAfterLoad(Math.max(0, start));

      if (fileTimer) clearInterval(fileTimer);
      fileTimer = setInterval(() => {
        emit('tick', { position: position(), duration: duration(), playing: isPlaying() });
      }, FILE_TICK_MS);

      emit('play', { song: song });
      emit('tick', { position: position(), duration: duration(), playing: true });
      return;
    }

    /* ---- Modo sintetizado ---- */
    if (!ensureCtx()) return;
    stopFile();
    ensureSynthData(song);
    buildSteps(song);
    displayDur = song.duration;
    mode = 'synth';
    anchorPos = clampPos(fromSec != null ? fromSec : (same ? pausedPos : 0));
    anchorCtx = ctx.currentTime;
    synthPlaying = true;
    startClock();
    emit('play', { song: song });
    emit('tick', { position: anchorPos, duration: displayDur, playing: true });
  }

  function pause() {
    if (mode === 'file') {
      if (el) el.pause();
      emit('pause', {});
      return;
    }
    if (!synthPlaying) return;
    pausedPos = position();
    synthPlaying = false;
    if (timer) { clearInterval(timer); timer = null; }
    emit('pause', {});
  }

  function resume() {
    if (!song) return;
    if (mode === 'file') {
      ensureEl();
      const p = el.play();
      if (p && typeof p.catch === 'function') p.catch(() => { /* ignora */ });
      emit('play', { song: song });
      return;
    }
    if (synthPlaying) return;
    if (!ensureCtx()) return;
    if (pausedPos >= duration() - 0.1) pausedPos = 0;
    anchorPos = pausedPos;
    anchorCtx = ctx.currentTime;
    synthPlaying = true;
    startClock();
    emit('play', { song: song });
  }

  function toggle() {
    if (!song) return;
    if (mode === 'file') {
      (el && !el.paused) ? pause() : resume();
      return;
    }
    synthPlaying ? pause() : resume();
  }

  function stop() {
    if (mode === 'file') stopFile();
    else stopSynth();
    mode = null;
    song = null;
    pausedPos = 0;
    emit('stop', {});
  }

  function seek(sec) {
    if (!song) return;
    const target = clampPos(sec);
    if (mode === 'file') {
      if (el) {
        // Con archivos remotos (Archive) puede que la posición aún no sea
        // buscable: se acota al rango disponible y, si no se puede aplicar,
        // se guarda para cuando el navegador esté listo.
        let seekTo = target;
        try {
          if (el.seekable && el.seekable.length > 0) {
            const end = el.seekable.end(el.seekable.length - 1);
            if (seekTo > end - 0.2) seekTo = Math.max(0, end - 0.2);
          }
        } catch (e) { /* sigue con el valor pedido */ }
        try {
          el.currentTime = seekTo;
          if (Math.abs(el.currentTime - seekTo) > 1.5) pendingSeek = seekTo;
        } catch (e) {
          pendingSeek = seekTo;
        }
      }
      emit('tick', { position: target, duration: duration(), playing: isPlaying() });
      return;
    }
    if (synthPlaying) {
      anchorPos = target;
      anchorCtx = ctx.currentTime;
      startClock();
    } else {
      pausedPos = target;
    }
    emit('tick', { position: target, duration: duration(), playing: synthPlaying });
  }

  function setVolume(v) {
    volume = Math.max(0, Math.min(1, v));
    if (master) master.gain.value = volume;
    if (el && !mediaConnected) el.volume = volume;
  }

  function getVolume() { return volume; }

  function isPlaying() {
    if (mode === 'file') return !!(el && !el.paused && !el.ended);
    return synthPlaying;
  }

  function currentSong() { return song; }

  function duration() {
    if (mode === 'file' && el && el.duration && isFinite(el.duration)) return el.duration;
    return displayDur;
  }

  function position() {
    if (mode === 'file') return el ? (el.currentTime || 0) : 0;
    if (synthPlaying && ctx) return anchorPos + (ctx.currentTime - anchorCtx);
    return pausedPos;
  }

  /** Barras para el visualizador (0..1). */
  function bars(count) {
    const n = count || 24;
    if (analyser && mode && (mode === 'synth' || mediaConnected)) {
      const data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(data);
      const out = [];
      const usable = Math.floor(data.length * 0.7);
      let sum = 0;
      for (let i = 0; i < n; i++) {
        const idx = Math.floor((i / n) * usable);
        const v = data[idx] / 255;
        sum += v;
        out.push(v);
      }
      if (sum > 0) return out;
    }
    // Sin datos del analizador: barras animadas "de mentira" pero suaves
    const t = Date.now() / 1000;
    const fake = [];
    for (let i = 0; i < n; i++) {
      const base = isPlaying()
        ? 0.35 + 0.35 * Math.abs(Math.sin(t * 2.4 + i * 0.55))
        : 0.05;
      fake.push(base);
    }
    return fake;
  }

  return {
    on, play, pause, resume, toggle, stop, seek,
    setVolume, getVolume, isPlaying, currentSong, duration,
    position, bars
  };
})();