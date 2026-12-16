import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { findPluginSourceReferences } from '@nocobase/app-server/plugins';
import { afterEach, expect, it } from 'vitest';
import { checkRetainedPluginReferences } from '../src/lib/plugin-references.ts';
import { planPluginUnregistration } from '../src/lib/plugin-registration.ts';

const packageName = '@acme/app-plugin-widget';
const roots: string[] = [];

afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { force: true, recursive: true })),
  );
});

async function checkSource(file: string, source: string): Promise<void> {
  const appRoot = await mkdtemp(path.join(os.tmpdir(), 'nb-plugin-reference-'));
  roots.push(appRoot);
  await mkdir(path.join(appRoot, 'client'));
  await writeFile(path.join(appRoot, 'package.json'), '{}');
  await writeFile(path.join(appRoot, 'client', file), source);
  const plan = await planPluginUnregistration({ appRoot, packageName });
  await checkRetainedPluginReferences(appRoot, plan);
}

it.each([
  `import type { Widget } from '${packageName}';`,
  `export type { Widget } from '${packageName}/client';`,
  `import type Widget = require('${packageName}');`,
])('allows unregistration with only a type reference in %s', async (source) => {
  await expect(checkSource('widget.ts', source)).resolves.toBeUndefined();
});

it.each([
  `import { type Widget } from '${packageName}';`,
  `export * from '${packageName}/client';`,
  `void import('${packageName}/client');`,
  `const Widget = require('${packageName}');`,
  `import Widget = require('${packageName}');`,
  `export import Widget = require('${packageName}');`,
])('blocks unregistration with a runtime reference in %s', async (source) => {
  await expect(checkSource('widget.ts', source)).rejects.toThrow(
    `still referenced by ${path.join('client', 'widget.ts')}`,
  );
});

it.each(['js', 'mjs', 'cjs'])(
  'checks retained references in JSX inside .%s files',
  async (extension) => {
    const file = `widget.${extension}`;
    const jsx = `const App = () => <div>${packageName}</div>;`;
    await expect(checkSource(file, jsx)).resolves.toBeUndefined();
    await expect(
      checkSource(file, `${jsx}\nvoid import('${packageName}/client');`),
    ).rejects.toThrow(`still referenced by ${path.join('client', file)}`);
  },
);

it('refuses exactly the plugins the plugins page finds still imported in the same application', async () => {
  const appRoot = await mkdtemp(path.join(os.tmpdir(), 'nb-plugin-reference-'));
  roots.push(appRoot);
  const plugin = (name: string) => `@acme/app-plugin-${name}`;
  const files: Record<string, string> = {
    'package.json': '{}',
    'client/plugins.ts': [
      `import alpha from '${plugin('alpha')}/client';`,
      `import beta from '${plugin('beta')}/client';`,
      `import { betaOptions } from '${plugin('beta')}/client';`,
      `export default defineClientPlugins([alpha(), beta(betaOptions)]);`,
    ].join('\n'),
    'server/plugins.ts': [
      `import alpha from '${plugin('alpha')}/server/plugin';`,
      `import gamma from '${plugin('gamma')}/server';`,
      `import oldGamma from '${plugin('gamma')}/server';`,
      `import delta from '${plugin('delta')}/server';`,
      `export default defineServerPlugins([alpha, gamma, delta]);`,
    ].join('\n'),
    'client/pages/delta.tsx': `import { useDelta } from '${plugin('delta')}/client';`,
  };
  for (const [file, text] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(appRoot, file)), { recursive: true });
    await writeFile(path.join(appRoot, file), text);
  }
  const names = ['alpha', 'beta', 'gamma', 'delta'].map(plugin);
  for (const name of names) {
    await mkdir(path.join(appRoot, 'node_modules', name), { recursive: true });
    await writeFile(
      path.join(appRoot, 'node_modules', name, 'package.json'),
      JSON.stringify({ name }),
    );
  }

  // What the App Foundation plugins page reads, for every plugin in one call.
  const page = await findPluginSourceReferences(appRoot, names);
  const cli = new Map<string, boolean>();
  for (const packageName of names) {
    const plan = await planPluginUnregistration({ appRoot, packageName });
    cli.set(
      packageName,
      await checkRetainedPluginReferences(appRoot, plan).then(
        () => false,
        () => true,
      ),
    );
  }

  expect(Object.fromEntries(cli)).toEqual(
    Object.fromEntries(names.map((name) => [name, page.has(name)])),
  );
  expect(Object.fromEntries(page)).toEqual({
    [plugin('beta')]: [path.join('client', 'plugins.ts')],
    [plugin('gamma')]: [path.join('server', 'plugins.ts')],
    [plugin('delta')]: [path.join('client', 'pages', 'delta.tsx')],
  });
});
