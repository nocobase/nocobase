/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Plugin } from '@nocobase/server';
import { createMockServer, type MockServer } from '@nocobase/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

class MockKnowledgeBasePlugin extends Plugin {
  async load() {
    this.app.acl.registerSnippet({ name: 'pm.ai.knowledgeBase', actions: ['aiKnowledgeBase:*'] });
  }
}

it('keeps storage options restricted when the knowledge base plugin is absent', async () => {
  const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
  try {
    await app.pm.enable('ai');
    await app.db
      .getRepository('roles')
      .create({ values: { name: 'restricted', snippets: ['pm.*', '!pm.ai.settings'] } });
    const user = await app.db.getRepository('users').create({ values: { roles: ['restricted'] } });
    const agent = await app.agent().login(user, 'restricted');
    expect((await agent.resource('aiSettings').listStorages()).status).toBe(403);
  } finally {
    await app.destroy();
  }
});

describe('AI settings permissions', () => {
  let app: MockServer;

  beforeAll(async () => {
    app = await createMockServer({ plugins: ['nocobase', MockKnowledgeBasePlugin], acl: true, registerActions: true });
    await app.pm.enable('ai');
  });

  afterAll(async () => {
    await app.destroy();
  });

  async function login(name: string, ...exclusions: string[]) {
    await app.db.getRepository('roles').create({ values: { name, snippets: ['pm.*', ...exclusions] } });
    const user = await app.db.getRepository('users').create({ values: { roles: [name] } });
    return app.agent().login(user, name);
  }

  it('retires the data source settings without changing employee access or recreating the exclusion', async () => {
    expect(app.db.getCollection('aiContextDatasources')).toBeUndefined();
    const agent = await login('employeeAccess', '!pm.ai.settings');
    expect((await agent.resource('aiEmployees').list()).status).toBe(200);
    expect((await agent.resource('aiContextDatasources').list()).status).toBe(404);
    expect((await agent.resource('aiContextDatasources').preview()).status).toBe(404);

    await login('aiOff', '!pm.ai');
    const snippets = app.acl.getRole('aiOff').snippets;
    expect(snippets.has('!pm.ai.employees')).toBe(true);
    expect(snippets.has('!pm.ai.datasource')).toBe(false);
  });

  it('uses the settings checkbox for reading and saving settings independently of other AI tabs', async () => {
    const agent = await login('settings', '!pm.ai.employees', '!pm.ai.knowledgeBase');
    const settings = agent.resource('aiSettings');
    expect((await settings.get()).status).toBe(200);
    expect((await settings.update({ filterByTk: 1, values: { defaultModel: 'test-model' } })).status).toBe(200);
    expect((await settings.get()).body.data.defaultModel).toBe('test-model');
    expect((await settings.listStorages()).status).toBe(200);
  });

  it('keeps the employee feature check available without granting settings or storage options', async () => {
    const agent = await login('employees', '!pm.ai.settings', '!pm.ai.knowledgeBase');
    const settings = agent.resource('aiSettings');
    expect((await settings.get()).status).toBe(403);
    expect((await settings.update({ filterByTk: 1, values: { defaultModel: 'other' } })).status).toBe(403);
    expect((await settings.listStorages()).status).toBe(403);
    expect((await agent.resource('aiEmployees').list()).status).toBe(200);
    expect((await settings.isKnowledgeBaseEnabled()).status).toBe(200);
  });

  it('lets knowledge base managers load storage options without access to settings', async () => {
    const agent = await login('knowledge', '!pm.ai.settings', '!pm.ai.employees');
    const settings = agent.resource('aiSettings');
    expect((await settings.get()).status).toBe(403);
    expect((await settings.update({ filterByTk: 1, values: { defaultModel: 'other' } })).status).toBe(403);
    expect((await settings.listStorages()).status).toBe(200);
    expect((await settings.isKnowledgeBaseEnabled()).status).toBe(403);
  });

  it('keeps the parent restriction and logged-in public settings separate', async () => {
    const agent = await login('disabled', '!pm.ai');
    const settings = agent.resource('aiSettings');
    expect((await settings.get()).status).toBe(403);
    expect((await settings.listStorages()).status).toBe(403);
    expect((await settings.isKnowledgeBaseEnabled()).status).toBe(403);
    expect((await settings.publicGet()).status).toBe(200);
  });
});
