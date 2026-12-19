// db-test-portability: sqlite-only — protect the SQLite file on a Drive disk and avoid creating it on dry runs
// @vitest-environment node
import sqlite from '@nocobase/db-sqlite';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import AppDbApply from '../src/commands/db/apply.ts';
import AppDbRedo from '../src/commands/db/redo.ts';
import AppDbRepair from '../src/commands/db/repair.ts';
import AppDbReset from '../src/commands/db/reset.ts';
import AppDbRollback from '../src/commands/db/rollback.ts';
import BackupCreate from '../src/commands/backup/create.ts';
import BackupRestore from '../src/commands/backup/restore.ts';
import BackupVerify from '../src/commands/backup/verify.ts';
import { runAppCommand } from './command-output.ts';
import {
  databaseCommandFixture,
  removeFixtureRoots,
} from './database-command-fixture.ts';

afterEach(() => {
  removeFixtureRoots();
});

function sqliteFixture() {
  return databaseCommandFixture({
    database: (paths) => ({
      drivers: { sqlite },
      default: 'main',
      connections: {
        main: { dialect: 'sqlite', filename: paths.storage('main.sqlite') },
      },
    }),
  });
}

it('recovers files from a full archive without replacing the SQLite database on the same disk', async () => {
  const { bind, paths, runtime, withDatabase } = sqliteFixture();
  const createApp = runtime.createApp;
  runtime.createApp = async (loaded) => {
    const app = await createApp(loaded);
    app.config.mergeDefaults({
      app: { name: 'test-app', publicBasePath: '/' },
      drive: {
        default: 'local',
        disks: {
          local: {
            driver: 'fs',
            location: paths.storage(),
            visibility: 'private',
          },
        },
      },
    });
    return app;
  };
  mkdirSync(paths.storage(), { recursive: true });
  const file = paths.storage('report.txt');
  const archive = paths.root('full.tar.gz');
  writeFileSync(file, 'original');
  await withDatabase(async (db) => {
    await db
      .connection('main')
      .builder.createCollection('rows', (table) => table.increments('id'));
  });
  const created = await runAppCommand(bind(BackupCreate), [
    '--output',
    archive,
    '--json',
  ]);
  expect(created.json()).toMatchObject({
    ok: true,
    result: { manifest: { connections: [{ mode: 'dump' }] } },
  });
  const verification = await runAppCommand(bind(BackupVerify), [
    archive,
    '--files-only',
    '--json',
  ]);
  expect(verification.json()).toMatchObject({
    ok: false,
    error: { code: 'RESTORE_CONNECTION_MISSING' },
  });
  writeFileSync(file, 'later');
  await withDatabase((db) =>
    db.query('main').insertInto('rows').values({ id: 1 }).execute(),
  );
  const restored = await runAppCommand(bind(BackupRestore), [
    archive,
    '--files-only',
    '--json',
  ]);
  expect(restored.json()).toMatchObject({
    ok: true,
    result: { connections: [{ status: 'skipped' }] },
  });
  expect(readFileSync(file, 'utf8')).toBe('original');
  expect(
    await withDatabase((db) =>
      db.query('main').selectFrom('rows').selectAll().execute(),
    ),
  ).toEqual([{ id: 1 }]);
});

describe('previewing a database command with --dry-run', () => {
  it('creates no storage for a database that does not exist yet', async () => {
    const { root, bind, migration, seed, paths } = sqliteFixture();
    migration('main');
    seed('main');
    const file = paths.storage('main.sqlite');
    expect(existsSync(file)).toBe(false);
    for (const [command, argv] of [
      [AppDbApply, []],
      [AppDbReset, []],
      [AppDbRollback, []],
      [AppDbRedo, []],
      [AppDbRepair, []],
    ] as const) {
      const run = await runAppCommand(
        bind(command),
        ['--json', '--dry-run', ...argv],
        root,
      );
      expect(run.json()).toMatchObject({ ok: true, status: 'success-noop' });
    }
    const apply = await runAppCommand(
      bind(AppDbApply),
      ['--json', '--dry-run'],
      root,
    );
    expect(apply.json()).toMatchObject({
      result: {
        plan: [
          { kind: 'migrations', action: 'apply', tasks: ['001_create'] },
          { kind: 'seeds', action: 'apply', tasks: ['001_defaults'] },
        ],
      },
    });
    expect(existsSync(file)).toBe(false);
    expect(existsSync(path.dirname(file))).toBe(false);
  });
});
