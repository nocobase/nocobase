/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Database } from '@nocobase/database';
import * as validation from '../utils';
import { SQLModel } from '../sql-collection';
import { MockServer, createMockServer } from '@nocobase/test';

describe('sql collection', () => {
  let app: MockServer;
  let db: Database;
  let agent: any;

  beforeEach(async () => {
    app = await createMockServer({
      plugins: ['field-sort', 'data-source-main', 'error-handler', 'collection-sql'],
    });
    db = app.db;
    db.options.underscored = false;
    agent = app.agent();
  });

  afterEach(async () => {
    await app.db.clean({ drop: true });
    await app.destroy();
  });

  it('sqlCollection:execute: should check sql', async () => {
    let res = await agent.resource('sqlCollection').execute();
    expect(res.status).toBe(400);
    expect(res.body.errors[0].message).toMatch('Please enter a SQL statement');

    res = await agent.resource('sqlCollection').execute({
      values: {
        sql: 'insert into users (username) values ("test")',
      },
    });
    expect(res.status).toBe(400);
    expect(res.body.errors[0].message).toMatch('Only supports SELECT statements or WITH clauses');

    res = await agent.resource('sqlCollection').execute({
      values: {
        sql: "select pg_read_file('/etc/passwd');",
      },
    });
    expect(res.status).toBe(400);
    expect(res.body.errors[0].message).toMatch('SQL statements contain dangerous keywords');

    for (const sql of [
      'select usename, passwd from pg_shadow',
      'select rolname, rolsuper from pg_roles',
      'select * from pg_database',
      'select * from pg_user',
      'select * from pg_stat_all_tables',
      'select * from pg_class',
      'select table_name from information_schema.tables',
      'select * from (select usename, passwd from pg_shadow) as passwords',
    ]) {
      res = await agent.resource('sqlCollection').execute({
        values: {
          sql,
        },
      });
      expect(res.status).toBe(400);
      expect(res.body.errors[0].message).toMatch('SQL statements contain dangerous keywords');
    }

    res = await agent.resource('sqlCollection').execute({
      values: {
        sql: 'select 1) as preview; delete from users; select * from (select 1',
      },
    });
    expect(res.status).toBe(400);
    expect(res.body.errors[0].message).toMatch('Only supports SELECT statements or WITH clauses');
  });

  it('sqlCollection:execute', async () => {
    await agent.resource('collections').create({
      values: {
        schema: process.env.DB_SCHEMA,
        name: 'testSqlCollection',
        fields: [
          {
            name: 'testField',
            type: 'string',
            interface: 'input',
          },
        ],
      },
    });
    await agent.resource('testSqlCollection').create({
      values: {
        testField: 'test',
      },
    });
    const schema = process.env.DB_SCHEMA ? `${process.env.DB_SCHEMA}.` : ``;
    const res = await agent.resource('sqlCollection').execute({
      values: {
        sql: `select * from ${schema}${db.queryInterface.quoteIdentifier('testSqlCollection')};\n`,
      },
    });
    expect(res.status).toBe(200);
    expect(res.body.data.data.length).toBe(1);
    expect(res.body.data.fields).toMatchObject({
      testField: {
        type: 'string',
        source: 'testSqlCollection.testField',
        collection: 'testSqlCollection',
        interface: 'input',
      },
    });
    expect(res.body.data.sources).toEqual(['testSqlCollection']);
  });

  describe.runIf(['postgres', 'mysql', 'mariadb', 'kingbase', 'oceanbase'].includes(process.env.DB_DIALECT))(
    'SQL definition validation',
    () => {
      const name = 'reportRows';
      const sql = 'select 7 as total';
      const postgres = ['postgres', 'kingbase'].includes(process.env.DB_DIALECT);
      const blocked = postgres ? 'query_to_xml' : 'get_lock';
      const invalid = `select ${blocked}() as total`;
      const keywordError = 'SQL statements contain dangerous keywords';
      const fields = [{ name: 'total', type: 'integer', interface: 'integer' }];

      it('rejects blocked keywords anywhere in the SQL before running a preview', async () => {
        const resource = agent.resource('sqlCollection');
        const alias = postgres ? 'nextval' : 'sleep';
        const column = postgres ? 'counter' : 'hours';
        const statements = [
          invalid,
          `select '${blocked}' as label`,
          `select 1 /* ${blocked} */`,
          `WITH ${alias}(${column}) AS (SELECT 8) SELECT ${column} FROM ${alias}`,
          `SELECT ${column} FROM (SELECT 8 AS amount) AS ${alias}(${column})`,
        ];
        if (postgres) {
          statements.push('select lo_import() as total');
        }
        const query = vi.spyOn(db.sequelize, 'query');
        try {
          for (const statement of statements) {
            const rejected = await resource.execute({ values: { sql: statement } });
            expect(rejected.status, statement).toBe(400);
            expect(rejected.body.errors[0].message).toBe(keywordError);
            expect(query.mock.calls.some(([text]) => String(text).includes(statement))).toBe(false);
          }
        } finally {
          query.mockRestore();
        }
      });

      it('localizes validation errors on preview and save', async () => {
        const preview = await agent.post('/sqlCollection:execute').set('X-Locale', 'zh-CN').send({ sql: invalid });
        expect(preview.status).toBe(400);
        expect(preview.body.errors[0].message).toBe('SQL 语句包含危险关键字');
        const created = await agent.post('/collections:create').set('X-Locale', 'zh-CN').send({
          name,
          template: 'sql',
          sql: invalid,
        });
        expect(created.status).toBe(400);
        expect(created.body.errors[0].message).toBe('SQL 语句包含危险关键字');
      });

      const expressions = postgres
        ? [
            'PERCENT_RANK() OVER (ORDER BY amount)',
            'CUME_DIST() OVER (ORDER BY amount)',
            "POSITION('x' IN title)",
            "STRING_AGG(title, ',' ORDER BY title)",
          ]
        : [
            'VARIANCE(amount)',
            'TIMESTAMPDIFF(DAY, created_at, paid_at)',
            'TIMESTAMPDIFF(MINUTE, created_at, paid_at)',
            'TIMESTAMPADD(DAY, 1, created_at)',
          ];
      const source = postgres
        ? "select 7 as amount, 'example' as title"
        : "select 7 as amount, '2026-01-01 10:00:00' as created_at, '2026-01-02 10:30:00' as paid_at";
      const cases: { statement: string; rows: number; column?: string; value?: number }[] = expressions.map(
        (expression) => ({
          statement: `select ${expression} as result from (${source}) as orders`,
          rows: 1,
        }),
      );
      cases.push({ statement: "select '/*!' as result", rows: 1 });
      if (['postgres', 'mysql', 'mariadb'].includes(process.env.DB_DIALECT)) {
        const alias = 'daily_totals';
        const column = postgres ? 'counter' : 'hours';
        cases.push({
          statement: `WITH ${alias}(${column}) AS (SELECT 8) SELECT ${column} FROM ${alias}`,
          rows: 1,
          column,
          value: 8,
        });
        if (process.env.DB_DIALECT !== 'mariadb') {
          cases.push({
            statement: `SELECT ${column} FROM (SELECT 8 AS amount) AS ${alias}(${column})`,
            rows: 1,
            column,
            value: 8,
          });
        }
      }
      if (postgres) {
        cases.push(
          {
            statement:
              "select sum(amount) as result from (select 1 as customer_id, 'paid' as status, 2 as amount) as orders group by grouping sets ((customer_id), (status), ())",
            rows: 3,
          },
          {
            statement:
              'WITH orders AS (SELECT 1 AS customer_id), items AS (SELECT 1 AS order_id) SELECT customer_id AS result FROM orders INTERSECT SELECT order_id FROM items',
            rows: 1,
          },
          {
            statement:
              'WITH orders AS (SELECT 1 AS customer_id), items AS (SELECT 2 AS order_id) SELECT customer_id AS result FROM orders EXCEPT SELECT order_id FROM items',
            rows: 1,
          },
        );
      } else {
        const rollup =
          'select sum(amount) as result from (select 1 as customer_id, 2 as amount union all select 2, 3) as orders group by customer_id with rollup';
        cases.push({ statement: rollup, rows: 3 });
        if (['mysql', 'mariadb'].includes(process.env.DB_DIALECT)) {
          const units = [
            'YEAR_MONTH',
            'DAY_HOUR',
            'DAY_MINUTE',
            'DAY_SECOND',
            'DAY_MICROSECOND',
            'HOUR_MINUTE',
            'HOUR_SECOND',
            'HOUR_MICROSECOND',
            'MINUTE_SECOND',
            'MINUTE_MICROSECOND',
            'SECOND_MICROSECOND',
          ];
          cases.push(
            ...units.map((unit) => ({
              statement: `select count(distinct status, extract(${unit} from created_at)) as result from (select 'paid' as status, '2026-01-01 10:15:00' as created_at) as orders`,
              rows: 1,
            })),
            {
              statement:
                "select count(*) as result from (select '2026-01-01 10:15:00' as created_at union all select '2026-01-01 11:30:00') as orders group by extract(hour_minute from created_at) with rollup limit 10",
              rows: 3,
            },
            { statement: `select 0 as result union all ${rollup}`, rows: 4 },
            { statement: `select amount as result from (select 1 as amount) as items union all ${rollup}`, rows: 4 },
            { statement: `${rollup} limit 2`, rows: 2 },
            { statement: `${rollup} having sum(amount) > 2`, rows: 2 },
            { statement: `${rollup} /* subtotal */`, rows: 3 },
            { statement: `select result from (${rollup}) as totals`, rows: 3 },
            { statement: `with totals as (${rollup}) select result from totals`, rows: 3 },
            {
              statement:
                "select count(distinct status, code) as result from (select 'paid' as status, 'A' as code) as orders",
              rows: 1,
            },
            {
              statement:
                "select j.city as result from (select json_object('city', 'A') as meta) as o join json_table(o.meta, '$' columns(city varchar(20) path '$.city')) as j on true",
              rows: 1,
            },
            {
              statement:
                'with orders as (select 1 as customer_id), items as (select 2 as order_id) select customer_id as result from orders except select order_id from items',
              rows: 1,
            },
          );
          if (process.env.DB_DIALECT === 'mysql') {
            cases.push({ statement: `${rollup} order by result desc`, rows: 3 });
          }
        }
      }
      it.each(cases)(
        'previews, saves and queries the original SQL for $statement',
        async ({ statement, rows: count, column = 'result', value }) => {
          const query = vi.spyOn(db.sequelize, 'query');
          const ranOriginalSQL = () => query.mock.calls.some(([text]) => String(text).includes(`(${statement})`));
          try {
            const preview = await agent.resource('sqlCollection').execute({ values: { sql: statement } });
            expect(preview.status).toBe(200);
            expect(preview.body.data.data).toHaveLength(count);
            expect(preview.body.data.data).toContainEqual({ [column]: value ?? expect.anything() });
            expect(ranOriginalSQL()).toBe(true);

            const created = await agent.resource('collections').create({
              values: {
                name,
                template: 'sql',
                sql: statement,
                fields: [{ name: column, type: 'string', interface: 'input' }],
              },
            });
            expect(created.status).toBe(200);
            const stored = await db.getRepository('collections').findOne({ filterByTk: name });
            expect(stored.get('sql')).toBe(statement);

            query.mockClear();
            const rows = await agent.resource(name).list();
            expect(rows.status).toBe(200);
            expect(rows.body.data).toEqual(preview.body.data.data);
            expect(ranOriginalSQL()).toBe(true);
          } finally {
            query.mockRestore();
          }
        },
      );

      it.runIf(['mysql', 'mariadb'].includes(process.env.DB_DIALECT))(
        'edits and resubmits a reporting query without rewriting it',
        async () => {
          const collections = agent.resource('collections');
          const report = agent.resource('sqlCollection');
          // The two dates share a month but differ in year. The stored query must keep YEAR_MONTH.
          const statement =
            "select count(distinct status, extract(year_month from created_at)) as total from (select 'paid' as status, '2025-01-01' as created_at union all select 'paid', '2026-01-01') as orders";
          const created = await collections.apply({ values: { name, template: 'sql', sql, fields } });
          expect(created.status).toBe(200);
          const applied = await collections.apply({ values: { name, settings: { sql: statement } } });
          expect(applied.status).toBe(200);
          const renamed = await report.update({ filterByTk: name, values: { title: 'Renamed', sql: statement } });
          expect(renamed.status).toBe(200);
          expect((await db.getRepository('collections').findOne({ filterByTk: name })).get('sql')).toBe(statement);
          expect((await agent.resource(name).list()).body.data).toEqual([{ total: 2 }]);
        },
      );

      it('rejects blocked keywords before creating a collection or any row in a batch', async () => {
        const collections = agent.resource('collections');
        const values = { name, template: 'sql', sql: invalid };
        for (const action of ['create', 'apply']) {
          const response = await collections[action]({ values });
          expect(response.status).toBe(400);
          expect(response.body.errors[0].message).toBe(keywordError);
        }

        const first = { name: 'firstReport', template: 'sql', sql };
        expect((await collections.create({ values: [first, values] })).status).toBe(400);
        for (const filterByTk of [name, first.name]) {
          expect(await db.getRepository('collections').findOne({ filterByTk })).toBeFalsy();
          expect(db.hasCollection(filterByTk)).toBe(false);
        }
      });

      it('keeps both the stored and loaded definitions after a rejected SQL edit', async () => {
        const collections = agent.resource('collections');
        const created = await collections.create({ values: { name, template: 'sql', sql, fields } });
        expect(created.status).toBe(200);
        const applied = await collections.apply({ values: { name, settings: { sql: invalid } } });
        expect(applied.status).toBe(400);
        const updated = await agent.resource('sqlCollection').update({ filterByTk: name, values: { sql: invalid } });
        expect(updated.status).toBe(400);
        for (const response of [applied, updated]) {
          expect(response.body.errors[0].message).toBe(keywordError);
        }

        const stored = await db.getRepository('collections').findOne({ filterByTk: name });
        expect(stored.get('sql')).toBe(sql);
        expect((db.getModel(name) as typeof SQLModel).sql).toBe(sql);
        expect((await agent.resource(name).list()).body.data).toEqual([{ total: 7 }]);
      });

      it('skips definition validation for metadata changes and reads of legacy SQL', async () => {
        const check = vi.spyOn(validation, 'checkSQL');
        try {
          const collections = agent.resource('collections');
          const resource = agent.resource('sqlCollection');
          const created = await collections.apply({ values: { name, template: 'sql', sql, fields } });
          expect(created.status).toBe(200);
          expect(check).toHaveBeenCalled();
          check.mockClear();

          // Simulate a definition stored before the keyword list was extended.
          const legacySQL = `select ascii('A') as total /* ${blocked} */`;
          await db.getRepository('collections').update({ filterByTk: name, values: { sql: legacySQL } });
          expect((await collections.apply({ values: { name, title: 'Totals' } })).status).toBe(200);
          expect((await resource.update({ filterByTk: name, values: { title: 'Report' } })).status).toBe(200);
          expect((await resource.setFields({ filterByTk: name, values: { fields } })).status).toBe(200);
          expect((await agent.resource(name).list()).body.data).toEqual([{ total: 65 }]);
          const model = db.getModel(name) as typeof SQLModel;
          expect(model.sql).toBe(legacySQL);
          expect(await model.findAll({ raw: true })).toEqual([{ total: 65 }]);
          expect(await model.count()).toBe(1);
          expect(await model.sum('total')).toBe(65);
          expect(check).not.toHaveBeenCalled();

          const resubmitted = await resource.update({ filterByTk: name, values: { sql: legacySQL } });
          expect(resubmitted.status).toBe(400);
          expect(resubmitted.body.errors[0].message).toBe(keywordError);
          expect(model.sql).toBe(legacySQL);
        } finally {
          check.mockRestore();
        }
      });
    },
  );

  it('sqlCollection:update', async () => {
    await agent.resource('collections').create({
      values: {
        name: 'fakeCollection',
        fields: [
          {
            name: 'testField1',
            type: 'string',
            interface: 'input',
          },
          {
            name: 'testField2',
            type: 'string',
            interface: 'input',
          },
        ],
      },
    });
    await agent.resource('collections').create({
      values: {
        name: 'sqlCollection',
        sql: 'select * from "fakeCollection"',
        template: 'sql',
        fields: [
          {
            name: 'testField1',
            type: 'string',
            interface: 'input',
          },
          {
            name: 'testField2',
            type: 'string',
            interface: 'input',
          },
        ],
      },
    });
    const collection = await db.getRepository('collections').findOne({
      filter: {
        name: 'sqlCollection',
      },
    });
    expect(collection.options.sql).toBe('select * from "fakeCollection"');
    const loadedModel = db.getModel('sqlCollection') as typeof SQLModel;
    expect(loadedModel.sql).toBe('select * from "fakeCollection"');
    const fields = await db.getRepository('fields').find({
      filter: {
        collectionName: 'sqlCollection',
      },
    });
    expect(fields.length).toBe(2);
    const loadedFields = db.getCollection('sqlCollection').fields;
    expect(loadedFields.size).toBe(2);
    const updateRes = await agent.resource('sqlCollection').update({
      filterByTk: 'sqlCollection',
      values: {
        key: collection.key,
        sql: 'select "testField1" from "fakeCollection"',
        name: 'sqlCollection',
        fields: [
          {
            name: 'testField1',
            type: 'string',
            interface: 'input',
            collectionName: 'sqlCollection',
            key: fields.find((f) => f.name === 'testField1').key,
          },
        ],
        sources: ['fakeCollection'],
      },
    });
    expect(updateRes.status).toBe(200);

    const listMetaRes = await agent.resource('collections').listMeta();
    const metaData = listMetaRes.body.data;
    const sqlCollectionData = metaData.find((item) => item.name === 'sqlCollection');
    const metaFields = sqlCollectionData.fields;
    expect(metaFields.length).toBe(1);
    const collection2 = await db.getRepository('collections').findOne({
      filter: {
        name: 'sqlCollection',
      },
    });
    expect(collection2.options.sql).toBe('select "testField1" from "fakeCollection"');
    const loadedModel2 = db.getModel('sqlCollection') as typeof SQLModel;
    expect(loadedModel2.sql).toBe('select "testField1" from "fakeCollection"');
    const fields2 = await db.getRepository('fields').find({
      filter: {
        collectionName: 'sqlCollection',
      },
    });
    expect(fields2.length).toBe(1);
    const loadedFields2 = db.getCollection('sqlCollection').fields;
    expect(loadedFields2.size).toBe(1);
  });

  it('sqlCollection:update: should check sql', async () => {
    await agent.resource('collections').create({
      values: {
        name: 'fakeCollection',
        fields: [
          {
            name: 'testField1',
            type: 'string',
            interface: 'input',
          },
        ],
      },
    });
    await agent.resource('collections').create({
      values: {
        name: 'sqlCollection',
        sql: 'select * from "fakeCollection"',
        template: 'sql',
        fields: [
          {
            name: 'testField1',
            type: 'string',
            interface: 'input',
          },
        ],
      },
    });

    const collection = await db.getRepository('collections').findOne({
      filter: {
        name: 'sqlCollection',
      },
    });

    const updateRes = await agent.resource('sqlCollection').update({
      filterByTk: 'sqlCollection',
      values: {
        key: collection.key,
        sql: "select pg_read_file('/etc/passwd');",
        name: 'sqlCollection',
        fields: [
          {
            name: 'testField1',
            type: 'string',
            interface: 'input',
          },
        ],
      },
    });

    expect(updateRes.status).toBe(400);
    expect(updateRes.body.errors[0].message).toMatch('SQL statements contain dangerous keywords');

    const collectionAfterUpdate = await db.getRepository('collections').findOne({
      filter: {
        name: 'sqlCollection',
      },
    });
    expect(collectionAfterUpdate.options.sql).toBe('select * from "fakeCollection"');
  });

  it('sqlCollection:setFields', async () => {
    await agent.resource('collections').create({
      values: {
        name: 'fakeCollection',
        fields: [
          {
            name: 'testField1',
            type: 'string',
            interface: 'input',
          },
          {
            name: 'testField2',
            type: 'string',
            interface: 'input',
          },
        ],
      },
    });
    await agent.resource('collections').create({
      values: {
        name: 'sqlCollection',
        sql: 'select * from "fakeCollection"',
        template: 'sql',
        fields: [
          {
            name: 'testField1',
            type: 'string',
            interface: 'input',
          },
          {
            name: 'testField2',
            type: 'string',
            interface: 'input',
          },
        ],
      },
    });
    const fields = await db.getRepository('fields').find({
      filter: {
        collectionName: 'sqlCollection',
      },
    });
    expect(fields.length).toBe(2);
    const loadedFields = db.getCollection('sqlCollection').fields;
    expect(loadedFields.size).toBe(2);
    await agent.resource('sqlCollection').setFields({
      filterByTk: 'sqlCollection',
      values: {
        fields: [
          {
            name: 'testField1',
            type: 'string',
            interface: 'input',
          },
        ],
      },
    });
    const fields2 = await db.getRepository('fields').find({
      filter: {
        collectionName: 'sqlCollection',
      },
    });
    expect(fields2.length).toBe(1);
    const loadedFields2 = db.getCollection('sqlCollection').fields;
    expect(loadedFields2.size).toBe(1);
  });

  it('only accepts the checked SQL definition when creating or editing a collection', async () => {
    const name = 'reportRows';
    const sql = 'select 1 as total';
    const options = { sql: 'select 2 as total' };
    const collections = agent.resource('collections');
    const repo = db.getRepository('collections');
    const nested = await collections.create({ values: { name, options } });
    expect(nested.status).toBe(400);
    expect(await repo.findOne({ filterByTk: name })).toBeFalsy();

    const created = await collections.create({ values: { name, sql, template: 'sql' } });
    expect(created.status).toBe(200);
    const edit = await agent.resource('sqlCollection').update({
      filterByTk: name,
      values: { sql, options },
    });
    expect(edit.status).toBe(400);
    expect((await repo.findOne({ filterByTk: name })).get('sql')).toBe(sql);
  });

  it.each(['create', 'apply'])('requires ordinary collections to omit the SQL field on %s', async (action) => {
    const collections = agent.resource('collections');
    const repo = db.getRepository('collections');
    const name = 'ordinaryRows';
    const definition = { name, template: 'general' };
    const sql = 'select 1 as total';
    const inputs = [{ sql: null }, { sql: '' }, { sql }, { options: { sql: null } }, { 'options.sql': '' }];
    for (const values of inputs) {
      const rejected = await collections[action]({ values: { ...definition, ...values } });
      expect(rejected.status).toBe(400);
      expect(await repo.findOne({ filterByTk: name })).toBeFalsy();
      expect(db.hasCollection(name)).toBe(false);
    }
    if (action === 'apply') {
      const result = await collections.apply({ values: { ...definition, settings: { sql: '' } } });
      expect(result.status).toBe(400);
      expect(await repo.findOne({ filterByTk: name })).toBeFalsy();
    }
    for (const values of [
      { name, sql },
      { name, template: 'tree', sql },
    ]) {
      const rejected = await collections[action]({ values });
      expect(rejected.status).toBe(400);
      expect(await repo.findOne({ filterByTk: name })).toBeFalsy();
    }

    const created = await collections[action]({ values: definition });
    expect(created.status).toBe(200);
    expect((await repo.findOne({ filterByTk: name })).get('sql')).toBeUndefined();
  });

  it('allows an ordinary collection to have a business field named sql', async () => {
    const name = 'queryNotes';
    const created = await agent.resource('collections').create({
      values: {
        name,
        schema: process.env.DB_SCHEMA,
        template: 'general',
        fields: [{ name: 'sql', type: 'string', interface: 'input' }],
      },
    });
    expect(created.status).toBe(200);
    expect((await db.getRepository('collections').findOne({ filterByTk: name })).get('sql')).toBeUndefined();
    expect(db.getCollection(name).fields.has('sql')).toBe(true);
    const notes = agent.resource(name);
    expect((await notes.create({ values: { sql: 'example text' } })).status).toBe(200);
    expect((await notes.list()).body.data).toMatchObject([{ sql: 'example text' }]);
  });

  it('rejects an ordinary collection with a SQL field before creating any rows in the batch', async () => {
    const collections = agent.resource('collections');
    const repo = db.getRepository('collections');
    const first = { name: 'firstPlain', template: 'general' };
    const second = { name: 'secondPlain', template: 'general' };
    for (const sql of [null, '']) {
      const result = await collections.create({ values: [first, { ...second, sql }] });
      expect(result.status).toBe(400);
      for (const { name } of [first, second]) {
        expect(db.hasCollection(name)).toBe(false);
        expect(await repo.findOne({ filterByTk: name })).toBeFalsy();
      }
    }
    const result = await collections.create({ values: [first, second] });
    expect(result.status).toBe(200);
    for (const { name } of [first, second]) {
      expect((await repo.findOne({ filterByTk: name })).get('sql')).toBeUndefined();
    }
  });

  it.each(['update', 'apply'])('requires ordinary collections to omit the SQL field on %s edits', async (action) => {
    const collections = agent.resource('collections');
    const name = 'plainEdits';
    const repo = db.getRepository('collections');
    expect((await collections.create({ values: { name, title: 'Original', template: 'general' } })).status).toBe(200);
    const edit = (values: Record<string, unknown>) =>
      action === 'apply'
        ? collections.apply({ values: { name, ...values } })
        : collections.update({ filterByTk: name, values });
    const inputs = [{ sql: null }, { sql: '' }, { sql: 'select 1' }, { options: { sql: null } }, { 'options.sql': '' }];
    if (action === 'apply') {
      expect((await edit({ settings: { sql: null } })).status).toBe(400);
    }
    for (const input of inputs) {
      expect((await edit({ title: 'Rejected', ...input })).status).toBe(400);
      const stored = await repo.findOne({ filterByTk: name });
      expect(stored.get('title')).toBe('Original');
      expect(stored.get('sql')).toBeUndefined();
    }
    // Older ordinary collections may have a stored null placeholder.
    await repo.update({ filterByTk: name, values: { sql: null } });
    expect((await edit({ sql: null })).status).toBe(400);
    expect((await edit({ title: 'Renamed' })).status).toBe(200);
    expect((await repo.findOne({ filterByTk: name })).get('title')).toBe('Renamed');
  });

  it('uses the stored collection type when editing SQL or changing the template', async () => {
    const name = 'ordinaryRows';
    const sql = 'select 1 as total';
    const collections = agent.resource('collections');
    const resource = agent.resource('sqlCollection');
    expect((await collections.create({ values: { name, template: 'general' } })).status).toBe(200);
    for (const values of [{ sql }, { template: 'sql', sql }, { template: 'sql' }]) {
      expect((await collections.apply({ values: { name, ...values } })).status).toBe(400);
      expect((await resource.update({ filterByTk: name, values })).status).toBe(400);
    }
    expect((await collections.update({ filterByTk: name, values: { template: 'sql' } })).status).toBe(403);
    const stored = await db.getRepository('collections').findOne({ filterByTk: name });
    expect(stored.get('template')).toBe('general');
    expect(stored.get('sql')).toBeUndefined();

    const report = 'sqlRows';
    expect((await collections.create({ values: { name: report, template: 'sql', sql } })).status).toBe(200);
    expect((await collections.apply({ values: { name: report, template: 'general' } })).status).toBe(400);
    expect((await resource.update({ filterByTk: report, values: { template: 'general' } })).status).toBe(400);
    const saved = await db.getRepository('collections').findOne({ filterByTk: report });
    expect(saved.get()).toMatchObject({ template: 'sql', sql });
  });

  it('creates each SQL definition in a batch and leaves a rejected batch retryable', async () => {
    const collections = agent.resource('collections');
    const definitions = [1, 2].map((total) => ({
      name: `batchReport${total}`,
      template: 'sql',
      sql: `select ${total} as total`,
      fields: [{ name: 'total', type: 'integer', interface: 'integer' }],
    }));

    const rejected = await collections.create({
      values: [definitions[0], { ...definitions[1], sql: 'not a query' }],
    });
    expect(rejected.status).toBe(400);
    for (const { name } of definitions) {
      expect(await db.getRepository('collections').findOne({ filterByTk: name })).toBeFalsy();
      expect(db.hasCollection(name)).toBe(false);
    }

    const nested = await collections.create({
      values: [definitions[0], { name: definitions[1].name, options: { sql: definitions[0].sql } }],
    });
    expect(nested.status).toBe(400);
    expect(db.hasCollection(definitions[0].name)).toBe(false);

    const created = await collections.create({ values: definitions });
    expect(created.status).toBe(200);
    for (const [index, { name, sql }] of definitions.entries()) {
      expect((await db.getRepository('collections').findOne({ filterByTk: name })).get('sql')).toBe(sql);
      expect((await agent.resource(name).list()).body.data).toEqual([{ total: index + 1 }]);
    }
  });

  it('replaces ordinary options from a full object and patches individual dotted options', async () => {
    const name = 'reportRows';
    const sql = 'select 1 as total';
    const fields = [{ name: 'total', type: 'integer', interface: 'integer' }];
    const created = await agent.resource('collections').create({ values: { name, sql, template: 'sql', fields } });
    expect(created.status).toBe(200);
    const resource = agent.resource('sqlCollection');
    const edit = (values: Record<string, unknown>) => resource.update({ filterByTk: name, values });
    const stored = () => db.getRepository('collections').findOne({ filterByTk: name });

    expect((await edit({ sql, 'options.note': 'Q1', fields })).status).toBe(200);
    expect((await stored()).get()).toMatchObject({ sql, note: 'Q1', template: 'sql' });
    expect((await edit({ options: { label: 'Quarterly' } })).status).toBe(200);
    const replacement = (await stored()).get();
    expect(replacement).toMatchObject({ sql, label: 'Quarterly', template: 'sql' });
    expect(replacement).not.toHaveProperty('note');
    expect((await edit({ 'options.note': 'Q2' })).status).toBe(200);
    expect((await stored()).get()).toMatchObject({ sql, note: 'Q2', label: 'Quarterly' });

    const updatedSQL = 'select 3 as total';
    expect((await edit({ options: { label: 'Updated' }, sql: updatedSQL })).status).toBe(200);
    expect((await edit({ 'options.sql': 'select 4 as total', 'options.note': 'discard' })).status).toBe(400);
    expect((await edit({ sql: 'not a query', options: { note: 'discard' } })).status).toBe(400);
    const afterRejectedEdit = (await stored()).get();
    expect(afterRejectedEdit).toMatchObject({ sql: updatedSQL, label: 'Updated', template: 'sql' });
    expect(afterRejectedEdit).not.toHaveProperty('note');

    expect((await edit({ options: {} })).status).toBe(200);
    const cleared = (await stored()).get();
    expect(cleared).not.toHaveProperty('label');
    expect(cleared).toMatchObject({ sql: updatedSQL, template: 'sql' });
    expect((await agent.resource(name).list()).body.data).toEqual([{ total: 3 }]);
  });

  it('preserves SQL across general collection updates and field sync', async () => {
    const name = 'reportRows';
    const sql = 'select 1 as total';
    const fields = [{ name: 'total', type: 'integer', interface: 'integer' }];
    const collections = agent.resource('collections');
    const stored = () => db.getRepository('collections').findOne({ filterByTk: name });
    const created = await collections.create({ values: { name, title: 'Report', sql, template: 'sql', fields } });
    expect(created.status).toBe(200);

    for (const values of [{ sql: 'select 2 as total' }, { options: { sql: 'select 3 as total' } }, { options: {} }]) {
      const result = await collections.update({ filterByTk: name, values });
      expect(result.status).toBe(403);
      expect((await stored()).get('sql')).toBe(sql);
    }

    const edit = await collections.update({ filterByTk: name, values: { title: 'Totals', sql } });
    expect(edit.status).toBe(200);
    const sync = await agent.resource('sqlCollection').setFields({
      filterByTk: name,
      values: { fields, sources: [], sql: 'select 4 as total', options: { sql: 'select 5 as total' }, title: 'Other' },
    });
    expect(sync.status).toBe(200);
    expect((await stored()).get()).toMatchObject({ title: 'Totals', sql, sources: [] });
    expect((db.getModel(name) as typeof SQLModel).sql).toBe(sql);
  });

  it('keeps existing fields when editing SQL without a field list', async () => {
    const name = 'reportRows';
    const fields = [{ name: 'total', type: 'integer', interface: 'integer' }];
    const created = await agent.resource('collections').create({
      values: { name, sql: 'select 1 as total', template: 'sql', fields },
    });
    expect(created.status).toBe(200);

    const resource = agent.resource('sqlCollection');
    const sync = await resource.setFields({ filterByTk: name, values: { sources: [] } });
    expect(sync.status).toBe(400);
    const sql = 'select 2 as total';
    const edit = await resource.update({ filterByTk: name, values: { sql } });
    expect(edit.status).toBe(200);
    const saved = await db.getRepository('collections').findOne({ filterByTk: name, appends: ['fields'] });
    expect(saved.get('sql')).toBe(sql);
    expect(saved.get('fields').map((field) => field.get('name'))).toEqual(['total']);
    expect(db.getCollection(name).fields.has('total')).toBe(true);
  });

  it('creates and updates SQL collections through collections:apply', async () => {
    const name = 'reportRows';
    const collections = agent.resource('collections');
    const stored = () => db.getRepository('collections').findOne({ filterByTk: name });
    const sql = 'select 1 as total';
    const created = await collections.apply({
      values: { name, template: 'sql', sql, fields: [{ name: 'total', interface: 'integer' }] },
    });
    expect(created.status).toBe(200);
    expect((await stored()).get('sql')).toBe(sql);
    expect((db.getModel(name) as typeof SQLModel).sql).toBe(sql);

    const updatedSQL = 'select 2 as total';
    const edit = await collections.apply({ values: { name, settings: { sql: updatedSQL } } });
    expect(edit.status).toBe(200);
    expect((await stored()).get('sql')).toBe(updatedSQL);
    expect((db.getModel(name) as typeof SQLModel).sql).toBe(updatedSQL);

    const rows = await agent.resource(name).list();
    expect(rows.status).toBe(200);
    expect(rows.body.data).toMatchObject([{ total: 2 }]);

    const rename = await collections.apply({ values: { name, title: 'Totals' } });
    expect(rename.status).toBe(200);
    expect((await stored()).get()).toMatchObject({ title: 'Totals', sql: updatedSQL });
  });

  it('checks the effective SQL before collections:apply creates or updates a collection', async () => {
    const name = 'reportRows';
    const collections = agent.resource('collections');
    const stored = () => db.getRepository('collections').findOne({ filterByTk: name });
    const invalid = 'not a query';
    const create = await collections.apply({ values: { name, template: 'sql', sql: invalid } });
    expect(create.status).toBe(400);
    expect(create.body.errors[0].message).toMatch('Only supports SELECT statements or WITH clauses');
    expect(await stored()).toBeFalsy();

    const sql = 'select 1 as total';
    const created = await collections.apply({ values: { name, template: 'sql', sql } });
    expect(created.status).toBe(200);
    for (const values of [
      { sql: invalid },
      { settings: { sql: invalid } },
      { options: { sql: 'select 3 as total' } },
      { sql: null },
      { options: {} },
    ]) {
      const edit = await collections.apply({ values: { name, ...values } });
      expect(edit.status).toBe(400);
      expect((await stored()).get('sql')).toBe(sql);
      expect((db.getModel(name) as typeof SQLModel).sql).toBe(sql);
    }
  });

  it('should check sql when creating', async () => {
    const res = await agent.resource('collections').create({
      values: {
        name: 'sqlCollection',
        sql: "select pg_read_file('/etc/passwd')",
        template: 'sql',
      },
    });
    expect(res.status).toBe(400);
    expect(res.body.errors[0].message).toMatch('SQL statements contain dangerous keywords');
  });
});
