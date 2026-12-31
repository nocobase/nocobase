import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';

/**
 * Binds a Mail OAuth authorization to the browser that started it.
 *
 * `POST /api/me/mail/authorizations` sets an HttpOnly cookie holding a random token, and the authorization state
 * stores only the token's SHA-256 hash. The public callback consumes the state only when the browser presents the
 * matching cookie, so a Provider link started by one user cannot bind a mailbox when another user's browser follows
 * it. Each state has its own cookie, named after a prefix of the state's hash, so concurrent authorizations in one
 * browser do not overwrite each other.
 *
 * The cookie is host-only and scoped to the callback path, so the callback must be served on the host that answered
 * the POST; a `mail.oauthCallbackUrl` on another host cannot receive it and every authorization fails.
 */

/** How long an authorization state, and the cookie binding it, stays valid. */
export const MAIL_AUTHORIZATION_STATE_TTL_SECONDS: number = 10 * 60;

const COOKIE_PREFIX = 'nb_mail_oauth_';

export function createMailOAuthBrowserBinding(): string {
  return randomBytes(32).toString('base64url');
}

export function hashMailOAuthBrowserBinding(binding: string): string {
  return createHash('sha256').update(binding).digest('hex');
}

/** Compares a presented binding with a stored hash in constant time. */
export function mailOAuthBrowserBindingMatches(
  binding: string,
  expectedHash: string | null | undefined,
): boolean {
  if (!binding || !expectedHash) return false;
  const actual = Buffer.from(hashMailOAuthBrowserBinding(binding), 'utf8');
  const expected = Buffer.from(expectedHash, 'utf8');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function mailOAuthBrowserBindingCookieName(state: string): string {
  return `${COOKIE_PREFIX}${createHash('sha256').update(state).digest('hex').slice(0, 16)}`;
}

interface CookieScope {
  /** The absolute OAuth callback URL; the cookie is limited to its path. */
  readonly callbackUrl: string;
  /** Whether the browser reaches the application over HTTPS. */
  readonly secure: boolean;
}

export function setMailOAuthBrowserBindingCookie(
  context: Context,
  state: string,
  binding: string,
  scope: CookieScope,
): void {
  setCookie(context, mailOAuthBrowserBindingCookieName(state), binding, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: scope.secure,
    path: new URL(scope.callbackUrl).pathname,
    maxAge: MAIL_AUTHORIZATION_STATE_TTL_SECONDS,
  });
}

export function readMailOAuthBrowserBindingCookie(
  context: Context,
  state: string,
): string | undefined {
  return (
    getCookie(context, mailOAuthBrowserBindingCookieName(state)) || undefined
  );
}

export function clearMailOAuthBrowserBindingCookie(
  context: Context,
  state: string,
  scope: CookieScope,
): void {
  deleteCookie(context, mailOAuthBrowserBindingCookieName(state), {
    httpOnly: true,
    sameSite: 'Lax',
    secure: scope.secure,
    path: new URL(scope.callbackUrl).pathname,
  });
}

export function isHttpsOrigin(origin: string): boolean {
  try {
    return new URL(origin).protocol === 'https:';
  } catch {
    return false;
  }
}
