import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonNote,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
} from '@ionic/angular';
import { AuthService } from '../../core/services/auth.service';

type AuthMode = 'login' | 'registro';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonButton,
    IonContent,
    IonIcon,
    IonInput,
    IonItem,
    IonLabel,
    IonNote,
    IonSegment,
    IonSegmentButton,
    IonSpinner,
  ],
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
})
export class LoginPage implements OnInit {
  mode: AuthMode = 'login';
  name = '';
  email = '';
  password = '';
  emailTouched = false;
  loading = false;
  error: string | null = null;
  notice: string | null = null;

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    // Already signed in? Go straight to the app.
    if (this.auth.user) {
      void this.router.navigate(['/tabs/discover'], { replaceUrl: true });
      return;
    }
    this.auth.user$.subscribe((user) => {
      if (user && !this.loading) {
        void this.router.navigate(['/tabs/discover'], { replaceUrl: true });
      }
    });
  }

  setMode(event: CustomEvent): void {
    const value = String((event.detail as { value?: string })?.value ?? 'login');
    this.mode = value === 'registro' ? 'registro' : 'login';
    this.error = null;
    this.notice = null;
  }

  async submit(): Promise<void> {
    this.error = null;
    this.notice = null;
    this.emailTouched = true;

    if (!this.email.trim() || !this.password) {
      this.error = 'Introduce tu correo y contraseña.';
      return;
    }
    if (this.mode === 'registro' && !this.name.trim()) {
      this.error = 'Introduce tu nombre.';
      return;
    }
    if (this.password.length < 6) {
      this.error = 'La contraseña debe tener al menos 6 caracteres.';
      return;
    }

    this.loading = true;
    try {
      if (this.mode === 'registro') {
        await this.auth.signUp(this.name.trim(), this.email.trim(), this.password);
        this.notice = 'Cuenta creada. Revisa tu correo si la confirmación está activada.';
      } else {
        await this.auth.signIn(this.email.trim(), this.password);
      }
      await this.router.navigate(['/tabs/discover'], { replaceUrl: true });
    } catch (e) {
      this.error = this.humanizeError(e);
    } finally {
      this.loading = false;
    }
  }

  private humanizeError(e: unknown): string {
    const msg = e instanceof Error ? e.message : String(e);
    if (/invalid login credentials/i.test(msg)) return 'Correo o contraseña incorrectos.';
    if (/email not confirmed/i.test(msg)) return 'Debes confirmar tu correo antes de entrar.';
    if (/user already registered/i.test(msg)) return 'Ya existe una cuenta con este correo. Inicia sesión.';
    if (/password/i.test(msg) && /short|weak/i.test(msg)) return 'La contraseña es demasiado débil.';
    return msg || 'No se pudo completar la acción. Inténtalo de nuevo.';
  }
}
