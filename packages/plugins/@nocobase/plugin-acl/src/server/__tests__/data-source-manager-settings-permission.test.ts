/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer, type MockServer } from '@nocobase/test';
import Migration from '../migrations/20261219174200-data-source-manager-settings-permission';
import DisabledMigration from '../migrations/20261220214700-data-source-manager-disabled-permission';

function migrationContext(app: MockServer) {
  return {
    app,
    db: app.db,
    sequelize: app.db.sequelize,
    queryInterface: app.db.sequelize.getQueryInterface(),
  };
}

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
      const migration = new Migration(migrationContext(app));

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
      const context = migrationContext(app);
      const migration = new Migration(context);
      await migration.up();
      await migration.up();
      await new DisabledMigration(context).up();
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

  it('keeps a legacy list denial editable after plugin configuration is re-enabled', async () => {
    const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
    try {
      const roles = app.db.getRepository('roles');
      const users = app.db.getRepository('users');
      const name = 'reselected';
      const menu = '!pm.data-source-manager*';
      const legacy = '!pm.data-source-manager';
      const provider = '!pm.data-source-manager.data-source-main';
      const other = ['!pm.acl.roles', '!pm.vendor.index'];
      const read = async (filterByTk = name) => (await roles.findOne({ filterByTk })).get('snippets');
      const admin = await app.agent().login(await users.create({ values: { roles: ['admin'] } }));
      const select = () => admin.resource('roles.snippets', name).remove({ values: [menu] });
      const configure = (enabled: boolean) =>
        admin.resource('roles').setSystemSnippet({ filterByTk: name, values: { snippet: 'pm.*', enabled } });

      // Old V2 "deselect all" wrote both exclusions. Selecting the menu again removed only the wildcard.
      await roles.create({ values: { name, snippets: ['pm.*', menu, legacy, ...other] } });
      expect((await select()).status).toBe(200);
      expect((await configure(false)).status).toBe(200);
      const context = migrationContext(app);
      await new Migration(context).up();
      expect(await read()).toEqual(['!pm.*', legacy, ...other].sort());

      const filter = { roleName: name, dataSourceKey: 'main' };
      const strategy = { actions: ['view:own'] };
      const dataRoles = app.db.getRepository('dataSourcesRoles');
      await dataRoles.update({ filter, values: { strategy } });
      await roles.create({ values: { name: 'blocked', snippets: ['pm.*', menu] } });
      await roles.create({ values: { name: 'active', snippets: ['pm.*', legacy] } });
      await roles.create({ values: { name: 'scoped', snippets: ['!pm.*', legacy, menu, provider] } });
      await roles.create({ values: { name: 'unrelated', snippets: ['!pm.*', provider] } });

      const migration = new DisabledMigration(context);
      await migration.up();
      await migration.up();
      const expected = ['!pm.*', menu, ...other];
      expect(await read()).toEqual(expected.sort());
      expect(app.acl.getRole(name).snippets).toEqual(new Set(expected));
      expect(await read('active')).toEqual(['pm.*', legacy].sort());
      expect(await read('scoped')).toEqual(['!pm.*', menu, provider].sort());
      expect(await read('unrelated')).toEqual(['!pm.*', provider].sort());
      expect((await dataRoles.findOne({ filter })).get('strategy')).toEqual(strategy);

      expect((await configure(true)).status).toBe(200);
      const user = await app.agent().login(await users.create({ values: { roles: [name] } }), name);
      const canCreateWithBothRoles = () =>
        app.acl.can({ roles: [name, 'blocked'], resource: 'dataSources', action: 'create' });
      const canCreateCollection = () => app.acl.can({ role: name, resource: 'collections', action: 'create' });
      expect((await user.resource('dataSources').list()).status).toBe(403);
      expect(canCreateWithBothRoles()).toBeNull();
      expect(canCreateCollection()).toBeNull();

      expect((await select()).status).toBe(200);
      expect(await read()).toEqual(['pm.*', ...other].sort());
      expect((await user.resource('dataSources').list()).status).toBe(200);
      expect(canCreateWithBothRoles()).toBeTruthy();
      expect(canCreateCollection()).toBeTruthy();
    } finally {
      await app.destroy();
    }
  });
});
