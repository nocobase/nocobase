import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';

import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineAuditConfig } from '@nocobase/audit';
import { AppConfig } from '@nocobase/app-server/config';
import { describe, expect, it } from 'vitest';

// `pnpm nocobase config init` writes config.yml from this file: it replaces the instruction on the first line with
// its own header and fills the placeholder key of the live `secrets` section, keeping everything else verbatim. These
// are the parts of the example it relies on.
describe('config.example.yml', () => {
  const read = () =>
    readFile(new URL('../../config.example.yml', import.meta.url), 'utf8');

  it('opens with the instruction config init replaces', async () => {
    expect((await read()).split('\n')[0]).toMatch(
      /^# Copy this file to config\.yml\b/u,
    );
  });

  it('carries a live secrets section whose first key is a placeholder', async () => {
    expect(await read()).toContain(
      [
        'secrets:',
        '  keys:',
        '    - version: 1',
        '      key: replace-with-a-unique-secret',
      ].join('\n'),
    );
  });

  it('keeps audit opt-in and ships a valid rolling file example', async () => {
    const exampleFile = fileURLToPath(
      new URL('../../config.example.yml', import.meta.url),
    );
    const active = new AppConfig().loadFile(exampleFile);
    await active.loadAll();
    expect(active.get('audit')).toBeUndefined();
    const example = (await read()).match(/^# audit:\n(?:# {2,}.*\n)+/m)?.[0];
    expect(example).toBeDefined();
    const directory = await mkdtemp(
      path.join(os.tmpdir(), 'audit-config-example-'),
    );
    try {
      const file = path.join(directory, 'config.yml');
      await writeFile(file, example!.replace(/^# ?/gm, ''));
      const config = new AppConfig().loadFile(file);
      await config.loadAll();
      const audit = config.get('audit');
      const error = (field: string, message: string) => {
        throw new Error(`${field} ${message}`);
      };
      for (const validate of defineAuditConfig().rules.validators)
        validate(audit, { error });
      expect(audit).toEqual({
        enabled: true,
        autoDetect: false,
        transports: {
          localFile: {
            driver: 'file',
            options: {
              path: 'logs/audit.jsonl',
              maxFileSizeMB: 50,
              retentionDays: 180,
            },
          },
        },
      });
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});
