/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Command } from 'commander';
import { expect, it, vi } from 'vitest';
import createNginxConf from '../commands/create-nginx-conf';

it('preserves upstream cache headers for plugin files and defaults to the bundle lifetime', async () => {
  const storage = await mkdtemp(path.join(os.tmpdir(), 'nocobase-nginx-'));
  vi.stubEnv('STORAGE_PATH', storage);
  try {
    const cli = new Command();
    createNginxConf(cli);
    await cli.parseAsync(['create-nginx-conf'], { from: 'user' });
    const config = await readFile(path.join(storage, 'nocobase.conf'), 'utf8');
    const map = config.match(/map \$upstream_http_cache_control (\$\w+) \{([^}]+)\}/);
    expect(map?.[2]).toMatch(/default\s+off;/);
    expect(map?.[2]).toMatch(/""\s+365d;/);
    const location = config.match(/location @nocobase_plugin_file \{([^}]+)\}/);
    expect(location?.[1]).toContain(`expires ${map?.[1]};`);
  } finally {
    vi.unstubAllEnvs();
    await rm(storage, { recursive: true, force: true });
  }
});
