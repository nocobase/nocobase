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
import Migration from '../migrations/20261219174300-ai-settings-permission';

describe('ai settings permission migration', () => {
  it('preserves unrelated rules and strategies and applies each change only once', async () => {
    const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
    try {
      await app.pm.enable('ai');
      app.acl.registerSnippet({ name: 'pm.ai.extension', actions: ['aiExtension:*'] });
      const roles = app.db.getRepository('roles');
      const dataRoles = app.db.getRepository('dataSourcesRoles');
      const other = ['!ui.*', '!pm', '!pm.vendor.index'];
      const cases: [string, string[], string[], boolean][] = [
        ['denied', ['pm.*', '!pm.ai.employees'], ['pm.*', '!pm.ai.list'], false],
        ['both', ['pm.*', '!pm.ai.employees', '!pm.ai.ai-employees'], ['pm.*', '!pm.ai.list'], false],
        ['explicit', ['pm.*', '!pm.ai.ai-employees'], ['pm.*', '!pm.ai.list'], false],
        ['disabled', ['!pm.*', '!pm.ai.ai-employees'], ['!pm.*', '!pm.ai.list'], false],
        ['already_denied', ['pm.*', '!pm.ai.list', '!pm.ai.employees'], ['pm.*', '!pm.ai.list'], false],
        ['menu_only', ['pm.ai.employees'], ['pm.ai.employees'], false],
        ['granted', ['pm.ai.ai-employees'], ['pm.ai.list'], true],
        ['conflict', ['pm.ai.ai-employees', '!pm.ai.employees'], ['pm.ai.list', '!pm.ai.list'], false],
        ['other_tab', ['pm.*', '!pm.ai.llm-services'], ['pm.*', '!pm.ai.llm-services'], true],
        ['ai_group', ['pm.ai.*'], ['pm.ai.*'], true],
        ['custom_grant', ['pm.ai.ai-*'], ['pm.ai.ai-*', 'pm.ai.list'], true],
        ['custom_deny', ['pm.*', '!pm.ai.ai-*'], ['pm.*', '!pm.ai.ai-*', '!pm.ai.list'], false],
        ['disabled_deny', ['!pm.*', '!pm.ai.ai-*'], ['!pm.*', '!pm.ai.ai-*', '!pm.ai.list'], false],
        ['models_only', ['pm.ai.l*'], ['pm.ai.l*', '!pm.ai.list'], false],
        ['parent', ['pm.*', '!pm.ai'], ['pm.*', '!pm.ai'], false],
        ['enabled', ['pm.*'], ['pm.*'], true],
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
          expect(!!app.acl.can({ role: name, resource: 'aiEmployees', action: 'create' }), name).toBe(allowed);
        }
        expect((await dataRoles.findOne({ filter })).get('strategy')).toEqual(strategy);
      }

      const user = await app.db.getRepository('users').create({ values: { roles: ['parent'] } });
      const agent = await app.agent().login(user, 'parent');
      expect((await agent.resource('aiEmployees').list()).status).toBe(403);
      expect((await agent.resource('aiEmployees').listByUser()).status).toBe(200);
      expect(app.acl.can({ role: 'parent', resource: 'aiExtension', action: 'list' })).toBeNull();
      expect(app.acl.can({ role: 'denied', resource: 'aiExtension', action: 'list' })).toBeTruthy();
      const combined = (otherRole: string) => mergeRole(app.acl.getRoles(['parent', otherRole])).snippets;
      expect(combined('denied')).toContain('!pm.ai.list');
      expect(combined('enabled')).not.toContain('!pm.ai.list');
      expect(app.acl.can({ role: 'granted', resource: 'roles.aiEmployees', action: 'list' })).toBeTruthy();
      expect(app.acl.can({ role: 'denied', resource: 'roles.aiEmployees', action: 'list' })).toBeNull();
      expect(app.acl.can({ role: 'denied', resource: 'llmServices', action: 'create' })).toBeTruthy();
      expect(app.acl.can({ role: 'models_only', resource: 'llmServices', action: 'create' })).toBeTruthy();
      const disabled = await roles.findOne({ filterByTk: 'disabled_deny' });
      const rules = (disabled.get('snippets') as string[]).filter((key) => key !== '!pm.*');
      await disabled.update({ snippets: [...rules, 'pm.*'] });
      expect(app.acl.can({ role: 'disabled_deny', resource: 'aiEmployees', action: 'list' })).toBeNull();

      await roles.update({ filterByTk: 'parent', values: { snippets: [...other, 'pm.*'] } });
      expect((await agent.resource('aiEmployees').list()).status).toBe(200);
    } finally {
      await app.destroy();
    }
  });
});
