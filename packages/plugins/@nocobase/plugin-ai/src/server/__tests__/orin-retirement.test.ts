/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Context } from '@nocobase/actions';
import type { SkillsOptions } from '@nocobase/ai';
import type { BelongsToManyRepository } from '@nocobase/database';
import { createMockServer, type MockServer } from '@nocobase/test';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, onTestFinished, vi } from 'vitest';
import { AIEmployee } from '../ai-employees/ai-employee';
import RemoveRetiredOrin from '../migrations/20261229130000-remove-retired-orin';

const legacyProfile = { nickname: 'Orin', avatar: 'nocobase-055-male', position: '数据建模助手' };

const modelingSkill: SkillsOptions = {
  scope: 'SPECIFIED',
  name: 'data-modeling',
  introduction: { title: '{{t("ai.skills.dataModeling.title", { ns: "@nocobase/plugin-data-source-manager" })}}' },
  description: 'Legacy data modeling',
  content: 'Legacy skill',
  tools: ['defineCollections', 'intentRouter'],
};

describe('Orin retirement', () => {
  let app: MockServer;

  const migrate = async () => {
    const { db } = app;
    const { sequelize } = db;
    await new RemoveRetiredOrin({ db, sequelize, queryInterface: sequelize.getQueryInterface() }).up();
  };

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

  it('removes the deprecated Orin and its settings on upgrade without deleting chat history', async () => {
    await app.db.getRepository('aiEmployees').create({
      values: {
        username: 'orin',
        builtIn: true,
        deprecated: true,
        category: 'developer',
        nickname: 'Renamed Orin',
        defaultPrompt: 'You are Orin, a professional data modeling assistant for NocoBase.\n\nLegacy prompt',
        skillSettings: { skills: ['data-modeling'], tools: [] },
      },
    });
    await app.db.getRepository('roles').create({ values: { name: 'test-orin-role' } });
    await app.db.getRepository<BelongsToManyRepository>('aiEmployees.roles', 'orin').add({ tk: 'test-orin-role' });
    const user = await app.db.getRepository('users').create({ values: { nickname: 'Test user' } });
    const config = { aiEmployee: 'orin', userId: user.id, prompt: 'Existing prompt' };
    const dexConfig = { ...config, aiEmployee: 'dex' };
    await app.db.getRepository('usersAiEmployees').create({ values: [config, dexConfig] });
    const sessionId = randomUUID();
    await app.db.getRepository('aiConversations').create({
      values: { sessionId, userId: user.id, aiEmployeeUsername: 'orin' },
    });
    await app.db.getRepository('aiMessages').create({ values: { sessionId, messageId: 101, role: 'orin' } });
    await app.db.getRepository('aiUsageEvents').create({
      values: { sessionId, messageId: 101, role: 'orin', aiEmployeeUsername: 'orin', occurredAt: Date.now() },
    });
    const role = { filter: { aiEmployee: 'orin', roleName: 'test-orin-role' } };
    expect(await app.db.getRepository('rolesAiEmployees').count(role)).toBe(1);
    expect(await app.db.getRepository('usersAiEmployees').count({ filter: config })).toBe(1);
    await app.aiManager.skillsManager.registerSkills(modelingSkill);

    await app.upgrade();

    expect(await app.db.getRepository('aiEmployees').count({ filter: { username: 'orin' } })).toBe(0);
    expect(await app.db.getRepository('rolesAiEmployees').count({ filter: { aiEmployee: 'orin' } })).toBe(0);
    expect(await app.db.getRepository('roles').count({ filter: { name: 'test-orin-role' } })).toBe(1);
    expect(await app.db.getRepository('usersAiEmployees').count({ filter: { aiEmployee: 'orin' } })).toBe(0);
    expect(await app.db.getRepository('usersAiEmployees').count({ filter: dexConfig })).toBe(1);
    expect(await app.db.getRepository('aiConversations').count({ filter: { sessionId } })).toBe(1);
    expect(await app.db.getRepository('aiMessages').count({ filter: { sessionId } })).toBe(1);
    expect(await app.db.getRepository('aiUsageEvents').count({ filter: { sessionId } })).toBe(1);
    const skills = await app.aiManager.skillsManager.getSkills(['data-modeling', 'data-query', 'data-metadata']);
    expect(skills.map((skill) => skill.name).sort()).toEqual(['data-metadata', 'data-query']);
    expect(app.aiManager.toolsManager.isToolsExisted('defineCollections')).toBe(false);
    expect(app.aiManager.toolsManager.isToolsExisted('intentRouter')).toBe(false);

    const roleName = 'post-upgrade-role';
    await app.db.getRepository('roles').create({ values: { name: roleName } });
    const roles = app.db.getRepository('rolesAiEmployees');
    expect(await roles.count({ filter: { roleName, aiEmployee: 'dex' } })).toBe(1);
    expect(await roles.count({ filter: { roleName, aiEmployee: 'orin' } })).toBe(0);
  });

  it('recognizes the older localized profile without a default prompt', async () => {
    const employees = app.db.getRepository('aiEmployees');
    await employees.create({ values: { username: 'orin', builtIn: true, deprecated: true, ...legacyProfile } });
    await migrate();
    expect(await employees.count({ filter: { username: 'orin' } })).toBe(0);
  });

  it('cleans up the skill without an employee and can run twice', async () => {
    await app.aiManager.skillsManager.registerSkills(modelingSkill);
    await migrate();
    await migrate();
    expect(await app.aiManager.skillsManager.getSkills(['data-modeling'])).toEqual([]);
  });

  it('rolls back employee removal if skill cleanup fails', async () => {
    const employees = app.db.getRepository('aiEmployees');
    await employees.create({ values: { username: 'orin', builtIn: true, deprecated: true, ...legacyProfile } });
    await app.aiManager.skillsManager.registerSkills(modelingSkill);
    const destroy = vi.spyOn(app.db.getRepository('aiSkills'), 'destroy').mockRejectedValueOnce(new Error('Failed'));
    try {
      await expect(migrate()).rejects.toThrow('Failed');
      expect(await employees.count({ filter: { username: 'orin' } })).toBe(1);
    } finally {
      destroy.mockRestore();
      await migrate();
    }
  });

  it.each([
    { source: 'another plugin marked deprecated', builtIn: true, deprecated: true, profile: { nickname: 'Orin' } },
    {
      source: 'a plugin with its own prompt',
      builtIn: true,
      deprecated: true,
      profile: { ...legacyProfile, defaultPrompt: 'Plugin prompt' },
    },
    { source: 'an active plugin', builtIn: true, deprecated: false, profile: legacyProfile },
    { source: 'a user', builtIn: false, deprecated: true, profile: legacyProfile },
  ])('preserves the same-named employee from $source and unrelated skill', async ({ builtIn, deprecated, profile }) => {
    const employees = app.db.getRepository('aiEmployees');
    const values = { username: 'orin', builtIn, deprecated, ...profile };
    await employees.create({ values });
    onTestFinished(async () => {
      await employees.destroy({ filterByTk: 'orin' });
      await app.db.getRepository('aiSkills').destroy({ filterByTk: 'data-modeling' });
    });
    const user = await app.db.getRepository('users').create({ values: { nickname: 'Plugin user' } });
    const config = { aiEmployee: 'orin', userId: user.id, prompt: 'Plugin prompt' };
    await app.db.getRepository('usersAiEmployees').create({ values: config });
    await app.aiManager.skillsManager.registerSkills({
      ...modelingSkill,
      ...(builtIn ? { introduction: { title: 'Third-party modeling' } } : { from: 'user' }),
      content: 'Plugin skill',
    });
    await migrate();
    expect(await employees.count({ filter: values })).toBe(1);
    expect(await app.db.getRepository('usersAiEmployees').count({ filter: config })).toBe(1);
    expect(await app.aiManager.skillsManager.getSkills('data-modeling')).toMatchObject({ content: 'Plugin skill' });
  });
});
