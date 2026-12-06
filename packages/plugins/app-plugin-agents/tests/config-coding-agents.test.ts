/**
 * Coding Agents the configuration defines (`docs/agents-config.md`): written to their table at boot, so runs, quotas
 * and runtimes' reports have a row; brought to what the configuration says on every start, each change in the
 * history; disabled once the configuration no longer names them.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { runnerAgentId } from '../server/core/agents/index.js';
import type { ConfiguredCodingAgent } from '../server/core/agents/definitions.js';
import { createHarness, type Harness } from './harness.js';

const MANAGE = ['agents.agents/manage'];
const ID = runnerAgentId('codex', 'gpt-5.5');

describe('Coding Agents from configuration', () => {
  let h: Harness;
  afterEach(async () => {
    await h?.services.onlineAgent.shutdown();
    await h?.close();
  });

  it('writes, updates and retires the configuration’s Coding Agents', async () => {
    h = await createHarness({
      config: {
        agents: {
          reviewer: {
            coding: { tool: 'codex', model: 'gpt-5.5' },
            name: { 'en-US': 'Reviewer', 'zh-CN': '评审' },
            description: 'Reviews code',
            permissionMode: 'plan',
            chatRoles: ['dev'],
          },
        },
      },
    });
    const view = async () =>
      (await h.request('GET', `/agents/${ID}`, { user: 'admin', can: MANAGE }))
        .body.data;
    expect(await view()).toMatchObject({
      id: ID,
      name: 'Reviewer',
      nameText: { values: { 'en-US': 'Reviewer', 'zh-CN': '评审' } },
      description: 'Reviews code',
      definedBy: 'config',
      status: 'enabled',
      tool: 'codex',
      model: 'gpt-5.5',
      toolPolicy: { permissionMode: 'plan' },
      chatRoles: ['dev'],
      revision: 1,
    });
    const listed = (
      await h.request('GET', '/agents', { user: 'admin', can: MANAGE })
    ).body.data.find((agent: { id: string }) => agent.id === ID);
    expect(listed).toMatchObject({
      configKey: 'reviewer',
      definedBy: 'config',
    });

    const defined = h.services.definitions.agents[0] as ConfiguredCodingAgent;
    // The same again changes nothing.
    await h.services.agents.syncConfigured([defined]);
    expect((await view()).revision).toBe(1);
    // A change in the configuration is applied, and the history says so.
    await h.services.agents.syncConfigured([
      { ...defined, description: 'Reviews code and CI', enabled: false },
    ]);
    expect(await view()).toMatchObject({
      description: 'Reviews code and CI',
      status: 'disabled',
      revision: 2,
    });
    // No longer named: it stays for its runs, disabled and no longer the configuration's.
    await h.services.agents.syncConfigured([{ ...defined, enabled: true }]);
    await h.services.agents.syncConfigured([]);
    expect(await view()).toMatchObject({
      status: 'disabled',
      definedBy: 'database',
    });
  });
});
