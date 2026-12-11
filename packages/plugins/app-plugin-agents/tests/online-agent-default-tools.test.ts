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
    const { skillSources: _sources, ...legacy } = config;
    expect((await c.resolve(context, update, legacy, true)).skill).toEqual(
      refreshed.skill,
    );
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
