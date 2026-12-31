import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { AppConfig } from '@nocobase/app-server/config';
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import {
  defineAppRuntime,
  resolveAppRuntime,
} from '@nocobase/app-server/runtime';
import { afterEach, describe, expect, it } from 'vitest';

import foundationPlugin from '../../server/plugin.js';

const tempDirs: string[] = [];

afterEach(() => {
  for (const directory of tempDirs.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

const emptyStore = {
  name: 'test',
  shared: false,
  read: async () => ({ revision: '0', entries: {} }),
  write: async () => {
    throw new Error('Unexpected configuration write');
  },
};

function createRuntime(env: Record<string, string>) {
  const rootDir = mkdtempSync(path.join(tmpdir(), 'nocobase-foundation-cfg-'));
  tempDirs.push(rootDir);
  writeFileSync(
    path.join(rootDir, 'package.json'),
    JSON.stringify({ name: '@example/foundation-app', version: '0.0.0' }),
  );
  return resolveAppRuntime(
    defineAppRuntime({
      createAppConfig: () => new AppConfig(),
      plugins: defineServerPlugins([foundationPlugin]),
      serviceProviders: [],
      routes: [],
    }),
    {
      id: 'foundation-app',
      appName: 'foundation-app',
      basePath: '/',
      mode: 'standalone',
      paths: { rootDir, serverDir: path.join(rootDir, 'server') },
      env,
      registerDisposer(): void {},
    },
    { prepareDatabaseDrivers: false },
  );
}

describe('foundation plugin config', () => {
  it.each([
    [undefined, undefined, false],
    ['NB12AB34', 'NB12AB34', false],
    ['', undefined, false],
    ['ACME', 'ACME', true],
  ])(
    'reads NOCOBASE_PARTNER_CODE %j as public, non-writable foundation.partner.code without refusing startup',
    async (code, expected, warns) => {
      const runtime = await createRuntime(
        code === undefined ? {} : { NOCOBASE_PARTNER_CODE: code },
      );
      const { config } = runtime;
      await config.attachStore(emptyStore);

      expect(config.get('foundation.partner.code') || undefined).toBe(expected);
      expect(config.canWriteToStore('foundation.partner.code')).toBe(false);
      expect(config.publicValues()).toEqual(
        code === undefined ? {} : { foundation: { partner: { code } } },
      );
      const issues = (await config.validate()).filter(
        ({ path: issuePath }) => issuePath === 'foundation.partner.code',
      );
      expect(issues.map(({ level }) => level)).toEqual(
        warns ? ['warning'] : [],
      );
    },
  );
});
