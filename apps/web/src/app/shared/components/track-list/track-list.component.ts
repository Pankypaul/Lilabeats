import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonButton, IonIcon, IonSpinner } from '@ionic/angular';
import { TrackRef } from '../../../core/models/track.model';

/** Reusable track row list with play / favorite / actions. */
@Component({
  selector: 'app-track-list',
  standalone: true,
  imports: [CommonModule, IonButton, IonIcon, IonSpinner],
  templateUrl: './track-list.component.html',
  styleUrls: ['./track-list.component.scss'],
})
export class TrackListComponent {
  @Input() tracks: TrackRef[] = [];
  @Input() favorites: string[] = [];
  @Input() activeVideoId: string | null = null;
  @Input() isPlaying = false;
  @Input() loading = false;
  @Input() showFavorite = true;
  @Input() showAdd = false;
  @Input() showRemove = false;
  @Input() emptyTitle = 'Sin resultados';
  @Input() emptyText = 'Prueba con otra búsqueda o elige un modo de descubrimiento.';

  @Output() play = new EventEmitter<TrackRef>();
  @Output() favorite = new EventEmitter<TrackRef>();
  @Output() add = new EventEmitter<TrackRef>();
  @Output() remove = new EventEmitter<TrackRef>();

  isFavorite(videoId: string): boolean {
    return this.favorites.includes(videoId);
  }

  isActive(videoId: string): boolean {
    return this.activeVideoId === videoId;
  }

  formatDuration(seconds: number | null | undefined): string {
    if (!seconds || seconds <= 0) return '';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }
}
