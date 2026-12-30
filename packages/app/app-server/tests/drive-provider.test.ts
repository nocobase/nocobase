import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import {
  applyConfigStoreChanges,
  type ConfigChange,
  type ConfigStoreSnapshot,
  type ConfigStoreValue,
  type ConfigValue,
} from '@nocobase/config';
import {
  createDriveDriverRegistry,
  createDriveManager,
  DriveDiskConfigError,
  type AppDriveConfig,
  type AppDriveDiskConfig,
  type DriveDiskSettings,
  type DriveDriverDefinition,
} from '@nocobase/drive';
import { ServiceContainer } from '@nocobase/service-provider';
import { Hono } from 'hono';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import {
  AppConfig,
  createAppPaths,
  namedEntryConfig,
  type NormalizedConfigVariant,
} from '../src/config/index.js';
import {
  defineDriveConfig,
  defineDriveDriverVariant,
  driveDriversToken,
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

it('changes only the size limit of a protected disk, whichever driver it has', async () => {
  const { app, config, provider } = await runtimeManaged(
    {
      disks: {
        local: { driver: 'fs', visibility: 'private', location: root },
        shelf: {
          driver: 'shelf',
          visibility: 'private',
          shelf: 'top',
        } as unknown as AppDriveDiskConfig,
      },
    },
    [
      defineDriveDriverVariant({
        driver: 'shelf',
        fields: [{ path: 'shelf', type: 'string', label: 'Shelf' }],
        parse: (entry) => entry as unknown as DriveDiskSettings,
      }),
    ],
    ['shelf'],
  );
  const set = (field: string, value: ConfigValue) =>
    config.update([{ op: 'set', path: `drive.disks.${field}`, value }], {
      expectedRevision: config.status().revision,
    });
  try {
    for (const [field, value] of [
      ['local', { driver: 'fs', visibility: 'private', location: root }],
      ['local.driver', 's3'],
      ['local.location', 'storage/uploads/other'],
      ['local.visibility', 'public'],
      ['local.url', 'https://files.example.com'],
      ['shelf.shelf', 'bottom'],
    ] as const)
      await expect(set(field, value)).rejects.toMatchObject({
        code: 'CONFIG_PATH_NOT_WRITABLE',
      });
    // `config set` chooses between config.yml and the store by this answer.
    expect(
      [
        'local',
        'local.location',
        'local.visibility',
        'shelf.shelf',
        'local.maxFileSizeMb',
        'shelf.maxFileSizeMb',
        'archive',
        'archive.visibility',
      ].filter((disk) => config.canWriteToStore(`drive.disks.${disk}`)),
    ).toEqual([
      'local.maxFileSizeMb',
      'shelf.maxFileSizeMb',
      'archive',
      'archive.visibility',
    ]);
    const manager = app.container.resolve(driveManagerToken);
    await manager.use('local').put('kept.txt', 'kept');
    for (const name of ['local', 'shelf']) {
      expect(await set(`${name}.maxFileSizeMb`, 7)).toMatchObject({
        takesEffect: 'now',
      });
      expect(manager.getUploadLimit(name)).toEqual({ maxFileSizeMb: 7 });
      const entry = namedEntryConfig(config, 'drive.disks').inspectOne(name)!;
      expect(entry).toMatchObject({ editable: true, deletable: false });
      expect(entry.readonlyFields).toContain('visibility');
      expect(entry.readonlyFields).not.toContain('maxFileSizeMb');
    }
    expect(await manager.use('local').get('kept.txt')).toBe('kept');
  } finally {
    await provider.shutdown();
  }
});

it('keeps the deployment directory of a disk whose other settings are changed at runtime', async () => {
  const location = path.join(root, 'elsewhere');
  const { app, config, provider } = await runtimeManaged({
    disks: {
      local: { driver: 'fs', visibility: 'private', location: root },
      archive: { driver: 'fs', visibility: 'private', location },
    },
  });
  try {
    const manager = app.container.resolve(driveManagerToken);
    await config.update(
      [{ op: 'set', path: 'drive.disks.archive.maxFileSizeMb', value: 7 }],
      { expectedRevision: config.status().revision },
    );
    expect(manager.getUploadLimit('archive')).toEqual({ maxFileSizeMb: 7 });
    await manager.use('archive').put('kept.txt', 'kept');
    expect(existsSync(path.join(location, 'kept.txt'))).toBe(true);
  } finally {
    await provider.shutdown();
  }
});

it('checks, seals and applies the disks of a driver a plugin adds', async () => {
  const shelf: DriveDriverDefinition = {
    driver: 'shelf',
    fields: [
      { path: 'shelf', type: 'string', label: 'Shelf', required: true },
      { path: 'access.pin', type: 'string', label: 'PIN', secret: true },
      {
        path: 'access.kind',
        type: 'string',
        label: 'Access',
        formOnly: { otherwise: 'open' },
      },
    ],
    parse(entry) {
      if (String(entry.shelf).includes('/'))
        throw new DriveDiskConfigError('shelf', 'Name a shelf, not a path.');
      return entry as unknown as DriveDiskSettings;
    },
    createDriver: (disk) =>
      createDriveDriverRegistry()
        .get('fs')!
        .createDriver({
          ...disk,
          driver: 'fs',
          location: path.join(root, 'shelves', Reflect.get(disk, 'shelf')),
        } as DriveDiskSettings),
  };
  const { app, config, provider } = await runtimeManaged({}, [
    defineDriveDriverVariant(shelf),
  ]);
  const add = (value: object) =>
    config.update(
      [{ op: 'set', path: 'drive.disks.attic', value: value as ConfigValue }],
      { expectedRevision: config.status().revision },
    );
  const attic = {
    driver: 'shelf',
    visibility: 'private',
    shelf: 'attic',
    access: { pin: 'fixture-pin' },
  };
  try {
    const remove = app.container.resolve(driveDriversToken).register(shelf);
    for (const [invalid, message] of [
      [{ ...attic, shelf: '../attic' }, 'Name a shelf, not a path.'],
      [{ ...attic, shelf: '' }, 'is required.'],
      [{ ...attic, visibility: 'open' }, 'must be an allowed value.'],
      [{ ...attic, driver: 'cupboard' }, 'a supported discriminator'],
      // A choice of the form alone is no part of the configuration.
      [{ ...attic, access: { kind: 'open' } }, 'entry or field'],
    ] as const)
      await expect(add(structuredClone(invalid))).rejects.toThrow(message);

    expect(await add(attic)).toMatchObject({ takesEffect: 'now' });
    expect(config.isSensitive('drive.disks.attic.access.pin')).toBe(true);
    const manager = app.container.resolve(driveManagerToken);
    await manager.use('attic').put('a.txt', 'a');
    expect(existsSync(path.join(root, 'shelves/attic/a.txt'))).toBe(true);
    remove();
    expect(app.container.resolve(driveDriversToken).get('shelf')).toBe(
      undefined,
    );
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
async function runtimeManaged(
  overrides: Partial<AppDriveConfig> = {},
  variants: readonly NormalizedConfigVariant[] = [],
  protectedDisks: readonly string[] = [],
) {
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
  registerDriveConfig(config, app.paths.storageDir, variants);
  config.defineSections(
    new Map([
      ['drive', defineDriveConfig(drive, { protected: protectedDisks }).rules!],
    ]),
  );
  config.registerConfigVariants(variants);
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
