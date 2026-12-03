export interface VerifiedClerkSession {
  userId: string;
  sessionId: string | null;
  issuer: string;
  expiresAt: number;
}

interface JwkKey extends JsonWebKey {
  kid?: string;
  alg?: string;
  use?: string;
}

const JWKS_CACHE_TTL_MS = 10 * 60 * 1000;
const keyCache = new Map<string, { key: CryptoKey; expiresAt: number }>();
let jwksCache: { url: string; keys: JwkKey[]; expiresAt: number } | null = null;

export function parseClerkInstance(publishableKey?: string) {
  if (!publishableKey) return null;
  const parts = publishableKey.split('_');
  if (parts.length < 3) return null;

  let host: string;
  try {
    host = atob(parts[2]).replace(/[^a-zA-Z0-9.\-]/g, '');
  } catch {
    return null;
  }
  if (!host.includes('.')) return null;

  const rootDomain = host.startsWith('clerk.') ? host.slice(6) : host;
  const issuers = Array.from(
    new Set([
      `https://${host}`,
      `https://${rootDomain}`,
      `https://clerk.${rootDomain}`,
      `https://accounts.${rootDomain}`,
    ]),
  );

  return {
    issuers,
    jwksUrl: `https://${host}/.well-known/jwks.json`,
  };
}

function base64UrlToUint8Array(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeJsonSegment(segment: string): Record<string, unknown> | null {
  try {
    const bytes = base64UrlToUint8Array(segment);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

async function fetchJwks(jwksUrl: string): Promise<JwkKey[] | null> {
  const now = Date.now();
  if (jwksCache && jwksCache.url === jwksUrl && now < jwksCache.expiresAt) {
    return jwksCache.keys;
  }

  try {
    const res = await fetch(jwksUrl, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { keys?: JwkKey[] };
    if (!Array.isArray(data.keys)) return null;
    jwksCache = { url: jwksUrl, keys: data.keys, expiresAt: now + JWKS_CACHE_TTL_MS };
    return data.keys;
  } catch {
    return null;
  }
}

async function getCryptoKey(jwksUrl: string, kid: string): Promise<CryptoKey | null> {
  const now = Date.now();
  const cacheKey = `${jwksUrl}:${kid}`;
  const cached = keyCache.get(cacheKey);
  if (cached && now < cached.expiresAt) return cached.key;

  const keys = await fetchJwks(jwksUrl);
  if (!keys) return null;

  const match = keys.find((k) => k.kid === kid && k.kty === 'RSA');
  if (!match) return null;

  const key = await crypto.subtle.importKey(
    'jwk',
    match,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  keyCache.set(cacheKey, { key, expiresAt: now + 60 * 60 * 1000 });
  return key;
}

export async function verifyClerkJwt(
  token: string,
  publishableKey?: string,
): Promise<VerifiedClerkSession | null> {
  const instance = parseClerkInstance(publishableKey);
  if (!instance) return null;

  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const header = decodeJsonSegment(parts[0]);
  const payload = decodeJsonSegment(parts[1]);
  if (!header || !payload) return null;
  if (header.alg !== 'RS256' || typeof header.kid !== 'string') return null;

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
  if (typeof payload.nbf === 'number' && payload.nbf > nowSec + 30) return null;
  if (typeof payload.iss !== 'string' || !instance.issuers.includes(payload.iss)) return null;
  if (typeof payload.sub !== 'string' || !payload.sub) return null;

  const key = await getCryptoKey(instance.jwksUrl, header.kid);
  if (!key) return null;

  const data = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const signature = base64UrlToUint8Array(parts[2]);
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    signature as unknown as BufferSource,
    data,
  );
  if (!valid) return null;

  return {
    userId: payload.sub,
    sessionId: typeof payload.sid === 'string' ? payload.sid : null,
    issuer: payload.iss,
    expiresAt: payload.exp,
  };
}
