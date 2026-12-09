import { createDatabaseTest } from '@nocobase/app-testing/server';
import { createSecretsService } from '@nocobase/app-server/secrets';
import { describe, expect } from 'vitest';

import { isConnectionsError } from '../../server/errors.js';
import { createConnectionsSecretsStore } from '../../server/services/secrets-store.js';
import { createService, migrations } from '../helpers/fixtures.js';

const test = createDatabaseTest({ migrations });

const minutes = (count: number) => count * 60_000;

describe('connections service', () => {
  test('seals secrets as one document bound to the row and opens them again', async ({
    connection,
  }) => {
    const { service } = createService(connection);
    const created = await service.create({
      integration: 'fake',
      name: 'Main',
      settings: { team: 'support' },
      secrets: { token: 't-1', signingSecret: 's-1' },
    });
    const stored = await connection.query
      .selectFrom('connections')
      .select('secrets')
      .where('id', '=', created.id)
      .executeTakeFirstOrThrow<{ secrets: string }>();
    expect(stored.secrets).not.toContain('t-1');
    expect(created).not.toHaveProperty('secrets');
    await expect(service.secretsSet(created.id)).resolves.toEqual([
      'signingSecret',
      'token',
    ]);
    const opened = await service.open(created.id);
    expect(opened?.secrets).toEqual({ token: 't-1', signingSecret: 's-1' });

    // A field left out keeps its value; null clears it.
    await service.update(created.id, { secrets: { signingSecret: null } });
    expect((await service.open(created.id))?.secrets).toEqual({ token: 't-1' });

    // Sealed for this row: copied onto another row it does not open.
    const other = await service.create({
      integration: 'fake',
      name: 'Other',
      settings: { team: 'x' },
    });
    await connection.query
      .updateTable('connections')
      .set({ secrets: stored.secrets })
      .where('id', '=', other.id)
      .execute();
    await expect(service.open(other.id)).rejects.toSatisfy((error) =>
      isConnectionsError(error, 'SECRET_UNAVAILABLE'),
    );
  });

  test('refuses settings the integration rejects and unknown secret fields', async ({
    connection,
  }) => {
    const { service } = createService(connection);
    await expect(
      service.create({
        integration: 'fake',
        name: 'Bad',
        settings: { team: '' },
      }),
    ).rejects.toSatisfy((error) =>
      isConnectionsError(error, 'INVALID_SETTINGS'),
    );
    await expect(
      service.create({
        integration: 'fake',
        name: 'Bad',
        settings: { team: 'a' },
        secrets: { password: 'x' },
      }),
    ).rejects.toSatisfy((error) =>
      isConnectionsError(error, 'UNKNOWN_SECRET_FIELD'),
    );
    await expect(
      service.create({ integration: 'nope', name: 'Bad' }),
    ).rejects.toSatisfy((error) =>
      isConnectionsError(error, 'UNKNOWN_INTEGRATION'),
    );
  });

  test('records a test, keeps the identity and shows a failure', async ({
    connection,
  }) => {
    const { service, integration } = createService(connection);
    const { id } = await service.create({
      integration: 'fake',
      name: 'Main',
      settings: { team: 'support' },
      secrets: { token: 'abc' },
    });
    const passed = await service.test(id);
    expect(passed.state).toBe('succeeded');
    const ok = await service.get(id);
    expect(ok).toMatchObject({
      state: 'ok',
      identity: { bot: 'bot-of-abc' },
      lastError: null,
    });

    integration.failing = 'Token revoked';
    const failed = await service.test(id);
    expect(failed).toMatchObject({ state: 'failed', error: 'Token revoked' });
    // A failed test shows the error but does not pause scheduled runs.
    expect(await service.get(id)).toMatchObject({
      state: 'error',
      lastError: 'Token revoked',
      failures: 0,
      pausedUntil: null,
    });
    const runs = await service.runs(id);
    expect(runs.map((run) => [run.kind, run.state])).toEqual(
      expect.arrayContaining([
        ['test', 'succeeded'],
        ['test', 'failed'],
      ]),
    );
  });

  test('skips a run while one is under way, while disabled and while paused', async ({
    connection,
  }) => {
    const { service } = createService(connection);
    const disabled = await service.create({
      integration: 'fake',
      name: 'Off',
      settings: { team: 'a' },
    });
    await expect(
      service.run(disabled.id, 'sync', async () => undefined),
    ).resolves.toMatchObject({
      state: 'skipped',
      error: 'DISABLED',
    });

    const { id } = await service.create({
      integration: 'fake',
      name: 'On',
      enabled: true,
      settings: { team: 'a' },
    });
    let release: () => void = () => undefined;
    const first = service.run(
      id,
      'sync',
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        }),
    );
    // Let the first run reach its work.
    await new Promise((resolve) => setTimeout(resolve, 50));
    await expect(
      service.run(id, 'sync', async () => undefined),
    ).resolves.toMatchObject({
      state: 'skipped',
      error: 'BUSY',
    });
    release();
    await expect(first).resolves.toMatchObject({ state: 'succeeded' });
    const runs = await service.runs(id);
    expect(runs.filter((run) => run.state === 'skipped')).toHaveLength(1);
  });

  test('pauses with backoff after consecutive failures and resets on success', async ({
    connection,
  }) => {
    const { service, clock } = createService(connection);
    const { id } = await service.create({
      integration: 'fake',
      name: 'On',
      enabled: true,
      settings: { team: 'a' },
    });
    const fail = async () => {
      throw new Error('Integration down');
    };
    const start = clock.now.getTime();
    const expected = [1, 5, 15, 60, 60];
    for (const [index, pause] of expected.entries()) {
      const outcome = await service.run(id, 'sync', fail);
      expect(outcome.state).toBe('failed');
      const record = await service.get(id);
      expect(record?.failures).toBe(index + 1);
      expect(record?.pausedUntil?.getTime()).toBe(
        clock.now.getTime() + minutes(pause),
      );
      expect(record?.lastError).toBe('Integration down');
      // While paused, a run is skipped.
      await expect(service.run(id, 'sync', fail)).resolves.toMatchObject({
        state: 'skipped',
        error: 'PAUSED',
      });
      clock.now = new Date(clock.now.getTime() + minutes(pause) + 1);
    }
    expect(clock.now.getTime()).toBeGreaterThan(start);

    const success = await service.run(id, 'sync', async () => ({
      counts: { items: 3 },
    }));
    expect(success.state).toBe('succeeded');
    expect(await service.get(id)).toMatchObject({
      state: 'ok',
      failures: 0,
      pausedUntil: null,
      lastError: null,
    });
    const [latest] = await service.runs(id, 1);
    expect(latest?.counts).toEqual({ items: 3 });
  });

  test('starts enabled connections and restarts them on change', async ({
    connection,
  }) => {
    const { service, integration } = createService(connection);
    const { id } = await service.create({
      integration: 'fake',
      name: 'On',
      enabled: true,
      settings: { team: 'a' },
      secrets: { token: 'x' },
    });
    expect(integration.startedWith).toHaveLength(0);
    await service.startAll();
    expect(integration.startedWith.map((c) => c.secrets.token)).toEqual(['x']);

    await service.update(id, { secrets: { token: 'y' } });
    expect(integration.stopped).toEqual([id]);
    expect(integration.startedWith.map((c) => c.secrets.token)).toEqual([
      'x',
      'y',
    ]);

    await service.update(id, { enabled: false });
    expect(integration.stopped).toEqual([id, id]);
    expect(integration.startedWith).toHaveLength(2);
    expect((await service.get(id))?.state).toBe('off');

    await service.update(id, { enabled: true });
    expect(integration.startedWith).toHaveLength(3);
    const changes: string[] = [];
    service.onChange((change) => changes.push(change.type));
    await expect(service.remove(id)).resolves.toBe(true);
    expect(changes).toEqual(['deleted']);
    expect(integration.stopped).toHaveLength(3);
    await service.stopAll();
    expect(integration.stopped).toHaveLength(3);
  });

  test('stores webhooks once, drains them with backoff and prunes old ones', async ({
    connection,
  }) => {
    const { service, integration, clock } = createService(connection);
    const { id } = await service.create({
      integration: 'fake',
      name: 'On',
      enabled: true,
      settings: { team: 'a' },
      secrets: { signingSecret: 'sig' },
    });
    const request = (headers: Record<string, string>) => ({
      headers: { 'x-signature': 'sig', ...headers },
      body: '{"hello":"world"}',
      url: 'http://example.test/api/integrations/connections/x/webhook',
    });
    await expect(
      service.receive(id, request({ 'x-signature': 'wrong' })),
    ).rejects.toSatisfy((error) =>
      isConnectionsError(error, 'WEBHOOK_REFUSED'),
    );
    await expect(
      service.receive(id, request({ 'x-challenge': 'c1' })),
    ).resolves.toMatchObject({
      stored: false,
      respond: { body: { challenge: 'c1' } },
    });

    const first = await service.receive(id, request({ 'x-delivery': 'd1' }));
    const again = await service.receive(id, request({ 'x-delivery': 'd1' }));
    expect(first).toMatchObject({ stored: true, duplicate: false });
    expect(again).toMatchObject({
      stored: false,
      duplicate: true,
      eventId: first.eventId,
    });

    integration.failHandle = true;
    const delays = [1, 5, 15, 60];
    for (const delay of delays) {
      await expect(service.drain()).resolves.toMatchObject({ retried: 1 });
      // Not due yet.
      await expect(service.drain()).resolves.toMatchObject({
        retried: 0,
        handled: 0,
      });
      clock.now = new Date(clock.now.getTime() + minutes(delay));
    }
    await expect(service.drain()).resolves.toMatchObject({ failed: 1 });

    integration.failHandle = false;
    await service.receive(id, request({ 'x-delivery': 'd2' }));
    await expect(service.drain()).resolves.toMatchObject({ handled: 1 });
    expect(integration.handled.map((event) => event.externalId)).toEqual([
      'd2',
    ]);
    expect(integration.handled[0]?.body).toBe('{"hello":"world"}');

    await service.test(id);
    clock.now = new Date(clock.now.getTime() + 31 * 24 * minutes(60));
    await service.prune();
    const events = await connection.query
      .selectFrom('connectionWebhookEvents')
      .select(['externalId', 'state'])
      .execute();
    expect(events).toEqual([{ externalId: 'd1', state: 'failed' }]);
    await expect(service.runs(id)).resolves.toHaveLength(0);
  });

  test('reseals every connection under the current key', async ({
    connection,
  }) => {
    const { service, secrets } = createService(connection);
    const { id } = await service.create({
      integration: 'fake',
      name: 'Main',
      settings: { team: 'a' },
      secrets: { token: 'keep-me' },
    });
    const store = createConnectionsSecretsStore(() => connection);
    const context = { secrets, batchSize: 10, dryRun: false };
    await expect(store.status(context)).resolves.toMatchObject({
      total: 1,
      byVersion: { '1': 1 },
      needsReseal: 0,
    });

    const rotated = createSecretsServiceWithNewKey();
    await expect(
      store.status({ ...context, secrets: rotated }),
    ).resolves.toMatchObject({
      needsReseal: 1,
    });
    await expect(
      store.reseal({ ...context, secrets: rotated }),
    ).resolves.toEqual({
      resealed: 1,
      failed: 0,
    });
    await expect(
      store.status({ ...context, secrets: rotated }),
    ).resolves.toMatchObject({
      byVersion: { '2': 1 },
      needsReseal: 0,
    });
    const row = await connection.query
      .selectFrom('connections')
      .select(['secrets'])
      .where('id', '=', id)
      .executeTakeFirstOrThrow<{ secrets: string }>();
    expect(
      rotated.open(row.secrets, { purpose: 'connections.fake', aad: [id] }),
    ).toBe('{"token":"keep-me"}');
  });

  test('keeps the capabilities switched on, checks them on a test and starts a check over when they change', async ({
    connection,
  }) => {
    const { service, integration } = createService(connection);
    // Left out, a new connection has what its integration switches on by default.
    const created = await service.create({
      integration: 'fake',
      settings: { team: 'a' },
      secrets: { token: 't' },
    });
    expect(created.capabilities).toEqual(['read']);
    expect(created.capabilityChecks).toBeNull();
    await expect(
      service.create({
        integration: 'fake',
        settings: { team: 'a' },
        capabilities: ['admin'],
      }),
    ).rejects.toSatisfy((error) =>
      isConnectionsError(error, 'UNKNOWN_CAPABILITY'),
    );

    // Kept in the integration's order, once each.
    const both = await service.update(created.id, {
      capabilities: ['write', 'read', 'write'],
    });
    expect(both.capabilities).toEqual(['read', 'write']);

    // A person's test checks them; a scheduled run does not.
    integration.lacking.add('write');
    await service.test(created.id);
    expect(integration.checked).toEqual([['read', 'write']]);
    expect((await service.get(created.id))?.capabilityChecks).toEqual({
      read: { state: 'ok' },
      write: { state: 'missing', missing: ['write permission'] },
    });
    await service.update(created.id, { enabled: true });
    await service.run(created.id, 'sync', async () => undefined);
    expect(integration.checked).toHaveLength(1);

    // Other capabilities were not what the test checked.
    const fewer = await service.update(created.id, { capabilities: ['read'] });
    expect(fewer.capabilityChecks).toBeNull();
    // Switching everything off is a choice, not the default again.
    expect(
      (await service.update(created.id, { capabilities: [] })).capabilities,
    ).toEqual([]);
  });
});

function createSecretsServiceWithNewKey() {
  return createSecretsService({
    keys: [
      { version: 2, key: 'b'.repeat(64) },
      { version: 1, key: 'a'.repeat(64) },
    ],
  });
}
