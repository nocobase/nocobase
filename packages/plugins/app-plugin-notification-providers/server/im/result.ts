import type { ProviderSendResult } from '@nocobase/app-plugin-notification';

import { readProviderJson } from '../http.js';

export async function evaluateJsonResult(
  response: Response,
  fields: {
    readonly code: readonly (readonly string[])[];
    readonly message: readonly (readonly string[])[];
    readonly success: (code: unknown) => boolean;
  },
): Promise<ProviderSendResult> {
  const body = await readProviderJson(response);
  const code = firstNestedValue(body, fields.code);
  if (fields.success(code)) return { status: 'accepted' };
  const message = firstNestedValue(body, fields.message);
  const messageText = typeof message === 'string' ? message : undefined;
  const category = providerCategory(code, messageText);
  return {
    status: 'failed',
    disposition:
      category === 'rate_limit' ||
      (category === 'provider' && isTransientProviderError(code, messageText))
        ? 'same_provider'
        : 'never',
    // The provider's own message is only read to classify the failure. It can quote the webhook URL, a signature or
    // any other value the provider received, so a fixed text by category is returned and the code says the rest.
    error: {
      code: scalarString(code),
      category,
      message: CATEGORY_MESSAGES[category],
    },
  };
}

const CATEGORY_MESSAGES: Readonly<
  Record<'authentication' | 'provider' | 'rate_limit', string>
> = {
  authentication: 'IM Provider authentication failed.',
  provider: 'IM Provider rejected the message.',
  rate_limit: 'IM Provider rate-limited the message.',
};

function firstNestedValue(
  value: unknown,
  paths: readonly (readonly string[])[],
): unknown {
  for (const path of paths) {
    const nested = nestedValue(value, path);
    if (nested !== undefined) return nested;
  }
  return undefined;
}

function nestedValue(value: unknown, path: readonly string[]): unknown {
  let current = value;
  for (const key of path) {
    if (!current || typeof current !== 'object' || !(key in current))
      return undefined;
    current = current[key as keyof typeof current];
  }
  return current;
}

function providerCategory(
  code: unknown,
  message?: string,
): 'authentication' | 'provider' | 'rate_limit' {
  const normalized = scalarString(code)?.toLowerCase() ?? '';
  const detail = message?.toLowerCase() ?? '';
  if (
    normalized === '429' ||
    normalized === '45009' ||
    // DingTalk: the robot sent too many messages, "send too fast".
    normalized === '130101' ||
    includesAny(detail, [
      'rate limit',
      'too many',
      'too fast',
      'frequency',
      'frequent',
      '限流',
      '频率',
      '频繁',
    ])
  )
    return 'rate_limit';
  return normalized.includes('token') ||
    normalized.includes('sign') ||
    detail.includes('token') ||
    detail.includes('sign')
    ? 'authentication'
    : 'provider';
}

function isTransientProviderError(code: unknown, message?: string): boolean {
  return (
    scalarString(code) === '-1' ||
    includesAny(message?.toLowerCase() ?? '', [
      'system busy',
      'internal error',
      'temporarily unavailable',
      '系统繁忙',
    ])
  );
}

function includesAny(value: string, fragments: readonly string[]): boolean {
  return fragments.some((fragment) => value.includes(fragment));
}

function scalarString(value: unknown): string | undefined {
  return typeof value === 'string' || typeof value === 'number'
    ? String(value)
    : undefined;
}
