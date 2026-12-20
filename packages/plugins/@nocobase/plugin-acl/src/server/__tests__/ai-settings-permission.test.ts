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

describe('ai settings permission migration', () => {
  it('unifies only the two employee exclusions and preserves role settings on retry', async () => {
    const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
    try {
      await app.pm.enable('ai');
      app.acl.registerSnippet({ name: 'pm.ai.extension', actions: ['aiExtension:*'] });
      const roles = app.db.getRepository('roles');
      const dataRoles = app.db.getRepository('dataSourcesRoles');
      const other = ['!ui.*', '!pm', '!pm.vendor.index'];
      const custom = ['pm.ai.ai-employees', 'pm.ai.employees', 'pm.ai.e*', '!pm.ai.ai-*'];
      const cases: [string, string[], string[], boolean][] = [
        ['legacy', ['pm.*', '!pm.ai.ai-employees'], ['pm.*', '!pm.ai.employees'], false],
        ['denied', ['pm.*', '!pm.ai.employees'], ['pm.*', '!pm.ai.employees'], false],
        ['both', ['pm.*', '!pm.ai.employees', '!pm.ai.ai-employees'], ['pm.*', '!pm.ai.employees'], false],
        [
          'duplicates',
          ['pm.*', '!pm.ai.employees', '!pm.ai.employees', '!pm.vendor', '!pm.vendor'],
          ['pm.*', '!pm.ai.employees', '!pm.vendor', '!pm.vendor'],
          false,
        ],
        [
          'mixed',
          ['pm.*', '!pm.ai.ai-employees', '!pm.ai.settings', '!pm.ai.employees', '!pm.ai.ai-employees'],
          ['pm.*', '!pm.ai.employees', '!pm.ai.settings'],
          false,
        ],
        ['disabled', ['!pm.*', '!pm.ai.ai-employees'], ['!pm.*', '!pm.ai.employees'], false],
        ['disabled_menu', ['!pm.*', '!pm.ai.employees'], ['!pm.*', '!pm.ai.employees'], false],
        ['custom', [...custom, '!pm.ai.ai-employees'], [...custom, '!pm.ai.employees'], false],
        ['other_tab', ['pm.*', '!pm.ai.llm-services'], ['pm.*', '!pm.ai.llm-services'], true],
        ['parent', ['pm.*', '!pm.ai'], ['pm.*', '!pm.ai'], false],
        ['enabled', ['pm.*'], ['pm.*'], true],
      ];
      for (const [name, rules] of cases) {
        const role = await roles.create({ values: { name, snippets: [...other, ...rules] } });
        if (new Set(rules).size !== rules.length) {
          // The set field normally removes duplicates before saving.
          await role.update({ snippets: [...other, ...rules] }, { hooks: false });
        }
      }
      const filter = { roleName: cases[0][0], dataSourceKey: 'main' };
      const strategy = { actions: ['view:own'] };
      await dataRoles.update({ filter, values: { strategy } });
      const { afterLoad } = await app.pm.get('acl').loadMigrations();
      const migrations = afterLoad.filter((item) => item.name.startsWith('20261219174300-ai-settings-permission'));
      expect(migrations).toHaveLength(1);
      const migrator = app.db.createMigrator({ migrations });
      const checkRoles = async () => {
        for (const [name, , expected, allowed] of cases) {
          const role = await roles.findOne({ filterByTk: name });
          expect([...(role.get('snippets') as string[])].sort(), name).toEqual([...other, ...expected].sort());
          expect(!!app.acl.can({ role: name, resource: 'aiEmployees', action: 'create' }), name).toBe(allowed);
        }
        expect((await dataRoles.findOne({ filter })).get('strategy')).toEqual(strategy);
      };

      // Simulate an interruption after the role changes commit but before the migration is recorded.
      await migrations[0].up();
      await checkRoles();
      expect(await migrator.up()).toHaveLength(1);
      await checkRoles();
      expect(await migrator.up()).toHaveLength(0);

      const user = await app.db.getRepository('users').create({ values: { roles: ['parent'] } });
      const agent = await app.agent().login(user, 'parent');
      expect((await agent.resource('aiEmployees').list()).status).toBe(403);
      expect((await agent.resource('aiEmployees').listByUser()).status).toBe(200);
      expect(app.acl.can({ role: 'parent', resource: 'aiExtension', action: 'list' })).toBeNull();
      expect(app.acl.can({ role: 'denied', resource: 'aiExtension', action: 'list' })).toBeTruthy();
      const combined = (otherRole: string) => mergeRole(app.acl.getRoles(['parent', otherRole])).snippets;
      expect(combined('denied')).toContain('!pm.ai.employees');
      expect(combined('enabled')).not.toContain('!pm.ai.employees');
      expect(app.acl.can({ role: 'enabled', resource: 'roles.aiEmployees', action: 'list' })).toBeTruthy();
      expect(app.acl.can({ role: 'denied', resource: 'roles.aiEmployees', action: 'list' })).toBeNull();
      expect(app.acl.can({ role: 'denied', resource: 'llmServices', action: 'create' })).toBeTruthy();
      const admin = await app.db.getRepository('users').create({ values: { roles: ['admin'] } });
      const editor = await app.agent().login(admin, 'admin');
      const response = await editor.resource('roles').setSystemSnippet({
        filterByTk: 'disabled',
        values: { snippet: 'pm.*', enabled: true },
      });
      expect(response.status).toBe(200);
      expect(app.acl.can({ role: 'disabled', resource: 'llmServices', action: 'create' })).toBeTruthy();
      expect(app.acl.can({ role: 'disabled', resource: 'aiEmployees', action: 'list' })).toBeNull();

      await roles.update({ filterByTk: 'parent', values: { snippets: [...other, 'pm.*'] } });
      expect((await agent.resource('aiEmployees').list()).status).toBe(200);
    } finally {
      await app.destroy();
    }
  });
});
