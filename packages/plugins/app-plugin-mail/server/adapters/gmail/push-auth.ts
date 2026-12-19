import {
  createPublicKey,
  createVerify,
  type JsonWebKey,
  type KeyObject,
} from 'node:crypto';

/** Where Google publishes the keys that sign the OIDC tokens of Pub/Sub push requests. */
export const GOOGLE_OIDC_JWKS_URL =
  'https://www.googleapis.com/oauth2/v3/certs';

const GOOGLE_OIDC_ISSUERS = new Set([
  'accounts.google.com',
  'https://accounts.google.com',
]);
const DEFAULT_JWKS_TTL_MS = 60 * 60 * 1000;
/** An unknown key id refetches the key set at most this often, so forged ids cannot flood Google. */
const MIN_JWKS_REFRESH_MS = 60 * 1000;
const CLOCK_SKEW_SECONDS = 300;
const MAX_TOKEN_LENGTH = 8192;

export interface GooglePushTokenExpectation {
  /** The audience configured on the Pub/Sub push subscription. */
  readonly audience: string;
  /** The service account the subscription signs as; a token must carry it as a verified email. */
  readonly serviceAccountEmail: string;
}

/** Checks the `Authorization` header of a Pub/Sub push request; `true` only for a valid Google-signed token. */
export type GooglePushTokenVerifier = (
  authorization: string | undefined,
  expected: GooglePushTokenExpectation,
) => Promise<boolean>;

interface JwksCache {
  readonly keys: ReadonlyMap<string, KeyObject>;
  readonly expiresAt: number;
  readonly fetchedAt: number;
}

/**
 * Verifies the OIDC token Pub/Sub attaches to an authenticated push subscription: an RS256 signature by one of
 * Google's published keys, the Google issuer, the configured audience and service account, and an unexpired lifetime.
 */
export function createGooglePushTokenVerifier({
  fetch: fetchImpl = globalThis.fetch,
  now = Date.now,
  jwksUrl = GOOGLE_OIDC_JWKS_URL,
}: {
  readonly fetch?: typeof globalThis.fetch;
  readonly now?: () => number;
  readonly jwksUrl?: string;
} = {}): GooglePushTokenVerifier {
  let cache: JwksCache | undefined;
  let pending: Promise<JwksCache> | undefined;

  const load = (): Promise<JwksCache> => {
    pending ??= fetchJwks(fetchImpl, jwksUrl, now).finally(() => {
      pending = undefined;
    });
    return pending;
  };

  const keyFor = async (kid: string): Promise<KeyObject | undefined> => {
    const current = now();
    if (!cache || cache.expiresAt <= current) cache = await load();
    const key = cache.keys.get(kid);
    if (key || current - cache.fetchedAt < MIN_JWKS_REFRESH_MS) return key;
    // Google rotates its keys; a new id is fetched once before it is refused.
    cache = await load();
    return cache.keys.get(kid);
  };

  return async (authorization, expected) => {
    const token = /^Bearer ([A-Za-z0-9_\-.]+)$/u.exec(
      authorization?.trim() ?? '',
    )?.[1];
    if (
      !token ||
      token.length > MAX_TOKEN_LENGTH ||
      !expected.audience ||
      !expected.serviceAccountEmail
    )
      return false;
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const [encodedHeader, encodedPayload, encodedSignature] = parts as [
      string,
      string,
      string,
    ];
    const header = decodeJson(encodedHeader);
    const payload = decodeJson(encodedPayload);
    if (
      !header ||
      !payload ||
      header.alg !== 'RS256' ||
      typeof header.kid !== 'string'
    )
      return false;
    let key: KeyObject | undefined;
    try {
      key = await keyFor(header.kid);
    } catch {
      return false;
    }
    if (!key) return false;
    const verifier = createVerify('RSA-SHA256');
    verifier.update(`${encodedHeader}.${encodedPayload}`);
    if (!verifier.verify(key, Buffer.from(encodedSignature, 'base64url')))
      return false;
    const seconds = Math.floor(now() / 1000);
    return (
      typeof payload.iss === 'string' &&
      GOOGLE_OIDC_ISSUERS.has(payload.iss) &&
      audienceMatches(payload.aud, expected.audience) &&
      typeof payload.exp === 'number' &&
      payload.exp + CLOCK_SKEW_SECONDS > seconds &&
      (typeof payload.iat !== 'number' ||
        payload.iat - CLOCK_SKEW_SECONDS <= seconds) &&
      payload.email === expected.serviceAccountEmail &&
      payload.email_verified === true
    );
  };
}

async function fetchJwks(
  fetchImpl: typeof globalThis.fetch,
  url: string,
  now: () => number,
): Promise<JwksCache> {
  const response = await fetchImpl(url, {
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok)
    throw new Error(
      `Google OIDC keys could not be fetched: ${response.status}`,
    );
  const body = (await response.json()) as { keys?: unknown };
  const keys = new Map<string, KeyObject>();
  for (const jwk of Array.isArray(body.keys) ? body.keys : []) {
    if (
      !isRecord(jwk) ||
      jwk.kty !== 'RSA' ||
      typeof jwk.kid !== 'string' ||
      (jwk.alg !== undefined && jwk.alg !== 'RS256') ||
      (jwk.use !== undefined && jwk.use !== 'sig')
    )
      continue;
    try {
      keys.set(
        jwk.kid,
        createPublicKey({ key: jwk as JsonWebKey, format: 'jwk' }),
      );
    } catch {
      // Skip a key Node cannot read; tokens signed with it are refused.
    }
  }
  const fetchedAt = now();
  const maxAge = /max-age=(\d+)/u.exec(
    response.headers.get('cache-control') ?? '',
  )?.[1];
  return {
    keys,
    fetchedAt,
    expiresAt:
      fetchedAt + (maxAge ? Number(maxAge) * 1000 : DEFAULT_JWKS_TTL_MS),
  };
}

function audienceMatches(audience: unknown, expected: string): boolean {
  return Array.isArray(audience)
    ? audience.includes(expected)
    : audience === expected;
}

function decodeJson(segment: string): Record<string, unknown> | undefined {
  try {
    const value: unknown = JSON.parse(
      Buffer.from(segment, 'base64url').toString('utf8'),
    );
    return isRecord(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
