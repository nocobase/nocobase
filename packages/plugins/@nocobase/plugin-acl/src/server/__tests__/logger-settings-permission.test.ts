/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer } from '@nocobase/test';
import Migration from '../migrations/20261219174000-logger-settings-permission';

describe('logger settings permission migration', () => {
  it('preserves unrelated rules and strategies and applies each change only once', async () => {
    const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
    try {
      const roles = app.db.getRepository('roles');
      const dataRoles = app.db.getRepository('dataSourcesRoles');
      const other = ['!ui.*', '!pm', '!pm.vendor.index'];
      const cases: [string, string[], string[], boolean][] = [
        ['denied', ['pm.*', '!pm.logger'], ['pm.*', '!pm.logger.logger'], false],
        ['both', ['pm.*', '!pm.logger', '!pm.logger.logger'], ['pm.*', '!pm.logger.logger'], false],
        ['explicit', ['pm.*', '!pm.logger.logger'], ['pm.*', '!pm.logger.logger'], false],
        ['menu_only', ['pm.logger'], ['pm.logger'], false],
        ['granted', ['pm.logger.logger'], ['pm.logger.logger'], true],
        ['checked', ['pm.*', '!pm.logger.index'], ['pm.*'], true],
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
          expect(!!app.acl.can({ role: name, resource: 'logger', action: 'list' }), name).toBe(allowed);
        }
        expect((await dataRoles.findOne({ filter })).get('strategy')).toEqual(strategy);
      }
    } finally {
      await app.destroy();
    }
  });
});
