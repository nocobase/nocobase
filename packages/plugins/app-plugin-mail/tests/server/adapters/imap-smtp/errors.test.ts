import { describe, expect, it } from 'vitest';

import { classifyError } from '../../../../server/adapters/imap-smtp/errors.js';

describe('IMAP/SMTP error classification', () => {
  it('keeps structured SMTP rejection addresses without reading the response text', () => {
    expect(
      classifyError(
        {
          code: 'EENVELOPE',
          response: '550 Other text',
          rejected: ['missing@example.test'],
        },
        'SMTP_SEND',
      ),
    ).toMatchObject({
      category: 'recipient',
      recipients: { accepted: [], rejected: ['missing@example.test'] },
    });
  });

  it('uses IMAP response details for authentication failures', () => {
    const result = classifyError(
      Object.assign(new Error('Command failed'), {
        authenticationFailed: true,
        serverResponseCode: 'AUTHENTICATIONFAILED',
        responseText: 'Invalid credentials',
      }),
      'IMAP_SMTP_CONNECT',
    );

    expect(result).toEqual({
      code: 'AUTHENTICATIONFAILED',
      message: 'Invalid credentials',
      category: 'authentication',
      retryable: false,
    });
  });
});
