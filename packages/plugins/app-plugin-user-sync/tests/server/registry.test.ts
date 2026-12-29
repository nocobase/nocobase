import { expect, it } from 'vitest';

import { createSourceTypeRegistry } from '../../server/registry.js';
import {
  describeFailure,
  testConnection,
} from '../../server/sources/connection-test.js';
import { hr } from './app.js';

const [baseUrl] = hr.connectionFields!;

it('adds a type once, and removes only its own', () => {
  const types = createSourceTypeRegistry();
  const release = types.register(hr);
  expect(types.get('hr')).toBe(hr);
  expect(() => types.register({ ...hr })).toThrow(/already registered/u);
  release();
  expect(types.list()).toEqual([]);
  types.register({ ...hr });
  release();
  expect(types.list()).toHaveLength(1);
});

it.each([
  ['an invalid type name', { type: 'HR' }, /lowercase/u],
  ['no way to connect', { connectionFields: undefined }, /connectionFields/u],
  ['an identity field it lacks', { identityFields: ['id'] }, /identityFields/u],
  ['a path twice', { connectionFields: [baseUrl, baseUrl] }, /more than once/u],
  [
    'a path inside another',
    { optionFields: [baseUrl, { ...baseUrl, path: 'baseUrl.port' }] },
    /more than once/u,
  ],
  [
    'an unsafe path',
    { optionFields: [{ ...baseUrl, path: '__proto__.x' }] },
    /invalid path/u,
  ],
])('refuses %s', (_, change, message) => {
  expect(() =>
    createSourceTypeRegistry().register({ ...hr, ...change }),
  ).toThrow(message);
});

it('gives up on a test that does not answer, and aborts it', async () => {
  let aborted = false;
  const failure = await testConnection(
    {
      ...hr,
      test: (_, signal) =>
        new Promise(() => {
          signal.addEventListener('abort', () => (aborted = true));
        }),
    },
    {},
    10,
  );
  expect(failure).toMatchObject({ code: 'UNREACHABLE' });
  expect(aborted).toBe(true);
});

it('recognizes the error of a second copy of the package', () => {
  const error = Object.assign(new Error('INCOMPLETE'), {
    name: 'UserSyncSourceError',
    code: 'INCOMPLETE',
  });
  expect(describeFailure(error)).toMatchObject({
    code: 'INCOMPLETE',
    text: { key: 'connection.INCOMPLETE' },
  });
});
