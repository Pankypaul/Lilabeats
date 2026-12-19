import type { NextFunction, Request, Response } from 'express';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { env } from '../lib/env.js';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { HttpError } from './error.js';

type JWKS = ReturnType<typeof createRemoteJWKSet>;
let cachedJwks: { url: string; jwks: JWKS } | null = null;

function getJwks(): JWKS {
  const supabaseUrl = env.supabaseUrl().replace(/\/$/, '');
  const jwksUrl = `${supabaseUrl}/auth/v1/.well-known/jwks.json`;
  if (cachedJwks && cachedJwks.url === jwksUrl) return cachedJwks.jwks;
  const jwks = createRemoteJWKSet(new URL(jwksUrl));
  cachedJwks = { url: jwksUrl, jwks };
  return jwks;
}

function getBearerToken(req: Request): string | null {
  const header = req.header('authorization') || req.header('Authorization');
  if (!header) return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  return token || null;
}

async function verifyWithJwks(token: string): Promise<string> {
  const supabaseUrl = env.supabaseUrl().replace(/\/$/, '');
  const issuer = `${supabaseUrl}/auth/v1`;
  const jwks = getJwks();
  const { payload } = await jwtVerify(token, jwks, { issuer });
  const sub = payload.sub;
  if (!sub || typeof sub !== 'string') {
    throw new Error('JWT missing subject');
  }
  return sub;
}

async function verifyWithSupabaseAuth(token: string): Promise<string> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user?.id) {
    throw new Error('Supabase auth fallback rejected token');
  }
  return data.user.id;
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const token = getBearerToken(req);
  if (!token) {
    next(new HttpError(401, 'Missing Bearer token'));
    return;
  }

  try {
    // Primary path: verify JWT locally via Supabase JWKS (no network call to Auth on every request after JWKS cache).
    const userId = await verifyWithJwks(token);
    req.userId = userId;
    req.authToken = token;
    next();
    return;
  } catch {
    // Graceful fallback for deployments/projects where JWKS verification is not compatible (e.g. legacy JWT setups).
    try {
      const userId = await verifyWithSupabaseAuth(token);
      req.userId = userId;
      req.authToken = token;
      next();
      return;
    } catch {
      next(new HttpError(401, 'Invalid or expired token'));
      return;
    }
  }
}
