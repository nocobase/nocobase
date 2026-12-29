/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Context } from '@nocobase/actions';
import type { BelongsToManyRepository } from '@nocobase/database';
import { createMockServer, type MockServer } from '@nocobase/test';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AIEmployee } from '../ai-employees/ai-employee';

describe('Orin retirement', () => {
  let app: MockServer;

  beforeAll(async () => {
    app = await createMockServer({ plugins: ['nocobase'] });
    await app.pm.enable('ai');
  });

  afterAll(async () => {
    await app?.db.clean({ drop: true });
    await app?.destroy();
  });

  it('keeps the general data skills and omits the retired employee, skill and tools on a fresh install', async () => {
    const { skillsManager, toolsManager } = app.aiManager;
    const employees = app.db.getRepository('aiEmployees');
    expect(await employees.count({ filter: { username: 'dex' } })).toBe(1);
    expect(await employees.count({ filter: { username: 'orin' } })).toBe(0);
    const skills = await skillsManager.getSkills(['data-modeling', 'data-query', 'data-metadata']);
    expect(skills.map((skill) => skill.name).sort()).toEqual(['data-metadata', 'data-query']);
    expect(toolsManager.isToolsExisted('getSkill')).toBe(true);
    expect(toolsManager.isToolsExisted('defineCollections')).toBe(false);
    expect(toolsManager.isToolsExisted('intentRouter')).toBe(false);
  });

  it('lets Dex load a general skill dynamically and activates only tools from successful loads', async () => {
    const ctx = { app, db: app.db, state: {}, t: (key: string) => key } as unknown as Context;
    const sessionId = randomUUID();
    const dex = new AIEmployee({
      ctx,
      employee: await app.db.getRepository('aiEmployees').findOne({ filterByTk: 'dex' }),
      sessionId,
      skillSettings: { skillsVersion: 2, skills: ['business-analysis-report'], toolsVersion: 2, tools: [] },
    });
    const { tools } = await dex['getAgentTools']();
    const getSkill = tools.find((tool) => tool.definition.name === 'getSkill');
    const result = await getSkill.invoke(ctx, { skillName: 'data-query' }, { toolCallId: 'query', writer: vi.fn() });
    expect(result).toMatchObject({ status: 'success', content: { skillName: 'data-query' } });

    await app.db.getRepository('aiToolMessages').create({
      values: [
        { id: 1, sessionId, toolName: 'getSkill', toolCallId: 'query', status: result.status, content: result.content },
        {
          id: 2,
          sessionId,
          toolName: 'getSkill',
          toolCallId: 'metadata',
          status: 'error',
          content: { skillName: 'data-metadata' },
        },
      ],
    });
    const activated = await dex.getActivatedSkillToolNames();
    expect(activated).toContain('dataQuery');
    expect(activated).not.toContain('getCollectionMetadata');
  });

  it('preserves existing records on upgrade without registering the retired modeling tools', async () => {
    await app.db.getRepository('aiEmployees').create({ values: { username: 'orin', builtIn: true, deprecated: true } });
    await app.db.getRepository('roles').create({ values: { name: 'test-orin-role' } });
    await app.db.getRepository<BelongsToManyRepository>('aiEmployees.roles', 'orin').add({ tk: 'test-orin-role' });
    const user = await app.db.getRepository('users').create({ values: { nickname: 'Test user' } });
    const config = { aiEmployee: 'orin', userId: user.id, prompt: 'Existing prompt' };
    await app.db.getRepository('usersAiEmployees').create({ values: config });
    const role = { filter: { aiEmployee: 'orin', roleName: 'test-orin-role' } };
    expect(await app.db.getRepository('rolesAiEmployees').count(role)).toBe(1);
    await app.aiManager.skillsManager.registerSkills({
      scope: 'SPECIFIED',
      name: 'data-modeling',
      introduction: { title: '{{t("ai.skills.dataModeling.title", { ns: "@nocobase/plugin-data-source-manager" })}}' },
      description: 'Legacy data modeling',
      content: 'Legacy skill',
      tools: ['defineCollections', 'intentRouter'],
    });

    await app.upgrade();

    expect(await app.db.getRepository('aiEmployees').count({ filter: { username: 'orin', deprecated: true } })).toBe(1);
    expect(await app.db.getRepository('rolesAiEmployees').count(role)).toBe(1);
    expect(await app.db.getRepository('usersAiEmployees').count({ filter: config })).toBe(1);
    expect(await app.aiManager.skillsManager.getSkills('data-modeling')).toMatchObject({ content: 'Legacy skill' });
    expect(app.aiManager.toolsManager.isToolsExisted('defineCollections')).toBe(false);
    expect(app.aiManager.toolsManager.isToolsExisted('intentRouter')).toBe(false);
  });
});
