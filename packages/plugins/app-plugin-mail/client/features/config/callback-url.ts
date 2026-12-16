/**
 * The OAuth redirect URL the server hands Google and Microsoft, worked out in the browser by the same rules as
 * `resolveMailOAuthOrigin` and `resolveMailOAuthCallbackUrl` in `server/config.ts`: an absolute setting as it is; a
 * path under the application's public base path on `app.publicOrigin`, or on the origin the browser reached when it is
 * not set or both are loopback addresses on the same port.
 */

/** Where the callback is served when `mail.oauthCallbackUrl` is not set. */
export const DEFAULT_MAIL_OAUTH_CALLBACK_PATH = '/mail/oauth/callback';

const LOOPBACK_HOSTS = new Set(['127.0.0.1', '::1', 'localhost']);

const isLoopback = (hostname: string): boolean =>
  LOOPBACK_HOSTS.has(hostname.replace(/^\[|\]$/g, '').toLowerCase());

const normalizeBasePath = (value: string): string => {
  const normalized = value.trim().replace(/^\/+|\/+$/g, '');
  return normalized ? `/${normalized}` : '';
};

/** The origin callbacks use: the configured public origin, unless both are loopback addresses on the same port. */
export function resolveCallbackOrigin(
  configured: unknown,
  browserOrigin: string,
): string {
  const value = typeof configured === 'string' ? configured.trim() : '';
  if (!value) return browserOrigin;
  try {
    const configuredUrl = new URL(value);
    const browserUrl = new URL(browserOrigin);
    if (
      configuredUrl.protocol === browserUrl.protocol &&
      configuredUrl.port === browserUrl.port &&
      isLoopback(configuredUrl.hostname) &&
      isLoopback(browserUrl.hostname)
    )
      return browserUrl.origin;
  } catch {
    // The server keeps an unparsable origin too; its validation belongs to the app config.
  }
  return value;
}

/**
 * Never throws, since it runs while the page renders. A value with a scheme is absolute, as on the server, so
 * `https:/example.com/cb` resolves to `https://example.com/cb` there and here alike. A value the server would refuse,
 * such as `http:/`, `//` or one with a fragment, is shown as it is; an origin that does not parse, such as
 * `app.publicOrigin: example.com`, gives way to the browser's.
 */
export function resolveCallbackUrl(
  configured: unknown,
  origin: string,
  publicBasePath: string,
  browserOrigin: string,
): string {
  const value =
    (typeof configured === 'string' && configured.trim()) ||
    DEFAULT_MAIL_OAUTH_CALLBACK_PATH;
  if (/^[a-z][a-z\d+.-]*:/iu.test(value)) {
    const absolute = parse(value);
    return absolute &&
      (absolute.protocol === 'http:' || absolute.protocol === 'https:') &&
      !absolute.hash
      ? absolute.toString()
      : value;
  }
  const relative = parse(value, RELATIVE_BASE);
  if (!relative || relative.origin !== RELATIVE_BASE || relative.hash)
    return value;
  const path =
    `${normalizeBasePath(publicBasePath)}${normalizeBasePath(relative.pathname)}` ||
    '/';
  const resolved = parse(path, origin) ?? parse(path, browserOrigin);
  if (!resolved) return value;
  resolved.search = relative.search;
  return resolved.toString();
}

const RELATIVE_BASE = 'https://mail-callback.invalid';

function parse(value: string, base?: string): URL | undefined {
  try {
    return new URL(value, base);
  } catch {
    return undefined;
  }
}
