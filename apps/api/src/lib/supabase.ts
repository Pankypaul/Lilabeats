import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from './env.js';

let _client: SupabaseClient | null = null;

/**
 * Server-side Supabase client using the new secret key
 * (legacy service_role key remains supported as fallback).
 * Used for JWT fallback verification and database operations.
 * Never expose this client or the secret key to browsers.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (_client) return _client;
  const url = env.supabaseUrl();
  const key = env.supabaseSecretKey();
  _client = createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
  return _client;
}
