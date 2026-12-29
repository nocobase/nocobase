/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Context } from '@nocobase/actions';
import { DefaultToolsManager, type SkillsEntry, SYSTEM_TOOLS } from '@nocobase/ai';
import { describe, expect, it, vi } from 'vitest';
import getSkill from '../../ai/tools/getSkill';
import { AIEmployee } from '../ai-employees/ai-employee';
import { skillToolBindingMiddleware } from '../ai-employees/middleware/skill-tools';

const skills: SkillsEntry[] = (
  [
    { name: 'business-analysis-report', scope: 'GENERAL', tools: ['getSkill', 'businessReportGenerator'] },
    { name: 'data-query', scope: 'GENERAL', tools: ['getSkill', 'dataQuery', 'dataSourceQuery', 'dataSourceCounting'] },
    {
      name: 'data-metadata',
      scope: 'GENERAL',
      tools: ['getDataSources', 'getCollectionNames', 'getCollectionMetadata', 'searchFieldMetadata'],
    },
    { name: 'specialist', scope: 'SPECIFIED', tools: ['specialistTool'] },
    { name: 'custom', scope: 'CUSTOM', tools: ['customTool'] },
  ] satisfies Pick<SkillsEntry, 'name' | 'scope' | 'tools'>[]
).map((skill) => ({ ...skill, description: skill.name, content: skill.name + ' content' }));

const toolsManager = new DefaultToolsManager();
toolsManager.registerTools(getSkill);
for (const name of ['businessReportGenerator', 'getCollectionMetadata', 'specialistTool', 'customTool']) {
  toolsManager.registerTools({
    scope: 'SPECIFIED',
    definition: { name, description: name },
    invoke: vi.fn(),
  });
}

const runtime = { toolCallId: 'call-1', writer: vi.fn() };
const unavailable = { status: 'error', content: { message: 'Skill not found' } };

function createEmployee({
  assigned = [],
  task,
  chatSettings = {},
  loaded = [],
  tools = [],
  workflow = false,
}: {
  assigned?: string[];
  task?: { skillsVersion?: number; skills?: string[]; toolsVersion?: number; tools?: string[] };
  chatSettings?: { enableSkills?: boolean; enableTools?: boolean };
  loaded?: string[];
  tools?: string[];
  workflow?: boolean;
} = {}) {
  const skillsManager = {
    getSkills: async (names: string[]) => skills.filter((skill) => names.includes(skill.name)),
    listSkills: async ({ scope }: { scope: string }) => skills.filter((skill) => skill.scope === scope),
  };
  const ai = { toolsManager, skillsManager };
  const ctx = {
    app: { aiManager: ai, i18n: { t: vi.fn(() => '未找到技能') } },
    t: workflow ? undefined : (key: string) => key,
  } as unknown as Context;
  const employee = Object.create(AIEmployee.prototype) as AIEmployee;
  Object.assign(employee, {
    ctx,
    employee: {
      get: (key: string) => (key === 'chatSettings' ? chatSettings : undefined),
      skillSettings: { skills: assigned, tools: tools.map((name) => ({ name })) },
      toJSON: () => ({}),
    },
    plugin: { ai, knowledgeBaseManager: { isEnabledKnowledgeBase: async () => false } },
    skillSettings: task,
    tools: [],
  });
  vi.spyOn(employee, 'getLoadedSkillNames').mockResolvedValue(loaded);
  return { employee, ctx };
}

async function getLoader({ employee, ctx }: ReturnType<typeof createEmployee>) {
  const { tools, baseToolNames } = await employee['getAgentTools']();
  expect(baseToolNames.has(SYSTEM_TOOLS.GET_SKILL)).toBe(true);
  const loader = tools.find((tool) => tool.definition.name === SYSTEM_TOOLS.GET_SKILL);
  return (skillName: string) => loader.invoke(ctx, { skillName }, runtime);
}

describe('AIEmployee skill tool binding', () => {
  it('keeps getSkill when only skills are selected and loads general skills outside the prompt dynamically', async () => {
    const selected = createEmployee({
      task: { skillsVersion: 2, skills: ['business-analysis-report'], toolsVersion: 2, tools: [] },
      tools: ['specialistTool'],
      loaded: ['data-query', 'data-metadata'],
    });
    const { employee } = selected;
    expect((await employee['getAvailableSkills']()).map((skill) => skill.name)).toEqual(['business-analysis-report']);
    expect((await employee['getAgentTools']()).baseToolNames).toEqual(new Set(['getSkill']));
    const load = await getLoader(selected);
    for (const skillName of ['business-analysis-report', 'data-query', 'data-metadata']) {
      expect(await load(skillName)).toMatchObject({ status: 'success', content: { skillName } });
    }
    expect(await employee.getActivatedSkillToolNames()).toEqual(
      new Set([
        'getSkill',
        'dataQuery',
        'dataSourceQuery',
        'dataSourceCounting',
        'getDataSources',
        'getCollectionNames',
        'getCollectionMetadata',
        'searchFieldMetadata',
      ]),
    );
  });

  it.each(['specialist', 'custom'])('requires both employee assignment and task permission for %s', async (name) => {
    const task = { skillsVersion: 2, skills: [name] };
    const allowed = createEmployee({ assigned: [name], task, loaded: [name] });
    const unassigned = createEmployee({ task, loaded: [name] });
    const excluded = createEmployee({ assigned: [name], task: { skills: ['data-query'] }, loaded: [name] });
    const loadAllowed = await getLoader(allowed);
    for (const other of [unassigned, excluded]) {
      const load = await getLoader(other);
      expect(await load(name)).toEqual(unavailable);
      expect(await other.employee.getActivatedSkillToolNames()).toEqual(new Set());
    }
    expect(await loadAllowed(name)).toEqual({
      status: 'success',
      content: { skillName: name, skillContent: name + ' content', activatedTools: [name + 'Tool'] },
    });
    expect(await allowed.employee.getActivatedSkillToolNames()).toEqual(new Set([name + 'Tool']));
  });

  it('uses the application translator for unavailable skills in a workflow without ctx.t', async () => {
    const workflow = createEmployee({
      workflow: true,
      assigned: ['custom'],
      task: { skillsVersion: 2, skills: ['specialist', 'data-query'] },
    });
    const load = await getLoader(workflow);
    expect(await load('data-query')).toMatchObject({ status: 'success' });
    expect(workflow.ctx.app.i18n.t).not.toHaveBeenCalled();
    for (const name of ['missing', 'specialist', 'custom']) {
      expect(await load(name)).toEqual({ status: 'error', content: { message: '未找到技能' } });
    }
    expect(workflow.ctx.app.i18n.t).toHaveBeenCalledWith('Skill not found', { ns: '@nocobase/plugin-ai' });
  });

  it('keeps an empty legacy selection unrestricted for assigned skills', async () => {
    const load = await getLoader(createEmployee({ assigned: ['specialist'], task: { skills: [] } }));
    expect(await load('specialist')).toMatchObject({ status: 'success' });
    expect(await load('custom')).toEqual(unavailable);
    expect(await load('missing')).toEqual(unavailable);
  });

  it('does not load skills through the shared tool without an employee resolver', async () => {
    const { ctx } = createEmployee({ assigned: ['specialist'] });
    const shared = await toolsManager.getTools(SYSTEM_TOOLS.GET_SKILL);
    expect(await shared.invoke(ctx, { skillName: 'specialist' }, runtime)).toEqual(unavailable);
  });

  it.each([
    { task: { skillsVersion: 2, skills: [] } },
    { chatSettings: { enableSkills: false } },
    { chatSettings: { enableTools: false } },
  ])('disables loading and activation with %j', async (settings) => {
    const { employee } = createEmployee({
      ...settings,
      assigned: ['specialist'],
      loaded: ['specialist', 'data-query'],
      tools: ['getSkill'],
    });
    expect(await employee['getAvailableSkills']()).toEqual([]);
    const { tools, baseToolNames } = await employee['getAgentTools']();
    expect(baseToolNames.has(SYSTEM_TOOLS.GET_SKILL)).toBe(false);
    expect(tools.map((tool) => tool.definition.name)).not.toContain(SYSTEM_TOOLS.GET_SKILL);
    expect(await employee.getActivatedSkillToolNames()).toEqual(new Set());
  });

  it('keeps skill-owned tools unavailable until the skill is loaded', async () => {
    const { employee } = createEmployee({ tools: ['businessReportGenerator'] });
    const { tools, baseToolNames } = await employee['getAgentTools']();
    expect(baseToolNames).toEqual(new Set(['getSkill']));
    expect(tools.map((tool) => tool.definition.name)).toEqual(
      expect.arrayContaining(['getSkill', 'businessReportGenerator', 'getCollectionMetadata']),
    );
  });

  it('rechecks a previous load before dispatch when the employee loses the skill', async () => {
    const assigned = ['specialist'];
    const { employee } = createEmployee({ assigned, loaded: ['specialist', 'missing', 'data-metadata'] });
    const middleware = skillToolBindingMiddleware(employee, { baseToolNames: ['getSkill'] });
    const request = { toolCall: { id: 'call-2', name: 'specialistTool', args: {} } } as Parameters<
      typeof middleware.wrapToolCall
    >[0];
    const handler = vi.fn();
    await middleware.wrapToolCall(request, handler);
    expect(handler).toHaveBeenCalledOnce();

    assigned.pop();
    expect(await middleware.wrapToolCall(request, handler)).toMatchObject({ status: 'error' });
    expect(handler).toHaveBeenCalledOnce();
    expect(await employee.getActivatedSkillToolNames()).toContain('getCollectionMetadata');
  });
});
