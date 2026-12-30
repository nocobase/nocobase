import { describe, expect, it } from 'vitest';

import { readsDiffer, readsOf } from '../../server/sources/reads.js';
import type { Values } from '../../shared/values.js';

const settings = {
  url: ['ldaps://one.example.com'],
  attributes: { id: 'objectGUID', name: 'cn' },
  users: { autoCreate: true, sets: ['member'] },
};

describe('what a source type reads of an authenticator', () => {
  const cases: [string, (entry: any) => unknown][] = [
    ['picks', ({ url, attributes }) => [url, attributes.id]],
    [
      'copies the rest and picks from it',
      ({ users: _users, ...rest }) => [rest.url, rest.attributes.id],
    ],
  ];
  it.each(cases)('is noticed when it %s', (_, look) => {
    const reads = readsOf(settings, look);
    const differs = (change: Values) =>
      readsDiffer(reads, settings, { ...settings, ...change });
    expect(JSON.stringify(reads)).not.toMatch(/objectGUID|example/u);
    expect(differs({ url: ['ldaps://two.example.com'] })).toBe(true);
    expect(differs({ attributes: { id: 'entryUUID', name: 'cn' } })).toBe(true);
    expect(differs({ attributes: undefined })).toBe(true);
    expect(differs({ users: { autoCreate: false, sets: [] } })).toBe(false);
    expect(differs({ attributes: { id: 'objectGUID', name: 'sn' } })).toBe(
      false,
    );
  });

  it('includes settings that are missing, asked for or listed', () => {
    const read = (look: (entry: any) => unknown, change: Values) =>
      readsDiffer(readsOf(settings, look), settings, {
        ...settings,
        ...change,
      });
    expect(read(({ tls }) => tls?.ca, { tls: { ca: 'pem' } })).toBe(true);
    expect(read((entry) => 'tls' in entry, { tls: {} })).toBe(true);
    expect(read((entry) => Object.keys(entry), { tls: {} })).toBe(true);
    expect(
      read((entry) => JSON.stringify(entry), { users: { autoCreate: false } }),
    ).toBe(true);
  });

  it('works with frozen settings', () => {
    const frozen = Object.freeze({ tls: Object.freeze({ ca: 'pem' }) });
    expect(readsOf(frozen, ({ tls }) => (tls as Values).ca).values).toEqual([
      'tls',
      'tls.ca',
    ]);
  });
});
