/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer } from '@nocobase/test';

it('removes only retired mobile-client exclusions without changing mobile access or data source permissions', async () => {
  const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
  try {
    const roles = app.db.getRepository('roles');
    const dataRoles = app.db.getRepository('dataSourcesRoles');
    const group = '!pm.mobile-client';
    const ui = '!pm.mobile-client.interface';
    const config = '!pm.mobile-client.app';
    const cases = [
      { name: 'unchanged', old: [], keep: ['pm.*', '!pm.mobile'] },
      { name: 'group', old: [group], keep: ['pm.*', '!pm.routes'] },
      { name: 'interface', old: [ui], keep: ['pm.*', '!pm.mobile', 'pm'] },
      { name: 'config', old: [config], keep: ['pm.mobile', '!pm'] },
      { name: 'disabled', old: [group, ui], keep: ['!pm.*', '!pm.mobile', '!ui.*'] },
      { name: 'children', old: [ui, config], keep: ['pm.*', 'pm', '!pm'] },
      { name: 'empty', old: [group, config], keep: [] },
      {
        name: 'all',
        old: [group, ui, config],
        keep: ['pm.*', '!pm', '!pm.mobile', '!pm.mobile-client.app.extra', 'pm.mobile-client', '!pm.mobile-client.*'],
      },
    ];
    const mobileStatus = async (name: string) => {
      const user = await app.db.getRepository('users').create({ values: { roles: [name] } });
      const agent = await app.agent().login(user, name);
      return (await agent.resource('mobileRoutes').list()).status;
    };
    const before = new Map<string, number>();
    for (const { name, old, keep } of cases) {
      await roles.create({ values: { name, snippets: [...old, ...keep] } });
      const status = await mobileStatus(name);
      expect([200, 403], name).toContain(status);
      before.set(name, status);
    }
    expect(new Set(before.values())).toEqual(new Set([200, 403]));
    const filter = { roleName: 'all', dataSourceKey: 'main' };
    const strategy = { actions: ['view:own'] };
    await dataRoles.update({ filter, values: { strategy } });

    const { afterLoad } = await app.pm.get('acl').loadMigrations();
    const migrations = afterLoad.filter((item) =>
      item.name.startsWith('20261220152400-remove-retired-mobile-client-snippets'),
    );
    expect(migrations).toHaveLength(1);
    await migrations[0].up();
    await migrations[0].up();

    for (const { name, keep } of cases) {
      const role = await roles.findOne({ filterByTk: name });
      expect(role.get('snippets'), name).toEqual([...keep].sort());
      expect(app.acl.getRole(name).snippets, name).toEqual(new Set(keep));
      expect(await mobileStatus(name), name).toBe(before.get(name));
    }
    expect((await dataRoles.findOne({ filter })).get('strategy')).toEqual(strategy);
  } finally {
    await app.destroy();
  }
});
