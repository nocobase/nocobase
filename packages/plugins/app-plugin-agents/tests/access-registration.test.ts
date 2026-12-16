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
});
