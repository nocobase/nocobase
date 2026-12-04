import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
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
