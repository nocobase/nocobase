/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { mergeRole } from '@nocobase/acl';
import { createMockServer } from '@nocobase/test';

it('uses the Classic reference template switch for management and keeps shared template reads', async () => {
  const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
  try {
    const roles = app.db.getRepository('roles');
    const legacy = '!pm.ui-schema-storage.block-templates';
    const current = '!pm.ui-templates.reference-v1';
    const inherited = '!pm.ui-templates.inherited-v1';
    const cases: [string, string[], string[], boolean][] = [
      ['allowed', ['pm.*', inherited], ['pm.*', inherited], true],
      ['menu', ['pm.*', current], ['pm.*', current], false],
      ['legacy', ['pm.*', legacy], ['pm.*', current], false],
      ['both', ['pm.*', legacy, current, inherited], ['pm.*', current, inherited], false],
      ['disabled', ['!pm.*', legacy], ['!pm.*', current], false],
    ];
    for (const [name, snippets] of cases) {
      await roles.create({ values: { name, snippets: [...snippets, '!ui.*'] } });
    }
    const filter = { roleName: 'legacy', dataSourceKey: 'main' };
    const strategy = { actions: ['view:own'] };
    await app.db.getRepository('dataSourcesRoles').update({ filter, values: { strategy } });
    const { afterLoad } = await app.pm.get('acl').loadMigrations();
    const migration = afterLoad.find((item) => item.name.startsWith('20261220185100-reference-template-permission'));
    await migration.up();
    await migration.up();

    for (const [name, , expected, allowed] of cases) {
      const role = await roles.findOne({ filterByTk: name });
      expect([...(role.get('snippets') as string[])].sort(), name).toEqual([...expected, '!ui.*'].sort());
      const user = await app.db.getRepository('users').create({ values: { roles: [name] } });
      const agent = await app.agent().login(user, name);
      const templates = agent.resource('uiSchemaTemplates');
      expect((await templates.list()).status, name).toBe(200);
      const values = { key: 'ref-' + name, name };
      expect((await templates.create({ values })).status, name).toBe(allowed ? 200 : 403);
      expect(!!(await app.db.getRepository('uiSchemaTemplates').findOne({ filterByTk: values.key }))).toBe(allowed);
    }
    expect((await app.db.getRepository('dataSourcesRoles').findOne({ filter })).get('strategy')).toEqual(strategy);
    const combined = (names: string[]) => mergeRole(app.acl.getRoles(names)).snippets;
    expect(combined(['menu', 'legacy'])).toContain(current);
    expect(combined(['menu', 'allowed'])).not.toContain(current);
  } finally {
    await app.destroy();
  }
});
