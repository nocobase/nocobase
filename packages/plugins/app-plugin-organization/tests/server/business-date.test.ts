import { expect, it, vi } from 'vitest';
import { serverBusinessDate } from '../../server/route-kit.js';

it('uses the server date when UTC has already reached the next day', () => {
  vi.stubEnv('TZ', 'America/Los_Angeles');
  try {
    expect(serverBusinessDate(new Date('2026-12-10T01:00:00.000Z'))).toBe(
      '2026-12-09',
    );
  } finally {
    vi.unstubAllEnvs();
  }
});
