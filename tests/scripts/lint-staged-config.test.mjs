import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import config from '../../lint-staged.config.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const commands = (files) =>
  config['*'](files.map((file) => path.join(root, file)));
test('runs Oxlint in each package and formats from the root', () => {
  const defaultFile = 'packages/templates/app-template-default/client/app.ts';
  const cliFile = 'packages/tools/create-app/src/create.ts';
  const [lintDefault, lintCli, format] = commands([defaultFile, cliFile]);
  assert.equal(
    lintDefault,
    `pnpm --dir "${path.join(root, 'packages/templates/app-template-default')}" exec oxlint --type-aware --deny-warnings --fix --no-error-on-unmatched-pattern "${path.join(root, defaultFile)}"`,
  );
  assert.ok(
    lintCli.startsWith(
      `pnpm --dir "${path.join(root, 'packages/tools/create-app')}" exec oxlint `,
    ),
  );
  assert.ok(lintCli.includes(path.join(root, cliFile)));
  assert.match(format, /^prettier --write /u);
});
