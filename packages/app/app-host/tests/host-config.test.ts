/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { loadAppHostConfig, resolveAppHostConfigPath } from '../dist/index.js';

const directories: string[] = [];

afterEach(async () => {
  await Promise.all(
    directories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe('loadAppHostConfig', () => {
  it('loads the capacity eviction switch from config and the environment', async () => {
    const rootDir = await createTempDirectory();
    await writeFile(
      path.join(rootDir, 'config.yml'),
      'host:\n  evictIdleOnCapacity: false\n',
    );
    expect(
      (await loadAppHostConfig({ rootDir, environment: {} }))
        .evictIdleOnCapacity,
    ).toBe(false);
    expect(
      (
        await loadAppHostConfig({
          rootDir,
          environment: { APP_EVICT_IDLE_ON_CAPACITY: 'true' },
        })
      ).evictIdleOnCapacity,
    ).toBe(true);
  });
  it.each([undefined, 600_000, 1, 2_147_483_647])(
    'loads the artifact worker deadline: %s',
    async (timeoutMs) => {
      const rootDir = await createTempDirectory();
      await writeFile(
        path.join(rootDir, 'config.json'),
        JSON.stringify({
          host: { artifactWorker: { timeoutMs } },
        }),
      );
      expect(
        (await loadAppHostConfig({ rootDir, environment: {} })).artifactWorker,
      ).toEqual({ timeoutMs: timeoutMs ?? 120_000 });
    },
  );

  it.each([0, -1, 1.5, '600000', 2_147_483_648, null])(
    'rejects an invalid artifact worker deadline at configuration load: %s',
    async (timeoutMs) => {
      const rootDir = await createTempDirectory();
      await writeFile(
        path.join(rootDir, 'config.json'),
        JSON.stringify({
          host: { artifactWorker: { timeoutMs } },
        }),
      );
      await expect(
        loadAppHostConfig({ rootDir, environment: {} }),
      ).rejects.toThrow(
        'host.artifactWorker.timeoutMs: expected an integer from 1 to 2147483647',
      );
    },
  );

  it('accepts an OS-assigned listener in managed mode', async () => {
    const rootDir = await createTempDirectory();
    const config = await loadAppHostConfig({
      rootDir,
      environment: { APP_HOST_MODE: 'managed', APP_HOST_PORT: '0' },
    });
    expect(config.server.port).toBe(0);
  });

  it.each(['-1', '65536', '1.5'])(
    'rejects an invalid listener port %s',
    async (port) => {
      const rootDir = await createTempDirectory();
      await expect(
        loadAppHostConfig({
          rootDir,
          environment: { APP_HOST_MODE: 'managed', APP_HOST_PORT: port },
        }),
      ).rejects.toThrow();
    },
  );

  it('defaults artifact read deadlines and preserves individual overrides', async () => {
    const rootDir = await createTempDirectory();
    expect(
      (await loadAppHostConfig({ rootDir, environment: {} })).artifactRead,
    ).toEqual({ idleTimeoutMs: 60_000, timeoutMs: 600_000 });
    await writeFile(
      path.join(rootDir, 'config.json'),
      JSON.stringify({
        host: { artifactRead: { idleTimeoutMs: 123, timeoutMs: 456 } },
      }),
    );
    expect(
      (await loadAppHostConfig({ rootDir, environment: {} })).artifactRead,
    ).toEqual({ idleTimeoutMs: 123, timeoutMs: 456 });
  });

  it.each([0, -1, 0.5, '60000', 2_147_483_648, null])(
    'rejects an invalid artifact read deadline: %s',
    async (value) => {
      const rootDir = await createTempDirectory();
      await writeFile(
        path.join(rootDir, 'config.json'),
        JSON.stringify({ host: { artifactRead: { timeoutMs: value } } }),
      );
      await expect(
        loadAppHostConfig({ rootDir, environment: {} }),
      ).rejects.toThrow('artifactRead.timeoutMs');
    },
  );

  it('accepts native OSS artifact configuration and preserves role and network settings', async () => {
    const rootDir = await createTempDirectory();
    const artifact = {
      driver: 'oss',
      bucket: 'test-artifacts',
      region: 'oss-cn-hangzhou',
      internal: true,
      visibility: 'private',
      credentials: { provider: 'aliyun-ecs-ram-role' },
    };
    await writeFile(
      path.join(rootDir, 'config.json'),
      JSON.stringify({ host: { artifact } }),
    );
    const config = await loadAppHostConfig({ rootDir, environment: {} });
    expect(config.artifact).toEqual({
      ...artifact,
      location: path.join(rootDir, 'storage/apps/artifacts'),
    });
  });

  it('keeps managed revision roots distinct from legacy deployments', async () => {
    const rootDir = await createTempDirectory();
    const config = await loadAppHostConfig({
      rootDir,
      environment: {
        APP_HOST_MODE: 'managed',
        APP_REVISIONS_DIR: './storage/apps/revisions',
      },
    });
    expect(config.appRevisionsDir).toBe(
      path.join(rootDir, 'storage/apps/revisions'),
    );
  });

  it('uses pretty logging outside production', async () => {
    const rootDir = await createTempDirectory();
    const config = await loadAppHostConfig({
      rootDir,
      environment: { NODE_ENV: 'development' },
    });
    expect(config.logging).toMatchObject({
      file: { enabled: true },
      console: { enabled: true, pretty: true },
    });
  });

  it('loads the host namespace from JSON and applies environment overrides', async () => {
    const rootDir = await createTempDirectory();
    await writeFile(
      path.join(rootDir, 'custom.json'),
      JSON.stringify({
        host: {
          mode: 'managed',
          server: { host: '0.0.0.0', port: 13010 },
          artifact: {
            driver: 'fs',
            location: './storage/releases',
            visibility: 'private',
          },
          appRevisionsDir: './storage/apps',
          appVolumesDir: './storage/volumes',
        },
      }),
    );

    const config = await loadAppHostConfig({
      rootDir,
      configPath: 'custom.json',
      environment: { APP_HOST_PORT: '14010' },
    });

    expect(config).toMatchObject({
      mode: 'managed',
      server: { host: '0.0.0.0', port: 14010 },
      artifact: {
        driver: 'fs',
        location: path.join(rootDir, 'storage/releases'),
      },
      appRevisionsDir: path.join(rootDir, 'storage/apps'),
      appVolumesDir: path.join(rootDir, 'storage/volumes'),
    });
  });

  it('discovers YAML, YAML long extension, and JSON in that order', async () => {
    const rootDir = await createTempDirectory();
    expect(resolveAppHostConfigPath(path.join(rootDir, 'config'))).toBe(
      path.join(rootDir, 'config.yml'),
    );
    await writeFile(path.join(rootDir, 'config.json'), '{}');
    expect(resolveAppHostConfigPath(path.join(rootDir, 'config'))).toBe(
      path.join(rootDir, 'config.json'),
    );
    await writeFile(path.join(rootDir, 'config.yaml'), '{}');
    expect(resolveAppHostConfigPath(path.join(rootDir, 'config'))).toBe(
      path.join(rootDir, 'config.yaml'),
    );
    await writeFile(path.join(rootDir, 'config.yml'), '{}');
    expect(resolveAppHostConfigPath(path.join(rootDir, 'config'))).toBe(
      path.join(rootDir, 'config.yml'),
    );
  });

  it('uses the default artifacts, deployments, and volumes directories', async () => {
    const rootDir = await createTempDirectory();
    const config = await loadAppHostConfig({ rootDir, environment: {} });

    expect(config.artifact).toMatchObject({
      driver: 'fs',
      location: path.join(rootDir, 'storage/apps/artifacts'),
    });
    expect(config.appRevisionsDir).toBe(
      path.join(rootDir, 'storage/apps/revisions'),
    );
    expect(config.appVolumesDir).toBe(
      path.join(rootDir, 'storage/apps/volumes'),
    );
  });

  it('writes production logs under storage/host/logs by default', async () => {
    const rootDir = await createTempDirectory();
    const config = await loadAppHostConfig({
      rootDir,
      environment: { NODE_ENV: 'production' },
    });

    expect(config.logging).toMatchObject({
      level: 'info',
      base: { service: 'app-host' },
      file: {
        enabled: true,
        directory: path.join(rootDir, 'storage/host/logs'),
      },
      console: { enabled: true, pretty: false },
    });
  });
});

async function createTempDirectory(): Promise<string> {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'app-host-config-'));
  directories.push(directory);
  return directory;
}
