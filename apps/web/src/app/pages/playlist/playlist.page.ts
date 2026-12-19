import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonBackButton,
  IonButtons,
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonNote,
  IonTitle,
  IonToolbar,
  IonBadge,
} from '@ionic/angular';
import { TrackListComponent } from '../../shared/components/track-list/track-list.component';
import { Playlist, TrackRef, toTrackRef } from '../../core/models/track.model';
import { LibraryService } from '../../core/services/library.service';
import { PlayerService } from '../../core/services/player.service';

@Component({
  selector: 'app-playlist',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonBackButton,
    IonButtons,
    IonButton,
    IonContent,
    IonHeader,
    IonIcon,
    IonInput,
    IonItem,
    IonLabel,
    IonNote,
    IonTitle,
    IonToolbar,
    IonBadge,
    TrackListComponent,
  ],
  templateUrl: './playlist.page.html',
  styleUrls: ['./playlist.page.scss'],
})
export class PlaylistPage implements OnInit {
  id = '';
  playlist: Playlist | null = null;
  loading = true;
  error: string | null = null;
  newTitle = '';
  activeVideoId: string | null = null;
  isPlaying = false;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly library: LibraryService,
    private readonly player: PlayerService,
  ) {}

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') ?? '';
    this.player.state$.subscribe((s) => {
      this.activeVideoId = s.currentTrack?.videoId ?? null;
      this.isPlaying = s.isPlaying;
    });
    void this.load();
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = null;
    try {
      const all = await this.library.listPlaylists();
      this.playlist = all.find((p) => p.id === this.id) ?? null;
      if (this.playlist) this.newTitle = this.playlist.title;
      if (!this.playlist) this.error = 'No se encontró la playlist.';
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudo cargar la playlist.';
    } finally {
      this.loading = false;
    }
  }

  get tracks(): TrackRef[] {
    return (this.playlist?.playlist_songs ?? []).map(toTrackRef);
  }

  playTrack(track: TrackRef): void {
    const list = this.tracks;
    this.player.playTrack(track, list, list.findIndex((t) => t.videoId === track.videoId));
  }

  async removeSong(track: TrackRef): Promise<void> {
    if (!this.playlist) return;
    try {
      await this.library.removeSongFromPlaylist(this.playlist.id, track.videoId);
      this.playlist.playlist_songs = (this.playlist.playlist_songs ?? []).filter(
        (s) => s.video_id !== track.videoId,
      );
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudo quitar la canción.';
    }
  }

  async addCurrentTrack(): Promise<void> {
    const current = this.player.currentTrack;
    if (!this.playlist || !current) {
      this.error = 'Reproduce una canción primero para poder añadirla.';
      return;
    }
    try {
      await this.library.addSongToPlaylist(this.playlist.id, current);
      await this.load();
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudo añadir la canción.';
    }
  }

  async rename(): Promise<void> {
    if (!this.playlist || !this.newTitle.trim()) return;
    try {
      const updated = await this.library.updatePlaylist(this.playlist.id, { title: this.newTitle.trim() });
      this.playlist = { ...this.playlist, ...updated };
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudo renombrar la playlist.';
    }
  }

  async deletePlaylist(): Promise<void> {
    if (!this.playlist) return;
    const ok = window.confirm(`¿Eliminar la playlist "${this.playlist.title}"?`);
    if (!ok) return;
    try {
      await this.library.deletePlaylist(this.playlist.id);
      await this.router.navigate(['/tabs/library']);
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudo eliminar la playlist.';
    }
  }
}
