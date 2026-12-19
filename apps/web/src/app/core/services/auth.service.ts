import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import { SupabaseService } from './supabase.service';

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface SignUpPayload extends AuthCredentials {
  name: string;
}

/**
 * Authentication service backed by Supabase Auth.
 * Exposes the current user as an observable and convenience helpers.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  /** Current Supabase user (null when signed out). */
  readonly user$ = new BehaviorSubject<User | null>(null);
  /** Current session (null when signed out). */
  readonly session$ = new BehaviorSubject<Session | null>(null);
  /** True once the initial session has been resolved. */
  readonly ready$ = new BehaviorSubject<boolean>(false);

  constructor(private readonly supabase: SupabaseService) {
    void this.loadUser();

    this.supabase.client.auth.onAuthStateChange(
      (_event: AuthChangeEvent, session: Session | null) => {
        this.session$.next(session);
        this.user$.next(session?.user ?? null);
        this.ready$.next(true);
      },
    );
  }

  /** Load the current session/user from persisted storage. */
  async loadUser(): Promise<User | null> {
    const { data, error } = await this.supabase.client.auth.getSession();
    if (error) {
      console.warn('[AuthService] getSession error:', error.message);
      this.user$.next(null);
      this.session$.next(null);
      this.ready$.next(true);
      return null;
    }
    this.session$.next(data.session ?? null);
    this.user$.next(data.session?.user ?? null);
    this.ready$.next(true);
    return data.session?.user ?? null;
  }

  get user(): User | null {
    return this.user$.value;
  }

  getUserId(): string | null {
    return this.user$.value?.id ?? null;
  }

  /** Sign up with email/password and store the display name in user metadata. */
  async signUp(name: string, email: string, password: string): Promise<User | null> {
    const { data, error } = await this.supabase.client.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: name, name },
      },
    });
    if (error) throw error;
    this.session$.next(data.session ?? null);
    this.user$.next(data.user ?? null);
    return data.user ?? null;
  }

  /** Sign in with email/password. */
  async signIn(email: string, password: string): Promise<User | null> {
    const { data, error } = await this.supabase.client.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    this.session$.next(data.session ?? null);
    this.user$.next(data.user ?? null);
    return data.user ?? null;
  }

  /** Sign out the current user. */
  async signOut(): Promise<void> {
    const { error } = await this.supabase.client.auth.signOut();
    if (error) throw error;
    this.session$.next(null);
    this.user$.next(null);
  }

  /** Convenience: current access token for backend API calls. */
  async getAccessToken(): Promise<string | null> {
    const { data } = await this.supabase.client.auth.getSession();
    return data.session?.access_token ?? null;
  }
}
