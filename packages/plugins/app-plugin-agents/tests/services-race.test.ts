/**
 * Two people adding models to one model service at the same moment, each from the list they read before: both updates
 * succeed and the service keeps both models. Each update locks the service's row before reading what it offers
 * (`services.ts`), so the second merges into what the first wrote. PostgreSQL's real lock waits are observed, so the
 * test runs there; SQLite serializes every write transaction, and `services.test.ts` covers the updates one after
 * another.
 */
import { testDatabaseDialect } from '@nocobase/app-testing/server';
import { afterEach, describe, expect, it } from 'vitest';

import { createHarness, type Harness } from './harness.js';

interface Raw {
  raw(sql: string): Promise<{ rows: Record<string, unknown>[] }>;
}

const POSTGRES = testDatabaseDialect() === 'postgres';
const ADMIN = {
  user: 'admin',
  can: ['agents.services/read', 'agents.services/manage'],
};

describe('models added to one service concurrently', () => {
  let h: Harness;
  afterEach(async () => h?.close());

  /**
   * Runs `updates` while a third transaction holds the service's row, until `count` of them wait on it: their
   * transactions overlap, and each reads what the service offers only after the others started. `updates` may wait
   * for some to queue before starting the next (`queued`), as PostgreSQL grants the row in that order.
   */
  async function overlapping<T>(
    count: number,
    updates: (queued: (count: number) => Promise<void>) => Promise<T>,
  ): Promise<T> {
    const knex = await h.database.connection().client<Raw>();
    let holderPid = 0;
    let release!: () => void;
    const resume = new Promise<void>((resolve) => {
      release = resolve;
    });
    const holding = h.services.tx.run(async ({ conn }) => {
      await conn.query
        .updateTable('agModelServices')
        .set({ name: 'shared' })
        .where('name', '=', 'shared')
        .execute();
      const client = await conn.client<Raw>();
      const { rows } = await client.raw('select pg_backend_pid() as pid');
      holderPid = Number(rows[0]!.pid);
      await resume;
    });
    await expect.poll(() => holderPid).toBeGreaterThan(0);
    const queued = (waiting: number) =>
      expect
        .poll(async () => {
          const result = await knex.raw(`select count(*) as waiting
            from pg_stat_activity
            where datname = current_database() and wait_event_type = 'Lock'
            and pid <> ${holderPid} and cardinality(pg_blocking_pids(pid)) > 0
            and query ilike 'update%model_services%'`);
          return Number(result.rows[0]!.waiting);
        })
        .toBe(waiting);
    let running: Promise<T> | undefined;
    try {
      running = updates(queued);
      await queued(count);
    } finally {
      release();
      await holding;
    }
    return running!;
  }

  it.runIf(POSTGRES)(
    'keeps the models both updates add when their transactions overlap',
    async () => {
      h = await createHarness();
      await h.services.models.services.create({
        title: 'Shared',
        provider: 'openai-compatible',
        baseUrl: 'http://shared.invalid/v1',
        apiKey: 'shared-key',
        models: [],
      });
      const add = (value: string) =>
        h.request('PATCH', '/agents/services/shared', {
          ...ADMIN,
          body: { addModels: [{ value, kind: 'chat' }] },
        });
      // Both wait on the held row at once: the transactions overlap.
      const updates = await overlapping(2, () =>
        Promise.all([add('review-a'), add('review-b')]),
      );
      expect(updates.map((response) => response.status)).toEqual([200, 200]);
      const [shared] = (await h.services.models.services.list()).filter(
        (service) => service.name === 'shared',
      );
      expect(shared!.models.map((model) => model.value).sort()).toEqual([
        'review-a',
        'review-b',
      ]);
    },
  );

  it.runIf(POSTGRES)(
    'adds Chat Agents only for the models the update asking for them added, not those another added meanwhile',
    async () => {
      h = await createHarness({ chatAgents: false });
      await h.services.models.services.create({
        title: 'Shared',
        provider: 'openai-compatible',
        baseUrl: 'http://shared.invalid/v1',
        apiKey: 'shared-key',
        models: [],
      });
      const add = (value: string, addChatAgents: boolean) =>
        h.request('PATCH', '/agents/services/shared', {
          user: 'admin',
          can: [...ADMIN.can, 'agents.agents/manage'],
          body: { addModels: [{ value, kind: 'chat' }], addChatAgents },
        });
      // The update without agents queues first and writes first: the one asking for agents then reads both models.
      const [quiet, asking] = await overlapping(2, async (queued) => {
        const first = add('quiet', false);
        await queued(1);
        return Promise.all([first, add('asking', true)]);
      });
      expect(quiet.status).toBe(200);
      expect(asking.body.data.chatAgents).toEqual({
        status: 'done',
        added: ['asking'],
        existing: [],
        failed: [],
      });
      const agents = (await h.services.agents.list())
        .filter((agent) => agent.chat?.modelService === 'shared')
        .map((agent) => agent.chat!.model);
      expect(agents).toEqual(['asking']);
    },
  );
});
