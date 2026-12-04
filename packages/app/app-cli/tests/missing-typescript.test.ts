import { execFile } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterEach, expect, it } from 'vitest';

const run = promisify(execFile);
const packageRoot = path.resolve(import.meta.dirname, '..');
const created: string[] = [];

afterEach(async () => {
  await Promise.all(
    created
      .splice(0)
      .map((directory) => rm(directory, { force: true, recursive: true })),
  );
});

const CLIENT_SOURCE = `import {
  defineClientPlugins,
  type AppClientPlugins,
} from '@nocobase/app-client/plugins';

const clientPlugins: AppClientPlugins = defineClientPlugins([]);

export default clientPlugins;
`;

const SERVER_SOURCE = `import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';

const serverPlugins: AppServerPlugins = defineServerPlugins([]);

export default serverPlugins;
`;

/** An application with a plugin installed and deliberately no TypeScript of its own. */
async function createApp(): Promise<string> {
  const appRoot = await mkdtemp(path.join(os.tmpdir(), 'nb3-no-ts-'));
  created.push(appRoot);
  await writeFile(
    path.join(appRoot, 'package.json'),
    `${JSON.stringify({ name: 'demo-app', nocobase: { plugins: {} } }, null, 2)}\n`,
  );
  await mkdir(path.join(appRoot, 'client'), { recursive: true });
  await mkdir(path.join(appRoot, 'server'), { recursive: true });
  await writeFile(path.join(appRoot, 'client', 'plugins.ts'), CLIENT_SOURCE);
  await writeFile(path.join(appRoot, 'server', 'plugins.ts'), SERVER_SOURCE);

  const pluginDirectory = path.join(
    appRoot,
    'node_modules',
    '@nocobase',
    'app-plugin-audit-log',
  );
  await mkdir(pluginDirectory, { recursive: true });
  await writeFile(
    path.join(pluginDirectory, 'package.json'),
    JSON.stringify({
      exports: {
        './cli': './cli/index.js',
        './client': './client/index.js',
        './server': './server/index.js',
      },
      name: '@nocobase/app-plugin-audit-log',
      version: '1.0.0',
    }),
  );
  return appRoot;
}

it('registers all three plugin entries in an application without TypeScript', async () => {
  const appRoot = await createApp();
  const packageName = '@nocobase/app-plugin-audit-log';
  // Use Node's own loader with the fixture as cwd and no Vitest module lookup paths.
  const script = `
    const { applyPluginRegistration, planPluginRegistration } = await import(${JSON.stringify(path.join(packageRoot, 'src/lib/plugin-registration.ts'))});
    const appRoot = process.cwd();
    const plan = await planPluginRegistration({
      appRoot,
      dependencyRange: '^1.0.0',
      packageName: ${JSON.stringify(packageName)},
      pluginDirectory: 'node_modules/@nocobase/app-plugin-audit-log',
    });
    await applyPluginRegistration(appRoot, plan);
  `;
  await run(process.execPath, ['--input-type=module', '-e', script], {
    cwd: appRoot,
    env: { ...process.env, NODE_PATH: '' },
  });

  const manifest = JSON.parse(
    await readFile(path.join(appRoot, 'package.json'), 'utf8'),
  ) as { dependencies: Record<string, string> };
  expect(manifest.dependencies[packageName]).toBe('^1.0.0');
  for (const [entry, registration] of [
    ['cli', /defineCliPlugins\(\[\s*auditLog,/u],
    ['client', /defineClientPlugins\(\[\s*auditLog\(\),/u],
    ['server', /defineServerPlugins\(\[\s*auditLog,/u],
  ] as const) {
    const source = await readFile(
      path.join(appRoot, entry, 'plugins.ts'),
      'utf8',
    );
    expect(source).toContain(`import auditLog from '${packageName}/${entry}';`);
    expect(source).toMatch(registration);
  }
});
