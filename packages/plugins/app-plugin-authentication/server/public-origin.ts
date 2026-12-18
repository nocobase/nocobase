import type { BetterAuthOptions } from 'better-auth';

/** Automatic credential links need an operator-controlled origin, not an inferred Host header. */
export function configuredResetOrigin(
  baseURL: BetterAuthOptions['baseURL'],
): boolean {
  if (typeof baseURL === 'string') {
    try {
      const url = new URL(baseURL);
      return (
        ['http:', 'https:'].includes(url.protocol) &&
        !url.username &&
        !url.password &&
        !url.search &&
        !url.hash
      );
    } catch {
      return false;
    }
  }
  return Boolean(
    baseURL &&
    (!baseURL.fallback || configuredResetOrigin(baseURL.fallback)) &&
    Array.isArray(baseURL.allowedHosts) &&
    baseURL.allowedHosts.length &&
    baseURL.allowedHosts.every(
      (host) => typeof host === 'string' && host.trim() && !host.includes('*'),
    ),
  );
}
