import type { S3Driver } from 'flydrive/drivers/s3';
import { describe, expect, it, vi } from 'vitest';

import {
  DriveDiskConfigError,
  parseDriveDiskConfig,
} from '@nocobase/drive/validate';
import { createDriveManager } from '../src/index.js';

describe('parseDriveDiskConfig', () => {
  it('keeps serializable configuration parsing separate from factories', () => {
    const factory = vi.fn(() => {
      throw new Error('Must stay lazy.');
    });
    expect(() => parseDriveDiskConfig(factory)).toThrow(
      'Disk configuration must be an object.',
    );
    expect(factory).not.toHaveBeenCalled();
  });

  it('copies only the fields the drivers read', () => {
    const credentials = { accessKeyId: 'id', secretAccessKey: 'secret' };
    const disk = {
      driver: 's3',
      bucket: 'assets',
      region: 'auto',
      endpoint: 'https://s3.example.com',
      forcePathStyle: true,
      supportsACL: false,
      credentials,
      visibility: 'private',
      unknown: 'ignored',
    };
    const parsed = parseDriveDiskConfig(disk);

    expect(parsed).toEqual({
      driver: 's3',
      bucket: 'assets',
      region: 'auto',
      endpoint: 'https://s3.example.com',
      forcePathStyle: true,
      supportsACL: false,
      credentials,
      visibility: 'private',
    });
    expect(parsed).not.toBe(disk);
    expect(parsed.driver === 's3' && parsed.credentials).not.toBe(credentials);
    expect(
      parseDriveDiskConfig({
        driver: 'fs',
        location: 'storage/files',
        url: '/files',
        visibility: 'public',
      }),
    ).toEqual({
      driver: 'fs',
      location: 'storage/files',
      url: '/files',
      visibility: 'public',
    });
  });

  it('leaves omitted S3 options to the driver defaults, as createDriveManager does', () => {
    const disk = {
      driver: 's3',
      bucket: 'assets',
      region: 'auto',
      credentials: {},
      visibility: 'private',
    } as const;
    const parsed = parseDriveDiskConfig(disk);

    expect(parsed).toEqual(disk);
    expect(parsed).not.toHaveProperty('forcePathStyle');
    expect(parsed).not.toHaveProperty('supportsACL');
    const direct = createDriveManager({
      default: 'a',
      disks: { a: disk },
    }).use().driver as S3Driver;
    const viaParsed = createDriveManager({
      default: 'a',
      disks: { a: parsed },
    }).use().driver as S3Driver;
    expect(viaParsed.options).toEqual(direct.options);
  });

  it('accepts an S3 disk without credentials, which uses the SDK default chain such as an IAM role', () => {
    const disk = {
      driver: 's3',
      bucket: 'assets',
      region: 'us-east-1',
      visibility: 'private',
    } as const;
    const parsed = parseDriveDiskConfig(disk);
    expect(parsed).toEqual(disk);
    const driver = createDriveManager({
      default: 'a',
      disks: { a: parsed },
    }).use().driver as S3Driver;
    expect(driver.options).not.toHaveProperty('credentials');
  });

  it('parses an OSS disk with the rules its driver applies', () => {
    expect(
      parseDriveDiskConfig({
        driver: 'oss',
        bucket: 'assets',
        region: 'oss-cn-hangzhou',
        internal: true,
        domain: 'https://files.example.com',
        timeout: 60000,
        credentials: { accessKeyId: 'id', accessKeySecret: 'secret' },
        visibility: 'private',
        unknown: 'ignored',
      }),
    ).toEqual({
      driver: 'oss',
      bucket: 'assets',
      region: 'oss-cn-hangzhou',
      internal: true,
      domain: 'https://files.example.com',
      timeout: 60000,
      credentials: { accessKeyId: 'id', accessKeySecret: 'secret' },
      visibility: 'private',
    });
    expect(
      parseDriveDiskConfig({
        driver: 'oss',
        bucket: 'assets',
        region: 'oss-cn-hangzhou',
        credentials: { provider: 'aliyun-ecs-ram-role', roleName: 'files' },
        visibility: 'public',
      }),
    ).toMatchObject({
      credentials: { provider: 'aliyun-ecs-ram-role', roleName: 'files' },
    });
  });

  it.each([
    [null, ''],
    [{ driver: 'fs', location: 'files' }, 'visibility'],
    [{ driver: 'ftp', visibility: 'private' }, 'driver'],
    [{ driver: 'fs', location: ' ', visibility: 'private' }, 'location'],
    [{ driver: 'fs', location: 'a', url: 1, visibility: 'private' }, 'url'],
    [
      { driver: 's3', region: 'auto', credentials: {}, visibility: 'private' },
      'bucket',
    ],
    [
      { driver: 's3', bucket: 'b', credentials: {}, visibility: 'private' },
      'region',
    ],
    [
      {
        driver: 's3',
        bucket: 'b',
        region: 'r',
        credentials: 'key',
        visibility: 'private',
      },
      'credentials',
    ],
    [
      {
        driver: 'oss',
        bucket: 'b',
        region: 'cn-hangzhou',
        credentials: { accessKeyId: 'id', accessKeySecret: 'secret' },
        visibility: 'private',
      },
      'region',
    ],
    [
      {
        driver: 'oss',
        bucket: 'b',
        region: 'oss-cn-hangzhou',
        credentials: { accessKeyId: 'id' },
        visibility: 'private',
      },
      'credentials.accessKeySecret',
    ],
    [
      {
        driver: 'oss',
        bucket: 'b',
        region: 'oss-cn-hangzhou',
        credentials: {
          provider: 'aliyun-ecs-ram-role',
          accessKeyId: 'id',
        },
        visibility: 'private',
      },
      'credentials',
    ],
    [
      {
        driver: 'oss',
        bucket: 'b',
        region: 'oss-cn-hangzhou',
        credentials: { provider: 'aliyun-ecs-ram-role' },
        domain: 'http://files.example.com',
        visibility: 'private',
      },
      'domain',
    ],
    [
      {
        driver: 's3',
        bucket: 'b',
        region: 'r',
        credentials: {},
        supportsACL: 'no',
        visibility: 'private',
      },
      'supportsACL',
    ],
    [
      {
        driver: 's3',
        bucket: 'b',
        region: 'r',
        credentials: { secretAccessKey: 42 },
        visibility: 'private',
      },
      'credentials.secretAccessKey',
    ],
  ])('rejects %j at field %s', (disk, field) => {
    expect(() => parseDriveDiskConfig(disk)).toThrow(DriveDiskConfigError);
    try {
      parseDriveDiskConfig(disk);
    } catch (error) {
      expect((error as DriveDiskConfigError).field).toBe(field);
    }
  });

  it('never echoes configured values', () => {
    const disk = {
      driver: 's3',
      bucket: 'b',
      region: 'r',
      credentials: { accessKeyId: 'never-echo-this', secretAccessKey: 1 },
      visibility: 'private',
    };
    expect(() => parseDriveDiskConfig(disk)).toThrow(
      'Disk field "credentials.secretAccessKey" must be a string.',
    );
  });
});
