import { describe, expect, it } from 'vitest';

import { familyIdOf } from '../src/client/index.js';
import { hasCapability } from '../src/server/index.js';

describe('the integrations contract', () => {
  it.each([
    [undefined, undefined],
    [{}, undefined],
    [{ family: 'google' }, 'google'],
    [{ family: { id: 'acme', title: { key: 'acme', ns: 'my-app' } } }, 'acme'],
  ])('reads the family a form names (%j)', (form, family) => {
    expect(familyIdOf(form)).toBe(family);
  });

  it.each([
    [['issues', 'code'], 'code', true],
    [['issues'], 'code', false],
    [[], 'issues', false],
  ])(
    'tells whether a connection with %j has %s switched on',
    (capabilities, capability, on) => {
      expect(hasCapability({ capabilities }, capability)).toBe(on);
    },
  );
});
