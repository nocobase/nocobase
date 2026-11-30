import { MockLanguageModelV4, simulateReadableStream } from 'ai/test';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { NativeFileInputs } from '../server/online/files/service.js';
import { createHarness, type Harness } from './harness.js';

const modelRef = { modelService: 'fixture', model: 'chat' };
const storedCounts = {
  inputTokens: '20',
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

describe('native online model usage', () => {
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

  it('stores one row per turn and prices all steps under their agent source', async () => {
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
    expect(await entries()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          source: 'agents.online:ticket-helper',
          purpose: 'text',
          ...modelRef,
          units: 1,
          inputTokens: '120',
          outputTokens: '48',
          cacheReadTokens: '30',
          cacheWriteTokens: '18',
          reasoningTokens: '12',
        }),
        expect.objectContaining({
          source: 'agents.online:online',
          ...storedCounts,
        }),
        expect.objectContaining({
          source: 'agents.online',
          ...storedCounts,
        }),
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
    const report = await h.request('GET', '/agents/usage/models', {
      user: 'reader',
      can: ['agents.prices/read'],
    });
    expect(report.status).toBe(200);
    expect(report.body.data.rows).toEqual([
      expect.objectContaining({
        source: 'agents.online',
        calls: 1,
        cost: { USD: 20 },
      }),
      expect.objectContaining({
        source: 'agents.online:online',
        calls: 1,
        cost: { USD: 20 },
      }),
      expect.objectContaining({
        source: 'agents.online:ticket-helper',
        calls: 1,
        inputTokens: 120,
        outputTokens: 48,
        cost: { USD: 120 },
      }),
    ]);
  });

  it('attributes turns to their agent and person, counted by the usage report only when asked', async () => {
    const model = new MockLanguageModelV4({
      doStream: [streamed(answer(1)), streamed(answer(2))],
    });
    vi.spyOn(NativeFileInputs.prototype, 'model').mockResolvedValue(model);
    expect((await send(await createConversation())).status).toBe(200);
    expect((await send(await createConversation())).status).toBe(200);
    const day = h.clock.now().toISOString().slice(0, 10);
    expect(await entries()).toEqual([
      expect.objectContaining({ agentId: 'online', userId: 'alice', day }),
      expect.objectContaining({ agentId: 'online', userId: 'alice', day }),
    ]);
    await h.services.prices.replace({
      prices: [
        { tool: 'online', ...modelRef, inputPerM: 1_000_000, outputPerM: 0 },
      ],
      subscriptions: [],
    });
    const read = (path: string) =>
      h.request('GET', path, { user: 'reader', can: ['agents.prices/read'] });

    // Without `include`, the report counts runs only, as before.
    const plain = await read('/agents/usage');
    expect(plain.body.data.rows).toEqual([]);
    expect(plain.body.data).not.toHaveProperty('conversationsSince');

    const byAgent = await read('/agents/usage?include=conversations');
    expect(byAgent.status).toBe(200);
    expect(byAgent.body.data).toMatchObject({
      conversationsSince: day,
      totals: {
        runs: 2,
        pricedRuns: 2,
        durationMs: 0,
        // 20 and 40 input tokens of which 5 and 10 read and 3 and 6 written to the cache.
        inputTokens: 36,
        outputTokens: 24,
        cacheReadTokens: 15,
        cacheWriteTokens: 9,
        cost: { USD: 36 },
      },
      rows: [expect.objectContaining({ key: 'online', runs: 2 })],
    });
    const byPerson = await read(
      '/agents/usage?groupBy=person&include=conversations&series=true',
    );
    expect(byPerson.body.data.rows).toEqual([
      expect.objectContaining({ key: 'alice', runs: 2 }),
    ]);
    expect(byPerson.body.data.daily).toEqual([
      expect.objectContaining({
        day,
        inputTokens: 36,
        series: [expect.objectContaining({ key: 'alice' })],
      }),
    ]);
    const daily = await read(
      '/agents/usage?groupBy=model&include=conversations&include=dailyRuns',
    );
    expect(daily.body.data.rows).toEqual([
      expect.objectContaining({ key: modelRef.model, runs: 2 }),
    ]);
    expect(daily.body.data.daily).toEqual([
      expect.objectContaining({ day, runs: 2 }),
    ]);
    // Filters narrow conversations as they narrow runs; a group filter leaves them out.
    expect(
      (await read('/agents/usage?include=conversations&userId=bob')).body.data
        .totals.runs,
    ).toBe(0);
    expect(
      (await read('/agents/usage?include=conversations&agentId=online')).body
        .data.totals.runs,
    ).toBe(2);
    expect(
      (await read('/agents/usage?include=conversations&groupId=g1')).body.data
        .totals.runs,
    ).toBe(0);
    // Not a reader of every run: their own runs only, never conversations.
    const own = await h.request('GET', '/agents/usage?include=conversations', {
      user: 'alice',
    });
    expect(own.status).toBe(200);
    expect(own.body.data.totals.runs).toBe(0);

    // The other model use can leave out the turns the report counts.
    expect(
      (await read('/agents/usage/models')).body.data.rows.map(
        (row: { calls: number }) => row.calls,
      ),
    ).toEqual([2]);
    expect(
      (await read('/agents/usage/models?unattributed=true')).body.data.rows,
    ).toEqual([]);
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
    },
  );
});
