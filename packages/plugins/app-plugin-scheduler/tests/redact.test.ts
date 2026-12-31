import { describe, expect, it } from 'vitest';

import {
  isSensitiveKey,
  MAX_REASON_LENGTH,
  MAX_SUMMARY_BYTES,
  redactReason,
  redactSummary,
} from '../server/redact.js';

describe('run result redaction', () => {
  it('recognizes credential keys by word, not by substring', () => {
    for (const key of ['password', 'apiToken', 'client_secret', 'X-Api-Key'])
      expect(isSensitiveKey(key)).toBe(true);
    for (const key of ['keysDisabled', 'monkey', 'tokenizer', 'rows'])
      expect(isSensitiveKey(key)).toBe(false);
  });

  it('keeps a failure reason to one bounded line without credentials', () => {
    const reason = redactReason(
      'GET https://admin:pa55@db.test failed\npassword=hunter2 Authorization: Bearer abc.def',
    )!;
    expect(reason).not.toMatch(/pa55|hunter2|abc\.def|\n/);
    expect(redactReason('x'.repeat(1000))!.length).toBeLessThanOrEqual(
      MAX_REASON_LENGTH,
    );
    expect(redactReason(undefined)).toBeNull();
  });

  it('redacts nested credentials and replaces an oversized result with its size', () => {
    expect(
      redactSummary({ rows: 2, nested: [{ password: 'p', name: 'n' }] }),
    ).toBe(
      JSON.stringify({
        rows: 2,
        nested: [{ password: '[redacted]', name: 'n' }],
      }),
    );
    const large = JSON.parse(
      redactSummary({ blob: 'x'.repeat(MAX_SUMMARY_BYTES + 1) })!,
    ) as Record<string, unknown>;
    expect(large).toMatchObject({ truncated: true, limit: MAX_SUMMARY_BYTES });
    expect(redactSummary(undefined)).toBeNull();
  });
});
