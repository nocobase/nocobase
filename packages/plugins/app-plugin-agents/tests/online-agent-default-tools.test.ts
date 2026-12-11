import {
  CHAT_AGENT_SCOPE,
  registerChatAgentScope,
} from '../server/online/agent/chat-agent-scope.js';
import { z } from 'zod';
import { describe, expect, it, vi } from 'vitest';
import type { AuthorizationContext } from '@nocobase/authorization/core';
import { OnlineAgentConfigurator } from '../server/online/agent/configuration.js';
import type { OnlineAgentContext } from '../server/online/agent/types.js';

const context: OnlineAgentContext = {
  user: { id: 'alice' },
  credentials: {},
  authorization: {
    identity: { principal: { type: 'user', id: 'alice' } },
  } as AuthorizationContext,
};

describe('OnlineAgent default tools', () => {
  it('enables bash and skill for native sessions, including HTTP creation without selected skills', async () => {
    const configurator = new OnlineAgentConfigurator();
    for (const options of [{}, { agentId: 'online' }]) {
      const config = await configurator.resolve(
        context,
        options,
        undefined,
        true,
      );
      expect(config.tool).toEqual(['bash', 'skill']);
      expect(config.skill).toEqual([]);
      expect(config.toolVersions).toEqual({ bash: '1', skill: '1' });
    }
  });

  it('allows selecting skills without repeating the default tools', async () => {
    const configurator = new OnlineAgentConfigurator();
    configurator.registerOnlineAgentScope('reports', {
      skill: ['report-skill'],
    });
    const config = await configurator.resolve(context, { scope: ['reports'] });
    expect(config.tool).toEqual(['bash', 'skill']);
    expect(config.skill).toEqual(['report-skill']);
  });

  it.each([{ attached: [] }, { attached: ['shared', 'team'] }])(
    'keeps business skills with team defaults $attached',
    async ({ attached }) => {
      const configurator = new OnlineAgentConfigurator();
      registerChatAgentScope(configurator, { attached: async () => attached });
      configurator.registerOnlineAgentScope('design', {
        skill: ['design', 'shared'],
        maxSteps: 48,
      });
      const config = await configurator.resolve(
        context,
        { scope: ['design', CHAT_AGENT_SCOPE] },
        undefined,
        true,
      );
      expect(config.skill).toEqual([
        ...new Set(['design', 'shared', ...attached]),
      ]);
      expect(config.maxSteps).toBe(48);
      expect(
        (await configurator.resolve(context, { skill: [] }, config)).skill,
      ).toEqual([]);
    },
  );

  it('retains global and explicit selections when variable edits refresh page and team skills', async () => {
    const c = new OnlineAgentConfigurator();
    const global = vi.fn(() => ({ skill: ['global', 'shared'] }));
    c.registerOnlineAgentGlobalScope(global);
    let pageSkills: string[] | undefined;
    let team = ['shared', 'team'];
    registerChatAgentScope(c, { attached: async () => team });
    c.registerOnlineAgentScope('page', () => ({
      ...(pageSkills ? { skill: pageSkills } : {}),
      systemPromptTemplate: {
        variableSchema: z.object({ query: z.string().default('') }),
        template: () => '',
      },
    }));
    const config = await c.resolve(context, {
      scope: ['page', CHAT_AGENT_SCOPE],
    });
    const update = { context: { variable: { query: 'new' } } };
    expect(config.skill).toEqual(['global', 'shared', 'team']);
    team = ['new-team'];
    const refreshed = await c.resolve(context, update, config, true);
    expect(refreshed.skill).toEqual(['global', 'shared', 'new-team']);
    pageSkills = ['page'];
    const selected = await c.resolve(context, update, refreshed, true);
    expect(selected.skill).toEqual(['page', 'new-team']);
    pageSkills = undefined;
    expect((await c.resolve(context, update, selected, true)).skill).toEqual(
      refreshed.skill,
    );
    expect(global).toHaveBeenCalledTimes(1);
    const explicit = await c.resolve(context, { skill: [] }, refreshed);
    expect((await c.resolve(context, update, explicit, true)).skill).toEqual(
      [],
    );
    expect(
      (await c.resolve(context, { scope: [CHAT_AGENT_SCOPE] }, explicit)).skill,
    ).toEqual(refreshed.skill);
  });

  it.each([
    { saved: ['draft'], scope: ['page'] },
    { saved: [], scope: ['page', CHAT_AGENT_SCOPE] },
  ])(
    'keeps a legacy skill selection $saved through variable and scope changes until a caller replaces it',
    async ({ saved, scope }) => {
      const c = new OnlineAgentConfigurator();
      c.registerOnlineAgentScope('page', {
        systemPromptTemplate: {
          variableSchema: z.object({ query: z.string() }),
          template: () => '',
        },
      });
      registerChatAgentScope(c, { attached: async () => ['team'] });
      // This is the persisted shape before skill provenance was recorded.
      const legacy = {
        scope,
        systemPrompt: '',
        tool: ['bash', 'skill'],
        toolVersions: { bash: '1', skill: '1' },
        skill: saved,
      };
      const update = { context: { variable: { query: 'updated' } } };
      const refreshed = await c.resolve(context, update, legacy, true);
      expect(refreshed.variable).toEqual({ query: 'updated' });
      expect(refreshed.skill).toEqual(saved);
      const switched = await c.resolve(
        context,
        { scope: [CHAT_AGENT_SCOPE] },
        refreshed,
        true,
      );
      expect(switched.skill).toEqual(saved);
      const replaced = await c.resolve(
        context,
        { skill: ['replacement'] },
        switched,
      );
      expect((await c.resolve(context, {}, replaced)).skill).toEqual([
        'replacement',
      ]);
    },
  );

  it('updates legacy page variables while the global provider is unavailable', async () => {
    const c = new OnlineAgentConfigurator();
    const unavailable = vi.fn(() => {
      throw new Error('Global provider offline');
    });
    c.registerOnlineAgentGlobalScope(unavailable);
    c.registerOnlineAgentScope('page', {
      systemPromptTemplate: {
        variableSchema: z.object({ query: z.string() }),
        template: () => '',
      },
    });
    const legacy = {
      scope: ['page'],
      systemPrompt: '',
      tool: [],
      toolVersions: {},
      skill: [],
    };
    const result = await c.resolve(
      context,
      { context: { variable: { query: 'updated' } } },
      legacy,
      true,
    );
    expect(unavailable).not.toHaveBeenCalled();
    expect(result.variable).toEqual({ query: 'updated' });
  });

  it.each([{ selection: [] }, { selection: ['draft'] }])(
    'preserves explicit skills $selection across prompt-only pages',
    async ({ selection }) => {
      const c = new OnlineAgentConfigurator();
      c.registerOnlineAgentGlobalScope({ skill: ['global'] });
      c.registerOnlineAgentScope('a', { systemPromptTemplate: 'A' });
      c.registerOnlineAgentScope('b', { systemPromptTemplate: 'B' });
      c.registerOnlineAgentScope('empty', { skill: [] });
      const initial = await c.resolve(context, {
        scope: ['a'],
        skill: selection,
      });
      const switched = await c.resolve(context, { scope: ['b'] }, initial);
      expect(switched.systemPrompt).toBe('B');
      expect(switched.skill).toEqual(selection);
      expect(
        (await c.resolve(context, { scope: ['empty'] }, switched)).skill,
      ).toEqual([]);
    },
  );

  it('keeps an opt-out when a prompt-only page replaces another beside the same team scope', async () => {
    const c = new OnlineAgentConfigurator();
    registerChatAgentScope(c, { attached: async () => ['team'] });
    c.registerOnlineAgentScope('a', { systemPromptTemplate: 'A' });
    c.registerOnlineAgentScope('b', { systemPromptTemplate: 'B' });
    c.registerOnlineAgentScope('design', { skill: ['design'] });
    const initial = await c.resolve(context, {
      scope: ['a', CHAT_AGENT_SCOPE],
      skill: [],
    });
    const next = await c.resolve(
      context,
      { scope: ['b', CHAT_AGENT_SCOPE] },
      initial,
    );
    expect(next.skill).toEqual([]);
    const design = await c.resolve(
      context,
      { scope: ['design', CHAT_AGENT_SCOPE] },
      next,
    );
    expect(design.skill).toEqual(['design', 'team']);
  });

  it('preserves global, named scope and explicit tool replacements, including opt-out', async () => {
    const configurator = new OnlineAgentConfigurator();
    configurator.registerOnlineAgentGlobalScope({ tool: ['bash'] });
    configurator.registerOnlineAgentScope('no-tools', { tool: [] });
    expect((await configurator.resolve(context, {})).tool).toEqual(['bash']);
    expect(
      (await configurator.resolve(context, { scope: ['no-tools'] })).tool,
    ).toEqual([]);
    expect((await configurator.resolve(context, { tool: [] })).tool).toEqual(
      [],
    );
    expect(
      (await configurator.resolve(context, { tool: ['skill'] })).tool,
    ).toEqual(['skill']);
    await expect(
      configurator.resolve(context, { tool: [], skill: ['report-skill'] }),
    ).rejects.toThrow('Selected skills require both bash and skill tools.');
  });

  it('does not inject native defaults into Runner configuration', async () => {
    const configurator = new OnlineAgentConfigurator();
    configurator.registerOnlineAgentScope('coding', {
      agentId: 'runner-agent',
    });
    expect(
      (await configurator.resolve(context, { scope: ['coding'] })).tool,
    ).toEqual([]);
    await expect(
      configurator.resolve(context, {
        agentId: 'runner-agent',
        tool: ['bash'],
      }),
    ).rejects.toThrow(
      'Sandbox tools are only supported by the native backend.',
    );
  });

  it('preserves persisted tool snapshots on later configuration changes', async () => {
    const configurator = new OnlineAgentConfigurator();
    const previous = await configurator.resolve(context, { tool: [] });
    expect((await configurator.resolve(context, {}, previous)).tool).toEqual(
      [],
    );
    const defaults = await configurator.resolve(context, {});
    expect((await configurator.resolve(context, {}, defaults)).tool).toEqual([
      'bash',
      'skill',
    ]);
  });
});
