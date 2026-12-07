// `client/overrides/` and `server/overrides/` hold the plugin pages and API routes this application took over with
// `nocobase plugin eject`, and their `index.ts` modules are generated from them. They have to agree with each other and
// with the installed plugins, which is what `pnpm nocobase plugin eject --check` reports.
import path from 'node:path';

import { checkEjectedCopies } from '@nocobase/app-testing/cli';
import { expect, it } from 'vitest';

const appRoot = path.resolve(import.meta.dirname, '../..');

it('keeps the ejected copies, their registration modules and the installed plugins consistent', async () => {
  // Each problem is one line naming its file. A registration module edited by hand is repaired with
  // `pnpm nocobase plugin eject --sync`; a unit a plugin upgrade no longer declares needs its copy merged or removed.
  const { problems } = await checkEjectedCopies(appRoot);
  expect(problems.map(({ message }) => message)).toEqual([]);
});
