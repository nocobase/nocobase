import { MockLanguageModelV4, simulateReadableStream } from 'ai/test';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { chatAgentId } from '../server/core/agents/agent.service.js';
import { NativeFileInputs } from '../server/online/files/service.js';
import { createHarness, type Harness } from './harness.js';

const modelRef = { modelService: 'fixture', model: 'chat' };
// A run's input excludes the cached input: 20 in all, 5 read from and 3 written to the cache.
const storedCounts = {
  inputTokens: '12',
  outputTokens: '8',
  cacheReadTokens: '5',
  cacheWriteTokens: '3',
  reasoningTokens: '2',
};
const finish = (reason: 'stop' | 'tool-calls', multiplier: number) => ({
  type: 'finish' as const,
  finishReason: { unified: reason, raw: reason },
  usage: {
    inputTokens: {
      total: 20 * multiplier,
      noCache: 12 * multiplier,
      cacheRead: 5 * multiplier,
      cacheWrite: 3 * multiplier,
    },
    outputTokens: {
      total: 8 * multiplier,
      text: 6 * multiplier,
      reasoning: 2 * multiplier,
    },
  },
});

const toolCall = (step: number) => ({
  type: 'tool-call' as const,
  toolCallId: `lookup-${step}`,
  toolName: 'lookup',
  input: '{}',
});
const answer = (multiplier: number) => [
  { type: 'response-metadata' as const, modelId: 'chat-version' },
  { type: 'text-start' as const, id: 'answer' },
  { type: 'text-delta' as const, id: 'answer', delta: 'Hello.' },
  { type: 'text-end' as const, id: 'answer' },
  finish('stop', multiplier),
];
const streamed = <T>(chunks: T[]) => ({
  stream: simulateReadableStream({
    chunks,
    initialDelayInMs: null,
    chunkDelayInMs: null,
  }),
});

describe('Chat Agent turn usage', () => {
  let h: Harness;
  const lookup = vi.fn<(signal: AbortSignal) => Promise<string>>();

  beforeEach(async () => {
    h = await createHarness();
    await h.services.models.services.create({
      title: 'Fixture',
      provider: 'openai',
      apiKey: 'fixture-key',
      models: [{ value: modelRef.model }],
    });
    lookup.mockReset().mockResolvedValue('Result');
    h.services.onlineAgent.configurator.registerTool('lookup', {
      version: '1',
      definition: {
        inputSchema: z.object({}),
        execute: (_input, { context }) => lookup(context.signal),
      },
    });
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    await h?.close();
  });

  const entries = () =>
    h.services.tx.read().repository('agRunUsage').findMany({});
  const runs = () => h.services.tx.read().repository('agRuns').findMany({});
  const otherUse = () =>
    h.services.tx.read().repository('agModelUsage').findMany({});

  async function createConversation(scope?: string) {
    if (scope)
      h.services.onlineAgent.configurator.registerOnlineAgentScope(scope, {
        tool: ['lookup'],
      });
    const created = await h.request('POST', '/agents/conversations', {
      user: 'alice',
      body: {
        ...(scope ? { config: { scope: [scope] } } : {}),
        selectedModel: modelRef,
      },
    });
    expect(created.status).toBe(201);
    return created.body.data.id as string;
  }

  function send(id: string) {
    return h.request('POST', `/agents/conversations/${id}/messages`, {
      user: 'alice',
      body: {
        message: {
          id: `question-${id}`,
          role: 'user',
          parts: [{ type: 'text', text: 'What is the result?' }],
        },
      },
    });
  }

  it('records each turn as a finished Chat run in the usage report and the conversation usage', async () => {
    const model = new MockLanguageModelV4({
      doStream: [
        streamed([toolCall(1), finish('tool-calls', 1)]),
        streamed([toolCall(2), finish('tool-calls', 2)]),
        streamed(answer(3)),
        streamed(answer(1)),
        streamed(answer(1)),
      ],
    });
    vi.spyOn(NativeFileInputs.prototype, 'model').mockResolvedValue(model);
    const ticket = await createConversation('ticket-helper');
    const scopedOnline = await createConversation('online');
    const defaultOnline = await createConversation();
    expect((await send(ticket)).status).toBe(200);
    expect((await send(scopedOnline)).status).toBe(200);
    expect((await send(defaultOnline)).status).toBe(200);
    expect(lookup).toHaveBeenCalledTimes(2);
    expect(model.doStreamCalls).toHaveLength(5);
    // One finished run per turn, outside the queue, and none of it in the other model use.
    expect(await runs()).toHaveLength(3);
    expect(await runs()).toEqual(
      expect.arrayContaining(
        [ticket, scopedOnline, defaultOnline].map((id) =>
          expect.objectContaining({
            agentType: 'online',
            agentId: chatAgentId(modelRef.modelService, modelRef.model),
            tool: 'online',
            ...modelRef,
            status: 'completed',
            subjectKind: 'conversation',
            subjectId: id,
            actorUserId: 'alice',
            ownerUserId: 'alice',
            runnerId: null,
            leaseExpiresAt: null,
          }),
        ),
      ),
    );
    expect(await otherUse()).toEqual([]);
    // Every step of a turn adds to its one usage row.
    expect(await entries()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          tool: 'online',
          ...modelRef,
          inputTokens: '72',
          outputTokens: '48',
          cacheReadTokens: '30',
          cacheWriteTokens: '18',
          reasoningTokens: '12',
        }),
        expect.objectContaining({ tool: 'online', ...storedCounts }),
      ]),
    );
    expect(await entries()).toHaveLength(3);

    await h.services.prices.replace({
      prices: [
        {
          tool: 'online',
          ...modelRef,
          inputPerM: 1_000_000,
          outputPerM: 750_000,
          cacheReadPerM: 100_000,
          cacheWritePerM: 500_000,
        },
      ],
      subscriptions: [],
    });
    const reader = { user: 'reader', can: ['agents.prices/read'] };
    const byType = await h.request(
      'GET',
      '/settings/agents/usage?groupBy=type',
      reader,
    );
    expect(byType.status).toBe(200);
    expect(byType.body.data.rows).toEqual([
      expect.objectContaining({
        key: 'online',
        runs: 3,
        pricedRuns: 3,
        cost: { USD: 160 },
      }),
    ]);
    // A reader of every run counts the turns of other people's conversations, by person and by model at its service.
    const byPerson = await h.request(
      'GET',
      '/settings/agents/usage?groupBy=person&agentType=online',
      reader,
    );
    expect(
      byPerson.body.data.rows.map((row: { key: string; runs: number }) => [
        row.key,
        row.runs,
      ]),
    ).toEqual([['alice', 3]]);
    const byModel = await h.request(
      'GET',
      '/settings/agents/usage?groupBy=model',
      reader,
    );
    expect(byModel.body.data.rows).toEqual([
      expect.objectContaining({
        key: 'online|fixture|chat',
        name: 'chat · Fixture',
        runs: 3,
      }),
    ]);
    const coding = await h.request(
      'GET',
      '/settings/agents/usage?agentType=runner',
      reader,
    );
    expect(coding.body.data.totals.runs).toBe(0);
    expect(
      (await h.request('GET', '/settings/agents/usage/models', reader)).body
        .data,
    ).toMatchObject({ rows: [], legacyChat: [] });
    const conversation = await h.request(
      'GET',
      `/agents/conversations/${ticket}/usage`,
      { user: 'alice' },
    );
    expect(conversation.body.data).toMatchObject({
      runs: 1,
      inputTokens: 72,
      outputTokens: 48,
      costUsd: 120,
    });
    // The turns are usage, never Coding work in the run lists.
    const listed = await h.request(
      'GET',
      `/me/agents/runs?subjectKind=conversation&subjectId=${ticket}`,
      { user: 'alice' },
    );
    expect(listed.body.data).toEqual([]);

    // Neither deleting the model service nor the conversation takes the usage or its cost away.
    await h.services.models.services.remove('fixture');
    expect(
      (
        await h.request('DELETE', `/agents/conversations/${ticket}`, {
          user: 'alice',
        })
      ).status,
    ).toBe(204);
    const kept = await h.request(
      'GET',
      '/settings/agents/usage?groupBy=type',
      reader,
    );
    expect(kept.body.data.rows).toEqual([
      expect.objectContaining({ key: 'online', runs: 3, cost: { USD: 160 } }),
    ]);
    const prices = await h.request('GET', '/agents/prices', reader);
    expect(prices.body.data.online).toEqual([
      {
        modelService: 'fixture',
        serviceTitle: null,
        serviceStatus: 'deleted',
        model: 'chat',
        kind: 'chat',
      },
    ]);
  });

  it('names and offers the Chat usage of an application assistant that chats with a model directly', async () => {
    vi.spyOn(NativeFileInputs.prototype, 'model').mockResolvedValue(
      new MockLanguageModelV4({ doStream: [streamed(answer(1))] }),
    );
    const id = await createConversation('ticket-helper');
    expect((await send(id)).status).toBe(200);
    const agentId = chatAgentId(modelRef.modelService, modelRef.model);
    // An application's own assistant answers with the model without any Chat Agent record of it.
    await h.services.tx
      .read()
      .repository('agAgents')
      .deleteMany({ filter: { id: agentId } });
    const reader = { user: 'reader', can: ['agents.prices/read'] };
    const byAgent = await h.request('GET', '/settings/agents/usage', reader);
    expect(byAgent.body.data.rows).toEqual([
      expect.objectContaining({
        key: agentId,
        name: 'Fixture · chat',
        runs: 1,
      }),
    ]);
    // Named from usage, it is offered as each caller's usage report counts it: to a reader of every run and to the
    // member whose conversation it is, never to another member, whose report has none of it.
    const offered = async (who: { user: string; can?: string[] }) =>
      (
        (await h.request('GET', '/me/agents/agentNames', who)).body.data as {
          id: string;
        }[]
      ).some((agent) => agent.id === agentId);
    expect(await offered({ user: 'alice' })).toBe(true);
    expect(await offered({ user: 'bob' })).toBe(false);
    expect(
      (await h.request('GET', '/me/agents/usage', { user: 'bob' })).body.data
        .totals.runs,
    ).toBe(0);
    const names = await h.request('GET', '/settings/agents/agentNames', reader);
    expect(names.body.data).toContainEqual({
      id: agentId,
      name: 'Fixture · chat',
      nameText: null,
      type: 'chat',
      deleted: false,
      hasPage: false,
    });
    const filtered = await h.request(
      'GET',
      `/settings/agents/usage?agentId=${agentId}`,
      reader,
    );
    expect(filtered.body.data.totals.runs).toBe(1);
  });

  it('records returned usage when a turn is stopped while its tool is running', async () => {
    const started = Promise.withResolvers<void>();
    lookup.mockImplementation((signal) => {
      started.resolve();
      return new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), {
          once: true,
        });
      });
    });
    vi.spyOn(NativeFileInputs.prototype, 'model').mockResolvedValue(
      new MockLanguageModelV4({
        doStream: [streamed([toolCall(1), finish('tool-calls', 1)])],
      }),
    );
    const id = await createConversation('ticket-helper');
    const sent = send(id);
    await started.promise;
    expect(
      (
        await h.request('POST', `/agents/conversations/${id}/stop`, {
          user: 'alice',
        })
      ).status,
    ).toBe(200);
    expect((await sent).status).toBe(200);
    const history = await h.request(
      'GET',
      `/agents/conversations/${id}/messages`,
      {
        user: 'alice',
      },
    );
    expect(JSON.stringify(history.body.data)).toContain('cancelled');
    expect(await entries()).toEqual([expect.objectContaining(storedCounts)]);
    expect(await runs()).toEqual([
      expect.objectContaining({ subjectId: id, status: 'cancelled' }),
    ]);
  });

  it.each([true, false])(
    'records only the usage returned before a provider failure (previous response: %s)',
    async (previousResponse) => {
      const model = new MockLanguageModelV4({
        doStream: [
          ...(previousResponse
            ? [streamed([toolCall(1), finish('tool-calls', 1)])]
            : []),
          streamed([{ type: 'error', error: new Error('Provider failed') }]),
        ],
      });
      vi.spyOn(NativeFileInputs.prototype, 'model').mockResolvedValue(model);
      const id = await createConversation('ticket-helper');
      expect((await send(id)).status).toBe(200);
      const history = await h.request(
        'GET',
        `/agents/conversations/${id}/messages`,
        {
          user: 'alice',
        },
      );
      expect(JSON.stringify(history.body.data)).toContain('failed');
      expect(await entries()).toEqual(
        previousResponse ? [expect.objectContaining(storedCounts)] : [],
      );
      expect(await runs()).toEqual(
        previousResponse
          ? [expect.objectContaining({ subjectId: id, status: 'failed' })]
          : [],
      );
    },
  );
});
