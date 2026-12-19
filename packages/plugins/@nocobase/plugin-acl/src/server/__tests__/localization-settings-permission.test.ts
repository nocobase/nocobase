/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer } from '@nocobase/test';
import Migration from '../migrations/20261219184200-localization-settings-permission';

describe('Localization settings permission migration', () => {
  it('removes only the obsolete default page exclusion and preserves localization access', async () => {
    const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
    try {
      await app.pm.enable('localization');
      const roles = app.db.getRepository('roles');
      const dataRoles = app.db.getRepository('dataSourcesRoles');
      const cases = [
        { name: 'checked', keep: ['pm.*'], status: 200 },
        { name: 'unchecked', keep: ['pm.*', '!pm.localization.localization'], status: 403 },
        { name: 'disabled', keep: ['!pm.*', '!ui.*', '!pm.api-keys.index', '!pm.vendor.index'], status: 403 },
        {
          name: 'custom',
          keep: ['pm.localization.localization', 'pm.localization.index', '!pm.localization.index.other'],
          status: 200,
        },
      ];
      for (const { name, keep } of cases) {
        await roles.create({ values: { name, snippets: [...keep, '!pm.localization.index'] } });
      }
      const filter = { roleName: 'checked', dataSourceKey: 'main' };
      const strategy = { actions: ['view:own'] };
      await dataRoles.update({ filter, values: { strategy } });
      const context = {
        app,
        db: app.db,
        sequelize: app.db.sequelize,
        queryInterface: app.db.sequelize.getQueryInterface(),
      };
      const migration = new Migration(context);
      await migration.up();
      await migration.up();

      for (const { name, keep, status } of cases) {
        const role = await roles.findOne({ filterByTk: name });
        expect(role.get('snippets'), name).toEqual([...keep].sort());
        expect(app.acl.getRole(name).snippets, name).toEqual(new Set(keep));
        const user = await app.db.getRepository('users').create({ values: { roles: [name] } });
        const agent = await app.agent().login(user, name);
        expect((await agent.resource('localizationTexts').list()).status, name).toBe(status);
      }
      expect((await dataRoles.findOne({ filter })).get('strategy')).toEqual(strategy);
    } finally {
      await app.destroy();
    }
  });
});
