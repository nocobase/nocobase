/**
 * A store migration and a store write from a running instance lock the revision row in the same order, so a value an
 * instance saves while a rename runs is either moved or refused, never deleted. Only a server dialect runs the two
 * transactions on separate connections at once.
 */
import { randomBytes } from 'node:crypto';

import { configStoreToken } from '@nocobase/app-server/config';
import {
  createTestApp,
  testDatabaseDialect,
} from '@nocobase/app-testing/server';
import { ServiceContainer } from '@nocobase/service-provider';
import { expect, it } from 'vitest';
import type { TestApp } from '@nocobase/app-testing/server';

import { renameConfigStoreEntry } from '../../server/index.js';
import { start } from '../helpers/app.js';

const POSTGRES = testDatabaseDialect() === 'postgres';

interface RawClient {
  raw(sql: string): Promise<{ rows: Record<string, unknown>[] }>;
}

/** Waits until one statement of this test's database waits for a row another transaction holds. */
async function waitForLockWait(fixture: TestApp): Promise<void> {
  const client = await fixture.connection.client<RawClient>();
  await expect
    .poll(async () => {
      const { rows } = await client.raw(`select count(*) as waiting
        from pg_stat_activity
        where datname = current_database() and wait_event_type = 'Lock'
        and cardinality(pg_blocking_pids(pid)) > 0`);
      return Number(rows[0]!.waiting);
    })
    .toBe(1);
}

function gate(): { readonly wait: Promise<void>; open(): void } {
  let open!: () => void;
  const wait = new Promise<void>((resolve) => (open = resolve));
  return { wait, open };
}

async function setup() {
  const env = {
    SECRETS_KEYS: `1:${randomBytes(32).toString('hex')}`,
    APP_CONFIG_STORE: 'database',
  };
  const fixture = await createTestApp({ createServer: start, server: { env } });
  const store = fixture.application.container.resolve(configStoreToken);
  const saved = await store.write(
    [{ op: 'set', path: 'feature.oldLevel', value: 'debug' }],
    { expectedRevision: fixture.application.config.status!().revision },
  );
  const { connection } = fixture;
  const rename = () =>
    connection.transaction((db) =>
      renameConfigStoreEntry(
        {
          builder: connection.builder,
          query: db.query,
          container: new ServiceContainer(),
        },
        'feature.oldLevel',
        'feature.level',
      ),
    );
  const entries = () =>
    connection.query
      .selectFrom('configEntries')
      .select(['path', 'value'])
      .orderBy('path')
      .execute();
  return { fixture, store, saved, connection, rename, entries };
}

it.runIf(POSTGRES)(
  'moves a value another instance saves while the rename waits for the revision lock',
  async () => {
    const { fixture, saved, connection, rename, entries } = await setup();
    try {
      const locked = gate();
      const release = gate();
      // A store write from another instance: it holds the revision row while it saves the old path.
      const write = connection.transaction(async (db) => {
        const { updatedCount } = await db.query
          .updateTable('configMeta')
          .set({
            revision: Number(saved.revision) + 1,
            updatedAt: new Date().toISOString(),
          })
          .where('id', '=', 'store')
          .where('revision', '=', Number(saved.revision))
          .execute();
        expect(updatedCount).toBe(1);
        await db.query
          .updateTable('configEntries')
          .set({ value: 'warn' })
          .where('path', '=', 'feature.oldLevel')
          .execute();
        locked.open();
        await release.wait;
      });
      await locked.wait;
      const migration = rename();
      await waitForLockWait(fixture);
      release.open();
      await write;
      await expect(migration).resolves.toBe('renamed');
      await expect(entries()).resolves.toEqual([
        { path: 'feature.level', value: 'warn' },
      ]);
    } finally {
      await fixture.close();
    }
  },
);

it.runIf(POSTGRES)(
  'refuses a save that waits for a rename holding the revision lock',
  async () => {
    const { fixture, store, saved, connection, entries } = await setup();
    try {
      const renamed = gate();
      const release = gate();
      // The migration renames, then keeps its transaction open.
      const migration = connection.transaction(async (db) => {
        const result = await renameConfigStoreEntry(
          {
            builder: connection.builder,
            query: db.query,
            container: new ServiceContainer(),
          },
          'feature.oldLevel',
          'feature.level',
        );
        renamed.open();
        await release.wait;
        return result;
      });
      await renamed.wait;
      // Another instance saves the old path against the revision it read before the migration.
      const write = store.write(
        [{ op: 'set', path: 'feature.oldLevel', value: 'warn' }],
        { expectedRevision: saved.revision },
      );
      await waitForLockWait(fixture);
      release.open();
      await expect(migration).resolves.toBe('renamed');
      await expect(write).rejects.toMatchObject({
        code: 'CONFIG_REVISION_CONFLICT',
      });
      await expect(entries()).resolves.toEqual([
        { path: 'feature.level', value: 'debug' },
      ]);
    } finally {
      await fixture.close();
    }
  },
);
