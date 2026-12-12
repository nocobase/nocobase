import { describe, expect, it } from 'vitest';

import { maskRecipientKey, sanitizeErrorMessage } from '../server/redaction.js';

describe('delivery log redaction', () => {
  it.each([
    ['chenlin@nocobase.com', 'ch***@nocobase.com'],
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
});
