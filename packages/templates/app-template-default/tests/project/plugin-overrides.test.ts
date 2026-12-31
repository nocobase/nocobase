// `client/overrides/` and `server/overrides/` hold the pages and API routes this application took over, and their
// `index.ts` modules are generated from them. `pnpm nocobase plugin eject --check` reports what this test does.
import path from 'node:path';

import { checkEjectedCopies } from '@nocobase/app-testing/cli';
import { expect, it } from 'vitest';

const appRoot = path.resolve(import.meta.dirname, '../..');

it('keeps the overrides, their registration modules and the installed plugins consistent', async () => {
  // Each problem is one line naming its file. `pnpm nocobase plugin eject --sync` regenerates the registrations.
  const { problems } = await checkEjectedCopies(appRoot);
  expect(problems.map(({ message }) => message)).toEqual([]);
});
