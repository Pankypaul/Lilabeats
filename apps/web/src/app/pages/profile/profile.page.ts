import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import type { User } from '@supabase/supabase-js';
import {
  IonAvatar,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonNote,
  IonSpinner,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { AuthService } from '../../core/services/auth.service';
import { LibraryService } from '../../core/services/library.service';
import { Profile } from '../../core/models/track.model';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonAvatar,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonInput,
    IonItem,
    IonLabel,
    IonNote,
    IonSpinner,
    IonTextarea,
    IonTitle,
    IonToolbar,
  ],
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
})
export class ProfilePage implements OnInit {
  user: User | null = null;
  profile: Profile | null = null;
  displayName = '';
  bio = '';
  favoriteGenres = '';
  loading = true;
  saving = false;
  error: string | null = null;
  notice: string | null = null;
  favoritesCount = 0;
  historyCount = 0;

  constructor(
    private readonly auth: AuthService,
    private readonly library: LibraryService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.user = this.auth.user;
    void this.load();
  }

  get email(): string {
    return this.user?.email ?? this.profile?.email ?? 'Sin correo';
  }

  get genresCount(): number {
    return this.favoriteGenres
      .split(',')
      .map((g) => g.trim())
      .filter((g) => g.length > 0).length;
  }

  get initials(): string {
    const source = this.displayName || this.email || '?';
    return source
      .split(/[\s@._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? '')
      .join('');
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = null;
    const userId = this.auth.getUserId();
    if (!userId) {
      this.loading = false;
      await this.router.navigate(['/login'], { replaceUrl: true });
      return;
    }

    try {
      const [me, favorites, history] = await Promise.all([
        this.library.getProfile(),
        this.library.listFavorites(),
        this.library.listHistory(),
      ]);
      this.profile = me.profile;
      this.favoritesCount = favorites.length;
      this.historyCount = history.length;

      const genres = this.profile?.favorite_genres;
      this.displayName =
        this.profile?.display_name ?? (this.user?.user_metadata?.['name'] as string | undefined) ?? '';
      this.bio = this.profile?.bio ?? '';
      this.favoriteGenres = Array.isArray(genres)
        ? genres.join(', ')
        : typeof genres === 'string'
          ? genres
          : '';
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudo cargar el perfil.';
    } finally {
      this.loading = false;
    }
  }

  async save(): Promise<void> {
    const userId = this.auth.getUserId();
    if (!userId) return;
    this.saving = true;
    this.error = null;
    this.notice = null;
    try {
      const updated = await this.library.updateProfile(userId, {
        display_name: this.displayName.trim() || null,
        bio: this.bio.trim() || null,
        favorite_genres: this.favoriteGenres
          .split(',')
          .map((g) => g.trim())
          .filter(Boolean),
        email: this.email,
      });
      if (updated) this.profile = updated;
      this.notice = 'Perfil guardado.';
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudo guardar el perfil.';
    } finally {
      this.saving = false;
    }
  }

  async logout(): Promise<void> {
    try {
      await this.auth.signOut();
      await this.router.navigate(['/login'], { replaceUrl: true });
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudo cerrar sesión.';
    }
  }
}
