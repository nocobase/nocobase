const CALLBACK_PATH = '/mail/oauth/callback';

/** 48 random hexadecimal digits. `getRandomValues` also works where the page is not served over HTTPS. */
export function generatePushSecret(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** This application's webhook address, told from its OAuth redirect URL; empty unless it is reached over HTTPS. */
export function suggestedWebhookAddress(callbackUrl: string): string {
  return callbackUrl.startsWith('https://') &&
    callbackUrl.endsWith(CALLBACK_PATH)
    ? `${callbackUrl.slice(0, -CALLBACK_PATH.length)}/mail/webhooks`
    : '';
}

export function isWebhookAddress(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.search && !url.hash;
  } catch {
    return false;
  }
}

/** A path of the application or an absolute address. */
export function isReturnPage(value: string): boolean {
  return /^(?:\/(?!\/)|https?:\/\/[^/])/iu.test(value) && !value.includes('#');
}
