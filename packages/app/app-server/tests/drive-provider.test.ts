import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { createDriveManager, type AppDriveConfig } from '@nocobase/drive';
import { ServiceContainer } from '@nocobase/service-provider';
import { Hono } from 'hono';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { AppConfig, createAppPaths } from '../src/config/index.js';
import {
  defineDriveConfig,
  DriveProvider,
  driveManagerToken,
  registerDriveConfig,
} from '../src/drive/index.js';
import type { AppPluginApplication } from '../src/plugins/index.js';

let root: string;
beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'drive-provider-'));
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

it.each(['custom', 's3'])(
  'loads the %s factory through configuration and the shared token',
  async (name) => {
    const factory = vi.fn(
      () =>
        createDriveManager({
          default: 'local',
          disks: {
            local: {
              driver: 'fs',
              location: path.join(root, name),
              visibility: 'private',
            },
          },
        }).use().driver,
    );
    const drive: AppDriveConfig = {
      default: name,
      disks: {
        local: {
          driver: 'fs',
          location: path.join(root, 'local'),
          visibility: 'private',
        },
        s3: {
          driver: 's3',
          bucket: '',
          region: 'us-east-1',
          credentials: {},
          visibility: 'private',
        },
        [name]: factory,
      },
    };
    const app = await application(drive);
    await app.config.reload();
    expect(app.config.get<AppDriveConfig>('drive')!.disks[name]).toBe(factory);
    const provider = new DriveProvider(app);
    provider.register();
    await provider.boot();
    expect(app.container.resolveIfCreated(driveManagerToken)).toBeUndefined();
    expect(existsSync(path.join(root, 'local'))).toBe(true);
    expect(existsSync(path.join(root, name))).toBe(false);

    const manager = app.container.resolve(driveManagerToken);
    expect(factory).not.toHaveBeenCalled();
    expect(app.container.resolve(driveManagerToken)).toBe(manager);
    const disk = manager.use();
    await disk.put('hello.txt', 'hello');
    expect(await manager.use(name).get('hello.txt')).toBe('hello');
    expect(manager.use(name)).toBe(disk);
    expect(factory).toHaveBeenCalledOnce();

    if (name === 'custom') {
      expect(() => manager.use('s3')).toThrow();
      expect(app.config.get<AppDriveConfig>('drive')!.disks.s3).toEqual(
        drive.disks.s3,
      );
    }
    await provider.shutdown();
  },
);

it('captures the stored default after registration and keeps deployment disks protected', async () => {
  const drive: AppDriveConfig = {
    default: 'local',
    disks: {
      local: { driver: 'fs', visibility: 'private', location: root },
      inherited: {
        driver: 'fs',
        visibility: 'private',
        location: 'storage/uploads/inherited',
      },
    },
  };
  const app = await application(drive);
  const config = app.config as AppConfig;
  registerDriveConfig(config, app.paths.storageDir);
  config.defineSections(
    new Map([
      ['drive', defineDriveConfig(drive, { protected: ['archive'] }).rules!],
    ]),
  );
  const provider = new DriveProvider(app);
  provider.register();
  await config.attachStore({
    name: 'test',
    shared: false,
    read: async () => ({
      revision: '1',
      entries: {
        'drive.default': 'photos',
        'drive.disks.inherited.visibility': 'public',
        'drive.disks.photos.driver': 'fs',
        'drive.disks.photos.visibility': 'private',
        'drive.disks.photos.location': 'storage/uploads/photos',
      },
    }),
    write: async () => {
      throw new Error('Unexpected write');
    },
  });
  await provider.boot();
  try {
    expect(existsSync(app.paths.storage('uploads/inherited'))).toBe(true);
    expect(config.namedEntries()[0].protected).toEqual(['local', 'archive']);
    await expect(
      config.update(
        [{ op: 'set', path: 'drive.disks.archive', value: drive.disks.local }],
        { expectedRevision: '1', dryRun: true },
      ),
    ).rejects.toMatchObject({ code: 'CONFIG_PATH_NOT_WRITABLE' });
    const disk = app.container.resolve(driveManagerToken).use();
    await disk.put('image.txt', 'stored');
    expect(existsSync(app.paths.storage('uploads/photos/image.txt'))).toBe(
      true,
    );
    expect(await disk.get('image.txt')).toBe('stored');
    await disk.delete('image.txt');
  } finally {
    await provider.shutdown();
  }
});

it('boots with only a factory and never creates an unused driver during shutdown', async () => {
  const factory = vi.fn(() => {
    throw new Error('Unused driver.');
  });
  const app = await application({
    default: 'custom',
    disks: { custom: factory },
  });
  const provider = new DriveProvider(app);
  provider.register();
  await provider.boot();
  await provider.shutdown();
  expect(factory).not.toHaveBeenCalled();
  expect(app.container.resolveIfCreated(driveManagerToken)).toBeUndefined();
});

async function application(
  drive: AppDriveConfig,
): Promise<AppPluginApplication> {
  const config = new AppConfig();
  await config.loadAll();
  config.mergeDefaults({ drive });
  return {
    appName: 'test',
    publicBasePath: '',
    config,
    paths: createAppPaths({ rootDir: root }),
    router: new Hono(),
    container: new ServiceContainer(),
  };
}
