/**
 * What the Agent page says of the configuration (`GET agents/configStatus`) and how an older deployment moves its
 * stored services and agents into it (`GET agents/configExport`), whose result reads back as the same services and
 * agents.
 */
import { parse } from 'yaml';
import { afterEach, describe, expect, it } from 'vitest';

import { chatAgentId } from '../server/core/agents/index.js';
import { createHarness, type Harness } from './harness.js';

const MANAGE = ['agents.agents/manage'];

describe('agents configuration status and export', () => {
  let h: Harness;
  afterEach(async () => {
    await h?.services.onlineAgent.shutdown();
    await h?.close();
  });

  it('lists each problem by where it is, and refuses readers the export', async () => {
    h = await createHarness({
      config: {
        agents: {
          broken: { chat: { service: 'missing', model: 'x' } },
        },
      },
    });
    const status = await h.request('GET', '/agents/configStatus', {
      user: 'reader',
      can: ['agents.agents/read'],
    });
    expect(status.body.data).toMatchObject({
      agentsConfigured: true,
      servicesConfigured: false,
      legacyDatabase: true,
      problems: [
        {
          path: 'agents.agents.broken.chat.service',
          level: 'error',
          message: expect.stringContaining('missing'),
        },
      ],
    });
    expect(
      (
        await h.request('GET', '/agents/configExport', {
          user: 'reader',
          can: ['agents.agents/read'],
        })
      ).status,
    ).toBe(403);
  });

  it('exports stored services and agents as configuration that reads back the same', async () => {
    h = await createHarness();
    await h.services.models.services.create({
      title: 'Stored AI',
      provider: 'openai-compatible',
      baseUrl: 'http://stored.invalid/v1',
      apiKey: 'stored-secret',
      models: [{ value: 'one' }, { value: 'vec', kind: 'embedding' }],
    });
    const exported = await h.request('GET', '/agents/configExport', {
      user: 'admin',
      can: MANAGE,
    });
    expect(exported.status).toBe(200);
    const { yaml } = exported.body.data as { yaml: string };
    expect(yaml).not.toContain('stored-secret');
    const config = parse(yaml) as { agents: Record<string, unknown> };
    expect(config.agents).toMatchObject({
      modelServices: {
        services: {
          'stored-ai': {
            provider: 'openai-compatible',
            apiKeyEnv: 'STORED_AI_API_KEY',
            models: [{ value: 'vec', kind: 'embedding' }],
          },
        },
      },
      agents: {
        'stored-ai-one': {
          chat: { service: 'stored-ai', model: 'one' },
          name: 'Stored AI · one',
        },
      },
    });

    // Read back with stored ones ignored: the same Chat Agent, now the configuration's.
    await h.close();
    h = await createHarness({
      config: { ...(config.agents as object), legacyDatabase: false },
      env: { STORED_AI_API_KEY: 'k' },
    });
    const listed = (
      await h.request('GET', '/agents', { user: 'admin', can: MANAGE })
    ).body.data;
    expect(listed).toEqual([
      expect.objectContaining({
        id: chatAgentId('stored-ai', 'one'),
        definedBy: 'config',
        configKey: 'stored-ai-one',
        unusable: null,
      }),
    ]);
  });
});
