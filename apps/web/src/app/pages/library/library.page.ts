import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  IonButtons,
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonIcon,
  IonButton,
  IonNote,
  IonBadge,
} from '@ionic/angular';
import { TrackListComponent } from '../../shared/components/track-list/track-list.component';
import { Favorite, HistoryEntry, Playlist, TrackRef, toTrackRef } from '../../core/models/track.model';
import { LibraryService } from '../../core/services/library.service';
import { PlayerService } from '../../core/services/player.service';

type LibrarySegment = 'favoritos' | 'playlists' | 'historial';

@Component({
  selector: 'app-library',
  standalone: true,
  imports: [
    CommonModule,
    IonButtons,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IonIcon,
    IonButton,
    IonNote,
    IonBadge,
    TrackListComponent,
  ],
  templateUrl: './library.page.html',
  styleUrls: ['./library.page.scss'],
})
export class LibraryPage implements OnInit {
  segment: LibrarySegment = 'favoritos';
  favorites: Favorite[] = [];
  playlists: Playlist[] = [];
  history: HistoryEntry[] = [];
  loading = false;
  error: string | null = null;
  activeVideoId: string | null = null;
  isPlaying = false;

  constructor(
    private readonly library: LibraryService,
    private readonly player: PlayerService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.player.state$.subscribe((s) => {
      this.activeVideoId = s.currentTrack?.videoId ?? null;
      this.isPlaying = s.isPlaying;
    });
    void this.reload();
  }

  async reload(): Promise<void> {
    this.loading = true;
    this.error = null;
    try {
      const [favorites, playlists, history] = await Promise.all([
        this.library.listFavorites(),
        this.library.listPlaylists(),
        this.library.listHistory(),
      ]);
      this.favorites = favorites ?? [];
      this.playlists = playlists ?? [];
      this.history = history ?? [];
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudo cargar tu biblioteca.';
    } finally {
      this.loading = false;
    }
  }

  onSegmentChange(event: CustomEvent): void {
    const value = String((event.detail as { value?: string })?.value ?? 'favoritos');
    this.segment = (['favoritos', 'playlists', 'historial'] as string[]).includes(value)
      ? (value as LibrarySegment)
      : 'favoritos';
  }

  get favoriteTracks(): TrackRef[] {
    return this.favorites.map(toTrackRef);
  }

  get favoriteIds(): string[] {
    return this.favorites.map((f) => f.video_id);
  }

  get historyTracks(): TrackRef[] {
    return this.history.map(toTrackRef);
  }

  playTrack(track: TrackRef): void {
    const list = this.segment === 'historial' ? this.historyTracks : this.favoriteTracks;
    this.player.playTrack(track, list, list.findIndex((t) => t.videoId === track.videoId));
  }

  async removeFavorite(track: TrackRef): Promise<void> {
    try {
      await this.library.removeFavorite(track.videoId);
      this.favorites = this.favorites.filter((f) => f.video_id !== track.videoId);
    } catch (e) {
      console.warn('[Library] remove favorite failed', e);
    }
  }

  async createPlaylist(): Promise<void> {
    const title = window.prompt('Nombre de la nueva playlist');
    if (!title || !title.trim()) return;
    try {
      const created = await this.library.createPlaylist(title.trim(), null);
      this.playlists = [created, ...this.playlists];
      await this.router.navigate(['/playlist', created.id]);
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudo crear la playlist.';
    }
  }

  async deletePlaylist(playlist: Playlist, event: Event): Promise<void> {
    event.stopPropagation();
    const ok = window.confirm(`¿Eliminar la playlist "${playlist.title}"?`);
    if (!ok) return;
    try {
      await this.library.deletePlaylist(playlist.id);
      this.playlists = this.playlists.filter((p) => p.id !== playlist.id);
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudo eliminar la playlist.';
    }
  }

  openPlaylist(playlist: Playlist): void {
    void this.router.navigate(['/playlist', playlist.id]);
  }

  songCount(playlist: Playlist): number {
    return playlist.playlist_songs?.length ?? 0;
  }
}
