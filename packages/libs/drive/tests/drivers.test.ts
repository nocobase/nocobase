import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { FSDriver } from 'flydrive/drivers/fs';
import { S3Driver } from 'flydrive/drivers/s3';
import { afterEach, describe, expect, it } from 'vitest';

import {
  createDriveDriverRegistry,
  createDriveManager,
  diagnoseDriveDisk,
  DriveDiskConfigError,
  parseDriveDiskConfig,
  signedUrlsForceDisposition,
  type AppDriveConfig,
  type DriveDiskSettings,
  type DriveDriverDefinition,
} from '../src/index.js';

interface ShelfDisk extends DriveDiskSettings {
  driver: 'shelf';
  shelf: string;
}

const roots: string[] = [];
afterEach(async () => {
  for (const root of roots.splice(0))
    await rm(root, { recursive: true, force: true });
});

async function shelfDriver(
  extra: Partial<DriveDriverDefinition<ShelfDisk>> = {},
): Promise<DriveDriverDefinition<ShelfDisk>> {
  const root = await mkdtemp(path.join(tmpdir(), 'drive-drivers-'));
  roots.push(root);
  return {
    driver: 'shelf',
    parse(entry) {
      if (typeof entry.shelf !== 'string' || !entry.shelf)
        throw new DriveDiskConfigError('shelf', 'Name a shelf.');
      return {
        driver: 'shelf',
        visibility: entry.visibility as ShelfDisk['visibility'],
        shelf: entry.shelf,
      };
    },
    createDriver: (disk) =>
      new FSDriver({
        location: path.join(root, disk.shelf),
        visibility: disk.visibility,
      }),
    ...extra,
  };
}

const entry = { driver: 'shelf', visibility: 'private', shelf: 'a' };
const config = (disk: object): AppDriveConfig => ({
  default: 'main',
  disks: { main: disk as never },
});

describe('the driver registry', () => {
  it('holds the built-in drivers and refuses a taken or malformed name', async () => {
    const drivers = createDriveDriverRegistry();
    expect(drivers.list().map(({ driver }) => driver)).toEqual([
      'fs',
      's3',
      'oss',
    ]);
    const shelf = await shelfDriver();
    const remove = drivers.register(shelf);
    expect(() => drivers.register(shelf)).toThrow('already registered');
    expect(() => drivers.register({ ...shelf, driver: 'a.b' })).toThrow('name');
    remove();
    expect(drivers.get('shelf')).toBeUndefined();
  });

  it('validates and opens a disk by its registered driver, and refuses an unknown one', async () => {
    const drivers = createDriveDriverRegistry();
    // The driver may arrive after the manager, as a plugin that boots later registers it.
    const manager = createDriveManager(config(entry), { drivers });
    expect(() => parseDriveDiskConfig(entry, drivers)).toThrow(
      'must be "fs", "s3" or "oss"',
    );
    expect(() => manager.use()).toThrow('"shelf" is not supported');

    drivers.register(await shelfDriver());
    expect(parseDriveDiskConfig(entry, drivers)).toEqual(entry);
    expect(() =>
      parseDriveDiskConfig({ ...entry, shelf: '' }, drivers),
    ).toThrow('Name a shelf.');
    await manager.use().put('a.txt', 'a');
    expect(await manager.use().get('a.txt')).toBe('a');
  });

  it('reports what a driver refuses when it has no diagnosis of its own', async () => {
    const shelf = (await shelfDriver()) as unknown as DriveDriverDefinition;
    expect(diagnoseDriveDisk(shelf, entry)).toEqual([]);
    expect(diagnoseDriveDisk(shelf, { ...entry, shelf: '' })).toEqual([
      { code: 'SETTINGS_INVALID', field: 'shelf', message: 'Name a shelf.' },
    ]);
  });
});

describe('signedUrlsForceDisposition', () => {
  const bucket = { bucket: 'b', region: 'oss-cn-hangzhou' };
  const s3 = { ...bucket, driver: 's3', visibility: 'private' };

  it.each([
    [
      'a local disk',
      { driver: 'fs', location: 'x', visibility: 'private' },
      false,
    ],
    ['S3', s3, true],
    [
      'OSS',
      {
        ...bucket,
        driver: 'oss',
        visibility: 'private',
        credentials: { provider: 'aliyun-ecs-ram-role' },
      },
      true,
    ],
    [
      'an S3 driver from a factory',
      () => new S3Driver({ ...bucket, visibility: 'private' }),
      true,
    ],
  ])('answers for %s', (_name, disk, expected) => {
    const { driver } = createDriveManager(config(disk)).use();
    expect(signedUrlsForceDisposition(driver)).toBe(expected);
  });

  it('follows what a registered driver declares', async () => {
    for (const forces of [undefined, true]) {
      const drivers = createDriveDriverRegistry();
      drivers.register(
        await shelfDriver({ signedUrlsForceDisposition: forces }),
      );
      const { driver } = createDriveManager(config(entry), { drivers }).use();
      expect(signedUrlsForceDisposition(driver)).toBe(forces ?? false);
    }
  });
});

describe('settings of the built-in drivers', () => {
  const check = (disk: Record<string, unknown>) => () => {
    const drivers = createDriveDriverRegistry();
    const definition = drivers.get(disk.driver as string)!;
    definition.validate?.(parseDriveDiskConfig(disk, drivers));
  };
  const s3 = { driver: 's3', visibility: 'private', bucket: 'b', region: 'r' };
  const fs = { driver: 'fs', visibility: 'public', location: 'x' };

  it('leaves an S3 endpoint to the SDK, whatever network it is in', () => {
    for (const endpoint of [
      'http://127.0.0.1:9000',
      'http://10.0.0.5',
      'http://minio:9000',
      'https://s3.example.com',
    ])
      expect(check({ ...s3, endpoint })).not.toThrow();
  });

  it.each([
    [{ ...s3, endpoint: 's3.example.com' }, 'endpoint'],
    [{ ...s3, endpoint: 'https://user:pass@s3.example.com' }, 'endpoint'],
    [{ ...s3, cdnUrl: 'ftp://cdn.example.com' }, 'cdnUrl'],
    [
      { ...s3, credentials: { accessKeyId: 'id' } },
      'credentials.secretAccessKey',
    ],
    [
      { ...s3, credentials: { secretAccessKey: 's' } },
      'credentials.accessKeyId',
    ],
    [{ ...fs, url: 'javascript:alert(1)' }, 'url'],
    [{ ...fs, url: '//evil.example.com' }, 'url'],
  ])('refuses %j at %s', (disk, field) => {
    expect(check(disk)).toThrow(expect.objectContaining({ field }));
  });

  it('accepts a path of the application as the address of a local disk', () => {
    expect(check({ ...fs, url: '/files' })).not.toThrow();
  });
});
