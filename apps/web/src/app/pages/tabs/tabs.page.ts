import { Component, OnDestroy, OnInit } from '@angular/core';
import { IonRouterOutlet, IonTabBar, IonTabButton, IonTabs, IonIcon, IonLabel } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { MiniPlayerComponent } from '../../shared/components/mini-player/mini-player.component';
import { PlayerService } from '../../core/services/player.service';

@Component({
  selector: 'app-tabs',
  standalone: true,
  imports: [IonTabs, IonRouterOutlet, IonTabBar, IonTabButton, IonIcon, IonLabel, MiniPlayerComponent],
  templateUrl: './tabs.page.html',
  styleUrls: ['./tabs.page.scss'],
})
export class TabsPage implements OnInit, OnDestroy {
  private sub?: Subscription;

  constructor(private readonly player: PlayerService) {}

  ngOnInit(): void {
    this.sub = this.player.state$.subscribe((state) => {
      const height = state.currentTrack ? '72px' : '0px';
      document.documentElement.style.setProperty('--player-height', height);
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    document.documentElement.style.setProperty('--player-height', '0px');
  }
}
