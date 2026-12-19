import 'dotenv/config';

function readEnv(name: string): string | undefined {
  const value = process.env[name];
  if (value == null) return undefined;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

export function requireEnv(name: string): string {
  const value = readEnv(name);
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function requireAnyEnv(...names: string[]): string {
  for (const name of names) {
    const value = readEnv(name);
    if (value) return value;
  }
  throw new Error(`Missing required environment variable: ${names.join(' or ')}`);
}

export const env = {
  port: Number(readEnv('PORT') ?? '3001'),
  supabaseUrl: () => requireEnv('SUPABASE_URL'),
  // Prefer the new secret key; keep legacy service_role as a fallback.
  supabaseSecretKey: () => requireAnyEnv('SUPABASE_SECRET_KEY', 'SUPABASE_SERVICE_ROLE_KEY'),
  // Backwards-compatible alias used by older code paths.
  supabaseServiceRoleKey: () => env.supabaseSecretKey(),
  youtubeApiKey: () => requireEnv('YOUTUBE_API_KEY'),
  youtubeApiBaseUrl: () =>
    readEnv('YOUTUBE_API_BASE_URL') ?? 'https://www.googleapis.com/youtube/v3',
};
