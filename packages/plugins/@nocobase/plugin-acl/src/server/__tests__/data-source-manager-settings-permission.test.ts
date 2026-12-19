/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer } from '@nocobase/test';
import Migration from '../migrations/20261219174200-data-source-manager-settings-permission';

describe('data-source-manager settings permission migration', () => {
  it('preserves unrelated rules and strategies and applies each change only once', async () => {
    const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
    try {
      const roles = app.db.getRepository('roles');
      const dataRoles = app.db.getRepository('dataSourcesRoles');
      const other = ['!ui.*', '!pm', '!pm.vendor.index'];
      const cases: [string, string[], string[], boolean][] = [
        [
          'checked',
          ['pm.*', '!pm.data-source-manager', '!pm.data-source-manager.data-source-main'],
          ['pm.*', '!pm.data-source-manager.data-source-main'],
          true,
        ],
        [
          'unchecked',
          ['pm.*', '!pm.data-source-manager*', '!pm.data-source-manager'],
          ['pm.*', '!pm.data-source-manager*'],
          false,
        ],
        [
          'explicit',
          ['pm.data-source-manager', '!pm.data-source-manager'],
          ['pm.data-source-manager', '!pm.data-source-manager'],
          false,
        ],
        ['disabled', ['!pm.*', '!pm.data-source-manager'], ['!pm.*', '!pm.data-source-manager'], false],
        [
          'custom',
          ['!pm.data-source-manager*', '!pm.data-source-manager'],
          ['!pm.data-source-manager*', '!pm.data-source-manager'],
          false,
        ],
        ['granted', ['pm.data-source-manager'], ['pm.data-source-manager'], true],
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
          expect(!!app.acl.can({ role: name, resource: 'dataSources', action: 'create' }), name).toBe(allowed);
        }
        expect((await dataRoles.findOne({ filter })).get('strategy')).toEqual(strategy);
      }
    } finally {
      await app.destroy();
    }
  });

  it('allows reselecting data sources after upgrading with plugin configuration turned off', async () => {
    const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
    try {
      const roles = app.db.getRepository('roles');
      const name = 'disabled-plugins';
      const parent = '!pm.data-source-manager*';
      const provider = '!pm.data-source-manager.data-source-main';
      // Deselecting all in the old V2 editor excluded both the menu and its list page.
      await roles.create({ values: { name, snippets: ['pm.*', parent, '!pm.data-source-manager', provider] } });
      const admin = await app.db.getRepository('users').create({ values: { roles: ['admin'] } });
      const agent = await app.agent().login(admin);
      const configurePlugins = (enabled: boolean) =>
        agent.resource('roles').setSystemSnippet({ filterByTk: name, values: { snippet: 'pm.*', enabled } });
      const canCreate = () => app.acl.can({ role: name, resource: 'dataSources', action: 'create' });
      const read = async () => (await roles.findOne({ filterByTk: name })).get('snippets') as string[];

      expect((await configurePlugins(false)).status).toBe(200);
      const migration = new Migration({
        app,
        db: app.db,
        sequelize: app.db.sequelize,
        queryInterface: app.db.sequelize.getQueryInterface(),
      });
      await migration.up();
      await migration.up();
      expect(new Set(await read())).toEqual(new Set(['!pm.*', parent, provider]));
      expect(canCreate()).toBeNull();

      expect((await configurePlugins(true)).status).toBe(200);
      expect(canCreate()).toBeNull();
      expect((await agent.resource('roles.snippets', name).remove({ values: [parent] })).status).toBe(200);
      expect(canCreate()).toBeTruthy();
      expect(new Set(await read())).toEqual(new Set(['pm.*', provider]));
      expect(app.acl.can({ role: name, resource: 'collections', action: 'create' })).toBeNull();
    } finally {
      await app.destroy();
    }
  });
});
