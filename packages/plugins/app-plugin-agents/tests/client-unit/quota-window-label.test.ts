import { expect, it } from 'vitest';
import { durationText, quotaWindowLabel } from '../../client/lib/format.js';

it.each([
  ['43200m', '30d'],
  ['10080m', '7d'],
  ['4320m', '3d'],
  ['1440m', '1d'],
  ['300m', '5h'],
  ['60m', '1h'],
  ['90m', '90m'],
  ['0m', '0m'],
  ['primary', 'primary'],
  ['seven_day', '7d'],
  ['seven_day_overage_included', '7d · Fable'],
])(
  'formats quota window %s as %s without changing its duration',
  (value, label) => {
    expect(quotaWindowLabel(value)).toBe(label);
  },
);

it('names windows and durations through the given translation', () => {
  const t = (key: string, options?: Record<string, unknown>) =>
    `${key}:${JSON.stringify({ ...options, defaultValue: undefined })}`;
  expect(quotaWindowLabel('five_hour', t)).toBe('format.hours:{"count":5}');
  expect(quotaWindowLabel('seven_day_opus', t)).toBe(
    'format.days:{"count":7} · Opus',
  );
  expect(quotaWindowLabel('90m', t)).toBe('format.minutes:{"count":90}');
  expect(quotaWindowLabel('account', t)).toBe('format.accountWindow:{}');
  expect(durationText('2026-10-01T00:00:00Z', '2026-10-01T01:02:05Z', t)).toBe(
    'format.hoursMinutes:{"hours":1,"minutes":"02"}',
  );
  expect(durationText('2026-10-01T00:00:00Z', '2026-10-01T00:01:05Z', t)).toBe(
    'format.minutesSeconds:{"minutes":1,"seconds":"05"}',
  );
  expect(durationText('2026-10-01T00:00:00Z', '2026-10-01T00:00:09Z', t)).toBe(
    'format.seconds:{"count":9}',
  );
});
