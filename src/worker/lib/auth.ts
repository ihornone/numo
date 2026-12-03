import { eq } from 'drizzle-orm';
import type { Context, Next } from 'hono';
import { getCookie } from 'hono/cookie';
import { getDb } from '../db';
import { apiKeys } from '../db/schema';
import { verifyClerkJwt } from './clerk-jwt';
import { sha256Hex } from './crypto';

export type AppEnv = {
  Bindings: Env & {
    CLERK_PUBLISHABLE_KEY?: string;
    VITE_CLERK_PUBLISHABLE_KEY?: string;
    CLERK_SECRET_KEY?: string;
  };
  Variables: {
    userId: string;
  };
};

export const DEV_OWNER_ID = 'dev-owner';

export function getClerkPublishableKey(env: AppEnv['Bindings']): string | undefined {
  return env.CLERK_PUBLISHABLE_KEY || env.VITE_CLERK_PUBLISHABLE_KEY;
}

export async function resolveApiKeyUserId(
  c: Context<AppEnv>,
  rawToken: string,
): Promise<string | null> {
  if (!rawToken.startsWith('numo_')) return null;

  const keyHash = await sha256Hex(rawToken);
  const db = getDb(c.env.DB);
  const found = await db
    .select({ id: apiKeys.id, userId: apiKeys.userId })
    .from(apiKeys)
    .where(eq(apiKeys.keyHash, keyHash))
    .get();

  if (!found) return null;

  await db
    .update(apiKeys)
    .set({ lastUsedAt: Date.now() })
    .where(eq(apiKeys.id, found.id));

  return found.userId;
}

export async function resolveAuthUserId(c: Context<AppEnv>): Promise<string | null> {
  const auth = c.req.header('Authorization');
  const bearer = auth?.startsWith('Bearer ') ? auth.slice(7).trim() : null;

  // 1. Check Personal Access Token (numo_...)
  if (bearer?.startsWith('numo_')) {
    return resolveApiKeyUserId(c, bearer);
  }

  const pubKey = getClerkPublishableKey(c.env);

  // 2. If Clerk is not configured, allow local dev-owner mode
  if (!pubKey) {
    return DEV_OWNER_ID;
  }

  // 3. Verify Clerk JWT from Bearer header or __session cookie
  const jwt = bearer || getCookie(c, '__session');
  if (!jwt) return null;

  const session = await verifyClerkJwt(jwt, pubKey);
  return session?.userId ?? null;
}

export async function requireAuth(c: Context<AppEnv>, next: Next) {
  const userId = await resolveAuthUserId(c);
  if (!userId) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
  c.set('userId', userId);
  await next();
}
