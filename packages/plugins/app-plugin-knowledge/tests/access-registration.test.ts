import { createAppAuthorization } from '@nocobase/app-plugin-authorization';
import { createTestDatabase } from '@nocobase/app-testing/server';
import { describe, expect, it } from 'vitest';

import { registerBusinesses } from '../server/providers/authorization.js';
import {
  BUSINESS_KEYS,
  BUSINESS_SECTION,
  RESOURCE_TYPE,
  levelActionsOf,
} from '../shared/access.js';

describe('the businesses on the authorization plugin', () => {
  it('registers every level of every action and lists each business', async () => {
    const testDatabase = await createTestDatabase();
    const database = testDatabase.database;
    try {
      const authz = createAppAuthorization({
        connection: database.connection(),
      });
      registerBusinesses(authz);
      const type = authz.resourceTypes.get(RESOURCE_TYPE);
      for (const { business, key, action } of BUSINESS_KEYS) {
        expect(
          authz.resources.get(business)?.actions[action + '.all']?.description,
        ).toMatchObject({
          key: `access.businesses.knowledge.actions.${action}.allDescription`,
        });
        const names = type.items?.get(business)?.actions.map((a) => a.name);
        for (const { name } of levelActionsOf(key))
          expect(names).toContain(name);
        expect(
          authz.ui.placementOf({ type: RESOURCE_TYPE, id: business })?.section,
        ).toBe(BUSINESS_SECTION);
      }
      expect(
        type.items?.get('kb.knowledge')?.actions.map((a) => a.name),
      ).toEqual(expect.arrayContaining(['read.related', 'read.all']));
      expect(
        authz.resources.get('kb.knowledge')?.actions['read.related'],
      ).toMatchObject({
        description: expect.objectContaining({
          key: 'access.businesses.knowledge.actions.read.description',
        }),
      });
    } finally {
      await testDatabase.destroy();
    }
  });
});
