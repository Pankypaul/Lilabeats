import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonButton, IonIcon } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { PlayerService } from '../../../core/services/player.service';
import { PlayerState } from '../../../core/services/player.service';

const MINI_PLAYER_ELEMENT_ID = 'youtube-player-mini';

/**
 * Persistent, VISIBLE mini player with the official YouTube IFrame player.
 * It sits above the tab bar. Tapping it opens /player for full-screen controls.
 */
@Component({
  selector: 'app-mini-player',
  standalone: true,
  imports: [CommonModule, IonButton, IonIcon],
  templateUrl: './mini-player.component.html',
  styleUrls: ['./mini-player.component.scss'],
})
export class MiniPlayerComponent implements OnInit, OnDestroy {
  state: PlayerState = this.player.snapshot;
  readonly elementId = MINI_PLAYER_ELEMENT_ID;
  private sub?: Subscription;
  private mountTimer?: number;

  constructor(
    private readonly player: PlayerService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.sub = this.player.state$.subscribe((s) => {
      this.state = s;
      if (s.currentTrack && !this.playerReady()) {
        this.scheduleMount();
      }
    });
    if (this.state.currentTrack) this.scheduleMount();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    if (this.mountTimer) window.clearTimeout(this.mountTimer);
  }

  private playerReady(): boolean {
    return this.state.isReady;
  }

  private scheduleMount(): void {
    if (this.mountTimer) window.clearTimeout(this.mountTimer);
    this.mountTimer = window.setTimeout(() => {
      void this.player.mount(this.elementId);
    }, 0);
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

  openFull(): void {
    void this.router.navigate(['/player']);
  }

  onVolume(event: CustomEvent): void {
    this.player.setVolume(Number((event.detail as { value?: number })?.value ?? 0));
  }

  get volumeValue(): number {
    return this.state.volume;
  }
}
