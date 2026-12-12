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
import { getDepPkgPath, getPackageDirByExposeUrl, getPackageFilePath } from '../plugin-manager/clientStaticUtils';

let root: string;
let plugin: string;

beforeAll(async () => {
  root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'plugin-public-files-')));
  plugin = path.join(root, 'plugins', 'workspace-plugin');
  vi.stubEnv('PLUGIN_PATH', path.join(root, 'plugins'));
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
  await symlink('index.js', path.join(plugin, 'dist/client/alias.js'));
  await writeFile(path.join(plugin, 'dist/client/bundle.txt'), 'export default 1;');
  await symlink('bundle.txt', path.join(plugin, 'dist/client/module.js'));
  await symlink(path.join(plugin, 'dist/client-v2/chunk.js'), path.join(plugin, 'dist/client/wrong-lane.js'));
  await symlink('icon.png', path.join(plugin, 'docs/images/alias.png'));
  const unscoped = path.join(modules, 'example-plugin');
  await mkdir(unscoped);
  await writeFile(
    path.join(unscoped, 'package.json'),
    JSON.stringify({ name: 'example-plugin', dependencies: { '@nocobase/server': '2.x' } }),
  );
  await mkdir(path.join(unscoped, 'dist/client'), { recursive: true });
  await writeFile(path.join(unscoped, 'dist/client/index.js'), 'custom bundle');
  const alias = path.join(modules, 'installed-alias');
  await mkdir(path.join(alias, 'dist/client'), { recursive: true });
  await writeFile(path.join(alias, 'package.json'), JSON.stringify({ name: 'original-plugin', nocobase: {} }));
  await writeFile(path.join(alias, 'dist/client/index.js'), 'alias bundle');
  await writeFile(path.join(alias, 'README.md'), 'alias documentation');
  await writeFile(path.join(unscoped, 'CHANGELOG.md'), 'changes');
  vi.stubEnv('APPEND_PRESET_LOCAL_PLUGINS', 'example-plugin');
  const dayjs = path.join(modules, 'dayjs');
  await mkdir(dayjs);
  await writeFile(path.join(dayjs, 'package.json'), JSON.stringify({ name: 'dayjs', version: '1.0.0' }));
  const external = path.join(root, 'untrusted');
  await mkdir(external);
  await writeFile(path.join(external, 'package.json'), JSON.stringify({ name: 'external', nocobase: {} }));
  await writeFile(path.join(external, 'README.md'), 'private document');
  await symlink(external, path.join(modules, 'external'), 'dir');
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
    expect((await resolvePluginPublicFile('@example/example/' + asset))?.path).toBe(path.join(plugin, asset));
  },
);

it.each([
  'package.json',
  'dist/client',
  'dist/client/config.json',
  'dist/client/wrong-lane.js',
  'dist/client/missing.js',
])('rejects non-public, directory, linked or missing files: %s', async (asset) => {
  expect(await resolvePluginPublicFile('@example/example/' + asset)).toBeUndefined();
});

it('serves a configured custom plugin without optional metadata', async () => {
  await supertest
    .agent(Gateway.getInstance().getCallback())
    .get('/console/static/plugins/example-plugin/dist/client/index.js')
    .expect(200, 'custom bundle');
  const response = await supertest
    .agent(Gateway.getInstance().getCallback())
    .get('/console/static/plugins/example-plugin/CHANGELOG.md');
  expect(response.status).toBe(200);
  expect(response.text).toBe('changes');
});

it('does not expose a dependency merely because it is installed', async () => {
  expect(await resolvePluginPublicFile('ordinary-dependency/README.md')).toBeUndefined();
});

it('loads public files by their installed alias', async () => {
  const client = supertest.agent(Gateway.getInstance().getCallback());
  const prefix = '/console/static/plugins/installed-alias';
  await client.get(prefix + '/dist/client/index.js').expect(200, 'alias bundle');
  await client.get(prefix + '/README.md').expect(200, 'alias documentation');
  await client.get(prefix + '/package.json').expect(404);
});

it('requires the actual dayjs package for the manifest exception', async () => {
  const modules = path.join(root, 'aliased-modules');
  await mkdir(path.join(modules, 'dayjs'), { recursive: true });
  await writeFile(path.join(modules, 'dayjs/package.json'), JSON.stringify({ name: 'original-plugin' }));
  const original = process.env.NODE_MODULES_PATH;
  process.env.NODE_MODULES_PATH = modules;
  try {
    expect(await resolvePluginPublicFile('dayjs/package.json')).toBeUndefined();
  } finally {
    process.env.NODE_MODULES_PATH = original;
  }
});

it('serves public links with the media type of the requested filename', async () => {
  const url = '/console/static/plugins/@example/example/dist/client/module.js';
  const client = supertest.agent(Gateway.getInstance().getCallback());
  await client
    .get(url)
    .expect('Content-Type', /javascript/)
    .expect(200, 'export default 1;');
  await client
    .get(url)
    .set('Range', 'bytes=0-5')
    .expect('Content-Type', /javascript/)
    .expect(206, 'export');
});

it.each(['dayjs/package.json', '@example/example/README.zh-CN.md', 'example-plugin/CHANGELOG.md'])(
  'requires cache revalidation for %s',
  async (resource) => {
    await supertest
      .agent(Gateway.getInstance().getCallback())
      .get('/console/static/plugins/' + resource)
      .expect('Cache-Control', 'no-cache')
      .expect(200);
  },
);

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

it('serves only the explicitly public dependency manifest', async () => {
  const client = supertest.agent(Gateway.getInstance().getCallback());
  await client.get('/console/static/plugins/dayjs/package.json').expect(200, { name: 'dayjs', version: '1.0.0' });
  await client.get('/console/static/plugins/ordinary-dependency/package.json').expect(404);
});

it('rejects a linked package outside the configured plugin roots', async () => {
  expect(await resolvePluginPublicFile('external/README.md')).toBeUndefined();
});

it('keeps package lookup confined to valid names and resolves manifests hidden by exports', async () => {
  const exportsDir = path.join(root, 'node_modules', 'exports-only');
  await mkdir(exportsDir);
  const manifest = path.join(exportsDir, 'package.json');
  await writeFile(manifest, JSON.stringify({ name: 'exports-only', exports: './entry.js' }));
  await writeFile(path.join(exportsDir, 'entry.js'), '');
  expect(getDepPkgPath('exports-only', root)).toBe(manifest);
  expect(getDepPkgPath('dayjs', root)).toBe(path.join(root, 'node_modules', 'dayjs', 'package.json'));
  for (const name of ['', '.', '..', '%2e%2e']) {
    expect(() => getDepPkgPath(name, root)).toThrow('Invalid plugin package name');
    expect(() => getPackageDirByExposeUrl('/console/static/plugins/' + name)).toThrow();
  }
});

it('preserves path.join semantics for package file callers', () => {
  const packageDir = path.dirname(require.resolve('dayjs/package.json'));
  for (const filePath of ['locale/../package.json', '/package.json', 'locale\\en.js']) {
    expect(getPackageFilePath('dayjs', filePath)).toBe(path.join(packageDir, filePath));
  }
});

it('serves a linked public file using its checked target', async () => {
  const client = supertest.agent(Gateway.getInstance().getCallback());
  await client.get('/console/static/plugins/@example/example/dist/client/alias.js').expect(200, 'client bundle');
  expect((await resolvePluginPublicFile('@example/example/docs/images/alias.png'))?.path).toBe(
    path.join(plugin, 'docs/images/icon.png'),
  );
});

it('does not apply the plugin path filter to other routes', async () => {
  const client = supertest.agent(Gateway.getInstance().getCallback());
  await client.get('/example%5Cvalue/__umi/api/bundle-status').expect(200, 'ok');
});
