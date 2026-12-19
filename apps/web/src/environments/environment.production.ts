export const environment = {
  production: true,
  // In production, point this to your deployed API origin (or keep /api behind the same reverse proxy).
  apiUrl: '/api',
  // New Supabase publishable key (safe for browser, RLS still applies).
  supabaseUrl: 'https://uglbiwygjhojyebwacot.supabase.co',
  supabasePublishableKey: 'sb_publishable_Ajjxcy9g3VswtHMOnEzEZQ_A7MD9ney',
  // Legacy anon key fallback (optional; publishable key is preferred).
  supabaseAnonKey: '',
};