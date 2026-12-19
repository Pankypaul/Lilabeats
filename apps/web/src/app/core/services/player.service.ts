import { Injectable, NgZone } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { TrackRef } from '../models/track.model';
import { LibraryService } from './library.service';

export interface PlayerState {
  queue: TrackRef[];
  currentIndex: number;
  currentTrack: TrackRef | null;
  isPlaying: boolean;
  isReady: boolean;
  volume: number; // 0-100
  error: string | null;
}

const INITIAL_STATE: PlayerState = {
  queue: [],
  currentIndex: -1,
  currentTrack: null,
  isPlaying: false,
  isReady: false,
  volume: 80,
  error: null,
};

/**
 * Global player state + YouTube IFrame API integration.
 *
 * IMPORTANT: The YouTube iframe must remain VISIBLE while playing (no audio-only mode).
 * The UI renders the iframe in a persistent container (mini-player / player page).
 */
@Injectable({ providedIn: 'root' })
export class PlayerService {
  private player: YT.Player | null = null;
  private apiReady = false;
  private apiLoading = false;
  private pendingVideoId: string | null = null;
  private lastHistoryVideoId: string | null = null;
  private mountedElementId: string | null = null;
  private mountRetryTimer?: number;
  private mountRetryCount = 0;

  readonly state$ = new BehaviorSubject<PlayerState>({ ...INITIAL_STATE });

  constructor(
    private readonly zone: NgZone,
    private readonly library: LibraryService,
  ) {}

  get snapshot(): PlayerState {
    return this.state$.value;
  }

  get currentTrack(): TrackRef | null {
    return this.snapshot.currentTrack;
  }

  /** Load the YT IFrame API script once. */
  loadApi(): Promise<void> {
    if (this.apiReady && window.YT?.Player) return Promise.resolve();
    if (this.apiLoading) {
      return new Promise((resolve) => {
        const prev = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
          if (prev) prev();
          resolve();
        };
      });
    }

    this.apiLoading = true;
    return new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (prev) prev();
        this.zone.run(() => {
          this.apiReady = true;
          this.apiLoading = false;
          resolve();
        });
      };

      // Avoid injecting the script twice.
      const existing = document.querySelector('script[data-yt-iframe-api="true"]');
      if (!existing) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        tag.async = true;
        tag.defer = true;
        tag.dataset['ytIframeApi'] = 'true';
        tag.onerror = () => {
          this.zone.run(() => {
            this.apiLoading = false;
            this.patch({ error: 'No se pudo cargar la YouTube IFrame API.' });
          });
        };
        document.head.appendChild(tag);
      }
    });
  }

  /**
   * Mount/create the YT.Player on the given element id.
   * Safe to call multiple times; recreates only when needed.
   */
  async mount(elementId: string): Promise<void> {
    await this.loadApi();
    if (!window.YT?.Player) return;

    const el = document.getElementById(elementId);
    if (!el) {
      // Element not in DOM yet (e.g. *ngIf just became true). Retry briefly.
      if (this.mountRetryCount >= 20) return; // avoid endless retries if host never renders
      this.mountRetryCount += 1;
      if (this.mountRetryTimer) window.clearTimeout(this.mountRetryTimer);
      this.mountRetryTimer = window.setTimeout(() => {
        this.mountRetryTimer = undefined;
        void this.mount(elementId);
      }, 60);
      return;
    }
    this.mountRetryCount = 0;

    // If already mounted on the same element and player exists, nothing to do.
    if (this.player && this.mountedElementId === elementId) {
      return;
    }

    // Move the existing YouTube iframe to the new visible container instead of
    // destroying/recreating it. This preserves playback and keeps the iframe visible.
    if (this.player) {
      try {
        const iframe = this.player.getIframe?.();
        if (iframe && el) {
          iframe.style.width = '100%';
          iframe.style.height = '100%';
          el.innerHTML = '';
          el.appendChild(iframe);
          this.mountedElementId = elementId;
          return;
        }
      } catch {
        // fall through: recreate if moving the iframe failed
      }

      try {
        this.player.destroy();
      } catch {
        // ignore
      }
      this.player = null;
      this.patch({ isReady: false });
    }

    this.mountedElementId = elementId;
    const initialVideoId = this.snapshot.currentTrack?.videoId || this.pendingVideoId || undefined;

    this.player = new window.YT.Player(elementId, {
      width: '100%',
      height: '100%',
      videoId: initialVideoId,
      playerVars: {
        autoplay: 0,
        controls: 1, // official YouTube controls must remain visible/usable
        rel: 0,
        modestbranding: 1,
        playsinline: 1,
        origin: window.location.origin,
      },
      events: {
        onReady: () => {
          this.zone.run(() => {
            this.patch({ isReady: true, error: null });
            this.player?.setVolume(this.snapshot.volume);
            if (this.pendingVideoId) {
              const toPlay = this.pendingVideoId;
              this.pendingVideoId = null;
              this.player?.loadVideoById(toPlay);
            }
          });
        },
        onStateChange: (event) => {
          this.zone.run(() => this.handleStateChange(event.data));
        },
        onError: (event) => {
          this.zone.run(() => {
            const msg = this.mapError(event.data);
            this.patch({ error: msg, isPlaying: false });
          });
        },
      },
    });
  }

  /** Play a single track (replaces queue with just it). */
  playTrack(track: TrackRef, queue?: TrackRef[], index?: number): void {
    const nextQueue = queue && queue.length > 0 ? [...queue] : [track];
    const nextIndex = typeof index === 'number' && index >= 0 ? index : nextQueue.findIndex((t) => t.videoId === track.videoId);
    const resolvedIndex = nextIndex >= 0 ? nextIndex : 0;

    this.patch({
      queue: nextQueue,
      currentIndex: resolvedIndex,
      currentTrack: nextQueue[resolvedIndex] ?? track,
      error: null,
    });
    this.loadVideo((nextQueue[resolvedIndex] ?? track).videoId, true);
  }

  /** Play a list starting at index. */
  playQueue(queue: TrackRef[], startIndex = 0): void {
    if (!queue.length) return;
    const idx = Math.max(0, Math.min(startIndex, queue.length - 1));
    this.playTrack(queue[idx], queue, idx);
  }

  togglePlayPause(): void {
    if (!this.player) return;
    if (this.snapshot.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  play(): void {
    if (!this.player) {
      // If player not mounted yet but we have a track, mark pending.
      if (this.snapshot.currentTrack) this.pendingVideoId = this.snapshot.currentTrack.videoId;
      return;
    }
    this.player.playVideo();
  }

  pause(): void {
    this.player?.pauseVideo();
  }

  next(): void {
    const { queue, currentIndex } = this.snapshot;
    if (!queue.length) return;
    const nextIndex = currentIndex + 1;
    if (nextIndex < queue.length) {
      const track = queue[nextIndex];
      this.patch({ currentIndex: nextIndex, currentTrack: track, error: null });
      this.loadVideo(track.videoId, true);
    } else {
      // End of queue: stop/pause.
      this.pause();
    }
  }

  prev(): void {
    const { queue, currentIndex } = this.snapshot;
    if (!queue.length) return;

    // If we're a few seconds in, restart current track; otherwise go previous.
    try {
      const t = this.player?.getCurrentTime?.() ?? 0;
      if (t > 3) {
        this.seekTo(0);
        return;
      }
    } catch {
      // ignore
    }

    const prevIndex = currentIndex - 1;
    if (prevIndex >= 0) {
      const track = queue[prevIndex];
      this.patch({ currentIndex: prevIndex, currentTrack: track, error: null });
      this.loadVideo(track.videoId, true);
    } else {
      this.seekTo(0);
    }
  }

  seekTo(seconds: number): void {
    try {
      (this.player as unknown as { seekTo?: (s: number, a: boolean) => void })?.seekTo?.(seconds, true);
    } catch {
      // ignore
    }
  }

  setVolume(volume: number): void {
    const v = Math.max(0, Math.min(100, Math.round(volume)));
    this.patch({ volume: v });
    try {
      this.player?.setVolume(v);
    } catch {
      // ignore
    }
  }

  /** Enqueue a track at the end (dedupe by videoId). */
  enqueue(track: TrackRef): void {
    const queue = [...this.snapshot.queue];
    if (!queue.some((t) => t.videoId === track.videoId)) {
      queue.push(track);
      this.patch({ queue });
    }
  }

  clearQueue(): void {
    this.patch({ queue: [], currentIndex: -1, currentTrack: null, isPlaying: false });
    try {
      this.player?.stopVideo?.();
    } catch {
      // ignore
    }
  }

  private loadVideo(videoId: string, autoplay: boolean): void {
    this.pendingVideoId = videoId;
    if (!this.player) {
      // Player will pick up pendingVideoId on ready/mount.
      return;
    }
    try {
      if (autoplay) {
        this.player.loadVideoById(videoId);
      } else {
        this.player.cueVideoById(videoId);
      }
      this.pendingVideoId = null;
    } catch (e) {
      console.warn('[PlayerService] loadVideo failed', e);
      this.patch({ error: 'No se pudo cargar el video.' });
    }
  }

  private handleStateChange(state: YT.PlayerState): void {
    // YT.PlayerState: ENDED=0 PLAYING=1 PAUSED=2 BUFFERING=3 CUED=5
    switch (state) {
      case window.YT?.PlayerState.PLAYING:
        this.patch({ isPlaying: true, error: null });
        this.recordHistoryOnce();
        break;
      case window.YT?.PlayerState.PAUSED:
        this.patch({ isPlaying: false });
        break;
      case window.YT?.PlayerState.ENDED:
        this.patch({ isPlaying: false });
        this.next();
        break;
      case window.YT?.PlayerState.BUFFERING:
        // keep current isPlaying flag; YouTube may buffer during play
        break;
      default:
        break;
    }
  }

  private recordHistoryOnce(): void {
    const track = this.snapshot.currentTrack;
    if (!track) return;
    if (this.lastHistoryVideoId === track.videoId) return;
    this.lastHistoryVideoId = track.videoId;

    // Fire-and-forget: history recording should not block playback.
    void this.library.addHistory(track).catch((err) => {
      console.warn('[PlayerService] Failed to record history', err);
      // Allow retry on next play if it failed? keep as recorded to avoid spamming.
    });
  }

  private mapError(code: number): string {
    // https://developers.google.com/youtube/iframe_api_reference#onError
    switch (code) {
      case 2:
        return 'La solicitud del reproductor es inválida.';
      case 5:
        return 'Error de reproducción en el reproductor de YouTube.';
      case 100:
        return 'El video no fue encontrado o fue eliminado.';
      case 101:
      case 150:
        return 'El propietario del video no permite reproducirlo embebido.';
      default:
        return 'Ocurrió un error al reproducir el video.';
    }
  }

  private patch(partial: Partial<PlayerState>): void {
    this.state$.next({ ...this.state$.value, ...partial });
  }
}
