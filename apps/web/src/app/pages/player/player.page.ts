import { AfterViewInit, Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  IonBackButton,
  IonButtons,
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonNote,
  IonRange,
  IonTitle,
  IonToolbar,
  IonThumbnail,
  IonItem,
  IonLabel,
  IonList,
} from '@ionic/angular';
import { Subscription } from 'rxjs';
import { PlayerService, PlayerState } from '../../core/services/player.service';
import { TrackRef } from '../../core/models/track.model';

const PLAYER_ELEMENT_ID = 'youtube-player';

/**
 * Full-screen player page.
 * The official YouTube iframe is rendered visibly with controls (never hidden/audio-only).
 */
@Component({
  selector: 'app-player',
  standalone: true,
  imports: [
    CommonModule,
    IonBackButton,
    IonButtons,
    IonButton,
    IonContent,
    IonHeader,
    IonIcon,
    IonNote,
    IonRange,
    IonTitle,
    IonToolbar,
    IonThumbnail,
    IonItem,
    IonLabel,
    IonList,
  ],
  templateUrl: './player.page.html',
  styleUrls: ['./player.page.scss'],
})
export class PlayerPage implements OnInit, AfterViewInit, OnDestroy {
  state: PlayerState = this.player.snapshot;
  readonly elementId = PLAYER_ELEMENT_ID;
  private sub?: Subscription;
  private mountTimer?: number;

  constructor(
    private readonly player: PlayerService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.sub = this.player.state$.subscribe((s) => {
      const prev = this.state;
      this.state = s;
      // If a track was just loaded while this page is open, ensure the iframe is mounted here.
      if (s.currentTrack && (!prev.currentTrack || prev.currentTrack.videoId !== s.currentTrack.videoId)) {
        this.scheduleMount();
      }
    });
  }

  ngAfterViewInit(): void {
    if (this.state.currentTrack) this.scheduleMount();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    if (this.mountTimer) window.clearTimeout(this.mountTimer);
  }

  private scheduleMount(): void {
    if (this.mountTimer) window.clearTimeout(this.mountTimer);
    this.mountTimer = window.setTimeout(() => {
      void this.player.mount(this.elementId);
    }, 0);
  }

  get track(): TrackRef | null {
    return this.state.currentTrack;
  }

  toggle(): void {
    this.player.togglePlayPause();
  }

  next(): void {
    this.player.next();
  }

  prev(): void {
    this.player.prev();
  }

  onVolume(event: CustomEvent): void {
    this.player.setVolume(Number((event.detail as { value?: number })?.value ?? 0));
  }

  playFromQueue(track: TrackRef, index: number): void {
    this.player.playQueue(this.state.queue, index);
    this.scheduleMount();
  }

  goDiscover(): void {
    void this.router.navigate(['/tabs/discover']);
  }
}
