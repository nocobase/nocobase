#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { cp, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dependencyRoot = process.argv[2];
if (!dependencyRoot || process.argv.length !== 3) {
  console.error(
    'Usage: node verify-testing-example.mjs <installed-app-directory>',
  );
  process.exitCode = 1;
} else {
  const root = path.resolve(dependencyRoot);
  const require = createRequire(path.join(root, 'package.json'));
  const scratch = await mkdtemp(
    path.join(tmpdir(), 'nocobase-plugin-example-'),
  );
  try {
    const source = fileURLToPath(
      new URL('../assets/testing-example/', import.meta.url),
    );
    await cp(source, scratch, {
      recursive: true,
      filter: (entry) =>
        !['node_modules', 'storage'].includes(path.basename(entry)),
    });
    // The package omits .gitignore. Keep lint from walking the linked application's dependencies.
    await writeFile(path.join(scratch, '.gitignore'), 'node_modules/\nstorage/\n');
    await symlink(
      path.join(root, 'node_modules'),
      path.join(scratch, 'node_modules'),
      'dir',
    );
    // Point the fixture's second source root at the installed app without copying its components.
    const configPath = path.join(scratch, 'tsconfig.json');
    const config = JSON.parse(await readFile(configPath, 'utf8'));
    config.compilerOptions.rootDirs = ['client', path.join(root, 'client')];
    await writeFile(configPath, JSON.stringify(config));
    let oxlint;
    try {
      require.resolve('oxlint-tsgolint/package.json');
      oxlint = require.resolve('oxlint/package.json');
    } catch (error) {
      if (error.code !== 'MODULE_NOT_FOUND') throw error;
    }
    const lint = oxlint
      ? [path.join(path.dirname(oxlint), 'bin/oxlint'), '--type-aware', '--deny-warnings']
      : [path.join(path.dirname(require.resolve('eslint/package.json')), 'bin/eslint.js'), '.', '--max-warnings', '0'];
    if (!oxlint) {
      // Installed applications can still use the legacy ESLint preset.
      await writeFile(
        path.join(scratch, 'eslint.config.js'),
        "import { createClientLibraryConfig } from '@nocobase/dev-config/eslint';\nexport default createClientLibraryConfig({ tsconfigRootDir: import.meta.dirname });\n",
      );
    }
    const commands = [
      ['lint', ...lint],
      [
        'typecheck',
        path.join(
          path.dirname(require.resolve('typescript/package.json')),
          'bin/tsc',
        ),
        '--noEmit',
      ],
      [
        'node tests',
        path.join(
          path.dirname(require.resolve('vitest/package.json')),
          'vitest.mjs',
        ),
        'run',
        '--project',
        'node',
      ],
      [
        'client tests',
        path.join(
          path.dirname(require.resolve('vitest/package.json')),
          'vitest.mjs',
        ),
        'run',
        '--project',
        'client',
      ],
    ];
    for (const [label, executable, ...args] of commands) {
      console.log(`\nChecking plugin example: ${label}`);
      const result = spawnSync(process.execPath, [executable, ...args], {
        cwd: scratch,
        stdio: 'inherit',
        env: process.env,
      });
      if (result.error) throw result.error;
      if (result.status !== 0)
        throw new Error(`${label} failed (${result.signal ?? result.status}).`);
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}
