import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

/**
 * Thin wrapper around the Supabase JS v2 client.
 * Uses the new Supabase publishable key when available (frontend-safe).
 * Row Level Security still applies. Never expose secret keys here.
 */
@Injectable({ providedIn: 'root' })
export class SupabaseService {
  readonly client: SupabaseClient;

  constructor() {
    const publicKey = environment.supabasePublishableKey || environment.supabaseAnonKey;
    this.client = createClient(environment.supabaseUrl, publicKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
}
