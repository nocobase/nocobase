import { describe, expect, it } from 'vitest';

import { formatFieldValue, formatTime } from '../../shared/value-format.js';

const t = (key: string) => key;
/** Intl puts narrow spaces before AM and PM. */
const plain = (text: string) => text.replace(/\s/gu, ' ');

describe('formatTime', () => {
  const now = new Date(2026, 11, 25);
  const value = new Date(2026, 11, 23, 8, 49).toISOString();

  it('follows the interface language', () => {
    expect(plain(formatTime(value, 'en-US', now).text)).toBe(
      'Dec 23, 08:49 AM',
    );
    expect(formatTime(value, 'zh-CN', now).text).toBe('12月23日 08:49');
  });

  it('names the year of another year, and always in the title', () => {
    expect(plain(formatTime(value, 'en-US', new Date(2027, 0, 1)).text)).toBe(
      'Dec 23, 2026, 08:49 AM',
    );
    expect(formatTime(value, 'en-US', now).title).toContain('2026');
  });

  it('shows no time as nothing and text that is no time as written', () => {
    expect(formatTime(null, 'en-US').text).toBe('');
    expect(formatTime('soon', 'en-US').text).toBe('soon');
  });
});

describe('formatFieldValue', () => {
  it('shows a date in the interface language without moving it to another day', () => {
    expect(formatFieldValue(t, 'date', '2026-12-23', 'en-US')).toBe(
      'Dec 23, 2026',
    );
    expect(formatFieldValue(t, 'date', '2026-12-23', 'zh-CN')).toBe(
      '2026年12月23日',
    );
  });

  it('shows a local date and time in the interface language at the clock time it was given', () => {
    const value = `${new Date().getFullYear()}-12-29T09:30`;
    expect(plain(formatFieldValue(t, 'localDatetime', value, 'en-US'))).toBe(
      'Dec 29, 09:30 AM',
    );
    expect(formatFieldValue(t, 'localDatetime', value, 'zh-CN')).toBe(
      '12月29日 09:30',
    );
  });
});
