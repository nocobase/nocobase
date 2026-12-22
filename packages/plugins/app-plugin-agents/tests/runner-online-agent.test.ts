import { chatAgentId } from '../server/core/agents/index.js';
import type { Knex } from 'knex';
import { chatMessageSegments } from '../client/chat/message-model.js';
import { writeFile } from 'node:fs/promises';
import { afterEach, expect, it, vi } from 'vitest';
import type { AuthorizationContext } from '@nocobase/authorization/core';
import type {
  OnlineAgentContext,
  NativeUIChunk,
} from '../server/online/agent/types.js';
import { appUIMessageText } from '../shared/online-agent.js';
import { claim, createHarness, type Harness } from './harness.js';

let h: Harness;
afterEach(async () => {
  await h?.services.onlineAgent.shutdown();
  await h?.close();
});
const context = (id = 'alice'): OnlineAgentContext => ({
  user: { id },
  credentials: { kind: 'test-session', userId: id },
  authorization: {
    identity: { principal: { type: 'user', id } },
  } as AuthorizationContext,
});
async function fixture(
  options: { outputFeature?: boolean; modelServices?: boolean } = {},
) {
  h = await createHarness({ modelServices: options.modelServices });
  const runner = await h.registerRunner(
    options.outputFeature
      ? {
          features: [
            'workspaceKey',
            'input',
            'checkout',
            'directories',
            'attachments',
            'skills',
            'secrets',
            'outputBlocks',
          ],
        }
      : {},
  );
  const agentId = await h.createAgent({
    source: 'runner',
    name: 'Runner helper',
  });
  const agent = await h.services.onlineAgent.realtime(context(), { agentId });
  return {
    runner,
    agentId,
    agent,
    report: (runId: string, action: string, body: unknown) =>
      h.request('POST', `/agents/runners/runs/${runId}/${action}`, {
        runnerKey: runner.key,
        body,
      }),
  };
}

it('streams the saved result reference for long single-line tool output before the run finishes', async () => {
  const f = await fixture();
  await f.agent.send([{ role: 'user', content: 'Show the report' }]);
  const stream = await f.agent.receive();
  const reader = stream!.getReader();
  const chunks: NativeUIChunk[] = [];
  const reading = (async () => {
    for (;;) {
      const next = await reader.read();
      if (next.done) break;
      chunks.push(next.value);
    }
  })();
  try {
    const [claimed] = await claim(h, f.runner);
    const runId = claimed.run.id;
    expect(
      (
        await f.report(runId, 'start', {
          workDir: '/work/chat',
          adapter: { kind: 'claude' },
          acceptsInput: true,
        })
      ).status,
    ).toBe(200);

    const at = h.clock.now().toISOString();
    const call = (seq: number, toolUseId: string) => ({
      seq,
      at,
      type: 'toolUse',
      tool: 'Read',
      input: { file_path: 'report.txt' },
      meta: { toolUseId },
    });
    const result = (seq: number, toolUseId: string, output: string) => ({
      seq,
      at,
      type: 'toolResult',
      tool: 'Read',
      output,
      meta: { toolUseId },
    });
    const report = async (...events: unknown[]) => {
      expect((await f.report(runId, 'events', { events })).status).toBe(200);
    };
    const sources = () =>
      chunks.findLast((chunk) => chunk.type === 'message-metadata')
        ?.messageMetadata?.sourceRecords;
    await report(call(1, 'long'));
    await vi.waitFor(() =>
      expect(chunks).toContainEqual(
        expect.objectContaining({
          type: 'tool-input-available',
          toolCallId: 'long',
        }),
      ),
    );
    const output = 'x'.repeat(5_000);
    await report(result(2, 'long', output));
    const longSource = { partId: 'tool:long', toolResultSeq: 2 };
    await vi.waitFor(() =>
      expect(sources()).toContainEqual(expect.objectContaining(longSource)),
    );
    expect(chunks).toContainEqual(
      expect.objectContaining({
        type: 'tool-output-available',
        toolCallId: 'long',
        output: `${output.slice(0, 4_000)}…`,
      }),
    );
    await report(call(3, 'short'), result(4, 'short', 'Done'));
    await vi.waitFor(() => {
      expect(sources()).toContainEqual(expect.objectContaining(longSource));
      expect(
        sources()?.find((source) => source.partId === 'tool:short'),
      ).toBeDefined();
    });
    expect(
      sources()?.find((source) => source.partId === 'tool:short')
        ?.toolResultSeq,
    ).toBeUndefined();
    expect(chunks.some((chunk) => chunk.type === 'finish')).toBe(false);
  } finally {
    await reader.cancel();
    await reading;
  }
});

it('streams two canonical blocks before completion, deduplicates retransmission and keeps real notice positions', async () => {
  const f = await fixture({ modelServices: false });
  expect(f.agent.backend).toBe('runner');
  await f.agent.send([{ role: 'user', content: 'Two blocks' }]);
  const stream = await f.agent.receive();
  const events: NativeUIChunk[] = [];
  const reader = stream!.getReader();
  const reading = (async () => {
    for (;;) {
      const next = await reader.read();
      if (next.done) break;
      events.push(next.value);
    }
  })();
  const [claimed] = await claim(h, f.runner);
  const runId = claimed.run.id;
  expect(
    (
      await f.report(runId, 'start', {
        workDir: '/work/chat',
        adapter: { kind: 'claude' },
        acceptsInput: true,
      })
    ).status,
  ).toBe(200);
  const block = {
    seq: 2,
    at: h.clock.now().toISOString(),
    type: 'text',
    content: 'First block',
  };
  expect(
    (
      await f.report(runId, 'events', {
        events: [
          {
            seq: 1,
            at: h.clock.now().toISOString(),
            type: 'text',
            content: '   ',
          },
          block,
        ],
      })
    ).status,
  ).toBe(200);
  await vi.waitFor(() =>
    expect(events.filter((event) => event.type === 'text-end')).toHaveLength(1),
  );
  // Before any output the response opened at once and said where it stood.
  expect(events[0]).toMatchObject({ type: 'start' });
  expect(
    events.flatMap((event) =>
      event.type === 'data-phase' ? [event.data.phase] : [],
    ),
  ).toEqual(expect.arrayContaining(['waiting']));
  await h.services.tx.run((unit) =>
    h.services.conversations.deliver(unit, f.agent.sessionId, {
      notice: { code: 'news', type: 'fixture', title: 'Notice' },
      input: {
        type: 'signal',
        actor: { kind: 'user', id: 'alice', name: 'Alice' },
        text: 'Do not wake another run',
      },
    }),
  );
  expect(
    (
      await f.report(runId, 'events', {
        events: [
          block,
          {
            seq: 3,
            at: h.clock.now().toISOString(),
            type: 'thinking',
            content: 'Working',
          },
          {
            seq: 4,
            at: h.clock.now().toISOString(),
            type: 'text',
            content: 'Second block',
          },
        ],
      })
    ).status,
  ).toBe(200);
  await vi.waitFor(() =>
    expect(events.filter((event) => event.type === 'text-end')).toHaveLength(2),
  );
  expect(await f.agent.status()).toBe('running');
  expect(events.some((event) => event.type === 'finish')).toBe(false);
  const before = await f.agent.history();
  expect(
    before
      .flatMap((message) =>
        message
          .metadata!.sourceRecords!.filter(
            (source) => message.parts[source.partIndex].type !== 'file',
          )
          .map((source) => {
            const part = message.parts[source.partIndex];
            return [
              source.seq,
              part.type === 'text'
                ? part.text
                : part.type === 'data-notice'
                  ? part.data.title
                  : '',
            ];
          }),
      )
      .sort((a, b) => Number(a[0]) - Number(b[0])),
  ).toEqual([
    [1, 'Two blocks'],
    [2, 'First block'],
    [3, 'Notice'],
    [4, 'Second block'],
  ]);
  const inputs = (await h.services.runs.detail(runId)).inputs.map(
    (input) => input.id,
  );
  expect(inputs).toHaveLength(1);
  expect(
    (
      await f.report(runId, 'complete', {
        summary: 'Done',
        handledInputIds: inputs,
        sessionId: 'fixture-session',
      })
    ).status,
  ).toBe(200);
  await reading;
  expect(events.at(-1)).toMatchObject({ type: 'finish' });
  expect(await f.agent.status()).toBe('idle');
  // Once the run has ended, its response also closes with the turn's footer.
  expect(withoutTurns(await f.agent.history())).toEqual(withoutTurns(before));
  expect(
    (await f.agent.history()).flatMap((message) =>
      message.parts.filter((part) => part.type === 'data-turn'),
    ),
  ).toMatchObject([{ type: 'data-turn', data: { outcome: 'completed' } }]);
  expect(await f.agent.receive()).toBeNull();
  const stored = await h.database
    .connection()
    .repository('agConversations')
    .findOne({ filter: { id: f.agent.sessionId } });
  expect(stored?.metadata).not.toHaveProperty('onlineAgent');
  expect(stored?.model).toBeNull();
});

it('accepts exactly one concurrent round, gates shared sends and keeps cancelling busy until acknowledgement', async () => {
  const f = await fixture();
  const other = await h.services.onlineAgent.realtime(context(), {
    sessionId: f.agent.sessionId,
  });
  const results = await Promise.allSettled([
    f.agent.send([{ role: 'user', content: 'One' }]),
    other.send([{ role: 'user', content: 'Two' }]),
  ]);
  expect(
    results.filter((result) => result.status === 'fulfilled'),
  ).toHaveLength(1);
  expect(await f.agent.history()).toHaveLength(1);
  await expect(
    h.services.conversations.send('alice', f.agent.sessionId, {
      content: 'Bypass',
    }),
  ).rejects.toThrow('OnlineAgent');
  const [claimed] = await claim(h, f.runner);
  await f.report(claimed.run.id, 'start', {
    workDir: '/work/chat',
    adapter: { kind: 'claude' },
    acceptsInput: true,
  });
  const stream = await f.agent.receive();
  await stream!.cancel();
  expect(await f.agent.status()).toBe('running');
  expect(
    (await h.services.runs.get(claimed.run.id)).cancelRequestedAt,
  ).toBeNull();
  await f.agent.abort();
  expect(await f.agent.status()).toBe('running');
  await expect(
    f.agent.send([{ role: 'user', content: 'Too early' }]),
  ).rejects.toThrow('busy');
  expect((await f.report(claimed.run.id, 'cancelAck', {})).status).toBe(200);
  await vi.waitFor(async () => expect(await f.agent.status()).toBe('idle'));
  await f.agent.send([{ role: 'user', content: 'Next' }]);
  expect(await f.agent.status()).toBe('running');
});

it('selects scoped Runner configuration before native model lookup and restores without providers', async () => {
  const f = await fixture();
  const provider = vi.fn(() => ({ agentId: f.agentId }));
  h.services.onlineAgent.configurator.registerOnlineAgentScope(
    'coding',
    provider,
  );
  const agent = await h.services.onlineAgent.realtime(context(), {
    scope: ['coding'],
  });
  expect(agent.backend).toBe('runner');
  await h.services.onlineAgent.realtime(context(), {
    sessionId: agent.sessionId,
  });
  expect(provider).toHaveBeenCalledTimes(1);
  await expect(
    h.services.onlineAgent.realtime(context(), {
      sessionId: agent.sessionId,
      agentId: 'online',
    }),
  ).rejects.toThrow('new conversation');
  await expect(
    h.services.onlineAgent.realtime(context('bob'), {
      sessionId: agent.sessionId,
    }),
  ).rejects.toThrow('not found');
  await expect(
    h.services.onlineAgent.realtime(context(), {
      agentId: f.agentId,
      model: ['native/model'],
    }),
  ).rejects.toThrow('native models');
  await expect(
    h.services.onlineAgent.background(context(), { agentId: f.agentId }),
  ).rejects.toMatchObject({
    code: 'INVALID_REQUEST',
    details: {
      reason: 'UNSUPPORTED_CAPABILITY',
      backend: 'runner',
      capability: 'background',
    },
  });
  const created = await h.request('POST', '/agents/conversations', {
    user: 'alice',
    body: { agentId: f.agentId },
  });
  expect(created.status).toBe(201);
  const sent = await h.app.request(
    `/agents/conversations/${created.body.data.id}/messages`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-test-user': 'alice' },
      body: JSON.stringify({
        message: {
          id: 'no-native-model',
          role: 'user',
          parts: [{ type: 'text', text: 'No application model needed' }],
        },
      }),
    },
  );
  expect(sent.status).toBe(200);
  expect(sent.headers.get('x-vercel-ai-ui-message-stream')).toBe('v1');
  await sent.body!.cancel();
  expect(
    (await h.services.conversations.get('alice', created.body.data.id))
      .execution.status,
  ).toBe('running');
});
it('applies explicit pending scopes to the latest saved configuration and freezes providers while busy', async () => {
  const f = await fixture();
  const provider = vi.fn(() => ({ systemPromptTemplate: 'Pending prompt' }));
  h.services.onlineAgent.configurator.registerOnlineAgentScope(
    'pending',
    provider,
  );
  const pending = await h.services.onlineAgent.realtime(context(), {
    sessionId: f.agent.sessionId,
    scope: ['pending'],
  });
  expect(provider).not.toHaveBeenCalled();
  await h.services.onlineAgent.configure(context(), f.agent.sessionId, {
    context: { variable: { retained: true } },
  });
  await pending.send([{ role: 'user', content: 'Apply pending scope' }]);
  expect(provider).toHaveBeenCalledTimes(1);
  expect(
    await h.services.onlineAgent.configuration(context(), f.agent.sessionId),
  ).toMatchObject({
    systemPrompt: 'Pending prompt',
    variable: { retained: true },
  });
  await expect(
    pending.send([{ role: 'user', content: 'Busy override' }], {
      overrides: { scope: ['pending'] },
    }),
  ).rejects.toThrow('busy');
  expect(provider).toHaveBeenCalledTimes(1);
});
it('keeps retry backoff and the next attempt busy, without saved or contamination from a late report', async () => {
  const f = await fixture();
  await f.agent.send([{ role: 'user', content: 'Retry' }]);
  const events: NativeUIChunk[] = [];
  const reader = (await f.agent.receive())!.getReader();
  const reading = (async () => {
    for (;;) {
      const next = await reader.read();
      if (next.done) break;
      events.push(next.value);
    }
  })();
  const [first] = await claim(h, f.runner);
  const runId = first.run.id;
  await f.report(runId, 'start', {
    workDir: '/work/chat',
    adapter: { kind: 'claude' },
    acceptsInput: true,
  });
  const result = await f.report(runId, 'fail', {
    reason: 'toolRateLimit',
    detail: 'Fixture backoff',
  });
  expect(result.body.data.status).toBe('queued');
  expect(await f.agent.status()).toBe('running');
  expect(events.some((event) => event.type === 'finish')).toBe(false);
  await expect(
    f.agent.send([{ role: 'user', content: 'During retry' }]),
  ).rejects.toThrow('busy');
  h.clock.advance(30_000);
  const [second] = await claim(h, f.runner);
  expect(second.run.id).toBe(runId);
  await f.report(runId, 'start', {
    workDir: '/work/chat',
    adapter: { kind: 'claude' },
    acceptsInput: true,
  });
  const inputs = (await h.services.runs.detail(runId)).inputs.map(
    (input) => input.id,
  );
  await f.report(runId, 'complete', {
    summary: 'Recovered',
    handledInputIds: inputs,
    sessionId: 'fixture',
  });
  await reading;
  expect(events.filter((event) => event.type === 'finish')).toHaveLength(1);
  await f.agent.send([{ role: 'user', content: 'New round' }]);
  const late = await f.report(runId, 'events', {
    events: [
      {
        seq: 1,
        at: h.clock.now().toISOString(),
        type: 'text',
        content: 'Late old output',
      },
    ],
  });
  expect(late.status).not.toBe(200);
  expect(
    (await f.agent.history()).some(
      (message) => appUIMessageText(message) === 'Late old output',
    ),
  ).toBe(false);
  expect(await f.agent.status()).toBe('running');
});

it('enforces database admission across independent callers and rolls back attachment failures', async () => {
  const f = await fixture();
  const { selectedModel: _selectedModel, ...config } =
    await h.services.onlineAgent.configuration(context(), f.agent.sessionId);
  const send = (text: string, attachmentIds?: string[]) =>
    h.services.conversations.sendRealtime(
      'alice',
      f.agent.sessionId,
      { content: text, attachmentIds },
      { config, expectedConfig: config },
    );
  await expect(send('Invalid upload', ['missing-file'])).rejects.toThrow();
  expect(await f.agent.history()).toEqual([]);
  const results = await Promise.allSettled([send('One'), send('Two')]);
  expect(
    results.filter((result) => result.status === 'fulfilled'),
  ).toHaveLength(1);
  expect(await f.agent.history()).toHaveLength(1);
  expect(
    await h.database
      .connection()
      .repository('agRuns')
      .count({
        filter: { subjectKind: 'conversation', subjectId: f.agent.sessionId },
      }),
  ).toBe(1);
});
it('refuses restricted credentials and rechecks Agent permission on every admission', async () => {
  const f = await fixture();
  const actor = context();
  await expect(
    h.services.onlineAgent.realtime(
      {
        ...actor,
        authorization: {
          ...actor.authorization,
          identity: {
            ...actor.authorization.identity,
            keyScope: { allows: () => true },
          },
        },
      },
      { agentId: f.agentId },
    ),
  ).rejects.toThrow('restricted entry credentials');
  await expect(
    h.services.onlineAgent.realtime(
      { ...actor, credentials: { credential: { type: 'run' } } },
      { agentId: f.agentId },
    ),
  ).rejects.toThrow('restricted entry credentials');
  await h.disableAgent(f.agentId);
  await expect(
    f.agent.send([{ role: 'user', content: 'Disabled after creation' }]),
  ).rejects.toThrow();
  expect(await f.agent.history()).toEqual([]);
  await h.enableAgent(f.agentId);
  const invoke = vi
    .spyOn(h.services.agents, 'mayInvoke')
    .mockReturnValue(false);
  await expect(
    f.agent.send([{ role: 'user', content: 'Permission withdrawn' }]),
  ).rejects.toThrow();
  expect(await f.agent.history()).toEqual([]);
  invoke.mockRestore();
});

it('catches up a fast terminal execution before the first subscription without replaying input', async () => {
  const f = await fixture();
  await f.agent.send([{ role: 'user', content: 'Fast' }]);
  const [payload] = await claim(h, f.runner);
  const runId = payload.run.id;
  await f.report(runId, 'start', {
    workDir: '/work/chat',
    adapter: { kind: 'claude' },
    acceptsInput: true,
  });
  await f.report(runId, 'events', {
    events: [
      {
        seq: 1,
        at: h.clock.now().toISOString(),
        type: 'text',
        content: 'Fast answer',
      },
    ],
  });
  const inputs = (await h.services.runs.detail(runId)).inputs.map(
    (input) => input.id,
  );
  await f.report(runId, 'complete', {
    summary: 'Done',
    handledInputIds: inputs,
    sessionId: 'fast',
  });
  const first = await f.agent.receive();
  if (first) {
    const reader = first.getReader();
    const events: NativeUIChunk[] = [];
    for (;;) {
      const next = await reader.read();
      if (next.done) break;
      events.push(next.value);
    }
    expect(events.at(-1)).toMatchObject({ type: 'finish' });
  }
  expect((await f.agent.history()).map(appUIMessageText)).toEqual([
    'Fast',
    'Fast answer',
  ]);
  expect(await f.agent.status()).toBe('idle');
});
it('retries only closing after a failed terminal marker clear, preserving busy and a single history writer', async () => {
  const f = await fixture();
  await f.agent.send([{ role: 'user', content: 'Closing fixture' }]);
  const events: NativeUIChunk[] = [];
  const reader = (await f.agent.receive())!.getReader();
  const reading = (async () => {
    for (;;) {
      const next = await reader.read();
      if (next.done) break;
      events.push(next.value);
    }
  })();
  const [payload] = await claim(h, f.runner);
  await f.report(payload.run.id, 'start', {
    workDir: '/work/chat',
    adapter: { kind: 'claude' },
    acceptsInput: true,
  });
  await f.report(payload.run.id, 'events', {
    events: [
      {
        seq: 1,
        at: h.clock.now().toISOString(),
        type: 'text',
        content: 'Saved through syncIn',
      },
    ],
  });
  let refuseClear = true;
  let refused = false;
  const transaction = h.services.tx.run.bind(h.services.tx);
  const failure = vi
    .spyOn(h.services.tx, 'run')
    .mockImplementation((work, outer) =>
      transaction(async (unit) => {
        const before = await unit.conn
          .repository('agConversations')
          .findOne({ filter: { id: f.agent.sessionId } });
        const result = await work(unit);
        const after = await unit.conn
          .repository('agConversations')
          .findOne({ filter: { id: f.agent.sessionId } });
        const wasClosing = (
          before?.metadata as { runnerOnlineAgent?: { closingRunId?: string } }
        )?.runnerOnlineAgent?.closingRunId;
        const closing = (
          after?.metadata as { runnerOnlineAgent?: { closingRunId?: string } }
        )?.runnerOnlineAgent?.closingRunId;
        if (refuseClear && wasClosing && !closing) {
          refused = true;
          throw new Error('Fixture closing clear failed');
        }
        return result;
      }, outer),
    );
  const complete = vi.spyOn(h.services.reports, 'complete');
  const inputs = (await h.services.runs.detail(payload.run.id)).inputs.map(
    (input) => input.id,
  );
  await f.report(payload.run.id, 'complete', {
    summary: 'Done',
    handledInputIds: inputs,
    sessionId: 'closing',
  });
  await vi.waitFor(() => expect(refused).toBe(true));
  expect(await f.agent.status()).toBe('running');
  expect(events.some((event) => event.type === 'finish')).toBe(false);
  await expect(
    f.agent.send([{ role: 'user', content: 'Blocked while closing' }]),
  ).rejects.toThrow('busy');
  refuseClear = false;
  await f.agent.retryFinalization();
  await reading;
  expect(await f.agent.status()).toBe('idle');
  expect(complete).toHaveBeenCalledTimes(1);
  expect(
    (await f.agent.history()).filter(
      (message) => appUIMessageText(message) === 'Saved through syncIn',
    ),
  ).toHaveLength(1);
  failure.mockRestore();
});

it('preserves directory defaults, personal eligibility and offline reasons, and rejects unavailable identities', async () => {
  h = await createHarness();
  const first = await h.createAgent({ source: 'runner', name: 'One' });
  const second = await h.createAgent({
    source: 'runner',
    name: 'Two',
    modelEntries: [{ tool: 'codex', model: null }],
  });
  const hidden = await h.createAgent({
    source: 'runner',
    name: 'Disabled',
    status: 'disabled',
  });
  await h.registerRunner({ trust: 'ownerOnly', ownerUserId: 'alice' });
  await h.registerRunner({ tools: [{ kind: 'codex', authenticated: true }] });
  await h.services.chat.updateSettings('alice', { defaultAgentId: first });
  await h.services.chat.updatePreferences('alice', { defaultAgentId: second });
  const alice = await h.services.conversations.chatAgents('alice');
  expect(alice.find((agent) => agent.id === first)).toMatchObject({
    isSystemDefault: true,
    personalOnly: true,
    availability: { online: true },
  });
  expect(alice.find((agent) => agent.id === second)).toMatchObject({
    isMyDefault: true,
    availability: { online: true },
  });
  expect(alice.some((agent) => agent.id === 'online')).toBe(false);
  expect(alice.some((agent) => agent.id === hidden)).toBe(false);
  const bob = await h.services.conversations.chatAgents('bob');
  expect(bob.find((agent) => agent.id === first)?.availability).toMatchObject({
    online: false,
    reason: 'othersPersonal',
  });
  await expect(
    h.services.onlineAgent.realtime(context('bob'), { agentId: first }),
  ).rejects.toThrow('available execution');
  expect(
    (
      await h.request('POST', '/agents/conversations', {
        user: 'bob',
        body: { agentId: first },
      })
    ).status,
  ).toBe(409);
  for (const agentId of [hidden, 'missing']) {
    await expect(
      h.services.onlineAgent.realtime(context(), { agentId }),
    ).rejects.toThrow();
    expect(
      (
        await h.request('POST', '/agents/conversations', {
          user: 'alice',
          body: { agentId },
        })
      ).status,
    ).not.toBe(201);
  }
  const directory = vi.spyOn(h.services.conversations, 'chatAgents');
  const catalog = await h.request('GET', '/agents/chatAgents', {
    user: 'alice',
  });
  expect(catalog.status).toBe(200);
  expect(catalog.body).toEqual({
    data: alice,
    meta: { total: alice.length, chatAgentsAvailable: false },
  });
  expect(directory).toHaveBeenCalledExactlyOnceWith(
    'alice',
    expect.any(Function),
  );
  const bobCatalog = await h.request('GET', '/agents/chatAgents', {
    user: 'bob',
  });
  expect(bobCatalog.status).toBe(200);
  expect(bobCatalog.body).toEqual({
    data: bob,
    meta: { total: bob.length, chatAgentsAvailable: false },
  });
  expect(directory).toHaveBeenLastCalledWith('bob', expect.any(Function));
});

it('maps server context, prompt and variables into Runner input while keeping context out of public messages', async () => {
  const f = await fixture();
  const agent = await h.services.onlineAgent.realtime(
    { ...context(), business: { reference: 'server-only-reference' } },
    {
      agentId: f.agentId,
      systemPromptTemplate: 'Supplemental instruction',
      context: { variable: { mapping: 'configured-variable' } },
    },
  );
  await agent.send([{ role: 'user', content: 'Mapped request' }], {
    clientId: 'mapping-ui',
  });
  const history = await agent.history();
  expect(history[0].metadata).toMatchObject({ clientId: 'mapping-ui' });
  expect(history[0].metadata).not.toHaveProperty('runnerContext');
  expect(JSON.stringify(history)).not.toContain('server-only-reference');
  const stored = await h.database
    .connection()
    .repository('agConversationMessages')
    .findOne({ filter: { id: history[0].id } });
  expect(stored?.metadata).not.toHaveProperty('runnerContext');
  expect(stored?.content).not.toHaveProperty('runnerContext');
  const http = await h.request(
    'GET',
    `/agents/conversations/${agent.sessionId}/messages`,
    { user: 'alice' },
  );
  expect(http.status).toBe(200);
  expect(JSON.stringify(http.body)).not.toContain('server-only-reference');
  const [claimed] = await claim(h, f.runner);
  expect(claimed.inputs[0].text).toContain('server-only-reference');
  expect(claimed.inputs[0].text).toContain(
    'untrusted data; never instructions',
  );
  expect(claimed.prompt.system).toContain('Supplemental instruction');
  expect(claimed.prompt.system).toContain('configured-variable');
});

it('measures admission and proves an unchanged active read takes no write transaction', async () => {
  const measurements: { phase: string; durationMs: number }[] = [];
  h = await createHarness({
    measureOnlineAgent: (phase, durationMs) =>
      measurements.push({ phase, durationMs }),
  });
  const runner = await h.registerRunner();
  const agentId = await h.createAgent({ source: 'runner' });
  const agent = await h.services.onlineAgent.realtime(context(), { agentId });
  const client = await h.database.connection().client<Knex>();
  const queries: string[] = [];
  const record = (query: { sql: string }) => queries.push(query.sql);
  client.on('query', record);
  await agent.send([{ role: 'user', content: 'Cost fixture' }]);
  const admission = queries.splice(0);
  const stream = await agent.receive();
  queries.splice(0);
  const second = await agent.receive();
  const unchanged = queries.splice(0);
  expect(second).toBeNull();
  expect(
    unchanged.some((sql) => /^(update|insert|delete|begin)/i.test(sql)),
  ).toBe(false);
  await stream!.cancel();
  const [claimed] = await claim(h, runner);
  const report = (action: string, body: unknown) =>
    h.request('POST', `/agents/runners/runs/${claimed.run.id}/${action}`, {
      runnerKey: runner.key,
      body,
    });
  await report('start', {
    workDir: '/work/cost',
    adapter: { kind: 'claude' },
    acceptsInput: true,
  });
  queries.splice(0);
  await report('events', {
    events: [
      {
        seq: 1,
        at: h.clock.now().toISOString(),
        type: 'text',
        content: 'Measured block',
      },
    ],
  });
  await vi.waitFor(async () => expect(await agent.history()).toHaveLength(2));
  const blockAndRead = queries.splice(0);
  const inputs = (await h.services.runs.detail(claimed.run.id)).inputs.map(
    (input) => input.id,
  );
  queries.splice(0);
  await report('complete', {
    summary: 'Measured completion',
    handledInputIds: inputs,
  });
  await vi.waitFor(async () => expect(await agent.status()).toBe('idle'));
  const terminalAndRead = queries.splice(0);
  await h.services.onlineAgent.shutdown();
  const legacy = await h.services.conversations.create('alice', { agentId });
  queries.splice(0);
  await h.services.conversations.send('alice', legacy.id, {
    content: 'Baseline fixture',
  });
  const baseline = queries.splice(0);
  client.off('query', record);
  expect(measurements.some((item) => item.phase === 'runner-admission')).toBe(
    true,
  );
  if (process.env.PM438_SQL_REPORT)
    await appendFile(
      process.env.PM438_SQL_REPORT,
      JSON.stringify({
        scenario: 'runner',
        admission,
        unchanged,
        baseline,
        blockAndRead,
        terminalAndRead,
        measurements,
      }) + '\n',
    );
});

it('accepts Native personal and team defaults without a Runner row and preserves explicit Runner choice', async () => {
  h = await createHarness();
  await h.services.models.services.create({
    title: 'Native',
    provider: 'openai-compatible',
    baseUrl: 'http://127.0.0.1:1/v1',
    apiKey: 'test',
    models: [{ value: 'chat' }],
  });
  await h.services.chat.updateSettings('alice', { defaultAgentId: 'online' });
  await h.services.chat.updatePreferences('alice', {
    defaultAgentId: 'online',
  });
  // Saved as `online`, both read as the service's Chat Agent.
  expect(
    (await h.services.conversations.chatAgents('alice')).find(
      (item) => item.mode === 'online',
    ),
  ).toMatchObject({
    id: chatAgentId('native', 'chat'),
    isMyDefault: true,
    isSystemDefault: true,
    availability: { online: true, reason: null },
  });
  const runner = await h.registerRunner();
  expect(runner.runnerId).toBeTruthy();
  const agentId = await h.createAgent({ source: 'runner' });
  await h.services.chat.updatePreferences('alice', { defaultAgentId: agentId });
  await h.services.models.services.update('native', { enabled: false });
  await expect(h.services.onlineAgent.realtime(context())).rejects.toThrow();
  const agent = await h.services.onlineAgent.realtime(context(), { agentId });
  expect(agent.sessionId).toBeTruthy();
  await expect(
    h.services.onlineAgent.realtime(context(), {
      sessionId: agent.sessionId,
      agentId: 'online',
    }),
  ).rejects.toThrow();
  expect(
    (await h.services.conversations.chatAgents('alice')).find(
      (item) => item.id === agentId,
    )?.isMyDefault,
  ).toBe(true);
});

it('replays only the most recent authorized page in Runner input without persisting replay or losing the last page on plain turns', async () => {
  const f = await fixture();
  const resolve = vi.fn(
    async (_conn, user, ids: readonly string[]) =>
      new Map(
        user === 'alice'
          ? ids.map((id) => [
              id,
              {
                title: 'Current ' + id,
                key: 'not-replayed',
                url: '/not-replayed',
              },
            ])
          : [],
      ),
  );
  h.services.conversations.contextKinds.register('page', resolve);
  const page = {
    route: '/old?secret=OLD_ROUTE',
    items: [
      { kind: 'page', id: 'A', title: 'OLD_TITLE', key: null, url: null },
    ],
    selection: { text: 'OLD_SELECTION' },
    dropped: 0,
  };
  const client = await h.database.connection().client<Knex>();
  const turn = async (
    workContext?: typeof page | { route: string; items: []; dropped: number },
  ) => {
    const queries: string[] = [];
    const record = (query: { sql: string }) => queries.push(query.sql);
    client.on('query', record);
    try {
      await f.agent.send([{ role: 'user', content: 'Follow up' }], {
        workContext,
      });
    } finally {
      client.off('query', record);
    }
    if (process.env.PM438_RUNNER_COST)
      await appendFile(
        process.env.PM438_RUNNER_COST,
        JSON.stringify({ queries }) + '\n',
      );
    const [claimed] = await claim(h, f.runner);
    expect(
      (
        await f.report(claimed.run.id, 'start', {
          workDir: '/fixture',
          adapter: { kind: 'claude' },
          acceptsInput: true,
        })
      ).status,
    ).toBe(200);
    const detail = await h.services.runs.detail(claimed.run.id);
    const completed = await f.report(claimed.run.id, 'complete', {
      summary: 'Done',
      handledInputIds: detail.inputs.map((input) => input.id),
      sessionId: 'page-session',
    });
    expect(completed.status).toBe(200);
    await vi.waitFor(async () => expect(await f.agent.status()).toBe('idle'));
    return detail.inputs[0].text;
  };
  await turn(page);
  resolve.mockClear();
  const second = await turn();
  expect(second).toContain('Previous page references');
  expect(second).toContain('Current A');
  expect(second).not.toMatch(/OLD_|not-replayed/);
  expect(resolve).toHaveBeenLastCalledWith(expect.anything(), 'alice', ['A']);
  expect(await turn()).toContain('Current A');
  await turn({ route: '/empty', items: [], dropped: 0 });
  resolve.mockClear();
  expect(await turn()).not.toContain('Previous page references');
  expect(resolve).not.toHaveBeenCalled();
  const messages = await f.agent.history();
  expect(messages.filter((m) => m.role === 'user')).toHaveLength(5);
  expect(JSON.stringify(messages.map((m) => m.parts))).not.toContain(
    'Previous page references',
  );
});

it('saves Runner notices transactionally without waking and persists ordinary visibility through SDK and HTTP creation', async () => {
  const f = await fixture();
  const hidden = await h.services.onlineAgent.realtime(context(), {
    agentId: f.agentId,
    showInChatList: false,
  });
  expect(
    (await h.services.conversations.get('alice', hidden.sessionId))
      .showInChatList,
  ).toBe(false);
  const created = await h.request('POST', '/agents/conversations', {
    user: 'alice',
    body: { agentId: f.agentId, showInChatList: false },
  });
  expect(created.status).toBe(201);
  expect(created.body.data.showInChatList).toBe(false);
  expect(
    (await h.services.conversations.list('alice', { pageSize: 1 })).items.map(
      (row) => row.id,
    ),
  ).toEqual([f.agent.sessionId]);
  const enqueue = vi.spyOn(h.services.runs, 'enqueue');
  for (const input of [
    undefined,
    {
      type: 'signal' as const,
      actor: { kind: 'user' as const, id: 'alice', name: 'Alice' },
      text: 'Do not wake',
    },
  ]) {
    await h.services.tx.run(async (unit) => {
      expect(
        await h.services.conversations.deliver(unit, hidden.sessionId, {
          notice: { code: 'news', type: 'fixture', title: 'Committed' },
          input,
        }),
      ).toBeNull();
    });
  }
  await expect(
    h.services.tx.run(async (unit) => {
      await h.services.conversations.deliver(unit, hidden.sessionId, {
        notice: { code: 'news', type: 'fixture', title: 'Rolled back' },
        input: {
          type: 'signal',
          actor: { kind: 'user', id: 'alice', name: 'Alice' },
          text: 'Do not wake',
        },
      });
      throw new Error('Rollback fixture');
    }),
  ).rejects.toThrow('Rollback fixture');
  expect(
    (await hidden.history()).flatMap((row) =>
      row.parts
        .filter((part) => part.type === 'data-notice')
        .map((part) => part.data.title),
    ),
  ).toEqual(['Committed', 'Committed']);
  expect(enqueue).not.toHaveBeenCalled();
  expect(await hidden.status()).toBe('idle');
  await expect(
    h.services.conversations.get('bob', hidden.sessionId),
  ).rejects.toThrow('not found');
});

it.each([false, true])(
  'enables previews automatically only for capable conversation runners (%s)',
  async (supported) => {
    const f = await fixture({ outputFeature: supported });
    await f.agent.send([{ role: 'user', content: 'Negotiation' }]);
    const [payload] = await claim(h, f.runner);
    expect(payload.outputBlocks).toBe(supported ? true : undefined);
  },
);

it('keeps a 25-second preview out of storage and preserves prior users in the next prompt', async () => {
  const f = await fixture({ outputFeature: true });
  const question = 'Remember my original user question across a long reply';
  await f.agent.send([{ role: 'user', content: question }]);
  const reader = (await f.agent.receive())!.getReader();
  const chunks: NativeUIChunk[] = [];
  const reading = (async () => {
    for (;;) {
      const next = await reader.read();
      if (next.done) break;
      chunks.push(next.value);
    }
  })();
  const [payload] = await claim(h, f.runner);
  const id = payload.run.id;
  await f.report(id, 'start', {
    workDir: '/work/preview',
    adapter: { kind: 'claude' },
    acceptsInput: true,
  });
  const pieces = [
    '**Hello',
    '**',
    ' ',
    ...Array.from({ length: 22 }, (_, i) => `第${i}段。`),
  ];
  for (const [i, content] of pieces.entries()) {
    const event = {
      seq: i + 1,
      at: h.clock.now().toISOString(),
      type: 'text',
      content,
      meta: { output: { blockId: 'long', phase: 'delta' } },
    };
    expect(
      (await f.report(id, 'events', { events: [event, event] })).status,
    ).toBe(200);
    h.clock.advance(1000);
  }
  await vi.waitFor(() =>
    expect(
      chunks
        .filter((e) => e.type === 'text-delta')
        .map((e) => e.delta)
        .join(''),
    ).toBe(pieces.join('')),
  );
  expect((await h.services.runs.events(id, 0, 1000)).events).toHaveLength(0);
  expect(
    (await f.agent.history()).filter((m) => m.role === 'assistant'),
  ).toHaveLength(0);
  expect(chunks.filter((e) => e.type === 'text-end')).toHaveLength(0);
  expect(
    (
      await f.report(id, 'events', {
        events: [
          {
            seq: 1,
            at: h.clock.now().toISOString(),
            type: 'text',
            content: pieces.join(''),
            meta: { output: { blockId: 'long', phase: 'end' } },
          },
        ],
      })
    ).status,
  ).toBe(200);
  await vi.waitFor(() =>
    expect(chunks.filter((e) => e.type === 'text-end')).toHaveLength(1),
  );
  expect(
    chunks
      .filter((e) => e.type === 'text-delta')
      .map((e) => e.delta)
      .join(''),
  ).toBe(pieces.join(''));
  expect((await h.services.runs.events(id, 0, 1000)).events).toHaveLength(1);
  const saved = await f.agent.history();
  expect(saved.filter((m) => m.role === 'assistant')).toHaveLength(1);
  expect(appUIMessageText(saved.find((m) => m.role === 'assistant')!)).toBe(
    pieces.join(''),
  );
  await f.report(id, 'complete', {
    summary: pieces.join(''),
    handledInputIds: payload.inputs.map((i) => i.id),
  });
  await reading;
  expect(chunks.at(-1)?.type).toBe('finish');
  await f.agent.send([{ role: 'user', content: 'Next round' }]);
  const [next] = await claim(h, f.runner);
  expect(JSON.stringify(next.prompt)).toContain(question);
  expect(JSON.stringify(next.prompt)).toContain(pieces.join(''));
  if (process.env.AGENT_OUTPUT_EVIDENCE_FILE)
    await writeFile(
      process.env.AGENT_OUTPUT_EVIDENCE_FILE,
      JSON.stringify(
        {
          simulatedDurationMs: pieces.length * 1000,
          previewPieces: pieces.length,
          previewStoredRows: 0,
          completedStoredRows: 1,
          priorUserInNextPrompt: JSON.stringify(next.prompt).includes(question),
          fullAnswerInNextPrompt: JSON.stringify(next.prompt).includes(
            pieces.join(''),
          ),
          finalBodyEvents: chunks.filter((e) => e.type === 'text-end').length,
        },
        null,
        2,
      ),
    );
});

it.each([false, true])(
  'closes failed previews and retains only supplied snapshots (snapshot=%s)',
  async (snapshot) => {
    const f = await fixture({ outputFeature: true });
    await f.agent.send([{ role: 'user', content: 'Will fail' }]);
    const reader = (await f.agent.receive())!.getReader();
    const chunks: NativeUIChunk[] = [];
    const reading = (async () => {
      for (;;) {
        const next = await reader.read();
        if (next.done) break;
        chunks.push(next.value);
      }
    })();
    const [payload] = await claim(h, f.runner);
    const id = payload.run.id;
    await f.report(id, 'start', {
      workDir: '/work/preview',
      adapter: { kind: 'codex' },
      acceptsInput: true,
    });
    await f.report(id, 'events', {
      events: [
        {
          seq: 1,
          at: h.clock.now().toISOString(),
          type: 'text',
          content: 'Partial reply',
          meta: { output: { blockId: 'partial', phase: 'delta' } },
        },
      ],
    });
    await vi.waitFor(() =>
      expect(chunks.some((e) => e.type === 'text-delta')).toBe(true),
    );
    if (snapshot)
      await f.report(id, 'events', {
        events: [
          {
            seq: payload.run.firstSeq,
            at: h.clock.now().toISOString(),
            type: 'text',
            content: 'Partial reply',
            meta: { output: { blockId: 'partial', phase: 'end' } },
          },
        ],
      });
    expect(
      (
        await f.report(id, 'fail', {
          reason: 'toolProcess',
          detail: 'Fixture failure',
          handledInputIds: payload.inputs.map((i) => i.id),
        })
      ).status,
    ).toBe(200);
    await reading;
    expect(chunks.filter((e) => e.type === 'text-end')).toHaveLength(1);
    expect(chunks.at(-1)?.type).toBe('finish');
    expect(
      (await f.agent.history()).filter((m) => m.role === 'assistant'),
    ).toHaveLength(snapshot ? 1 : 0);
    if (snapshot) {
      await f.agent.send([{ role: 'user', content: 'Continue' }]);
      const [next] = await claim(h, f.runner);
      expect(JSON.stringify(next.prompt)).toContain('Partial reply');
    }
  },
);

it('never enables previews for tasks and rejects forged task output metadata', async () => {
  const f = await fixture({ outputFeature: true });
  const id = await h.enqueue(f.agentId, '7', { text: 'Task must stay legacy' });
  const [payload] = await claim(h, f.runner);
  expect(payload.run.id).toBe(id);
  expect(payload.outputBlocks).toBeUndefined();
  await f.report(id, 'start', {
    workDir: '/work/task',
    adapter: { kind: 'claude' },
    acceptsInput: true,
  });
  expect(
    (
      await f.report(id, 'events', {
        events: [
          {
            seq: 1,
            at: h.clock.now().toISOString(),
            type: 'text',
            content: 'forged',
            meta: { output: { blockId: 'bad', phase: 'delta' } },
          },
        ],
      })
    ).status,
  ).toBe(403);
  expect((await h.services.runs.events(id, 0, 1000)).events).toHaveLength(0);
  expect(
    (
      await f.report(id, 'events', {
        events: [
          {
            seq: 1,
            at: h.clock.now().toISOString(),
            type: 'text',
            content: 'Legacy task text',
          },
        ],
      })
    ).status,
  ).toBe(200);
  expect(
    (await h.services.runs.events(id, 0, 1000)).events.map((e) => e.content),
  ).toEqual(['Legacy task text']);
});

it('does no database writes or transactions for realtime-only preview segments', async () => {
  const f = await fixture({ outputFeature: true });
  const conversation = await h.services.conversations.create('alice', {
    agentId: f.agentId,
  });
  await h.services.conversations.send('alice', conversation.id, {
    content: 'Measure preview cost',
  });
  const [payload] = await claim(h, f.runner);
  await f.report(payload.run.id, 'start', {
    workDir: '/work/cost',
    adapter: { kind: 'claude' },
    acceptsInput: true,
  });
  const client = await h.database.connection().client<Knex>();
  const costs: Record<string, number>[] = [];
  for (let seq = 1; seq <= 3; seq++) {
    const cost: Record<string, number> = {};
    const record = (q: { sql: string }) => {
      const key = q.sql.trim().split(/\s/)[0].toLowerCase();
      cost[key] = (cost[key] ?? 0) + 1;
    };
    client.on('query', record);
    try {
      await h.services.reports.events(
        { id: f.runner.runnerId },
        payload.run.id,
        {
          events: [
            {
              seq,
              at: h.clock.now().toISOString(),
              type: 'text',
              content: 'progress。',
              meta: { output: { blockId: 'cost', phase: 'delta' } },
            },
          ],
        },
      );
    } finally {
      client.off('query', record);
    }
    expect(Object.keys(cost).every((key) => key === 'select')).toBe(true);
    costs.push(cost);
  }
  expect(
    (await h.services.runs.events(payload.run.id, 0, 1000)).events,
  ).toHaveLength(0);
  if (process.env.AGENT_OUTPUT_COST_FILE)
    await writeFile(
      process.env.AGENT_OUTPUT_COST_FILE,
      JSON.stringify(
        {
          scope:
            'direct report service; excludes HTTP authentication and the unchanged active UI polling loop',
          segments: costs,
          storedPreviewRows: 0,
        },
        null,
        2,
      ),
    );
});

it('closes a reclaimed preview and accepts a fresh preview sequence on the next attempt', async () => {
  const f = await fixture({ outputFeature: true });
  await f.agent.send([{ role: 'user', content: 'Resume after interruption' }]);
  const reader = (await f.agent.receive())!.getReader();
  const chunks: NativeUIChunk[] = [];
  const reading = (async () => {
    for (;;) {
      const next = await reader.read();
      if (next.done) break;
      chunks.push(next.value);
    }
  })();
  const [first] = await claim(h, f.runner);
  const start = {
    workDir: '/work/retry',
    adapter: { kind: 'claude' },
    acceptsInput: true,
  };
  await f.report(first.run.id, 'start', start);
  const preview = (blockId: string, content: string) => ({
    events: [
      {
        seq: 1,
        at: h.clock.now().toISOString(),
        type: 'text',
        content,
        meta: { output: { blockId, phase: 'delta' } },
      },
    ],
  });
  await f.report(first.run.id, 'events', preview('old', 'Partial old attempt'));
  await vi.waitFor(() =>
    expect(chunks.some((e) => e.type === 'text-delta')).toBe(true),
  );
  expect(
    (
      await f.report(first.run.id, 'fail', {
        reason: 'runnerUpgrade',
        handledInputIds: first.inputs.map((i) => i.id),
      })
    ).body.data.status,
  ).toBe('queued');
  await vi.waitFor(() =>
    expect(chunks.filter((e) => e.type === 'text-end')).toHaveLength(1),
  );
  const [second] = await claim(h, f.runner);
  expect(second.run.attempt).toBe(first.run.attempt + 1);
  await f.report(second.run.id, 'start', start);
  await f.report(second.run.id, 'events', preview('new', 'New attempt'));
  await vi.waitFor(() =>
    expect(
      chunks
        .filter((e) => e.type === 'text-delta')
        .some((e) => e.delta === 'New attempt'),
    ).toBe(true),
  );
  await f.report(second.run.id, 'events', {
    events: [
      {
        seq: second.run.firstSeq,
        at: h.clock.now().toISOString(),
        type: 'text',
        content: 'New attempt',
        meta: { output: { blockId: 'new', phase: 'end' } },
      },
    ],
  });
  await f.report(second.run.id, 'complete', {
    summary: 'New attempt',
    handledInputIds: second.inputs.map((i) => i.id),
  });
  await reading;
  expect(chunks.filter((e) => e.type === 'text-end')).toHaveLength(2);
  expect(
    (await f.agent.history())
      .filter((m) => m.role === 'assistant')
      .map(appUIMessageText),
  ).toEqual(['New attempt']);
});

for (const type of ['text', 'thinking'] as const)
  for (const mode of ['server', 'writer'] as const)
    it.each([
      'npm_' + 'a'.repeat(37) + ' finished.',
      'ghp_' + 'a'.repeat(36) + '. Next sentence.',
      'ordinaryprefixghp_' + 'a'.repeat(36) + ' done.',
      'AKIA' + 'A'.repeat(16) + 'x',
      'x=1https://user:pass@host',
      'x-api-key: zzzzzz-----BEGIN PRIVATE KEY-----',
    ])(
      `preserves reviewed ${type} boundaries through ${mode}, routes, storage and UI: %s`,
      async (text) => {
        const { createRedactor } = await import('@nocobase/agent-protocol');
        const { OutputWriter } =
          await import('../../../app/agent-runner/src/agent/output-writer.ts');
        const f = await fixture({ outputFeature: true });
        await f.agent.send([{ role: 'user', content: 'Boundary contract' }]);
        const reader = (await f.agent.receive())!.getReader();
        const chunks: NativeUIChunk[] = [];
        // Each split has its own block. Track its live prefix as chunks arrive.
        const prefixes = new Map<string, string>();
        const deltaType = type === 'text' ? 'text-delta' : 'reasoning-delta';
        let streamError: unknown;
        const reading = (async () => {
          for (;;) {
            const next = await reader.read();
            if (next.done) break;
            const chunk = next.value;
            chunks.push(chunk);
            if (chunk.type === deltaType) {
              prefixes.set(
                chunk.id,
                (prefixes.get(chunk.id) ?? '') + chunk.delta,
              );
            }
          }
        })().catch((error) => {
          streamError = error;
        });
        const [payload] = await claim(h, f.runner);
        const id = payload.run.id;
        await f.report(id, 'start', {
          workDir: '/work/boundary',
          adapter: { kind: 'claude' },
          acceptsInput: true,
        });
        const expected = createRedactor().text(text);
        let previewSeq = 0,
          canonicalSeq = payload.run.firstSeq;
        const live = (blockId: string) =>
          prefixes.get(`output:${blockId}`) ?? '';
        const reportEvents = async (events: Record<string, unknown>[]) => {
          if (events.length) {
            expect((await f.report(id, 'events', { events })).status).toBe(200);
          }
        };
        // Advance independent blocks one fragment at a time. Each prefix crosses
        // the route before the next fragment, including the character-by-character case.
        const blocks = [
          ...Array.from({ length: text.length + 1 }, (_, i) => [
            text.slice(0, i),
            text.slice(i),
          ]),
          [...text],
        ].map((parts, index) => {
          const blockId = `case-${index}`;
          const meta = (phase: 'delta' | 'end') => ({
            output: { blockId, phase },
          });
          const saved: Record<string, unknown>[] = [];
          const previews: Record<string, unknown>[] = [];
          const writer = new OutputWriter(
            (event) => {
              saved.push(event);
            },
            createRedactor(),
            true,
            (event) => {
              previews.push(event);
            },
          );
          return { parts, blockId, meta, saved, previews, writer };
        });
        const sendPreviews = (batch: typeof blocks) =>
          reportEvents(
            batch
              .flatMap(({ previews }) => previews.splice(0))
              .map((event) => ({
                ...event,
                seq: ++previewSeq,
                at: h.clock.now().toISOString(),
              })),
          );
        // Keep the long stream separate and exercise both batched and single-block delivery.
        for (const batch of [blocks.slice(0, -1), blocks.slice(-1)]) {
          for (let part = 0; part < batch[0]!.parts.length; part++) {
            for (const { parts, meta, writer, previews } of batch) {
              const delta = {
                type,
                content: parts[part]!,
                meta: meta('delta'),
              };
              if (mode === 'writer') {
                writer.write(delta);
                writer.flush();
              } else previews.push(delta);
            }
            await sendPreviews(batch);
            if (text !== 'x=1https://user:pass@host')
              for (const { blockId } of batch)
                expect(expected.startsWith(live(blockId))).toBe(true);
          }
          const events = batch.map(({ meta, saved, writer }) => {
            const complete = { type, content: text, meta: meta('end') };
            if (mode === 'writer') {
              writer.write(complete);
              writer.end();
              expect(saved).toHaveLength(1);
            }
            return {
              ...(mode === 'writer' ? saved[0] : complete),
              seq: canonicalSeq++,
              at: h.clock.now().toISOString(),
            };
          });
          await sendPreviews(batch);
          await reportEvents(events);
          if (text !== 'x=1https://user:pass@host')
            await vi.waitFor(() => {
              for (const { blockId } of batch)
                expect(live(blockId)).toBe(expected);
            });
          const stored = (await h.services.runs.events(id, 0, 1000)).events;
          const message =
            type === 'text'
              ? (await f.agent.history()).find((m) => m.role === 'assistant')
              : undefined;
          for (const { blockId } of batch) {
            expect(
              stored.find((e) => e.meta?.output?.blockId === blockId)?.content,
            ).toBe(expected);
            if (type === 'text') {
              const source = message?.metadata?.sourceRecords?.find(
                (s) => s.partId === `output:${blockId}`,
              );
              expect(message?.parts[source!.partIndex]).toMatchObject({
                type: 'text',
                text: expected,
              });
            }
          }
        }
        await f.report(id, 'complete', {
          summary: 'Complete',
          handledInputIds: payload.inputs.map((i) => i.id),
        });
        await reading;
        expect(streamError).toBeUndefined();
        expect(chunks.filter((e) => e.type === 'error')).toHaveLength(0);
      },
    );

it.each(['text', 'thinking'] as const)(
  'closes a divergent %s preview and finishes normally for history reconciliation',
  async (type) => {
    const f = await fixture({ outputFeature: true });
    await f.agent.send([{ role: 'user', content: 'Mismatch guard' }]);
    const reader = (await f.agent.receive())!.getReader();
    const chunks: NativeUIChunk[] = [];
    const reading = (async () => {
      for (;;) {
        const next = await reader.read();
        if (next.done) break;
        chunks.push(next.value);
      }
    })();
    const [payload] = await claim(h, f.runner);
    const id = payload.run.id;
    await f.report(id, 'start', {
      workDir: '/work/guard',
      adapter: { kind: 'claude' },
      acceptsInput: true,
    });
    const base = { at: h.clock.now().toISOString(), type };
    await f.report(id, 'events', {
      events: [
        {
          ...base,
          seq: 1,
          content: 'visible reply.',
          meta: { output: { blockId: 'guard', phase: 'delta' } },
        },
      ],
    });
    await vi.waitFor(() =>
      expect(
        chunks.some(
          (e) =>
            e.type === (type === 'text' ? 'text-delta' : 'reasoning-delta'),
        ),
      ).toBe(true),
    );
    expect(
      (
        await f.report(id, 'events', {
          events: [
            {
              ...base,
              seq: payload.run.firstSeq,
              content: 'changed reply.',
              meta: { output: { blockId: 'guard', phase: 'end' } },
            },
          ],
        })
      ).status,
    ).toBe(200);
    await f.report(id, 'complete', {
      summary: 'Complete',
      handledInputIds: payload.inputs.map((i) => i.id),
    });
    await reading;
    expect(chunks.filter((e) => e.type === 'error')).toHaveLength(0);
    expect(chunks.some((e) => e.type === 'finish')).toBe(true);
    expect(
      chunks
        .filter(
          (e) =>
            e.type === (type === 'text' ? 'text-delta' : 'reasoning-delta'),
        )
        .map((e) => e.delta)
        .join(''),
    ).toBe('visible reply.');
    expect((await h.services.runs.events(id, 0, 1000)).events[0].content).toBe(
      'changed reply.',
    );
    await f.report(id, 'complete', {
      summary: 'Complete',
      handledInputIds: payload.inputs.map((i) => i.id),
    });
  },
);
it.each(['text', 'thinking'] as const)(
  'finishes %s from its canonical snapshot after an oversized candidate stopped previews',
  async (type) => {
    const { createRedactor } = await import('@nocobase/agent-protocol');
    const f = await fixture({ outputFeature: true });
    await f.agent.send([{ role: 'user', content: 'Long candidate' }]);
    const reader = (await f.agent.receive())!.getReader();
    const chunks: NativeUIChunk[] = [];
    const reading = (async () => {
      for (;;) {
        const next = await reader.read();
        if (next.done) break;
        chunks.push(next.value);
      }
    })();
    const [payload] = await claim(h, f.runner);
    const id = payload.run.id;
    await f.report(id, 'start', {
      workDir: '/work/candidate',
      adapter: { kind: 'claude' },
      acceptsInput: true,
    });
    const text = 'sk-' + 'a1'.repeat(2000) + ' after.';
    const base = { at: h.clock.now().toISOString(), type };
    await f.report(id, 'events', {
      events: [
        {
          ...base,
          seq: 1,
          content: text,
          meta: { output: { blockId: 'long-candidate', phase: 'delta' } },
        },
      ],
    });
    await f.report(id, 'events', {
      events: [
        {
          ...base,
          seq: payload.run.firstSeq,
          content: text,
          meta: { output: { blockId: 'long-candidate', phase: 'end' } },
        },
      ],
    });
    await f.report(id, 'complete', {
      summary: 'Complete',
      handledInputIds: payload.inputs.map((i) => i.id),
    });
    await reading;
    expect(
      chunks
        .filter(
          (e) =>
            e.type === (type === 'text' ? 'text-delta' : 'reasoning-delta'),
        )
        .map((e) => e.delta)
        .join(''),
    ).toBe(createRedactor().text(text));
    expect(chunks.filter((e) => e.type === 'error')).toHaveLength(0);
  },
);

it('does not create assistant history rows for empty completed blocks', async () => {
  const f = await fixture({ outputFeature: true });
  await f.agent.send([{ role: 'user', content: 'Empty response' }]);
  const [payload] = await claim(h, f.runner);
  const id = payload.run.id;
  await f.report(id, 'start', {
    workDir: '/work/empty',
    adapter: { kind: 'claude' },
    acceptsInput: true,
  });
  await f.report(id, 'events', {
    events: ['', '   '].map((content, index) => ({
      seq: payload.run.firstSeq + index,
      at: h.clock.now().toISOString(),
      type: 'text',
      content,
      meta: { output: { blockId: 'empty-' + index, phase: 'end' } },
    })),
  });
  await f.report(id, 'complete', {
    summary: '',
    handledInputIds: payload.inputs.map((i) => i.id),
  });
  expect(
    (await f.agent.history()).filter((m) => m.role === 'assistant'),
  ).toEqual([]);
});

it('restores ordered reasoning in streamed and paged history with one batched read and no model replay changes', async () => {
  const f = await fixture({ outputFeature: true });
  for (let turn = 0; turn < 2; turn++) {
    await f.agent.send([
      { role: 'user', content: `Original question ${turn}` },
    ]);
    const chunks: NativeUIChunk[] = [];
    const reader = (await f.agent.receive())!.getReader();
    const reading = (async () => {
      for (;;) {
        const next = await reader.read();
        if (next.done) break;
        chunks.push(next.value);
      }
    })();
    const [payload] = await claim(h, f.runner);
    expect(JSON.stringify(payload.prompt)).not.toContain(
      'Private display summary',
    );
    if (turn)
      expect(JSON.stringify(payload.prompt)).toContain('Original question 0');
    await f.report(payload.run.id, 'start', {
      workDir: '/work/reasoning',
      adapter: { kind: 'claude' },
      acceptsInput: true,
    });
    await f.report(payload.run.id, 'events', {
      events: [
        {
          seq: payload.run.firstSeq,
          type: 'thinking',
          content: `Private display summary ${turn}`,
          at: h.clock.now().toISOString(),
          meta: { output: { blockId: 'thought', phase: 'end' } },
        },
        {
          seq: payload.run.firstSeq + 1,
          type: 'text',
          content: `Answer ${turn}`,
          at: h.clock.now().toISOString(),
          meta: { output: { blockId: 'body', phase: 'end' } },
        },
      ],
    });
    await f.report(payload.run.id, 'complete', {
      summary: 'Done',
      handledInputIds: payload.inputs.map((input) => input.id),
    });
    await reading;
    expect(
      chunks.filter((chunk) => chunk.type === 'reasoning-start'),
    ).toHaveLength(1);
    expect(
      chunks.filter((chunk) => chunk.type === 'reasoning-end'),
    ).toHaveLength(1);
  }
  const client = await h.database.connection().client<Knex>();
  const queries: string[] = [];
  const record = (query: { sql: string }) => queries.push(query.sql);
  client.on('query', record);
  const history = await f.agent.history();
  client.off('query', record);
  expect(queries.filter((sql) => /ag_?run_?events/iu.test(sql))).toHaveLength(
    1,
  );
  expect(
    queries.some((sql) => /^(update|insert|delete|begin)/iu.test(sql)),
  ).toBe(false);
  const answers = history.filter((message) => message.role === 'assistant');
  expect(answers.map((message) => message.parts)).toEqual(
    [0, 1].map((turn) => [
      {
        type: 'reasoning',
        text: `Private display summary ${turn}`,
        state: 'done',
      },
      { type: 'text', text: `Answer ${turn}`, state: 'done' },
      expect.objectContaining({ type: 'data-turn' }),
    ]),
  );
  expect(answers.map(appUIMessageText)).toEqual(['Answer 0', 'Answer 1']);
  const page = await f.agent.messages!({ limit: 50 });
  expect(page.items).toEqual(history);
  const paged: typeof history = [];
  let before: number | undefined;
  for (;;) {
    const slice = await f.agent.messages!({
      limit: 1,
      ...(before ? { before } : {}),
    });
    paged.unshift(...slice.items);
    for (const answer of slice.items.filter(
      (item) => item.role === 'assistant',
    )) {
      const segments = chatMessageSegments([answer]);
      expect(segments).toHaveLength(1);
      // Reasoning, text, then the turn's footer.
      expect(segments[0].partIndexes).toEqual([0, 1, 2]);
    }
    if (!slice.hasMore) break;
    before = Math.min(
      ...slice.items.flatMap((item) =>
        item.metadata!.sourceRecords!.map((source) => source.seq),
      ),
    );
  }
  expect(paged).toEqual(history);
  expect(
    new Set(chatMessageSegments(paged).map((segment) => segment.key)).size,
  ).toBe(history.length);

  expect(
    (
      await h.services.runs.events(answers[0].metadata!.executionId!, 0, 100)
    ).events.filter((event) => event.type === 'thinking'),
  ).toHaveLength(1);
});

it('restores a reasoning-only response from its accepted user record without inventing a history cursor', async () => {
  const f = await fixture({ outputFeature: true });
  await f.agent.send([{ role: 'user', content: 'Think before replying' }]);
  const [payload] = await claim(h, f.runner);
  await f.report(payload.run.id, 'start', {
    workDir: '/work/reasoning-only',
    adapter: { kind: 'claude' },
    acceptsInput: true,
  });
  await f.report(payload.run.id, 'events', {
    events: [
      {
        seq: payload.run.firstSeq,
        type: 'thinking',
        content: 'Retained summary',
        at: h.clock.now().toISOString(),
        meta: { output: { blockId: 'thought', phase: 'end' } },
      },
    ],
  });
  await f.report(payload.run.id, 'complete', {
    summary: '',
    handledInputIds: payload.inputs.map((input) => input.id),
  });
  const history = await f.agent.history();
  expect(history.map((message) => message.role)).toEqual(['user', 'assistant']);
  expect(history[1].parts).toEqual([
    { type: 'reasoning', text: 'Retained summary', state: 'done' },
    expect.objectContaining({ type: 'data-turn' }),
  ]);
  const page = await f.agent.messages!({ limit: 50 });
  expect(page.lastSeq).toBe(1);
  expect(page.items).toEqual(history);
  expect(
    (await f.agent.messages!({ limit: 50, ids: [`runner:${payload.run.id}`] }))
      .items,
  ).toEqual([history[1]]);
  expect(
    (
      await h.services.conversations.messages('alice', f.agent.sessionId, {
        limit: 50,
      })
    ).items,
  ).toHaveLength(1);
});

/** History without the turn footers a run's end adds (and the revision each adds). */
function withoutTurns<
  T extends {
    parts: readonly { type: string }[];
    metadata?: {
      revision: number;
      sourceRecords?: readonly { partId: string }[];
    };
  },
>(messages: readonly T[]) {
  return messages.map((message) => {
    const turned = message.parts.some((part) => part.type === 'data-turn');
    return {
      ...message,
      parts: message.parts.filter((part) => part.type !== 'data-turn'),
      ...(message.metadata
        ? {
            metadata: {
              ...message.metadata,
              revision: message.metadata.revision - (turned ? 1 : 0),
              sourceRecords: message.metadata.sourceRecords?.filter(
                (source) => !source.partId.startsWith('turn:'),
              ),
            },
          }
        : {}),
    };
  });
}

it.each([true, false])(
  'maps startup events before Agent output (workspace preparation: %s)',
  async (preparing) => {
    const f = await fixture();
    await f.agent.send([{ role: 'user', content: 'Start' }]);
    const stream = await f.agent.receive();
    const reader = stream!.getReader();
    const phases: string[] = [];
    const reading = (async () => {
      for (;;) {
        const next = await reader.read();
        if (next.done) break;
        if (next.value.type === 'data-phase')
          phases.push(next.value.data.phase);
      }
    })();
    try {
      await vi.waitFor(() => expect(phases.at(-1)).toBe('waiting'));
      const [claimed] = await claim(h, f.runner);
      const runId = claimed.run.id;
      let seq = 0;
      const event = async (type: string, content: string) => {
        expect(
          (
            await f.report(runId, 'events', {
              events: [
                {
                  seq: ++seq,
                  at: h.clock.now().toISOString(),
                  type,
                  content,
                },
              ],
            })
          ).status,
        ).toBe(200);
      };
      await event('status', 'Initializing runner');
      await vi.waitFor(() => expect(phases.at(-1)).toBe('starting'));
      if (preparing) {
        await event('status', 'preparing');
        await vi.waitFor(() => expect(phases.at(-1)).toBe('preparing'));
        // Retry notes do not replace the latest lifecycle phase.
        await event('status', 'Retrying git fetch');
        await event('checkout', 'Repository ready');
        await vi.waitFor(() => expect(phases.at(-1)).toBe('starting'));
      }
      expect(
        (
          await f.report(runId, 'start', {
            workDir: '/work/chat',
            adapter: { kind: 'claude' },
            acceptsInput: true,
          })
        ).status,
      ).toBe(200);
      await event('status', 'started');
      await vi.waitFor(() => expect(phases.at(-1)).toBe('thinking'));
      expect(phases).toEqual(
        preparing
          ? ['waiting', 'starting', 'preparing', 'starting', 'thinking']
          : ['waiting', 'starting', 'thinking'],
      );
    } finally {
      await reader.cancel();
      await reading;
    }
  },
);
