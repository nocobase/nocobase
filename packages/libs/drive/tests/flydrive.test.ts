import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import { text } from 'node:stream/consumers';

import { DriveManager } from 'flydrive';
import { FSDriver } from 'flydrive/drivers/fs';
import { S3Driver } from 'flydrive/drivers/s3';
import { describe, expect, it, vi } from 'vitest';

import {
  assertDefaultDisk,
  createDriveManager,
  type AppDriveConfig,
} from '../src/index.js';

describe('createDriveManager', () => {
  it('maps declarative drive config to Flydrive services', async () => {
    const manager = createDriveManager(createConfig(), {
      fakes: {
        location: '/tmp/fakes',
      },
    });

    expect(manager).toBeInstanceOf(DriveManager);

    const publicDriver = manager.use('public').driver as FSDriver;
    const s3Driver = manager.use('s3').driver as S3Driver;

    expect(publicDriver).toBeInstanceOf(FSDriver);
    expect(publicDriver.options.location).toBe('/tmp/storage/public');
    expect(await publicDriver.getUrl('a b.txt')).toBe('/storage/a%20b.txt');

    expect(s3Driver).toBeInstanceOf(S3Driver);
    expect(s3Driver.options).toEqual({
      bucket: 'portal-assets',
      region: 'ap-southeast-1',
      endpoint: 'https://s3.example.com',
      cdnUrl: 'https://cdn.example.com',
      forcePathStyle: true,
      supportsACL: false,
      encryption: 'AES256',
      credentials: {
        accessKeyId: 'access-key',
        secretAccessKey: 'secret-key',
      },
      visibility: 'private',
    });
  });

  it('uses provider credentials when explicit S3 credentials are missing', () => {
    const manager = createDriveManager({
      default: 's3',
      disks: {
        s3: {
          driver: 's3',
          bucket: 'portal-assets',
          region: 'ap-southeast-1',
          forcePathStyle: false,
          supportsACL: true,
          credentials: {},
          visibility: 'private',
        },
      },
    });

    const s3Driver = manager.use('s3').driver as S3Driver;

    expect(s3Driver.options).not.toHaveProperty('credentials');
  });

  it('names an unknown driver instead of creating an S3 disk from it', () => {
    const manager = createDriveManager({
      default: 'files',
      disks: {
        files: {
          bucket: 'portal-assets',
          region: 'ap-southeast-1',
          visibility: 'private',
        } as unknown as AppDriveConfig['disks'][string],
      },
    });
    expect(() => manager.use('files')).toThrow(
      'Drive disk driver "undefined" is not supported',
    );
  });

  it('creates an S3 disk without credentials for the SDK default chain, such as an IAM role', () => {
    const manager = createDriveManager({
      default: 's3',
      disks: {
        s3: {
          driver: 's3',
          bucket: 'portal-assets',
          region: 'ap-southeast-1',
          visibility: 'private',
        },
      },
    });
    expect(manager.use('s3').driver).toBeInstanceOf(S3Driver);
    expect((manager.use('s3').driver as S3Driver).options).not.toHaveProperty(
      'credentials',
    );
  });

  it('replaces only the disks an update changes and leaves disks in use alone', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'drive-update-'));
    const fs = (name: string) => ({
      driver: 'fs' as const,
      location: path.join(root, name),
      visibility: 'private' as const,
    });
    const factory = () => new FSDriver(fs('factory'));
    try {
      const manager = createDriveManager({
        default: 'a',
        disks: { a: fs('a'), b: fs('b'), factory },
      });
      const { getUploadLimit } = manager;
      const [a, b, custom] = ['a', 'b', 'factory'].map((name) =>
        manager.use(name),
      );
      await a.put('old.txt', 'old');
      const download = await a.getStream('old.txt');
      const upload = new PassThrough();
      const uploading = a.putStream('new.txt', upload);
      upload.write('first ');

      manager.update({
        default: 'c',
        disks: {
          a: { ...fs('moved'), maxFileSizeMb: 7 },
          c: fs('c'),
          factory,
        },
      });
      upload.end('second');
      await uploading;
      expect(await text(download)).toBe('old');
      expect(await readFile(path.join(root, 'a/new.txt'), 'utf8')).toBe(
        'first second',
      );

      expect(manager.use('a')).not.toBe(a);
      expect((manager.use('a').driver as FSDriver).options.location).toBe(
        path.join(root, 'moved'),
      );
      expect(manager.use('factory')).toBe(custom);
      expect(manager.use()).toBe(manager.use('c'));
      expect(() => manager.use('b')).toThrow(
        'Drive disk "b" is not configured.',
      );
      await b.put('late.txt', 'still written');
      expect(manager.limits).toEqual({
        a: { maxFileSizeMb: 7 },
        c: { maxFileSizeMb: 20 },
        factory: { maxFileSizeMb: 20 },
      });
      expect(getUploadLimit('a')).toEqual({ maxFileSizeMb: 7 });
      expect(getUploadLimit()).toEqual({ maxFileSizeMb: 20 });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('reloads once for a recorded disk it does not know, and not again at once for one that stays missing', async () => {
    const config = createConfig();
    const reload = vi.fn(async () => {
      manager.update({
        ...config,
        disks: { ...config.disks, added: config.disks.public },
      });
    });
    const manager = createDriveManager(config, { reload });
    expect(await manager.useRecorded('public')).toBe(manager.use('public'));
    expect(reload).not.toHaveBeenCalled();
    expect(await manager.useRecorded('added')).toBe(manager.use('added'));
    expect(reload).toHaveBeenCalledTimes(1);
    for (let attempt = 0; attempt < 2; attempt++)
      await expect(manager.useRecorded('gone')).rejects.toThrow(
        'Drive disk "gone" is not configured.',
      );
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('can wait for its default disk while the other disks work', () => {
    const { public: disk } = createConfig().disks;
    const manager = createDriveManager(
      { default: 'late', disks: { public: disk } },
      { allowUnavailableDefault: true },
    );
    expect(manager.use('public')).toBeDefined();
    expect(() => manager.use()).toThrow('Drive disk "late" is not configured.');
    manager.update({ default: 'late', disks: { late: disk } });
    expect(manager.use()).toBe(manager.use('late'));
  });

  it('throws when the default disk is missing', () => {
    expect(() =>
      createDriveManager({
        default: 'missing',
        disks: {},
      }),
    ).toThrow('Default drive disk "missing" is not configured.');
  });
});

describe('assertDefaultDisk', () => {
  it('accepts a configured default disk', () => {
    expect(() => assertDefaultDisk(createConfig())).not.toThrow();
  });
});

function createConfig(): AppDriveConfig {
  return {
    default: 'public',
    disks: {
      public: {
        driver: 'fs',
        location: '/tmp/storage/public',
        visibility: 'public',
        url: '/storage',
      },
      s3: {
        driver: 's3',
        bucket: 'portal-assets',
        region: 'ap-southeast-1',
        endpoint: 'https://s3.example.com',
        cdnUrl: 'https://cdn.example.com',
        forcePathStyle: true,
        supportsACL: false,
        encryption: 'AES256',
        credentials: {
          accessKeyId: 'access-key',
          secretAccessKey: 'secret-key',
        },
        visibility: 'private',
      },
    },
  };
}
