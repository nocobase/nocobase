function normalizeBasePath(value: string) {
  const base = value.trim().replace(/^\/+|\/+$/gu, '');
  return base ? '/' + base : '';
}
import {
  validateNotificationTarget,
  type NotificationTarget,
} from './shared-target.js';
import type { ChannelContext } from './channel-type.js';

// Only a configured HTTP(S) origin can supply the host of a route in a public message.
export function notificationPublicOrigin(value?: string): string | undefined {
  if (
    typeof value !== 'string' ||
    !/^https?:\/\/[^/?#@\\\s]+\/?$/iu.test(value)
  )
    return;
  const url = URL.parse(value);
  if (!url || /(^|\.)localhost\.?$/iu.test(url.hostname)) return;
  return url.origin;
}

/** Resolve a notification destination for a public message without trusting the incoming request's host. */
export function resolveNotificationTargetUrl(
  target: NotificationTarget | undefined,
  {
    publicOrigin,
    publicBasePath,
  }: Pick<ChannelContext, 'publicOrigin' | 'publicBasePath'>,
): string | undefined {
  try {
    const valid = validateNotificationTarget(target);
    if (!valid) return;
    if (valid.type === 'url') {
      const url = new URL(valid.url);
      return notificationPublicOrigin(url.origin) && safePath(valid.url)
        ? valid.url
        : undefined;
    }
    const origin = notificationPublicOrigin(publicOrigin);
    if (!origin) return;
    const base = normalizeBasePath(publicBasePath ?? '');
    const path = base + valid.path;
    if (/[?#\s]/u.test(base) || !safePath(path)) return;
    const url = new URL(path, origin);
    if (url.origin === origin && url.pathname.startsWith(base + '/'))
      return url.href;
  } catch {
    // An invalid target must not prevent delivery of the message itself.
    return;
  }
}

// Check the original path before URL normalization, including encoded dots and separators.
function safePath(value: string): boolean {
  const path = decodeURIComponent(value.split(/[?#]/u, 1)[0]);
  return !path.includes('\\') && !path.split('/').includes('..');
}
