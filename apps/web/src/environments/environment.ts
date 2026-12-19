export const environment = {
  production: false,
  /**
   * Base URL for our backend API.
   * The Angular dev server proxies /api -> http://localhost:3001 (see proxy.conf.json).
   * The backend owns the YouTube API key and exposes /api/youtube/* endpoints.
   */
  apiUrl: '/api',
  /**
   * Supabase project settings (frontend-safe anon key only).
   * Replace with your project's values. Never put the service role key here.
   */
  supabaseUrl: 'https://YOUR_PROJECT_ID.supabase.co',
  // New Supabase publishable key (safe for browser, RLS still applies).
  supabasePublishableKey: 'sb_publishable_Ajjxcy9g3VswtHMOnEzEZQ_A7MD9ney',
  // Legacy anon key fallback (optional; publishable key is preferred).
  supabaseAnonKey: '',
};
