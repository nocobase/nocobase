import { describe, expect, it } from 'vitest';

import { maskRecipientKey, sanitizeErrorMessage } from '../server/redaction.js';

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

  it('removes credentials from error messages and keeps the host', () => {
    expect(
      sanitizeErrorMessage(
        'POST https://hooks.example.com/services/T0/B0/secret failed: Authorization: Bearer abcdef123456, api_key=k-123',
      ),
    ).toBe(
      'POST https://hooks.example.com/[redacted] failed: Authorization: [redacted], api_key=[redacted]',
    );
  });

  it.each([
    ['SMTP auth.pass=s3cret failed', 'SMTP auth.pass=[redacted] failed'],
    [
      '{"accessKeySecret":"abc def","secretKey":\'x y z\'}',
      '{"accessKeySecret":[redacted],"secretKey":[redacted]}',
    ],
    ['client_secret: "two words"', 'client_secret: [redacted]'],
    [
      'SMS to +8613812348000 rejected for bob@corp',
      'SMS to +86138****8000 rejected for bo***@corp',
    ],
  ])('removes %s', (message, sanitized) => {
    expect(sanitizeErrorMessage(message)).toBe(sanitized);
    // Sanitizing again, as the log does for stored errors, changes nothing.
    expect(sanitizeErrorMessage(sanitized)).toBe(sanitized);
  });

  it.each([
    ['a quote the provider never closed', 'Login failed: token="abc def'],
    [
      'a quote cut off by the examined length',
      `Login failed: password='${'p'.repeat(5_000)}' and more`,
    ],
  ])(
    'replaces a credential in %s to the end, keeping the text before it',
    (_case, message) => {
      const sanitized = sanitizeErrorMessage(message);
      expect(sanitized).toMatch(
        /^Login failed: (token|password)=\[redacted\]$/u,
      );
      expect(sanitizeErrorMessage(sanitized)).toBe(sanitized);
    },
  );

  it.each([
    ['https://example.invalid/hook?token="VALUE'],
    [`https://example.invalid/hook?token="${'v'.repeat(5_000)}"`],
    ['https://example.invalid/hook?token=VALUE&channel=ops'],
  ])(
    'removes a credential inside the URL %#, keeping the text before it',
    (url) => {
      const sanitized = sanitizeErrorMessage(`Webhook failed: POST ${url}`);
      expect(sanitized).toBe(
        'Webhook failed: POST https://example.invalid/[redacted]',
      );
      expect(sanitized).not.toContain('VALUE');
      expect(sanitizeErrorMessage(sanitized)).toBe(sanitized);
    },
  );

  it('examines a bounded part of a long message and cuts what it keeps', () => {
    const sanitized = sanitizeErrorMessage(`${'x'.repeat(10_000)} password=p`);
    expect(sanitized).toHaveLength(1_000);
    expect(sanitized).not.toContain('password=p');
  });
});
