import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  validateStoredUploadLocation,
  storedUploadLocation,
  prepareDriveStorage,
  type AppDriveConfig,
} from '../src/index.js';

const tempDirs: string[] = [];

afterEach(async () => {
  for (const dir of tempDirs.splice(0)) {
    await rm(dir, { recursive: true, force: true });
  }
});

describe('prepareDriveStorage', () => {
  it('creates configured filesystem disk roots', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'nocobase-drive-'));
    tempDirs.push(root);

    const config = createConfig(root);
    const result = await prepareDriveStorage(config);

    expect(existsSync(path.join(root, 'storage'))).toBe(true);
    expect(result.directories).toEqual([path.join(root, 'storage')]);
  });

  it('prepares object disks without invoking factories', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'nocobase-drive-'));
    tempDirs.push(root);
    const custom = vi.fn(() => {
      throw new Error('Must stay lazy.');
    });
    const config = createConfig(root);
    config.default = 'custom';
    config.disks.custom = custom;

    expect(await prepareDriveStorage(config)).toEqual({
      directories: [path.join(root, 'storage')],
    });
    expect(existsSync(path.join(root, 'storage'))).toBe(true);
    expect(
      await prepareDriveStorage({ default: 'custom', disks: { custom } }),
    ).toEqual({ directories: [] });
    expect(custom).not.toHaveBeenCalled();
  });
});

function createConfig(root: string): AppDriveConfig {
  return {
    default: 'local',
    disks: {
      local: {
        driver: 'fs',
        location: path.join(root, 'storage'),
        visibility: 'private',
      },
    },
  };
}

describe('stored filesystem locations', () => {
  it.each([
    'storage',
    'storage/database.sqlite',
    'storage/logs',
    'storage/jobs',
    'storage/sessions',
    'storage/deployment',
    'storage/audit-exports',
    'storage/.nocobase-backup',
    'storage/uploads-other',
    'storage/uploads/../database.sqlite',
    'storage/uploads/../uploads',
    '/tmp/x',
    'C:/uploads',
    'C:\\temp',
    '\\\\share\\folder',
    'storage\\uploads\\a',
    'storage/uploads/a\0b',
  ])('rejects %s', (location) => {
    expect(() => storedUploadLocation('storage', location)).toThrow(
      'storage/uploads',
    );
  });

  it.each(['direct', 'symlinked'])(
    'checks upload links under a %s storage parent before directory creation',
    async (parent) => {
      const dir = await mkdtemp(path.join(tmpdir(), 'disk-location-'));
      tempDirs.push(dir);
      const app = path.join(dir, 'direct');
      await mkdir(app);
      if (parent === 'symlinked')
        await symlink(app, path.join(dir, parent), 'dir');
      const storage = path.join(dir, parent, 'storage');
      const root = path.join(storage, 'uploads');
      await validateStoredUploadLocation(storage, 'storage/uploads/avatars');
      expect(storedUploadLocation(storage, 'storage/uploads')).toBe(root);
      expect(storedUploadLocation(storage, 'storage/uploads/avatars')).toBe(
        path.join(root, 'avatars'),
      );
      await mkdir(path.join(root, 'photos'), { recursive: true });
      await symlink(
        path.join(root, 'photos'),
        path.join(root, 'inside'),
        'dir',
      );
      await symlink(storage, path.join(root, 'outside'), 'dir');
      await symlink(dir, path.join(root, 'external'), 'dir');
      await symlink(
        path.join(storage, 'missing'),
        path.join(root, 'broken'),
        'dir',
      );
      await validateStoredUploadLocation(storage, 'storage/uploads/inside/new');
      expect(existsSync(path.join(root, 'photos', 'new'))).toBe(false);
      for (const link of ['outside', 'external', 'broken']) {
        await expect(
          validateStoredUploadLocation(
            storage,
            'storage/uploads/' + link + '/new',
          ),
        ).rejects.toThrow('storage/uploads');
      }
      await rm(root, { recursive: true });
      await symlink(storage, root, 'dir');
      await expect(
        validateStoredUploadLocation(storage, 'storage/uploads'),
      ).rejects.toThrow('storage/uploads');
    },
  );
});
