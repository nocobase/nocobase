import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const packageRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const repoRoot = path.resolve(packageRoot, '../../..');
const verifier = path.join(
  packageRoot,
  'skills/nocobase-app-plugin-development/scripts/verify-testing-example.mjs',
);
const defaultTemplate = path.join(
  repoRoot,
  'packages/templates/app-template-default',
);

it('verifies the plugin development testing example in an isolated copy', () => {
  const result = spawnSync(process.execPath, [verifier, defaultTemplate], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: process.env,
  });
  if (result.error) throw result.error;
  expect(result.status, `${result.stdout ?? ''}\n${result.stderr ?? ''}`).toBe(
    0,
  );
}, 180_000);
