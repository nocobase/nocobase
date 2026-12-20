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

it('removes only the retired AI data source exclusion when AI is disabled', async () => {
  const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
  try {
    if (app.pm.get('ai')?.enabled) await app.pm.disable('ai');
    const roles = app.db.getRepository('roles');
    const dataRoles = app.db.getRepository('dataSourcesRoles');
    const retired = '!pm.ai.datasource';
    const cases = [
      { name: 'unchanged', old: [], keep: ['pm.*', '!pm.ai.settings'] },
      { name: 'reopened', old: [retired], keep: ['pm.*', 'pm', '!ui.*'] },
      { name: 'parentOff', old: [retired], keep: ['pm.*', '!pm.ai', '!pm.ai.employees'] },
      { name: 'employeeOff', old: [retired], keep: ['pm.*', '!pm.ai.employees'] },
      { name: 'disabled', old: [retired], keep: ['!pm.*', '!pm.ai.knowledgeBase', '!pm.ai.settings'] },
      { name: 'other', old: [retired, retired], keep: ['pm.*', '!pm.data-source-manager*', '!pm.ai.datasource.extra'] },
      { name: 'empty', old: [retired], keep: [] },
    ];
    for (const { name, old, keep } of cases) {
      await roles.create({ values: { name, snippets: [...old, ...keep] } });
    }
    const filter = { roleName: 'reopened', dataSourceKey: 'main' };
    const strategy = { actions: ['view:own'] };
    await dataRoles.update({ filter, values: { strategy } });

    const { afterLoad } = await app.pm.get('acl').loadMigrations();
    const migrations = afterLoad.filter((item) =>
      item.name.startsWith('20261220181000-remove-retired-ai-datasource-snippet'),
    );
    expect(migrations).toHaveLength(1);
    await migrations[0].up();
    await migrations[0].up();

    for (const { name, keep } of cases) {
      const role = await roles.findOne({ filterByTk: name });
      expect(role.get('snippets'), name).toEqual([...keep].sort());
      expect(app.acl.getRole(name).snippets, name).toEqual(new Set(keep));
    }
    expect((await dataRoles.findOne({ filter })).get('strategy')).toEqual(strategy);

    await app.pm.enable('ai');
    const canList = (role: string) => !!app.acl.can({ role, resource: 'aiEmployees', action: 'list' });
    expect(canList('reopened')).toBe(true);
    expect(canList('employeeOff')).toBe(false);
    expect(canList('parentOff')).toBe(false);
    const combined = (names: string[]) => mergeRole(app.acl.getRoles(names)).snippets;
    expect(combined(['parentOff', 'employeeOff'])).toContain('!pm.ai.employees');
    expect(combined(['parentOff', 'reopened'])).not.toContain('!pm.ai.employees');
    expect(combined(['parentOff', 'employeeOff'])).not.toContain(retired);
  } finally {
    await app.destroy();
  }
});
