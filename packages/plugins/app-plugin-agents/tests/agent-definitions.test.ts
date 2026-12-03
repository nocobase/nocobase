/**
 * The configuration's model services and agents (`resolveAgentDefinitions`, `docs/agents-config.md`): what each
 * becomes, and that a problem leaves only its own item out.
 */
import { describe, expect, it } from 'vitest';

import {
  resolveAgentDefinitions,
  unregisteredProviders,
  type DefinitionsInput,
} from '../server/core/agents/definitions.js';
import { chatAgentId, runnerAgentId } from '../server/core/agents/index.js';

const environment = {
  provider: (type: string) =>
    type === 'deepseek'
      ? { keyRequired: true, kinds: ['chat' as const] }
      : type === 'openai'
        ? { keyRequired: true, kinds: ['chat' as const, 'embedding' as const] }
        : null,
  env: (name: string) =>
    ({ DEEPSEEK_API_KEY: 'sk-deepseek' })[name] as string | undefined,
};
const resolve = (input: DefinitionsInput) =>
  resolveAgentDefinitions(input, environment);

describe('agent definitions from configuration', () => {
  it('reads a service with only a key and the Chat Agent that names its model', () => {
    const result = resolve({
      modelServices: {
        services: {
          deepseek: { provider: 'deepseek', apiKeyEnv: 'DEEPSEEK_API_KEY' },
        },
      },
      agents: {
        daily: {
          chat: { service: 'deepseek', model: 'deepseek-v4' },
          name: { 'en-US': 'Daily assistant', 'zh-CN': '日常助手' },
          description: 'Answers questions',
          chatRoles: ['member'],
        },
      },
      defaultAgent: 'daily',
    });
    expect(result.problems).toEqual([]);
    expect(result.services).toEqual([
      expect.objectContaining({
        name: 'deepseek',
        title: 'deepseek',
        apiKey: 'sk-deepseek',
        enabled: true,
        // The model the agent names is offered as a chat model, though not listed.
        models: [
          {
            value: 'deepseek-v4',
            label: 'deepseek-v4',
            kind: 'chat',
            dimensions: null,
          },
        ],
      }),
    ]);
    expect(result.agents).toEqual([
      expect.objectContaining({
        key: 'daily',
        kind: 'chat',
        id: chatAgentId('deepseek', 'deepseek-v4'),
        name: 'Daily assistant',
        nameText: {
          key: 'Daily assistant',
          ns: '',
          values: { 'en-US': 'Daily assistant', 'zh-CN': '日常助手' },
        },
        webSearch: true,
        chatRoles: ['member'],
        enabled: true,
      }),
    ]);
    expect(result.defaultAgentId).toBe(chatAgentId('deepseek', 'deepseek-v4'));
    expect(result.agentsConfigured).toBe(true);
    expect(result.legacyDatabase).toBe(true);
  });

  it('keeps listed embedding models with their dimensions for Knowledge', () => {
    const result = resolve({
      modelServices: {
        services: {
          openai: {
            provider: 'openai',
            apiKey: 'sk-openai',
            models: [
              {
                value: 'text-embedding-3-small',
                kind: 'embedding',
                dimensions: 512,
              },
            ],
          },
        },
      },
    });
    expect(result.services[0]?.models).toEqual([
      {
        value: 'text-embedding-3-small',
        label: 'text-embedding-3-small',
        kind: 'embedding',
        dimensions: 512,
      },
    ]);
  });

  it('reads a Coding Agent with its tool, model, permissions and default name', () => {
    const result = resolve({
      agents: {
        reviewer: {
          coding: { tool: 'codex', model: 'gpt-5.5' },
          description: 'Reviews code',
          permissionMode: 'plan',
        },
      },
    });
    expect(result.problems).toEqual([]);
    expect(result.agents).toEqual([
      expect.objectContaining({
        kind: 'coding',
        id: runnerAgentId('codex', 'gpt-5.5'),
        tool: 'codex',
        model: 'gpt-5.5',
        permissionMode: 'plan',
        name: expect.stringContaining('Codex'),
      }),
    ]);
  });

  it('leaves out only the items with a problem, and says where each is', () => {
    const result = resolve({
      modelServices: {
        services: {
          deepseek: { provider: 'deepseek', apiKeyEnv: 'MISSING_KEY' },
          nowhere: { baseUrl: 'http://nowhere.invalid' },
        },
      },
      agents: {
        both: {
          chat: { service: 'deepseek', model: 'a' },
          coding: { tool: 'codex', model: 'b' },
        },
        neither: {},
        lost: { chat: { service: 'nowhere', model: 'x' } },
        searching: {
          coding: { tool: 'codex', model: 'c' },
          description: 'x',
          webSearch: true,
        },
        silent: { coding: { tool: 'codex', model: 'd' } },
        good: { chat: { service: 'deepseek', model: 'deepseek-v4' } },
        twin: { chat: { service: 'deepseek', model: 'deepseek-v4' } },
        tooHard: {
          chat: { service: 'deepseek', model: 'other' },
          effort: 'ultra',
        },
      },
      defaultAgent: 'missing',
    });
    expect(result.agents.map((agent) => agent.key)).toEqual(['good']);
    expect(result.problems.map((problem) => problem.path)).toEqual([
      'agents.modelServices.services.deepseek.apiKeyEnv',
      'agents.modelServices.services.nowhere.provider',
      'agents.agents.both',
      'agents.agents.neither',
      'agents.agents.lost.chat.service',
      'agents.agents.searching.webSearch',
      'agents.agents.silent.description',
      'agents.agents.twin.chat',
      'agents.agents.tooHard.effort',
      'agents.defaultAgent',
    ]);
    // A key not set is a warning: the service stays, with no key.
    expect(result.problems[0]?.level).toBe('warning');
    expect(result.services.map((service) => service.name)).toEqual([
      'deepseek',
    ]);
    expect(result.services[0]?.apiKey).toBeNull();
  });

  it('keeps `modelServices: false` and `true` meaning what they always did', () => {
    expect(resolve({ modelServices: false }).servicesEnabled).toBe(false);
    expect(resolve({ modelServices: true }).servicesEnabled).toBe(true);
    expect(resolve({}).agentsConfigured).toBe(false);
    expect(resolve({ legacyDatabase: false }).legacyDatabase).toBe(false);
  });

  it('takes a provider registered later as written, and says while it stays unregistered', () => {
    const result = resolve({
      modelServices: {
        services: {
          later: {
            provider: 'later-provider',
            models: [{ value: 'vec', kind: 'embedding', dimensions: 8 }],
          },
        },
      },
      agents: { daily: { chat: { service: 'later', model: 'chat-1' } } },
    });
    expect(result.problems).toEqual([]);
    expect(result.agents.map((agent) => agent.key)).toEqual(['daily']);
    expect(unregisteredProviders(result, () => null)).toEqual([
      {
        path: 'agents.modelServices.services.later.provider',
        message: 'No model provider "later-provider" is registered.',
        level: 'error',
      },
    ]);
    expect(
      unregisteredProviders(result, () => ({
        keyRequired: false,
        kinds: ['chat'],
      })),
    ).toEqual([]);
  });
});
