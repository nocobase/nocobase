/**
 * LDAP server URLs, parsed by structure rather than by pattern: a scheme, a host and an optional port, nothing else. A
 * URL with user information, a path, a query or a fragment is refused, so credentials written into a URL never reach a
 * connection, a log line or a settings response, and only the sanitized endpoint is ever shown.
 */
import { isIP } from 'node:net';

/** A configured server URL taken apart. */
export interface LdapEndpoint {
  readonly secure: boolean;
  /** The host name or IP address, without IPv6 brackets. */
  readonly hostname: string;
  /** The port, or `undefined` for the scheme's default (389 or 636). */
  readonly port?: number;
  /** `ldap://host:port` or `ldaps://host:port`, rebuilt from the parts; safe to show and to connect to. */
  readonly url: string;
}

/** Why a URL was refused. Never carries the URL itself. */
export type LdapUrlProblem =
  'scheme' | 'host' | 'userinfo' | 'path' | 'query' | 'fragment' | 'port';

/** The parsed endpoint, or why the URL is refused. */
export function parseLdapUrl(
  value: string,
): { readonly endpoint: LdapEndpoint } | { readonly problem: LdapUrlProblem } {
  const text = value.trim();
  if (!/^ldaps?:\/\//iu.test(text) || /\s/u.test(text))
    return { problem: 'scheme' };
  let parsed: URL;
  try {
    parsed = new URL(text);
  } catch {
    return { problem: /:\d{6,}|:\d+\D/u.test(text) ? 'port' : 'host' };
  }
  if (parsed.username || parsed.password || text.includes('@'))
    return { problem: 'userinfo' };
  if (parsed.search || text.includes('?')) return { problem: 'query' };
  if (parsed.hash || text.includes('#')) return { problem: 'fragment' };
  if (parsed.pathname !== '' && parsed.pathname !== '/')
    return { problem: 'path' };
  const hostname = parsed.hostname.replace(/^\[|\]$/gu, '');
  if (!hostname || /[%;,]/u.test(hostname)) return { problem: 'host' };
  let port: number | undefined;
  if (parsed.port !== '') {
    port = Number(parsed.port);
    if (!Number.isInteger(port) || port < 1 || port > 65_535)
      return { problem: 'port' };
  }
  const secure = parsed.protocol.toLowerCase() === 'ldaps:';
  const host = isIP(hostname) === 6 ? `[${hostname}]` : hostname.toLowerCase();
  return {
    endpoint: {
      secure,
      hostname: isIP(hostname) ? hostname : hostname.toLowerCase(),
      ...(port === undefined ? {} : { port }),
      url: `${secure ? 'ldaps' : 'ldap'}://${host}${port === undefined ? '' : `:${port}`}`,
    },
  };
}

/** A configured URL as it may be shown: the rebuilt endpoint, or a placeholder naming its position when it is invalid. */
export function displayLdapUrl(value: string, index: number): string {
  const parsed = parseLdapUrl(value);
  return 'endpoint' in parsed
    ? parsed.endpoint.url
    : `(invalid URL #${index + 1})`;
}
