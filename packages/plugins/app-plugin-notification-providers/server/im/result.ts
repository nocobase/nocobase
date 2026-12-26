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

type ImErrorCategory =
  'authentication' | 'configuration' | 'content' | 'provider' | 'rate_limit';

const CATEGORY_MESSAGES: Readonly<Record<ImErrorCategory, string>> = {
  authentication: 'IM Provider authentication failed.',
  configuration: 'IM Provider does not allow this server.',
  content: 'IM Provider requires a keyword in the message.',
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

function providerCategory(code: unknown, message?: string): ImErrorCategory {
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
  if (normalized === DINGTALK_SECURITY_CODE) return securityCategory(detail);
  return normalized.includes('token') ||
    normalized.includes('sign') ||
    detail.includes('token') ||
    detail.includes('sign')
    ? 'authentication'
    : 'provider';
}

/** DingTalk's code for a message that failed any of the robot's security settings. */
const DINGTALK_SECURITY_CODE = '310000';

/**
 * Which security setting refused the message. DingTalk tells them apart only in its message, in English or Chinese:
 * "keywords not in content", "ip … not in whitelist", "sign not match", "invalid timestamp".
 */
function securityCategory(detail: string): ImErrorCategory {
  if (includesAny(detail, ['keyword', '关键词'])) return 'content';
  if (includesAny(detail, ['whitelist', '白名单'])) return 'configuration';
  return includesAny(detail, ['sign', '签名', 'timestamp', 'token'])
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
