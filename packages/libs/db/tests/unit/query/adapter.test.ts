import knex from 'knex';
import { it, expect } from 'vitest';
import { DefaultNamingStrategy } from '../../../src/naming/default-strategy.js';
import { KnexQueryAdapter } from '../../../src/query/internal/knex/adapter.js';

it.each(['oracledb', 'mssql', 'mysql2', 'pg', 'better-sqlite3'])(
  'compiles escaped patterns and folded sets on %s',
  async (dialect) => {
    const client = knex({ client: dialect, useNullAsDefault: true });
    try {
      const adapter = new KnexQueryAdapter(
        () => client,
        new DefaultNamingStrategy({ tablePrefix: 'app_' }),
      );
      const { sql, parameters } = adapter
        .selectFrom('user')
        .select('id')
        .where((eb) =>
          eb.and([
            eb.fn.escapedLike(
              eb.fn.lower('displayName'),
              eb.fn.lower(eb.val('%!_%')),
            ),
            eb(
              eb.fn.lower('email'),
              'not in',
              ['A', 'B'].map((v) => eb.fn.lower(eb.val(v))),
            ),
          ]),
        )
        .compile();
      expect(sql).toContain('app_user');
      expect(sql).toContain('display_name');
      expect(sql).toContain("like lower(?) escape '!'");
      expect(sql).toContain('not in (lower(?), lower(?))');
      expect(parameters).toEqual(['%!_%', 'A', 'B']);
    } finally {
      await client.destroy();
    }
  },
);
