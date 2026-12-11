// @vitest-environment node

import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { afterEach, expect, it } from 'vitest';

import { findPluginSourceReferences } from '../src/plugins/index.js';

const MAIL = '@nocobase/app-plugin-mail';
const roots: string[] = [];
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});

async function app(files: Record<string, string>): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), 'nb-source-references-'));
  roots.push(root);
  for (const [file, text] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), text);
  }
  return root;
}

it('does not count the registration in a composition root, but counts anything else it imports there', async () => {
  const registrationOnly = await app({
    'server/plugins.ts': `import mail from '${MAIL}/server';\nexport default [mail];`,
  });
  expect(await findPluginSourceReferences(registrationOnly, [MAIL])).toEqual(
    new Map(),
  );

  const withOptions = await app({
    'server/plugins.ts': `import mail from '${MAIL}/server';\nimport { mailOptions } from '${MAIL}/server';\nexport default [mail(mailOptions)];`,
    // Outside a composition root, even a default entry import is a reference.
    'server/routes/mail.ts': `import mail from '${MAIL}/server';\nexport { mail };`,
  });
  expect(await findPluginSourceReferences(withOptions, [MAIL])).toEqual(
    new Map([
      [
        MAIL,
        [
          path.join('server', 'plugins.ts'),
          path.join('server', 'routes', 'mail.ts'),
        ],
      ],
    ]),
  );
});
