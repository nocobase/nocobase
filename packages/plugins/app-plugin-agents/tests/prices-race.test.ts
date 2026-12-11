/**
 * Two people saving prices at the same moment, each from the table they read: one change is saved and the other is
 * refused with `REVISION_CONFLICT`, so neither silently drops a price the other saved. A change locks the price table's
 * row in `agSettings` before it reads the table (`prices.ts`), so the second reads what the first wrote. PostgreSQL's
 * real lock waits are observed, so the test runs there; SQLite serializes every write transaction, and
 * `reports.test.ts` covers a stale revision one change after another.
 */
import { testDatabaseDialect } from '@nocobase/app-testing/server';
import { afterEach, describe, expect, it } from 'vitest';

import type { ModelPrice } from '../shared/reports.js';
import { createHarness, type Harness } from './harness.js';

interface Raw {
  raw(sql: string): Promise<{ rows: Record<string, unknown>[] }>;
}

const POSTGRES = testDatabaseDialect() === 'postgres';
const MANAGE = { user: 'admin', can: ['agents.prices/manage'] };

const price = (model: string, inputPerM = 1) => ({
  tool: 'claude',
  model,
  inputPerM,
  outputPerM: 1,
});

describe('prices saved concurrently', () => {
  let h: Harness;
  afterEach(async () => h?.close());

  /** Runs `saves` while another transaction holds the price table's row, until `count` of them wait on it. */
  async function overlapping<T>(count: number, saves: () => Promise<T>) {
    const knex = await h.database.connection().client<Raw>();
    let holderPid = 0;
    let release!: () => void;
    const resume = new Promise<void>((resolve) => {
      release = resolve;
    });
    const holding = h.services.tx.run(async ({ conn }) => {
      await conn.query
        .updateTable('agSettings')
        .set({ key: 'prices' })
        .where('key', '=', 'prices')
        .execute();
      const client = await conn.client<Raw>();
      const { rows } = await client.raw('select pg_backend_pid() as pid');
      holderPid = Number(rows[0]!.pid);
      await resume;
    });
    await expect.poll(() => holderPid).toBeGreaterThan(0);
    let running: Promise<T> | undefined;
    try {
      running = saves();
      await expect
        .poll(async () => {
          const result = await knex.raw(`select count(*) as waiting
            from pg_stat_activity
            where datname = current_database() and wait_event_type = 'Lock'
            and pid <> ${holderPid} and cardinality(pg_blocking_pids(pid)) > 0
            and query ilike 'update%settings%'`);
          return Number(result.rows[0]!.waiting);
        })
        .toBe(count);
    } finally {
      release();
      await holding;
    }
    return running!;
  }

  it.runIf(POSTGRES)(
    'saves one of two changes made from the same table and refuses the other, losing no price',
    async () => {
      h = await createHarness();
      // The first change creates the table's row; later changes lock it.
      const base = await h.request('PUT', '/agents/prices', {
        ...MANAGE,
        body: { subscriptions: [], prices: [price('base')] },
      });
      const { revision, items } = base.body.data;
      const save = (model: string) =>
        h.request('PUT', '/agents/prices', {
          ...MANAGE,
          body: {
            subscriptions: [],
            prices: [
              ...items.map((item: ModelPrice) => price(item.model)),
              price(model),
            ],
            revision,
          },
        });
      const saves = await overlapping(2, () =>
        Promise.all([save('first'), save('second')]),
      );
      expect(saves.map((response) => response.status).sort()).toEqual([
        200, 409,
      ]);
      const saved = saves.find((response) => response.status === 200)!.body
        .data;
      const refused = saves.find((response) => response.status === 409)!;
      expect(refused.body).toMatchObject({
        error: { reason: 'REVISION_CONFLICT' },
      });
      // Reloaded, the refused change is saved on top of the first.
      const missing = saved.items.some(
        (item: ModelPrice) => item.model === 'first',
      )
        ? 'second'
        : 'first';
      const retried = await h.request('PUT', '/agents/prices', {
        ...MANAGE,
        body: {
          subscriptions: [],
          prices: [
            ...saved.items.map((item: ModelPrice) => price(item.model)),
            price(missing),
          ],
          revision: saved.revision,
        },
      });
      expect(retried.status).toBe(200);
      expect(
        retried.body.data.items.map((item: ModelPrice) => item.model).sort(),
      ).toEqual(['base', 'first', 'second']);
    },
  );
});
