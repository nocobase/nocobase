import type { Translate } from '../text.js';
import type { NotificationDeliveryError } from '../notification-client.js';

/** Codes the notification service sets itself, with a text more precise than their category's. */
const CODE_TEXTS: Readonly<Record<string, string>> = {
  LEASE_EXPIRED: 'interrupted',
  PROVIDER_TIMEOUT: 'providerTimeout',
  PROVIDER_UNAVAILABLE: 'provider',
};

const CATEGORY_TEXTS: Readonly<Record<string, string>> = {
  authentication: 'authentication',
  channel: 'channel',
  configuration: 'configuration',
  content: 'content',
  network: 'network',
  provider: 'provider',
  rate_limit: 'rateLimit',
  recipient: 'recipient',
  storage: 'storage',
  timeout: 'timeout',
};

/**
 * Why a delivery failed, in the reader's language. The server stores a code and a category and derives its English
 * message from them, by code first; this looks the same reason up in the interface language.
 */
export function deliveryErrorText(
  t: Translate,
  { code, category }: NotificationDeliveryError,
): string {
  const key =
    lookUp(CODE_TEXTS, code) ?? lookUp(CATEGORY_TEXTS, category) ?? 'unknown';
  return t(`deliveries.errors.${key}`);
}

function lookUp(
  texts: Readonly<Record<string, string>>,
  key: string | undefined,
): string | undefined {
  return key !== undefined && Object.hasOwn(texts, key)
    ? texts[key]
    : undefined;
}
