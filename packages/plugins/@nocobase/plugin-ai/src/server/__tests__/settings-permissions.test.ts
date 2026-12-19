/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer, type MockServer } from '@nocobase/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

describe('AI settings permissions', () => {
  let app: MockServer;

  beforeAll(async () => {
    app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
    await app.pm.enable('ai');
  });

  afterAll(async () => {
    await app?.db.clean({ drop: true });
    await app?.destroy();
  });

  async function login(name: string, snippets: string[]) {
    await app.db.getRepository('roles').create({ values: { name, snippets } });
    const user = await app.db.getRepository('users').create({ values: { roles: [name] } });
    return app.agent().login(user, name);
  }

  it.each(['pm.ai', 'pm.ai.employees', 'pm.ai.ai-employees'])(
    'respects the %s exclusion without disabling employee use',
    async (denied) => {
      const name = denied.replaceAll('.', '_');
      const snippets = ['pm.*', `!${denied}`];
      const agent = await login(name, snippets);
      const check = await agent.resource('roles').check();
      expect(check.body.data.snippets).toContain('!pm.ai.employees');
      const create = await agent.resource('aiEmployees').create({ values: { username: name, nickname: 'Test' } });
      expect(create.status).toBe(403);
      expect(await app.db.getRepository('aiEmployees').count({ filter: { username: name } })).toBe(0);
      expect((await agent.resource('aiEmployees').listByUser()).status).toBe(200);
      const role = await app.db.getRepository('roles').findOne({ filterByTk: name });
      expect(role.get('snippets')).toEqual(snippets);
      const manageModels = app.acl.can({ role: name, resource: 'llmServices', action: 'create' });
      expect(!!manageModels).toBe(denied !== 'pm.ai');
    },
  );

  it('allows employee management separately from AI settings', async () => {
    const agent = await login('employee_manager', ['pm.*', '!pm.ai.settings']);
    const result = await agent
      .resource('aiEmployees')
      .create({ values: { username: 'test_manager', nickname: 'Test manager' } });
    expect(result.status).toBe(200);
    expect(await app.db.getRepository('aiEmployees').count({ filter: { username: 'test_manager' } })).toBe(1);
    expect(app.acl.can({ role: 'employee_manager', resource: 'aiSettings', action: 'update' })).toBeNull();
  });
});
