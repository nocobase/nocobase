import { afterEach, expect, it } from 'vitest';

import { runnerMessages } from '../server/online/agent/runner/projection.js';
import { toMessage } from '../server/core/conversations/conversation.store.js';
import { claim, createHarness, type Harness } from './harness.js';

const ALICE = 'alice';
let h: Harness;
afterEach(async () => {
  await h?.services.onlineAgent.shutdown();
  await h?.close();
});

it("sums a conversation's tokens over its runs, keeps the latest context window, and closes each response with its turn", async () => {
  h = await createHarness();
  const agentId = await h.createAgent({ name: 'PM' });
  const runner = await h.registerRunner();
  const domain = h.services.conversations;
  const id = (await domain.create(ALICE, { agentId })).id;
  expect(await domain.usage(ALICE, id)).toEqual({
    inputTokens: 0,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    outputTokens: 0,
    runs: 0,
    context: null,
    costUsd: null,
  });
  const post = (runId: string, action: string, body: unknown = {}) =>
    h.request('POST', `/agents/runners/runs/${runId}/${action}`, {
      runnerKey: runner.key,
      body,
    });
  const turn = async (
    content: string,
    usage: {
      inputTokens: number;
      outputTokens: number;
      cacheReadTokens: number;
      cacheWriteTokens: number;
    },
    context: { used: number; size: number } | null,
    costUsd?: number,
  ) => {
    const sent = await domain.send(ALICE, id, { content });
    await claim(h, runner);
    const runId = sent.run!.id;
    await post(runId, 'start', {
      workDir: '/work/chat',
      adapter: { kind: 'claude' },
      acceptsInput: true,
    });
    const at = h.clock.now().toISOString();
    await post(runId, 'events', {
      events: [
        { seq: 1, at, type: 'text', content: `Re: ${content}` },
        {
          seq: 2,
          at,
          type: 'status',
          content: 'turnCompleted',
          meta: { durationMs: 4200, costUsd },
        },
        {
          seq: 3,
          at,
          type: 'usage',
          meta: { usage: [{ tool: 'claude', ...usage }] },
        },
        ...(context
          ? [
              {
                seq: 4,
                at,
                type: 'status',
                content: 'context',
                meta: { context },
              },
            ]
          : []),
      ],
    });
    const handled = (await h.services.runs.detail(runId)).inputs.map(
      (input) => input.id,
    );
    expect(
      (
        await post(runId, 'complete', {
          summary: 'Done',
          handledInputIds: handled,
          sessionId: 'session-1',
          usage: [{ tool: 'claude', model: 'claude-x', ...usage }],
        })
      ).status,
    ).toBe(200);
    return runId;
  };
  const first = await turn(
    'One',
    {
      inputTokens: 100,
      outputTokens: 20,
      cacheReadTokens: 1000,
      cacheWriteTokens: 200,
    },
    { used: 30_000, size: 200_000 },
    0.125,
  );
  await turn(
    'Two',
    {
      inputTokens: 50,
      outputTokens: 10,
      cacheReadTokens: 500,
      cacheWriteTokens: 100,
    },
    null,
    0.25,
  );
  await turn(
    'Three',
    {
      inputTokens: 25,
      outputTokens: 5,
      cacheReadTokens: 250,
      cacheWriteTokens: 50,
    },
    null,
    0.375,
  );
  expect(await domain.usage(ALICE, id)).toHaveProperty('costUsd', null);
  const prices = [
    {
      tool: 'claude' as const,
      model: 'claude-*',
      inputPerM: 4,
      outputPerM: 20,
      cacheReadPerM: 0.2,
      cacheWritePerM: 5,
    },
  ];
  await h.services.prices.replace({ prices, subscriptions: [] });
  const expected = {
    inputTokens: 175,
    cacheReadTokens: 1750,
    cacheWriteTokens: 350,
    outputTokens: 35,
    runs: 3,
    context: { used: 30_000, size: 200_000 },
    costUsd: 0.0035,
  };
  const route = `/agents/conversations/${id}/usage`;
  const responseUsage = await h.request('GET', route, { user: ALICE });
  expect(responseUsage.status).toBe(200);
  expect(responseUsage.body).toEqual({ data: expected });
  expect((await h.request('GET', route, { user: 'bob' })).status).toBe(404);
  const report = await h.services.reporting.usage(
    { userId: ALICE, allRuns: true },
    {
      subjectKind: 'conversation',
      subjectId: id,
      to: h.clock.now().toISOString().slice(0, 10),
    },
  );
  expect(report.totals).toMatchObject({
    inputTokens: expected.inputTokens,
    cacheReadTokens: expected.cacheReadTokens,
    cacheWriteTokens: expected.cacheWriteTokens,
    outputTokens: expected.outputTokens,
    runs: expected.runs,
    cost: { USD: expected.costUsd },
  });
  await h.services.prices.replace({ prices, subscriptions: ['claude'] });
  expect(await domain.usage(ALICE, id)).toEqual({ ...expected, costUsd: 0 });

  const rows = await h.database
    .connection()
    .repository('agConversationMessages')
    .findMany({
      filter: { conversationId: id },
      sort: (sort) => sort.field('seq').asc(),
    });
  const messages = await runnerMessages(
    h.services.tx,
    rows.map((row) => toMessage(row as never, '')),
  );
  const response = messages.find((message) => message.id === `runner:${first}`);
  expect(response?.parts.at(-1)).toEqual({
    type: 'data-turn',
    id: `turn:${first}`,
    data: {
      durationMs: 4200,
      inputTokens: 100,
      cacheReadTokens: 1000,
      outputTokens: 20,
      outcome: 'completed',
    },
  });
});

it('prices Codex usage without an event cost and does not add non-USD amounts to costUsd', async () => {
  h = await createHarness();
  const agentId = await h.createAgent({
    modelEntries: [{ tool: 'codex', model: 'gpt-example' }],
  });
  const runner = await h.registerRunner({
    tools: [
      { kind: 'codex', authenticated: true, models: [{ id: 'gpt-example' }] },
    ],
  });
  const domain = h.services.conversations;
  const id = (await domain.create(ALICE, { agentId })).id;
  const sent = await domain.send(ALICE, id, { content: 'Calculate usage.' });
  expect(await claim(h, runner)).toHaveLength(1);
  const runId = sent.run!.id;
  const post = (action: string, body: unknown) =>
    h.request('POST', `/agents/runners/runs/${runId}/${action}`, {
      runnerKey: runner.key,
      body,
    });
  expect(
    (
      await post('start', {
        workDir: '/work/chat',
        adapter: { kind: 'codex' },
        acceptsInput: true,
      })
    ).status,
  ).toBe(200);
  const handled = (await h.services.runs.detail(runId)).inputs.map(
    (input) => input.id,
  );
  expect(
    (
      await post('complete', {
        summary: 'Done',
        handledInputIds: handled,
        usage: [
          {
            tool: 'codex',
            model: 'gpt-example',
            inputTokens: 100,
            outputTokens: 10,
          },
          {
            tool: 'codex',
            model: 'gpt-other',
            inputTokens: 100,
            outputTokens: 10,
          },
        ],
      })
    ).status,
  ).toBe(200);
  await h.services.prices.replace({
    prices: [
      { tool: 'codex', model: 'gpt-*', inputPerM: 10, outputPerM: 0 },
      {
        tool: 'codex',
        model: 'gpt-other',
        inputPerM: 100,
        outputPerM: 0,
        currency: 'EUR',
      },
    ],
    subscriptions: [],
  });
  expect(await domain.usage(ALICE, id)).toMatchObject({
    inputTokens: 200,
    outputTokens: 20,
    cacheWriteTokens: 0,
    runs: 1,
    costUsd: 0.001,
  });
});
