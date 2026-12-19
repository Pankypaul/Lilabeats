import { Component } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  add,
  addCircleOutline,
  albumsOutline,
  arrowBackOutline,
  basketballOutline,
  bookmarkOutline,
  checkmark,
  closeOutline,
  heart,
  heartOutline,
  homeOutline,
  libraryOutline,
  logOutOutline,
  moonOutline,
  musicalNotesOutline,
  optionsOutline,
  pause,
  personOutline,
  play,
  addOutline,
  searchOutline,
  trashOutline,
  volumeHighOutline,
} from 'ionicons/icons';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: true,
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent {
  constructor() {
    // Register the ionicons used across the app once, globally.
    addIcons({
      add,
      addCircleOutline,
      albumsOutline,
      arrowBackOutline,
      basketballOutline,
      bookmarkOutline,
      checkmark,
      closeOutline,
      heart,
      heartOutline,
      homeOutline,
      libraryOutline,
      logOutOutline,
      moonOutline,
      musicalNotesOutline,
      optionsOutline,
      pause,
      personOutline,
      play,
      addOutline,
      searchOutline,
      trashOutline,
      volumeHighOutline,
    });
  }
}
