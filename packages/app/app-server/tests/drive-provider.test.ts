import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import {
  applyConfigStoreChanges,
  type ConfigChange,
  type ConfigStoreSnapshot,
  type ConfigStoreValue,
} from '@nocobase/config';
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

it('applies disks added, changed, removed and made default without a restart', async () => {
  const { app, config, provider, store } = await runtimeManaged();
  try {
    const manager = app.container.resolve(driveManagerToken);
    const local = manager.use();
    const change = async (changes: readonly ConfigChange[]) =>
      expect(
        await config.update(changes, {
          expectedRevision: config.status().revision,
        }),
      ).toMatchObject({ takesEffect: 'now' });
    await change([
      { op: 'set', path: 'drive.disks.photos', value: photos },
      { op: 'set', path: 'drive.default', value: 'photos' },
    ]);
    expect(existsSync(app.paths.storage('uploads/photos'))).toBe(true);
    expect(app.container.resolve(driveManagerToken)).toBe(manager);
    expect(manager.use('local')).toBe(local);
    const before = manager.use();
    await before.put('image.txt', 'stored');
    expect(existsSync(app.paths.storage('uploads/photos/image.txt'))).toBe(
      true,
    );

    await change([
      {
        op: 'set',
        path: 'drive.disks.photos.location',
        value: 'storage/uploads/pictures',
      },
      { op: 'set', path: 'drive.disks.photos.maxFileSizeMb', value: 3 },
    ]);
    expect(manager.getUploadLimit()).toEqual({ maxFileSizeMb: 3 });
    await manager.use().put('image.txt', 'moved');
    expect(existsSync(app.paths.storage('uploads/pictures/image.txt'))).toBe(
      true,
    );
    expect(await before.get('image.txt')).toBe('stored');

    await change([
      { op: 'unset', path: 'drive.default' },
      { op: 'unset', path: 'drive.disks.photos' },
    ]);
    expect(manager.use()).toBe(local);
    expect(() => manager.use('photos')).toThrow('is not configured');

    // Another instance adds a disk; a file recorded on it is read before this one hears of the change.
    store.add({ 'drive.disks.remote': { ...photos } });
    expect(() => manager.use('remote')).toThrow('is not configured');
    const remote = await manager.useRecorded('remote');
    await remote.put('file.txt', 'elsewhere');
    expect(await remote.get('file.txt')).toBe('elsewhere');
  } finally {
    await provider.shutdown();
  }
});

it('recovers from an unusable default disk once a usable one is chosen', async () => {
  const { app, config, provider } = await runtimeManaged({ default: 's3' });
  try {
    const manager = app.container.resolve(driveManagerToken);
    expect(() => manager.use()).toThrow('Drive disk "s3" is not configured.');
    await config.update(
      [{ op: 'set', path: 'drive.default', value: 'local' }],
      { expectedRevision: config.status().revision },
    );
    expect(manager.use()).toBe(manager.use('local'));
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

const photos = {
  driver: 'fs',
  visibility: 'private',
  location: 'storage/uploads/photos',
};

/** A booted Drive over a shared store another instance can write behind this one's back. */
async function runtimeManaged(overrides: Partial<AppDriveConfig> = {}) {
  const drive: AppDriveConfig = {
    default: 'local',
    disks: {
      local: { driver: 'fs', visibility: 'private', location: root },
      s3: {
        driver: 's3',
        bucket: '',
        region: 'us-east-1',
        visibility: 'private',
      },
    },
    ...overrides,
  };
  const app = await application(drive);
  const config = app.config as AppConfig;
  registerDriveConfig(config, app.paths.storageDir);
  config.defineSections(new Map([['drive', defineDriveConfig(drive).rules!]]));
  let snapshot: ConfigStoreSnapshot = { revision: '1', entries: {} };
  const commit = (entries: ConfigStoreSnapshot['entries']) =>
    (snapshot = { revision: String(Number(snapshot.revision) + 1), entries });
  const provider = new DriveProvider(app);
  provider.register();
  await config.attachStore({
    name: 'test',
    shared: true,
    read: async () => snapshot,
    write: async (changes) =>
      commit(applyConfigStoreChanges(snapshot.entries, changes)),
  });
  await provider.boot();
  return {
    app,
    config,
    provider,
    store: {
      add: (values: Record<string, ConfigStoreValue>) =>
        commit(
          applyConfigStoreChanges(
            snapshot.entries,
            Object.entries(values).flatMap(([base, value]) =>
              Object.entries(value as Record<string, ConfigStoreValue>).map(
                ([key, leaf]) => ({
                  op: 'set' as const,
                  path: `${base}.${key}`,
                  value: leaf,
                }),
              ),
            ),
          ),
        ),
    },
  };
}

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
