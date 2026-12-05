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
      const knex = await h.database.connection().client<Raw>();

      // A third transaction holds the service's row, so both updates start before either has read the models.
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

      const add = (value: string) =>
        h.request('PATCH', '/agents/services/shared', {
          ...ADMIN,
          body: { addModels: [{ value, kind: 'chat' }] },
        });
      let updates: Promise<{ status: number }[]> | undefined;
      try {
        updates = Promise.all([add('review-a'), add('review-b')]);
        // Both wait on the held row at once: the transactions overlap.
        await expect
          .poll(async () => {
            const result = await knex.raw(`select count(*) as waiting
              from pg_stat_activity
              where datname = current_database() and wait_event_type = 'Lock'
              and pid <> ${holderPid} and cardinality(pg_blocking_pids(pid)) > 0
              and query ilike 'update%model_services%'`);
            return Number(result.rows[0]!.waiting);
          })
          .toBe(2);
      } finally {
        release();
        await holding;
      }
      expect((await updates!).map((response) => response.status)).toEqual([
        200, 200,
      ]);
      const [shared] = (await h.services.models.services.list()).filter(
        (service) => service.name === 'shared',
      );
      expect(shared!.models.map((model) => model.value).sort()).toEqual([
        'review-a',
        'review-b',
      ]);
    },
  );
});
