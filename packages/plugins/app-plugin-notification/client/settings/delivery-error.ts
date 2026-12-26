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
 * Why a delivery failed, in the reader's language: the cause its channel type gives, else the general reason of its
 * code or category, which are all the server stores.
 */
export function deliveryErrorText(
  t: Translate,
  { code, category, summary }: NotificationDeliveryError,
): string {
  if (summary) return summary;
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
