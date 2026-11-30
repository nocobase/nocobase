import type { Knex } from 'knex';
import { afterEach, expect, it, vi } from 'vitest';

import { lockConversation } from '../server/core/conversations/conversation.store.js';
import { createHarness, type Harness } from './harness.js';

let h: Harness;
afterEach(async () => {
  vi.restoreAllMocks();
  await h?.close();
});

async function measure<T>(request: () => Promise<T>) {
  const client = await h.database.connection().client<Knex>();
  const statements: string[] = [];
  const capture = ({ sql }: { sql: string }) => statements.push(sql);
  client.on('query', capture);
  try {
    const response = await request();
    return { response, statements };
  } finally {
    client.off('query', capture);
  }
}

function reads(statements: readonly string[], table: string) {
  return statements.filter((sql) => {
    const from = /^select\b.*?\bfrom\s+(\S+)/isu.exec(sql)?.[1];
    return from?.toLowerCase().split(/\W+/u).includes(table);
  });
}

it('shares one runner roster and one variable prefetch across a queued conversation detail', async () => {
  h = await createHarness();
  await h.registerRunner({ trust: 'ownerOnly', ownerUserId: 'alice' });
  const bound = await h.registerRunner({ name: 'Previous runner' });
  const agentId = await h.createAgent({ name: 'Personal agent' });
  const defaultAgentId = await h.createAgent({ name: 'Default agent' });
  expect(
    (
      await h.request('PATCH', '/agents/chatSettings', {
        user: 'admin',
        can: ['agents.agents/manage'],
        body: { defaultAgentId },
      })
    ).status,
  ).toBe(200);
  const conversations = h.services.conversations;
  const { id } = await conversations.create('alice', { agentId });
  const { run } = await conversations.send('alice', id, { content: 'Hello' });
  const conn = h.database.connection();
  await conn.repository('agConversations').updateMany({
    filter: { id },
    values: { runnerId: bound.runnerId },
  });
  await conn.repository('agRunners').updateMany({
    filter: { id: bound.runnerId },
    values: { status: 'offline' },
  });
  await h.services.variables.set(
    { scope: 'agent', scopeId: agentId },
    'EXAMPLE',
    'value',
    'alice',
    { teamRunnersOnly: true },
  );

  const path = `/agents/conversations/${id}`;
  const { response, statements } = await measure(() =>
    h.request('GET', path, { user: 'alice' }),
  );
  expect(response.status).toBe(200);
  expect(response.body.data).toMatchObject({
    id,
    agent: { id: agentId },
    run: { id: run!.id, status: 'queued' },
    runner: { id: bound.runnerId, name: 'Previous runner', status: 'offline' },
    wait: { reason: 'runnersOffline' },
    availability: { online: false, reason: 'othersPersonal', onlineRunners: 0 },
    canFallback: true,
    canRestore: false,
  });
  expect(reads(statements, 'ag_runners')).toHaveLength(1);
  expect(reads(statements, 'ag_agents')).toHaveLength(1);
  expect(reads(statements, 'ag_secrets')).toHaveLength(1);
  expect(reads(statements, 'ag_runner_variables')).toHaveLength(1);
  expect(statements.every((sql) => /^select\b/iu.test(sql))).toBe(true);
  expect((await h.request('GET', path, { user: 'bob' })).status).toBe(404);
});

it.each(['markRead', 'markSeen'])(
  'returns full detail from %s and keeps an idempotent retry read-only',
  async (action) => {
    h = await createHarness();
    const agentId = await h.createAgent();
    const { id } = await h.services.conversations.create('alice', { agentId });
    await h.database
      .connection()
      .repository('agConversations')
      .updateMany({
        filter: { id },
        values: { lastSeq: 2, read: false, needsYou: 'reply', needsYouSeq: 2 },
      });
    const path = `/agents/conversations/${id}`;
    const acknowledge = () =>
      h.request('POST', `${path}/${action}`, {
        user: 'alice',
        ...(action === 'markSeen' ? { body: { seq: 2 } } : {}),
      });
    const before = await h.request('GET', path, { user: 'alice' });
    const expected = {
      ...before.body.data,
      read: true,
      seenSeq: 2,
      needsYou: null,
    };
    const { response, statements } = await measure(acknowledge);
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(expected);
    expect(reads(statements, 'ag_conversations')).toHaveLength(2);
    expect(statements.filter((sql) => /^update\b/iu.test(sql))).toHaveLength(2);

    const repeated = await measure(acknowledge);
    expect(repeated.response.body.data).toEqual(expected);
    expect(reads(repeated.statements, 'ag_conversations')).toHaveLength(1);
    expect(repeated.statements.every((sql) => /^select\b/iu.test(sql))).toBe(
      true,
    );
  },
);

it('leaves a message unread when it arrives before markRead takes the lock', async () => {
  h = await createHarness();
  const conversations = h.services.conversations;
  const agentId = await h.createAgent();
  const { id } = await conversations.create('alice', { agentId });
  await h.database
    .connection()
    .repository('agConversations')
    .updateMany({
      filter: { id },
      values: { lastSeq: 1, read: false, needsYou: 'reply', needsYouSeq: 1 },
    });
  const transaction = h.database.transaction.bind(h.database);
  vi.spyOn(h.database, 'transaction').mockImplementationOnce(async (fn) => {
    await transaction(async (conn) => {
      await lockConversation(conn, id, h.clock.now().toISOString());
      await conn.repository('agConversations').updateMany({
        filter: { id },
        values: { lastSeq: 2, read: false, needsYou: 'reply', needsYouSeq: 2 },
      });
    });
    return transaction(fn);
  });
  expect(await conversations.markRead('alice', id)).toMatchObject({
    read: false,
    seenSeq: 1,
    lastSeq: 2,
    needsYou: { reason: 'reply', seq: 2 },
  });
});
