// Opt-in benchmark. Uses the same isolated databases as the integration tests.
import assert from 'node:assert/strict';
import type { Knex } from 'knex';
import { createUserAdministrationService } from '../../user-administration.js';
import { createAuthFixture } from './support.js';

const fixture = await createAuthFixture();
try {
  const { connection } = fixture;
  const users = createUserAdministrationService(fixture);
  const client = await connection.client<Knex>();
  const now = new Date();
  const ids = Array.from(
    { length: 20000 },
    (_, i) => 'person-' + String(i).padStart(5, '0'),
  );
  await connection.transaction(async (tx) => {
    for (let i = 0; i < ids.length; i += 100) {
      await tx.query
        .insertInto('user')
        .values(
          ids.slice(i, i + 100).map((id) => ({
            id,
            name: id,
            username: id,
            email: id + '@example.test',
            emailVerified: false,
            createdAt: now,
            updatedAt: now,
          })),
        )
        .execute();
    }
  });
  let queries = 0;
  let bindings = 0;
  client.on('query', ({ bindings: values }: { bindings?: unknown[] }) => {
    queries++;
    bindings = Math.max(bindings, values?.length ?? 0);
  });
  async function measure(
    label: string,
    run: () => Promise<number>,
    expected: number,
  ) {
    for (let round = 1; round <= 3; round++) {
      queries = bindings = 0;
      const start = performance.now();
      const result = await run();
      const ms = Math.round(performance.now() - start);
      assert.equal(result, expected);
      console.log({
        dialect: connection.dialect,
        label,
        round,
        result,
        queries,
        bindings,
        ms,
      });
    }
  }
  await measure(
    'people',
    async () => (await users.findPeopleByIds(ids)).length,
    ids.length,
  );
  await measure(
    'history',
    async () => (await users.historicalPersonNames(ids)).length,
    ids.length,
  );
  await measure(
    'first page',
    async () => (await users.listPeople()).items.length,
    20,
  );
  for (const [label, excludeUserIds] of [
    ['none', ids],
    ['first', ids.slice(1)],
    ['last', ids.slice(0, -1)],
  ] as const) {
    const expected = ids.length - excludeUserIds.length;
    await measure(
      'unassigned ' + label,
      async () => {
        const { items, total } = await users.listPeople({ excludeUserIds });
        assert.equal(total, expected);
        if (expected)
          assert.equal(items[0]?.id, label === 'first' ? ids[0] : ids.at(-1));
        return items.length;
      },
      expected,
    );
    await measure(
      'count ' + label,
      () => users.countPeople({ excludeUserIds }),
      expected,
    );
  }
} finally {
  await fixture.dispose();
}
