/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { supertest } from '@nocobase/test';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { Gateway } from '../gateway';
import { resolvePluginPublicFile } from '../gateway/plugin-public-file';

let root: string;
let plugin: string;

beforeAll(async () => {
  root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'plugin-public-files-')));
  plugin = path.join(root, 'workspace-plugin');
  const modules = path.join(root, 'node_modules');
  await mkdir(path.join(modules, '@example'), { recursive: true });
  await mkdir(path.join(plugin, 'dist/client'), { recursive: true });
  await mkdir(path.join(plugin, 'dist/client-v2'), { recursive: true });
  await mkdir(path.join(plugin, 'docs/images'), { recursive: true });
  await symlink(plugin, path.join(modules, '@example', 'example'), 'dir');
  await writeFile(path.join(plugin, 'package.json'), JSON.stringify({ name: '@example/example', nocobase: {} }));
  await writeFile(path.join(plugin, 'dist/client/index.js'), 'client bundle');
  await writeFile(path.join(plugin, 'dist/client-v2/chunk.js'), 'modern bundle');
  await writeFile(path.join(plugin, 'docs/images/icon.png'), 'icon');
  await writeFile(path.join(plugin, 'README.zh-CN.md'), 'plugin documentation');
  await symlink(path.join(plugin, 'package.json'), path.join(plugin, 'dist/client/config.json'));
  const unscoped = path.join(modules, 'example-plugin');
  await mkdir(unscoped);
  await writeFile(path.join(unscoped, 'package.json'), JSON.stringify({ name: 'example-plugin', nocobase: {} }));
  await writeFile(path.join(unscoped, 'CHANGELOG.md'), 'changes');
  const dependency = path.join(modules, 'ordinary-dependency');
  await mkdir(dependency);
  await writeFile(path.join(dependency, 'package.json'), JSON.stringify({ name: 'ordinary-dependency' }));
  await writeFile(path.join(dependency, 'README.md'), 'dependency documentation');
  vi.stubEnv('NODE_MODULES_PATH', modules);
  vi.stubEnv('PLUGIN_STATICS_PATH', '/console/static/plugins/');
});

afterAll(async () => {
  vi.unstubAllEnvs();
  await rm(root, { recursive: true, force: true });
});

it.each(['dist/client/index.js', 'dist/client-v2/chunk.js', 'README.zh-CN.md', 'docs/images/icon.png'])(
  'resolves the public plugin file %s',
  async (asset) => {
    expect(await resolvePluginPublicFile('@example/example/' + asset)).toBe(path.join(plugin, asset));
  },
);

it.each(['package.json', 'dist/client', 'dist/client/config.json', 'dist/client/missing.js'])(
  'rejects non-public, directory, linked or missing files: %s',
  async (asset) => {
    expect(await resolvePluginPublicFile('@example/example/' + asset)).toBeUndefined();
  },
);

it('serves documentation from an unscoped plugin', async () => {
  const response = await supertest
    .agent(Gateway.getInstance().getCallback())
    .get('/console/static/plugins/example-plugin/CHANGELOG.md');
  expect(response.status).toBe(200);
  expect(response.text).toBe('changes');
});

it('does not expose a dependency merely because it is installed', async () => {
  expect(await resolvePluginPublicFile('ordinary-dependency/README.md')).toBeUndefined();
});

it('rejects invalid package identifiers before accessing the filesystem', async () => {
  expect(await resolvePluginPublicFile('../README.md')).toBeUndefined();
  expect(await resolvePluginPublicFile('@example/../README.md')).toBeUndefined();
});

it('serves the public file and returns a terminal 404 for a private file', async () => {
  const client = supertest.agent(Gateway.getInstance().getCallback());
  const prefix = '/console/static/plugins/@example/example';
  await client.get(prefix + '/dist/client/index.js').expect(200, 'client bundle');
  await client.get(prefix + '/package.json').expect(404, '');
});
