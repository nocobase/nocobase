/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer } from '@nocobase/test';
import Migration from '../migrations/20261219174100-environment-variables-settings-permission';

describe('environment-variables settings permission migration', () => {
  it('preserves unrelated rules and strategies and applies each change only once', async () => {
    const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
    try {
      const roles = app.db.getRepository('roles');
      const dataRoles = app.db.getRepository('dataSourcesRoles');
      const other = ['!ui.*', '!pm', '!pm.vendor.index'];
      const cases: [string, string[], string[], boolean][] = [
        ['denied', ['pm.*', '!pm.environment'], ['pm.*', '!pm.environment-variables'], false],
        [
          'both',
          ['pm.*', '!pm.environment', '!pm.environment-variables'],
          ['pm.*', '!pm.environment-variables'],
          false,
        ],
        ['explicit', ['pm.*', '!pm.environment-variables'], ['pm.*', '!pm.environment-variables'], false],
        ['menu_only', ['pm.environment'], ['pm.environment'], false],
        ['granted', ['pm.environment-variables'], ['pm.environment-variables'], true],
        ['checked', ['pm.*', '!pm.environment.index'], ['pm.*'], true],
      ];
      for (const [name, rules] of cases) {
        await roles.create({ values: { name, snippets: [...other, ...rules] } });
      }
      const filter = { roleName: cases[0][0], dataSourceKey: 'main' };
      const strategy = { actions: ['view:own'] };
      await dataRoles.update({ filter, values: { strategy } });
      const context = {
        app,
        db: app.db,
        sequelize: app.db.sequelize,
        queryInterface: app.db.sequelize.getQueryInterface(),
      };
      const migration = new Migration(context);

      for (let pass = 0; pass < 2; pass++) {
        await migration.up();
        for (const [name, , expected, allowed] of cases) {
          const role = await roles.findOne({ filterByTk: name });
          expect([...(role.get('snippets') as string[])].sort(), name).toEqual([...other, ...expected].sort());
          expect(!!app.acl.can({ role: name, resource: 'environmentVariables', action: 'create' }), name).toBe(allowed);
        }
        expect((await dataRoles.findOne({ filter })).get('strategy')).toEqual(strategy);
      }
    } finally {
      await app.destroy();
    }
  });
});
