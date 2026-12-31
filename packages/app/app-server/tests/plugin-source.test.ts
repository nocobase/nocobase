// @vitest-environment node

import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { resolvePluginSource } from '../src/plugins/index.js';

const OWN = '@nocobase/app-plugin-import-export';
const ACME = '@acme/app-plugin-reports';

describe('resolvePluginSource', () => {
  let root: string;
  let appRoot: string;

  beforeEach(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), 'plugin-source-'));
    appRoot = path.join(root, 'packages', 'templates', 'app');
    await mkdir(appRoot, { recursive: true });
  });
  afterEach(() => rm(root, { recursive: true, force: true }));

  const packageAt = async (directory: string) => {
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, 'package.json'), '{}');
    return directory;
  };
  /** Links the package into a `node_modules`, as pnpm links a workspace package. */
  const link = async (packageName: string, target: string, from = appRoot) => {
    const file = path.join(from, 'node_modules', packageName);
    await mkdir(path.dirname(file), { recursive: true });
    await symlink(target, file, 'dir');
  };
  const source = (packageName: string, manifest: unknown = {}) =>
    resolvePluginSource({ appRoot, manifest, packageName });

  it.each([OWN, ACME])(
    'takes %s in the application as custom, whatever its scope',
    async (name) => {
      await link(name, await packageAt(path.join(appRoot, 'packages', 'own')));
      expect(await source(name)).toBe('custom');
    },
  );

  it('finds the application’s own package linked in a node_modules above it', async () => {
    await link(OWN, await packageAt(path.join(appRoot, 'packages/own')), root);
    expect(await source(OWN)).toBe('custom');
  });

  it('follows a linked application directory', async () => {
    await link(OWN, await packageAt(path.join(appRoot, 'packages', 'own')));
    const linked = path.join(root, 'linked');
    await symlink(appRoot, linked, 'dir');
    expect(
      await resolvePluginSource({
        appRoot: linked,
        manifest: {},
        packageName: OWN,
      }),
    ).toBe('custom');
  });

  it('goes by scope for a workspace package outside the application', async () => {
    for (const name of [OWN, ACME])
      await link(name, await packageAt(path.join(root, 'packages', name)));
    const manifest = {
      dependencies: { [OWN]: 'workspace:*', [ACME]: 'workspace:*' },
    };
    expect(await source(OWN, manifest)).toBe('official');
    expect(await source(ACME, manifest)).toBe('third-party');
  });

  it('goes by scope for a package installed in the application’s node_modules', async () => {
    const store = path.join(appRoot, 'node_modules', '.pnpm');
    for (const name of [OWN, ACME])
      await link(name, await packageAt(path.join(store, name)));
    expect(await source(OWN)).toBe('official');
    expect(await source(ACME)).toBe('third-party');
  });

  it.each(['dependencies', 'devDependencies'])(
    'takes a file: directory in the application as custom though pnpm copies it, in %s',
    async (field) => {
      await packageAt(path.join(appRoot, 'packages', 'own'));
      await packageAt(path.join(appRoot, 'node_modules', OWN));
      expect(
        await source(OWN, { [field]: { [OWN]: 'file:packages/own' } }),
      ).toBe('custom');
      // A directory beside the application, and a tarball kept in it, are not its source.
      await packageAt(path.join(root, 'outside'));
      await writeFile(path.join(appRoot, 'own.tgz'), '');
      for (const range of ['file:../../../outside', 'file:own.tgz'])
        expect(await source(OWN, { [field]: { [OWN]: range } })).toBe(
          'official',
        );
    },
  );

  it('reads only what the build recorded in a deployment', async () => {
    // Vendored into the deployment, which would look like the application's own.
    await packageAt(path.join(appRoot, 'vendor', OWN));
    const dependencies = { [OWN]: `file:vendor/${OWN}` };
    const built = (pluginSources?: unknown) => ({
      dependencies,
      nocobase: { builtAt: '2026-12-22T00:00:00.000Z', pluginSources },
    });

    expect(await source(OWN, built({ [OWN]: 'official' }))).toBe('official');
    expect(await source(OWN, built({ [OWN]: 'custom' }))).toBe('custom');
    for (const recorded of [undefined, {}, { [OWN]: 'other' }])
      expect(await source(OWN, built(recorded))).toBe('unknown');
  });
});
