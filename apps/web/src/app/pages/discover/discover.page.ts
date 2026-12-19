import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonButton, IonIcon, IonNote } from '@ionic/angular';
import { TrackListComponent } from '../../shared/components/track-list/track-list.component';
import { TrackRef } from '../../core/models/track.model';
import { YoutubeService } from '../../core/services/youtube.service';
import { LibraryService } from '../../core/services/library.service';
import { PlayerService } from '../../core/services/player.service';

interface Mood {
  key: string;
  label: string;
  icon: string;
  query: string;
}

@Component({
  selector: 'app-discover',
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButtons,
    IonButton,
    IonIcon,
    IonNote,
    TrackListComponent,
  ],
  templateUrl: './discover.page.html',
  styleUrls: ['./discover.page.scss'],
})
export class DiscoverPage implements OnInit {
  readonly moods: Mood[] = [
    { key: 'foco', label: 'Foco', icon: 'options-outline', query: 'focus instrumental study music' },
    { key: 'dormir', label: 'Dormir', icon: 'moon-outline', query: 'sleep relaxing ambient music' },
    { key: 'viaje', label: 'Viaje', icon: 'basketball-outline', query: 'road trip indie music playlist' },
    { key: 'fiesta', label: 'Fiesta', icon: 'musical-notes-outline', query: 'party dance hits music mix' },
    { key: 'jazz', label: 'Jazz', icon: 'albums-outline', query: 'jazz instrumental session' },
    { key: 'classical', label: 'Classical', icon: 'library-outline', query: 'classical piano music' },
    { key: 'lofi', label: 'Lo-fi', icon: 'home-outline', query: 'lofi hip hop chill beats' },
  ];

  activeMood = this.moods[0].key;
  tracks: TrackRef[] = [];
  favorites: string[] = [];
  loading = false;
  error: string | null = null;
  activeVideoId: string | null = null;
  isPlaying = false;

  constructor(
    private readonly youtube: YoutubeService,
    private readonly library: LibraryService,
    private readonly player: PlayerService,
  ) {}

  ngOnInit(): void {
    this.player.state$.subscribe((s) => {
      this.activeVideoId = s.currentTrack?.videoId ?? null;
      this.isPlaying = s.isPlaying;
    });
    void this.refreshFavorites();
    void this.loadMood(this.activeMood);
  }

  selectMood(key: string): void {
    if (this.activeMood === key && this.tracks.length) return;
    this.activeMood = key;
    void this.loadMood(key);
  }

  async loadMood(key: string): Promise<void> {
    const mood = this.moods.find((m) => m.key === key) ?? this.moods[0];
    this.loading = true;
    this.error = null;
    this.tracks = [];
    try {
      this.tracks = await this.youtube.search(mood.query, 15);
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudo cargar la búsqueda.';
    } finally {
      this.loading = false;
    }
  }

  async refreshFavorites(): Promise<void> {
    try {
      const favs = await this.library.listFavorites();
      this.favorites = favs.map((f) => f.video_id);
    } catch {
      this.favorites = [];
    }
  }

  playTrack(track: TrackRef): void {
    this.player.playTrack(track, this.tracks, this.tracks.findIndex((t) => t.videoId === track.videoId));
  }

  async toggleFavorite(track: TrackRef): Promise<void> {
    const isFav = this.favorites.includes(track.videoId);
    try {
      if (isFav) {
        await this.library.removeFavorite(track.videoId);
        this.favorites = this.favorites.filter((id) => id !== track.videoId);
      } else {
        await this.library.addFavorite(track);
        this.favorites = [...this.favorites, track.videoId];
      }
    } catch (e) {
      console.warn('[Discover] favorite toggle failed', e);
    }
  }
}
