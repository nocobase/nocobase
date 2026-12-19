/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer } from '@nocobase/test';
import Migration from '../migrations/20261219184300-public-forms-settings-permission';

describe('Public forms settings permission migration', () => {
  it('removes only the old list and detail exclusions and preserves public form management access', async () => {
    const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
    try {
      await app.pm.enable('public-forms');
      const roles = app.db.getRepository('roles');
      const dataRoles = app.db.getRepository('dataSourcesRoles');
      const index = '!pm.public-forms.index';
      const v2Detail = '!pm.public-forms.:name';
      const classicDetail = '!pm.public-forms/:name';
      const cases = [
        { name: 'checked', old: [index], keep: ['pm.*'], status: 200 },
        { name: 'classic', old: [classicDetail], keep: ['pm.*'], status: 200 },
        { name: 'v2', old: [v2Detail], keep: ['pm.*'], status: 200 },
        {
          name: 'unchecked',
          old: [index, v2Detail, classicDetail],
          keep: ['pm.*', '!pm.public-forms'],
          status: 403,
        },
        { name: 'disabled', old: [index], keep: ['!pm.*', '!ui.*', '!pm.api-keys.index'], status: 403 },
        {
          name: 'custom',
          old: [v2Detail, classicDetail],
          keep: [
            'pm.public-forms',
            'pm.public-forms.index',
            '!pm.public-forms.index.other',
            '!pm.public-forms/:name/other',
          ],
          status: 200,
        },
      ];
      for (const { name, old, keep } of cases) {
        await roles.create({ values: { name, snippets: [...keep, ...old] } });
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
        expect((await agent.resource('publicForms').list()).status, name).toBe(status);
      }
      expect((await dataRoles.findOne({ filter })).get('strategy')).toEqual(strategy);
    } finally {
      await app.destroy();
    }
  });
});
