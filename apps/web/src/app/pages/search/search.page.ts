import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged, filter } from 'rxjs/operators';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonSearchbar,
  IonNote,
} from '@ionic/angular';
import { TrackListComponent } from '../../shared/components/track-list/track-list.component';
import { TrackRef } from '../../core/models/track.model';
import { YoutubeService } from '../../core/services/youtube.service';
import { LibraryService } from '../../core/services/library.service';
import { PlayerService } from '../../core/services/player.service';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonSearchbar,
    IonNote,
    TrackListComponent,
  ],
  templateUrl: './search.page.html',
  styleUrls: ['./search.page.scss'],
})
export class SearchPage implements OnInit, OnDestroy {
  query = '';
  tracks: TrackRef[] = [];
  favorites: string[] = [];
  loading = false;
  searched = false;
  error: string | null = null;
  activeVideoId: string | null = null;
  isPlaying = false;

  private readonly query$ = new Subject<string>();
  private subs: Subscription[] = [];

  constructor(
    private readonly youtube: YoutubeService,
    private readonly library: LibraryService,
    private readonly player: PlayerService,
  ) {}

  ngOnInit(): void {
    this.subs.push(
      this.query$
        .pipe(
          debounceTime(450),
          distinctUntilChanged(),
          filter((q) => q.trim().length > 1),
        )
        .subscribe((q) => void this.runSearch(q)),
    );

    this.subs.push(
      this.player.state$.subscribe((s) => {
        this.activeVideoId = s.currentTrack?.videoId ?? null;
        this.isPlaying = s.isPlaying;
      }),
    );

    void this.refreshFavorites();
  }

  ngOnDestroy(): void {
    this.subs.forEach((s) => s.unsubscribe());
  }

  onSearchInput(event: CustomEvent): void {
    const value = String((event.detail as { value?: string })?.value ?? '');
    this.query = value;
    if (value.trim().length <= 1) {
      this.tracks = [];
      this.searched = false;
      this.error = null;
    } else {
      this.query$.next(value);
    }
  }

  async runSearch(term = this.query): Promise<void> {
    const q = term.trim();
    if (q.length <= 1) return;
    this.loading = true;
    this.searched = true;
    this.error = null;
    try {
      this.tracks = await this.youtube.search(q, 20);
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudo buscar en YouTube.';
      this.tracks = [];
    } finally {
      this.loading = false;
    }
  }

  clearSearch(): void {
    this.query = '';
    this.tracks = [];
    this.searched = false;
    this.error = null;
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
      console.warn('[Search] favorite toggle failed', e);
    }
  }
}
