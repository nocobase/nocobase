/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer } from '@nocobase/test';
import Migration from '../migrations/20261220132000-locale-tester-settings-permission';

describe('Locale tester settings permission migration', () => {
  it('removes only the obsolete default page exclusion and preserves locale tester access', async () => {
    const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
    try {
      const roles = app.db.getRepository('roles');
      const dataRoles = app.db.getRepository('dataSourcesRoles');
      const cases = [
        { name: 'checked', keep: ['pm.*'], status: 200 },
        { name: 'unchecked', keep: ['pm.*', '!pm.locale-tester'], status: 403 },
        { name: 'disabled', keep: ['!pm.*', '!ui.*', '!pm.vendor.index'], status: 403 },
        {
          name: 'other',
          keep: ['pm.*', '!pm.locale-tester.index.other', '!pm.localization.localization'],
          status: 200,
        },
      ];
      for (const { name, keep } of cases) {
        await roles.create({ values: { name, snippets: [...keep, '!pm.locale-tester.index'] } });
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

      for (const { name } of cases) {
        expect(app.acl.getRole(name).snippets, name).not.toContain('!pm.locale-tester.index');
      }
      await app.pm.enable('locale-tester');
      for (const { name, keep, status } of cases) {
        const role = await app.db.getRepository('roles').findOne({ filterByTk: name });
        expect(role.get('snippets'), name).toEqual([...keep].sort());
        const user = await app.db.getRepository('users').create({ values: { roles: [name] } });
        const agent = await app.agent().login(user, name);
        expect((await agent.resource('localeTester').get()).status, name).toBe(status);
      }
      expect((await app.db.getRepository('dataSourcesRoles').findOne({ filter })).get('strategy')).toEqual(strategy);
    } finally {
      await app.destroy();
    }
  });
});
