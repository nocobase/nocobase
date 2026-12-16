import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';

import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineAuditConfig } from '@nocobase/audit';
import { AppConfig } from '@nocobase/app-server/config';
import { parseDriveDiskConfig } from '@nocobase/drive';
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

  it('declares the shell settings the client reads, and no navigation layout', async () => {
    const config = new AppConfig().loadFile(
      fileURLToPath(new URL('../../config.example.yml', import.meta.url)),
    );
    await config.loadAll();
    const client =
      config.get<Record<string, Record<string, unknown>>>('client');
    expect(client?.systemSettings).toEqual({ entry: 'sidebar' });
    expect(client?.layout).toEqual({
      settingsMenuStyle: 'collapsible',
      sidebarVariant: 'sidebar',
    });
    expect(await read()).toContain('# sidebarFooter: default');
    expect(await read()).not.toMatch(/navigation:|\b(?:top|mix)\b.*layout/u);
  });

  it('keeps bootstrap store selection as a comment-only example', async () => {
    const example = await read();
    expect(example).toContain('#     type: database');
    const config = new AppConfig().loadFile(
      fileURLToPath(new URL('../../config.example.yml', import.meta.url)),
    );
    await config.loadAll();
    expect(config.get('config')).toBeUndefined();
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
  it('keeps object storage opt-in and ships an S3 disk example its driver accepts', async () => {
    const active = new AppConfig().loadFile(
      fileURLToPath(new URL('../../config.example.yml', import.meta.url)),
    );
    await active.loadAll();
    // Applications composed from this template may add disks of their own; none ships an active S3 disk.
    expect(active.get('drive.disks.s3')).toBeUndefined();
    // A composed application's YAML tooling may indent the comment block, so the markers are matched with any indent.
    const example = (await read()).match(
      /^ *# drive:\n(?: *# {2,}.*\n)+/m,
    )?.[0];
    expect(example).toBeDefined();
    const directory = await mkdtemp(
      path.join(os.tmpdir(), 'drive-config-example-'),
    );
    try {
      const file = path.join(directory, 'config.yml');
      await writeFile(file, example!.replace(/^ *# ?/gm, ''));
      const config = new AppConfig().loadFile(file);
      await config.loadAll();
      const drive = config.get<{
        default: string;
        disks: Record<string, unknown>;
      }>('drive')!;
      expect(drive.default).toBe('s3');
      expect(parseDriveDiskConfig(drive.disks.s3)).toMatchObject({
        driver: 's3',
        bucket: 'my-bucket',
        visibility: 'private',
      });
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
  it('keeps Knowledge opt-in and ships a parseable SQLite and PostgreSQL instance example', async () => {
    const active = new AppConfig().loadFile(
      fileURLToPath(new URL('../../config.example.yml', import.meta.url)),
    );
    await active.loadAll();
    expect(active.get('knowledge')).toBeUndefined();
    const example = (await read()).match(
      /^# knowledge:\n(?:#(?: {2,}.*)?\n)*/m,
    )?.[0];
    expect(example).toBeDefined();
    const directory = await mkdtemp(
      path.join(os.tmpdir(), 'knowledge-config-example-'),
    );
    try {
      const file = path.join(directory, 'config.yml');
      await writeFile(file, example!.replace(/^# ?/gm, ''));
      const config = new AppConfig().loadFile(file);
      await config.loadAll();
      expect(config.get('knowledge.indexing.local')).toEqual({
        name: 'Local semantic index',
        type: 'sqlite-vec',
        file: 'knowledge/vectors.sqlite',
      });
      expect(config.get('knowledge.indexing.shared')).toEqual({
        name: 'Shared PostgreSQL index',
        type: 'pgvector',
        url: 'postgresql://kb_user:replace-with-the-password@127.0.0.1:5432/knowledge',
        schema: 'knowledge_index',
        table: 'knowledge',
      });
      expect(config.get('knowledge.jobs')).toBeUndefined();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});
