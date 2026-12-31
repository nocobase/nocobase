import path from 'node:path';
import { validateEjectableManifest } from '@nocobase/app-testing/cli';
import { expect, it } from 'vitest';

it('lists every page an application can take over, each a composition of the public page kit', async () => {
  expect(
    await validateEjectableManifest(path.resolve(import.meta.dirname, '../..')),
  ).toEqual([]);
});
