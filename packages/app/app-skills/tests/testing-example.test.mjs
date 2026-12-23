import { spawnSync } from 'node:child_process';
import { mkdtempSync, symlinkSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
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

it('scaffolds a shared package with the Default application tooling', ({
  onTestFinished,
}) => {
  const root = mkdtempSync(path.join(tmpdir(), 'shared-package-'));
  onTestFinished(() => rmSync(root, { recursive: true, force: true }));
  symlinkSync(
    path.join(defaultTemplate, 'node_modules'),
    path.join(root, 'node_modules'),
    'junction',
  );
  const result = spawnSync(
    process.execPath,
    [
      path.join(
        packageRoot,
        'skills/nocobase-app-development/scripts/create-internal-package.mjs',
      ),
    ],
    { cwd: root, encoding: 'utf8' },
  );
  expect(result.status, result.stderr).toBe(0);
  const shared = path.join(root, 'packages/shared');
  const pkg = JSON.parse(
    readFileSync(path.join(shared, 'package.json'), 'utf8'),
  );
  expect(pkg.devDependencies['oxlint-tsgolint']).toBeTruthy();
  expect(pkg.scripts.lint).toContain('oxlint --type-aware');
  expect(readFileSync(path.join(shared, 'oxlint.config.ts'), 'utf8')).toContain(
    '@nocobase/dev-config/oxlint',
  );
});
