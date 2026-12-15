import { createAppAuthorization } from '@nocobase/app-plugin-authorization';
import { createTestDatabase } from '@nocobase/app-testing/server';
import { describe, expect, it } from 'vitest';

import {
  registerBusinesses,
  registerSettings,
} from '../server/providers/authorization.js';
describe('the businesses on the authorization plugin', () => {
  it('registers every level of every action and lists each business', async () => {
    const testDatabase = await createTestDatabase();
    const database = testDatabase.database;
    try {
      const authz = createAppAuthorization({
        connection: database.connection(),
      });
      registerBusinesses(authz);

      registerSettings(authz);
      expect(authz.resources.get('agents.workspace')).toMatchObject({
        surface: 'app',
        usedOn: ['settings.skills'],
        actions: {
          'edit.related': { description: expect.anything() },
          'edit.all': { description: expect.anything() },
        },
      });
      expect(authz.resources.get('agents.cli')).toMatchObject({
        surface: 'app',
        actions: {
          use: {
            description: expect.anything(),
            humanOnly: expect.anything(),
          },
        },
      });
      for (const item of [
        'agents',
        'prices',
        'runners',
        'services',
        'skills',
      ]) {
        const resource = authz.resources.get('agents.' + item)!;
        expect(resource.surface).toBe('settings');
        expect(Boolean(resource.actions.manage.humanOnly)).toBe(
          item !== 'skills',
        );
        expect(resource.actions.read.humanOnly).toBeUndefined();
      }
    } finally {
      await testDatabase.destroy();
    }
  });

  it('grants agents.cli/use to the member permission set once and respects later revocations', async () => {
    const testDatabase = await createTestDatabase();
    const conn = testDatabase.database.connection();
    try {
      const knex = await conn.client<{
        raw(sql: string): Promise<unknown>;
      }>();
      await knex.raw(
        'CREATE TABLE "authorization_permission_sets" ("id" TEXT PRIMARY KEY NOT NULL, "key" TEXT NOT NULL, "grants" TEXT NOT NULL, "revision" TEXT, "updated_at" TEXT NOT NULL)',
      );
      await knex.raw(
        'CREATE TABLE "ag_settings" ("key" TEXT PRIMARY KEY NOT NULL, "value" TEXT NOT NULL, "updated_at" TEXT NOT NULL)',
      );
      const now = new Date();
      await conn.query
        .insertInto('authorizationPermissionSets')
        .values({
          id: 'member-id',
          key: 'member',
          grants: JSON.stringify([]),
          revision: 'rev-0',
          updatedAt: now,
        })
        .execute();

      const { default: cliGrantSeed } =
        await import('../database/seeds/202612150001_ag_cli_use_grant.js');
      const runSeed = () =>
        cliGrantSeed.run({
          query: conn.query,
          config: {} as never,
          connection: conn,
        } as never);

      await runSeed();
      const afterFirst = await conn.query
        .selectFrom('authorizationPermissionSets')
        .select('grants')
        .where('key', '=', 'member')
        .executeTakeFirstOrThrow();
      expect(JSON.parse(String(afterFirst.grants))).toEqual([
        {
          resource: { type: 'resource', id: 'agents.cli' },
          actions: [{ action: 'use' }],
        },
      ]);

      // Simulate an administrator revoking agents.cli/use from member.
      await conn.query
        .updateTable('authorizationPermissionSets')
        .set({ grants: JSON.stringify([]), updatedAt: new Date() })
        .where('key', '=', 'member')
        .execute();

      await runSeed();
      const afterRevoke = await conn.query
        .selectFrom('authorizationPermissionSets')
        .select('grants')
        .where('key', '=', 'member')
        .executeTakeFirstOrThrow();
      expect(JSON.parse(String(afterRevoke.grants))).toEqual([]);
    } finally {
      await testDatabase.destroy();
    }
  });
});
