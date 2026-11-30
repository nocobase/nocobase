// @vitest-environment node
/** What a model service said when it failed, as the failure card shows it: one redacted line, only from the service. */
import { describe, expect, it } from 'vitest';

import {
  FAILURE_DETAIL_MAX,
  providerFailureDetail,
  redactFailureText,
} from '../server/online/agent/native/failure-detail.js';

describe('online agent failure detail', () => {
  it('keeps an HTTP error of the service with its status', () => {
    expect(
      providerFailureDetail(
        Object.assign(new Error('Rate limit reached'), { statusCode: 429 }),
      ),
    ).toBe('429 Rate limit reached');
  });

  it('says nothing for an error without a status, which may be the application’s own', () => {
    expect(providerFailureDetail(new Error('connect ECONNREFUSED db'))).toBe(
      null,
    );
    expect(providerFailureDetail({ statusCode: 500 })).toBe(null);
  });

  it('replaces keys, bearer tokens, long opaque strings and URL queries', () => {
    const line = redactFailureText(
      'Bearer abc.def-123 rejected key_live_abcdefgh at https://api.example.com/v1/chat?key=zzz and ' +
        'x'.repeat(40),
    );
    expect(line).toBe(
      '[redacted] rejected [redacted] at https://api.example.com/v1/chat and [redacted]',
    );
  });

  it('is one line of at most the limit', () => {
    const line = redactFailureText(`first\nsecond ${'word '.repeat(200)}`);
    expect(line).not.toContain('\n');
    expect(line.length).toBe(FAILURE_DETAIL_MAX);
    expect(line.endsWith('…')).toBe(true);
  });
});
