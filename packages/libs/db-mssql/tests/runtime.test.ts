import { baseConnectionConfigFields } from '@nocobase/db';
import knex from 'knex';
import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import mssql, {
  connectionConfigFields,
  type MssqlConnectionConfig,
} from '../src/index.js';

function createRuntime() {
  const client = knex({ client: 'mssql' });
  const runtime = mssql.driver.createRuntime!({
    dialect: 'mssql',
    sourceConfig: {} as never,
    config: {} as never,
    capabilities: mssql.driver.capabilities as never,
    getClient: () => client,
    resolveClient: async () => client,
  });
  return { client, runtime };
}

describe('mssql runtime strategy', () => {
  it('renders restricted updates as NO ACTION in foreign key DDL', () => {
    const { client, runtime } = createRuntime();
    const sql = client.schema
      .alterTable('children', (table) => {
        const foreign = table.foreign('parentId').references('parents.id');
        runtime.schema!.configureForeignKey!({
          foreign,
          constraint: { type: 'foreignKey', onUpdate: 'restrict' } as never,
        });
      })
      .toQuery();
    expect(sql).toMatch(/on update NO ACTION/i);
  });

  it('compiles SQL Server aggregate, schema and predicate behavior', () => {
    const { client, runtime } = createRuntime();
    const aggregate = runtime.numeric!.aggregateSql!({
      client,
      kind: 'count',
      field: '*',
      distinct: false,
    });
    expect(aggregate.toQuery()).toContain('count_big');
    expect(
      runtime.schema!.columnType!({
        column: { type: 'datetimeTz' } as never,
        tablePrimaryKey: false,
        altering: false,
      }),
    ).toBe('datetimeoffset(3)');
    expect(
      runtime.schema!.columnType!({
        column: { type: 'enum', length: 32 } as never,
        tablePrimaryKey: false,
        altering: false,
      }),
    ).toBe('nvarchar(32)');

    const foreign = { onDelete: vi.fn(), onUpdate: vi.fn() };
    runtime.schema!.configureForeignKey!({
      foreign,
      constraint: {
        type: 'foreignKey',
        onDelete: 'restrict',
        onUpdate: 'cascade',
      } as never,
    });
    expect(foreign.onDelete).toHaveBeenCalledWith('NO ACTION');
    expect(foreign.onUpdate).toHaveBeenCalledWith('CASCADE');

    const predicate = runtime.schema!.buildPredicate!({
      client,
      predicate: {
        status: { $eq: 'active' },
        count: { $gte: 2 },
      } as never,
    });
    expect(predicate?.toQuery()).toContain('where');
    expect(predicate?.toQuery()).toContain('active');
  });

  it('uses one binding per membership set alongside other predicates and pagination', () => {
    const { client, runtime } = createRuntime();
    const query = client('records')
      .where('status', 'open')
      .orderBy('id')
      .limit(20)
      .offset(20);
    const values = Array.from({ length: 2100 }, (_, i) => `id-${i}`);
    const before = query.toSQL().bindings.length;
    for (const name of ['ownerId', 'departmentId']) {
      runtime.repository!.compileFilterCondition!({
        query,
        client,
        collection: { name: 'records' },
        name,
        boolean: 'and',
        field: { name, type: 'string' },
        node: {
          kind: 'condition',
          path: [name],
          operator: '$in',
          value: values,
        },
      });
    }
    const { sql, bindings } = query.toSQL();
    expect(sql).not.toContain('id-2099');
    expect(bindings).toHaveLength(before + 2);
    expect(bindings).toContain(JSON.stringify(values));
  });

  it('owns SQL Server value codecs, numeric precision and temporal range checks', () => {
    const { client, runtime } = createRuntime();
    const repository = runtime.repository!;
    expect(repository.encodeBoolean!({} as never, true)).toBe(true);
    const blobNull = repository.encodeBlobNull!(client);
    expect(blobNull?.toQuery()).toContain('varbinary(max)');
    expect(repository.escapeLikePattern!('100%_[done')).toBe(
      '100\\%\\_\\[done',
    );

    const mutation = repository.numericMutation!({
      client,
      field: { type: 'decimal' } as never,
      name: 'amount',
      operation: 'increment',
      operand: '1.25',
    });
    expect(mutation?.toQuery()).toContain('decimal(3, 2)');
    expect(() =>
      repository.numericMutation!({
        client,
        field: { type: 'decimal' } as never,
        name: 'amount',
        operation: 'increment',
        operand: '1'.repeat(40),
      }),
    ).toThrow(expect.objectContaining({ code: 'INVALID_MUTATION' }));

    const datetime = { type: 'datetime', db: { nativeType: 'datetime' } };
    expect(() =>
      repository.temporalBinding!({
        client,
        field: datetime as never,
        value: '1752-12-31T23:59:59.000',
      }),
    ).toThrow(expect.objectContaining({ code: 'INVALID_MUTATION' }));
    const projection = repository.temporalProjection!({
      client,
      field: { type: 'datetimeTz' } as never,
      reference: 'occurred_at',
    });
    expect(projection.toQuery()).toContain('switchoffset');
  });

  it('owns SQL Server connection defaults and database identity', () => {
    expect(
      mssql.driver.normalizeConnection?.(
        { dialect: 'mssql', database: 'app' } as never,
        {},
      ),
    ).toMatchObject({
      host: '127.0.0.1',
      port: 1433,
      database: 'app',
      username: 'sa',
      encrypt: false,
      trustServerCertificate: false,
    });
    expect(
      mssql.driver.resolveOwnershipTarget?.({
        dialect: 'mssql',
        host: 'db.example.test',
        port: 1433,
        database: 'app',
      }),
    ).toEqual(['mssql', 'db.example.test', 1433, undefined, 'app', 'dbo']);
  });
});

it('lists every typed Mssql connection field', () => {
  type DeclaredField =
    | (typeof connectionConfigFields)[number]
    | (typeof baseConnectionConfigFields)[number];
  expectTypeOf<DeclaredField>().toEqualTypeOf<keyof MssqlConnectionConfig>();
});
