import {
  defineAppConfig,
  envInteger,
  envString,
  type AppConfigFactory,
} from '@nocobase/app-server/config';
import { vapidKeys } from './keys.js';

export interface PushConfig {
  privateKey?: string;
  contact: string;
  channel?: string;
  proxyUrl?: string;
  /** How many browsers one person may subscribe; 20 when absent. */
  maxDevices?: number;
}
export function parsePushProxy(value: string): URL {
  try {
    const url = new URL(value);
    if (
      ['http:', 'https:', 'socks5:'].includes(url.protocol) &&
      url.hostname &&
      (!url.pathname || url.pathname === '/') &&
      !value.includes('?') &&
      !value.includes('#')
    ) {
      // Reject malformed escapes in credentials before the proxy library uses them.
      decodeURIComponent(url.username);
      decodeURIComponent(url.password);
      return url;
    }
  } catch {
    // URL parse errors can contain the original credentials.
  }
  throw new Error(
    'Must be an HTTP, HTTPS or SOCKS5 proxy URL without a path, query or fragment.',
  );
}

/** Whether `value` names a reachable operator contact: `mailto:` with an address or an `https://` URL with a host. */
export function isPushContact(value: string): boolean {
  if (/^mailto:[^\s@]+@[^\s@]+$/u.test(value)) return true;
  if (!value.startsWith('https://')) return false;
  try {
    return !!new URL(value).hostname;
  } catch {
    return false;
  }
}
/** The contact with a mailbox's name masked (`mailto:o***@company.test`), or an URL's origin only. */
export function maskContact(value: string): string {
  if (value.startsWith('mailto:')) {
    const at = value.lastIndexOf('@');
    const name = value.slice('mailto:'.length, at);
    return at > 0
      ? `mailto:${name.slice(0, 1)}***${value.slice(at)}`
      : 'mailto:***';
  }
  return URL.canParse(value) ? new URL(value).origin : '***';
}
/** The template default contact, which push services may use to reach the operator, still names `example.com`. */
export function isPlaceholderContact(value: string): boolean {
  const host = value.startsWith('mailto:')
    ? value.slice(value.lastIndexOf('@') + 1)
    : URL.canParse(value)
      ? new URL(value).hostname
      : '';
  return /(^|\.)example\.(com|org|net)$/iu.test(host);
}

export function definePushConfig(
  defaults: Partial<PushConfig> = {},
): AppConfigFactory<PushConfig> {
  return defineAppConfig<PushConfig>({
    env: {
      WEB_PUSH_PRIVATE_KEY: envString('privateKey', {
        description:
          'The persistent VAPID P-256 private key (32-byte hex or base64url). Changing it requires devices to subscribe again.',
        secret: true,
        generate: 'secret',
        required: false,
      }),
      WEB_PUSH_PROXY_URL: envString('proxyUrl', {
        description:
          'The outbound HTTP, HTTPS or SOCKS5 proxy URL for Web Push.',
        secret: true,
        required: false,
      }),
      WEB_PUSH_MAX_DEVICES: envInteger('maxDevices', {
        description:
          'How many browsers one person may subscribe to push (default 20).',
        required: false,
      }),
      WEB_PUSH_CONTACT: envString('contact', {
        description: 'An HTTPS or mailto contact for the Web Push service.',
        required: false,
      }),
    },
    defaults: { contact: 'mailto:admin@example.com', ...defaults },
    // Settings › Notifications › Runtime settings saves these; every push and key request reads them again.
    writable: ['privateKey', 'contact'],
    apply: { '*': 'restart', privateKey: 'live', contact: 'live' },
    liveMode: 'read-on-use',
    validate(value, context) {
      if (value.proxyUrl !== undefined) {
        try {
          parsePushProxy(value.proxyUrl);
        } catch {
          context.error(
            'proxyUrl',
            'Must be an HTTP, HTTPS or SOCKS5 proxy URL without a path, query or fragment.',
          );
        }
      }
      if (value.privateKey) {
        try {
          vapidKeys(value.privateKey);
        } catch {
          context.error(
            'privateKey',
            'Must be a valid 32-byte P-256 private key.',
          );
        }
      }
      if (!isPushContact(value.contact))
        context.error(
          'contact',
          'Must be a mailto: address or an https:// URL with a host.',
        );
      if (
        value.maxDevices !== undefined &&
        (!Number.isSafeInteger(value.maxDevices) || value.maxDevices < 1)
      )
        context.error('maxDevices', 'Must be a positive whole number.');
    },
  });
}
const push: AppConfigFactory<PushConfig> = definePushConfig();
export default push;
