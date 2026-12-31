import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { resolveFrom } from '../../scripts/check-openapi-app.mjs';
import {
  runOpenApiCheck,
  templateTargets,
} from '../../scripts/check-openapi.mjs';

function cleanInspection() {
  return {
    routes: [{}, {}],
    problems: [],
    document: {
      paths: { '/api/users': { get: { operationId: 'usersListUsers' } } },
    },
  };
}

test('fails the run and lists the problems of each failing application', async () => {
  const failing = cleanInspection();
  failing.problems.push({
    message: 'GET /api/undeclared: missing describeRoute().',
    fix: 'Declare the route.',
  });
  const inspections = new Map([
    ['clean', cleanInspection()],
    ['failing', failing],
  ]);
  const logged = [];
  const errors = [];
  const code = await runOpenApiCheck(
    [
      { name: 'clean', appDir: '/apps/clean' },
      { name: 'failing', appDir: '/apps/failing' },
      { name: 'broken', appDir: '/apps/broken' },
    ],
    {
      inspect: async ({ name }) => {
        if (name === 'broken') throw new Error('the application did not start');
        return inspections.get(name);
      },
      log: (line) => logged.push(line),
      error: (line) => errors.push(line),
    },
  );

  assert.equal(code, 1);
  assert.ok(logged.includes('  ok: 2 routes, 1 documented operations'));
  assert.ok(errors.includes('  failing: 1 problem'));
  assert.ok(
    errors.includes('    GET /api/undeclared: missing describeRoute().'),
  );
  assert.ok(errors.includes('      Fix: Declare the route.'));
  assert.ok(
    errors.includes(
      '    could not build the document: the application did not start',
    ),
  );
});

test('passes when every application is clean', async () => {
  const code = await runOpenApiCheck(
    [{ name: 'clean', appDir: '/apps/clean' }],
    {
      inspect: async () => cleanInspection(),
      log: () => undefined,
      error: () => undefined,
    },
  );
  assert.equal(code, 0);
});

test('checks the default application template', () => {
  const root = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
  assert.deepEqual(
    templateTargets().map(({ name, appDir }) => [
      name,
      path.relative(root, appDir),
    ]),
    [['default', 'packages/templates/app-template-default']],
  );
});

test('resolves a package from the application directory through its exports', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'check-openapi-resolve-'));
  try {
    const packageDir = path.join(root, 'node_modules/@scope/lib');
    await mkdir(packageDir, { recursive: true });
    await writeFile(
      path.join(packageDir, 'package.json'),
      JSON.stringify({
        name: '@scope/lib',
        exports: {
          '.': { types: './index.d.ts', import: './index.ts' },
          './server': {
            types: './server.d.ts',
            node: { import: './server.ts' },
          },
        },
      }),
    );
    const appDir = path.join(root, 'apps/app');
    await mkdir(appDir, { recursive: true });

    assert.equal(
      fileURLToPath(resolveFrom(appDir, '@scope/lib')),
      path.join(packageDir, 'index.ts'),
    );
    assert.equal(
      fileURLToPath(resolveFrom(appDir, '@scope/lib/server')),
      path.join(packageDir, 'server.ts'),
    );
    assert.throws(
      () => resolveFrom(appDir, '@scope/lib/missing'),
      /does not export \.\/missing/,
    );
    assert.throws(
      () => resolveFrom(appDir, '@scope/absent'),
      /Cannot resolve @scope\/absent/,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
