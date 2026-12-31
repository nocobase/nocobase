import {
  baseConnectionConfigFields,
  createDatabaseManager,
} from '@nocobase/db';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import knex from 'knex';
import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import sqlite, {
  connectionConfigAliases,
  connectionConfigFields,
  type SqliteConnectionConfig,
} from '../src/index.js';

function createRuntime() {
  const client = knex({ client: 'better-sqlite3', useNullAsDefault: true });
  const runtime = sqlite.driver.createRuntime!({
    dialect: 'sqlite',
    sourceConfig: {} as never,
    config: {} as never,
    capabilities: sqlite.driver.capabilities as never,
    getClient: () => client,
    resolveClient: async () => client,
  });
  return { client, runtime };
}

describe('sqlite runtime strategy', () => {
  it('uses exact enum equality within a group when the driver declines membership', async () => {
    const db = createDatabaseManager({
      connections: { main: sqlite({ filename: ':memory:' }) },
    });
    try {
      const connection = db.connection();
      const { schema, repository } = connection.runtime;
      vi.spyOn(schema!, 'columnType').mockImplementation(({ column }) =>
        column.type === 'enum' ? 'text collate nocase' : undefined,
      );
      const compile = repository!.compileFilterCondition!;
      vi.spyOn(repository!, 'compileFilterCondition').mockImplementation(
        (ctx) =>
          ctx.node.operator === '$in' ? { handled: false } : compile(ctx),
      );
      await connection.builder.createCollection('articles', (c) => {
        c.string('code').primary();
        c.enum('status', { values: ['draft', 'DRAFT', "a'b"] });
      });
      const articles = connection.repository('articles');
      await articles.createMany({
        values: [
          { code: '1', status: 'draft' },
          { code: '2', status: 'DRAFT' },
          { code: '3', status: "a'b" },
        ],
      });
      expect(
        await articles.findMany({
          filter: (f) =>
            f.and([
              f.string('code').ne('3'),
              f.string('status').in(['draft', "a'b"]),
            ]),
          select: (s) => s.fields('code'),
        }),
      ).toEqual([{ code: '1' }]);
      expect(
        await articles.count({
          filter: (f) =>
            f.or([f.string('code').eq('3'), f.string('status').in(['DRAFT'])]),
        }),
      ).toBe(2);
    } finally {
      await db.destroy();
    }
  });

  it('installs SQLite decimal and integer functions on pooled connections', () => {
    const afterCreate = vi.fn();
    const pool = sqlite.driver.configurePool?.(
      {} as never,
      {
        afterCreate,
      } as never,
    ) as {
      afterCreate(connection: unknown, done: (error: unknown) => void): void;
    };
    const connection = {
      aggregate: vi.fn(),
      function: vi.fn(),
    };
    const done = vi.fn();

    pool.afterCreate(connection, done);

    expect(connection.aggregate).toHaveBeenCalledTimes(2);
    expect(connection.function).toHaveBeenCalledTimes(6);
    expect(afterCreate).toHaveBeenCalledWith(connection, done);
  });

  it('uses decimal helper functions for precise aggregates and ordering', () => {
    const { client, runtime } = createRuntime();
    const aggregate = runtime.numeric!.aggregateSql!({
      client,
      kind: 'sum',
      field: 'amount',
      distinct: true,
      source: { name: 'amount', type: 'decimal' } as never,
    });
    expect(aggregate.toQuery()).toContain('nb_decimal_sum');
    expect(aggregate.toQuery()).toContain('distinct');

    const ordering = runtime.query!.wrapAggregateOrdering!({
      client,
      ordering: client.raw('sum(??)', ['amount']),
      functionName: 'sum',
    });
    expect(ordering.toQuery()).toContain('nb_decimal_key');
    expect(
      runtime.numeric!.aggregateProjection!({
        client,
        expression: client.raw('sum(??)', ['amount']),
      }).toQuery(),
    ).toContain('nb_decimal_text');
  });

  it('encodes SQLite-specific boolean, integer mutation, enum and filter behavior', () => {
    const { client, runtime } = createRuntime();
    const repository = runtime.repository!;
    expect(repository.encodeBoolean!({} as never, true)).toBe(1);
    expect(repository.encodeBoolean!({} as never, false)).toBe(0);
    expect(repository.encodeBoolean!({} as never, null)).toBeNull();

    const mutation = repository.numericMutation!({
      client,
      field: { type: 'integer' } as never,
      name: 'quantity',
      operation: 'increment',
      operand: '9007199254740993',
    });
    expect(mutation?.toQuery()).toContain('nb_integer_increment');

    const enumKey = repository.enumGroupKey!({ client, field: 'status' });
    expect(enumKey.toQuery()).toContain('collate binary');
  });

  it('owns SQLite temporal storage and application path preparation', async () => {
    const { runtime } = createRuntime();
    expect(
      runtime.schema!.columnType!({
        column: { type: 'datetime' } as never,
        tablePrimaryKey: false,
        altering: false,
      }),
    ).toBe('text');
    expect(
      sqlite.driver.normalizeConnection?.(
        {
          dialect: 'sqlite',
          database: 'nested/data.sqlite',
          filename: 'ignored.sqlite',
        } as never,
        { resolveStoragePath: (filename) => `/app/storage/${filename}` },
      ),
    ).toMatchObject({ filename: '/app/storage/nested/data.sqlite' });

    const root = await mkdtemp(path.join(tmpdir(), 'nocobase-db-sqlite-'));
    try {
      const filename = path.join(root, 'data', 'database.sqlite');
      expect(
        sqlite.driver.resolveOwnershipTarget?.({
          dialect: 'sqlite',
          filename,
        }),
      ).toEqual(['sqlite', path.resolve(filename)]);
      const directories: string[] = [];
      await sqlite.driver.prepareStorage?.(
        { dialect: 'sqlite', filename },
        {
          ensureDirectory: async (directory) => {
            directories.push(directory);
          },
        },
      );
      expect(directories).toEqual([path.dirname(filename)]);
      expect(
        sqlite.driver.resolveOwnershipTarget?.({
          dialect: 'sqlite',
          filename: ':memory:',
        }),
      ).toBeUndefined();
      // Reports storage without creating it; an in-memory database always has it.
      expect(
        await sqlite.driver.hasStorage?.({ dialect: 'sqlite', filename }),
      ).toBe(false);
      await mkdir(path.dirname(filename), { recursive: true });
      await writeFile(filename, '');
      expect(
        await sqlite.driver.hasStorage?.({ dialect: 'sqlite', filename }),
      ).toBe(true);
      expect(
        await sqlite.driver.hasStorage?.({
          dialect: 'sqlite',
          filename: ':memory:',
        }),
      ).toBe(true);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

it('lists every typed Sqlite connection field', () => {
  type DeclaredField =
    | (typeof connectionConfigFields)[number]
    | (typeof baseConnectionConfigFields)[number];
  expectTypeOf<DeclaredField>().toEqualTypeOf<keyof SqliteConnectionConfig>();
  expect(connectionConfigAliases).toEqual({ database: 'filename' });
});
