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

const SERVER_ROOT = path.join('server', 'plugins.ts');

it('does not count a registration the unregister edit removes, whichever entry it imports', async () => {
  const root = await app({
    'client/plugins.ts': `import mail from '${MAIL}/client';\nexport default defineClientPlugins([mail()]);\n`,
    // `plugin unregister` also removes a registration through the plugin's `/server/plugin` entry.
    'server/plugins.ts': `import mail from '${MAIL}/server/plugin';\nexport default defineServerPlugins([mail]);\n`,
  });
  expect(await findPluginSourceReferences(root, [MAIL])).toEqual(new Map());
});

it('counts every import the unregister edit would leave in a composition root', async () => {
  // A second default import the array does not use stays behind once the registration is removed.
  const unusedDefault = await app({
    'server/plugins.ts': `import mail from '${MAIL}/server';\nimport legacyMail from '${MAIL}/server';\nexport default defineServerPlugins([mail]);\n`,
  });
  expect(await findPluginSourceReferences(unusedDefault, [MAIL])).toEqual(
    new Map([[MAIL, [SERVER_ROOT]]]),
  );

  const withOptions = await app({
    'server/plugins.ts': `import mail from '${MAIL}/server';\nimport { mailOptions } from '${MAIL}/server';\nexport default defineServerPlugins([mail(mailOptions)]);\n`,
    // Outside a composition root, even a default entry import is a reference.
    'server/routes/mail.ts': `import mail from '${MAIL}/server';\nexport { mail };`,
  });
  expect(await findPluginSourceReferences(withOptions, [MAIL])).toEqual(
    new Map([[MAIL, [SERVER_ROOT, path.join('server', 'routes', 'mail.ts')]]]),
  );
});
