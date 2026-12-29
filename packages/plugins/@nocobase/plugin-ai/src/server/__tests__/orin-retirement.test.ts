/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Context } from '@nocobase/actions';
import { createMockServer, type MockServer } from '@nocobase/test';
import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { AIEmployee } from '../ai-employees/ai-employee';
import RemoveOrin from '../migrations/20261229000000-remove-orin';

describe('Orin retirement', () => {
  let app: MockServer;
  let migration: RemoveOrin;

  beforeAll(async () => {
    app = await createMockServer({ plugins: ['nocobase'] });
    await app.pm.enable('ai');
    const { db } = app;
    migration = new RemoveOrin({ db, sequelize: db.sequelize, queryInterface: db.sequelize.getQueryInterface() });
  });

  afterEach(async () => {
    await app.db.getRepository('aiEmployees').destroy({ filter: { username: 'orin' } });
    await app.db.getRepository('aiSkills').destroy({ filter: { name: 'data-modeling' } });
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

  it('removes the deprecated built-in employee and its persisted skill on upgrade, including repeated runs', async () => {
    const employees = app.db.getRepository('aiEmployees');
    await employees.create({ values: { username: 'orin', builtIn: true, deprecated: true } });
    const roles = app.db.getRepository('rolesAiEmployees');
    const userConfigs = app.db.getRepository('usersAiEmployees');
    const orin = { filter: { aiEmployee: 'orin' } };
    await app.db.getRepository('roles').create({ values: { name: 'test-orin-role' } });
    const user = await app.db.getRepository('users').create({ values: { nickname: 'Test user' } });
    await userConfigs.create({ values: { aiEmployee: 'orin', userId: user.id } });
    expect(await roles.count(orin)).toBeGreaterThan(0);
    expect(await userConfigs.count(orin)).toBe(1);
    await app.aiManager.skillsManager.registerSkills({
      scope: 'SPECIFIED',
      name: 'data-modeling',
      introduction: { title: '{{t("ai.skills.dataModeling.title", { ns: "@nocobase/plugin-data-source-manager" })}}' },
      description: 'Legacy data modeling',
      content: 'Legacy skill',
      tools: ['defineCollections', 'intentRouter'],
    });
    expect(await app.aiManager.skillsManager.getSkills(['data-modeling'])).toHaveLength(1);

    await migration.up();
    await migration.up();

    expect(await employees.count({ filter: { username: 'orin' } })).toBe(0);
    expect(await employees.count({ filter: { username: 'dex' } })).toBe(1);
    expect(await roles.count(orin)).toBe(0);
    expect(await userConfigs.count(orin)).toBe(0);
    expect(await app.aiManager.skillsManager.getSkills(['data-modeling'])).toEqual([]);
    expect(await app.aiManager.skillsManager.getSkills(['data-query'])).toHaveLength(1);
  });

  it('leaves a custom employee and another plugin’s skill with the same names intact', async () => {
    const employees = app.db.getRepository('aiEmployees');
    await employees.create({ values: { username: 'orin', builtIn: false } });
    await app.aiManager.skillsManager.registerSkills({
      scope: 'SPECIFIED',
      name: 'data-modeling',
      introduction: { title: 'Third-party skill' },
      description: 'Third-party description',
      content: 'Third-party content',
      tools: ['thirdPartyTool'],
    });

    await migration.up();

    expect(await employees.count({ filter: { username: 'orin' } })).toBe(1);
    expect(await app.aiManager.skillsManager.getSkills('data-modeling')).toMatchObject({ tools: ['thirdPartyTool'] });
  });
});
