import { safeLogError } from '@nocobase/notification';
import { describe, expect, it } from 'vitest';

import {
  GENERIC_ERROR_CODE,
  maskRecipientKey,
  sanitizeError,
  sanitizeErrorCode,
} from '@nocobase/notification';
import type { NotificationErrorRecord } from '@nocobase/notification';

describe('delivery log redaction', () => {
  it.each([
    ['chenlin@nocobase.com', 'ch***@nocobase.com'],
    // The email channel accepts a domain without a dot.
    ['alice@corp', 'al***@corp'],
    ['+8613812348000', '+86138****8000'],
    ['+4930123', '+49****23'],
    // User ids, device ids and channel names identify nobody outside the application.
    ['402769169154048', '402769169154048'],
    ['device-1', 'device-1'],
  ])('shows recipient %s as %s', (key, shown) => {
    expect(maskRecipientKey(key)).toBe(shown);
  });

  it.each([
    [
      'a credential holding a URL with several parameters',
      'Webhook failed: secretUrl=https://example.invalid/hook?ts=1&sign=VALUE',
    ],
    [
      'a quote the provider never closed',
      'Webhook failed: POST https://example.invalid/hook?token="VALUE',
    ],
    ['a bare token', 'SMTP login failed: VALUE'],
    ['an address', 'SMS to +8613812348000 rejected for VALUE@corp'],
    ['a long message', `${'VALUE '.repeat(2_000)}`],
  ])('keeps nothing of the message of %s', (_case, message) => {
    const sanitized = sanitizeError({
      code: 'WEBHOOK',
      category: 'provider',
      message,
    });
    expect(sanitized).toEqual({
      code: 'WEBHOOK',
      category: 'provider',
      message: 'Provider unavailable',
    });
    // Sanitizing again, as the log does for stored errors, changes nothing.
    expect(sanitizeError(sanitized)).toEqual(sanitized);
  });

  it.each([
    ['EAUTH', 'EAUTH'],
    ['smtp.auth:535-5.7.8', 'smtp.auth:535-5.7.8'],
    ['X'.repeat(64), 'X'.repeat(64)],
    ['X'.repeat(65), GENERIC_ERROR_CODE],
    ['auth failed', GENERIC_ERROR_CODE],
    ['token=VALUE', GENERIC_ERROR_CODE],
    ['https://example.invalid/hook?sign=VALUE', GENERIC_ERROR_CODE],
    ['"VALUE', GENERIC_ERROR_CODE],
    ['a&b', GENERIC_ERROR_CODE],
    [42, GENERIC_ERROR_CODE],
    ['', undefined],
    [undefined, undefined],
  ])('keeps the code %j as %j', (code, kept) => {
    expect(sanitizeErrorCode(code)).toBe(kept);
  });

  it.each([
    [{ category: 'authentication' }, 'Authentication failed'],
    [{ category: 'rate_limit' }, 'Rate limited by the provider'],
    [
      { category: 'timeout', code: 'PROVIDER_TIMEOUT' },
      'Provider result is unknown after timeout',
    ],
    [{}, 'Delivery failed'],
  ] as const)('shows %j as %s', (error, message) => {
    expect(sanitizeError({ ...error, message: 'VALUE' })?.message).toBe(
      message,
    );
  });

  it('files an unknown category as unknown and drops anything else attached', () => {
    expect(
      sanitizeError({
        category: 'VALUE' as NotificationErrorRecord['category'],
        message: 'VALUE',
        raw: { body: 'VALUE' },
      } as NotificationErrorRecord),
    ).toEqual({ category: 'unknown', message: 'Delivery failed' });
  });
});

it('keeps the error class without provider messages or mutable error names', () => {
  const error = new TypeError('secret');
  error.name = 'private@example.com';
  expect(safeLogError(error)).toEqual({
    errorClass: 'TypeError',
    code: 'DELIVERY_FAILED',
  });
});
