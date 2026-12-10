/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Database } from '@nocobase/database';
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

  it('accepts empty SQL placeholders on ordinary collections and rejects queries on non-SQL templates', async () => {
    const collections = agent.resource('collections');
    const repo = db.getRepository('collections');
    const sql = 'select 1 as total';
    for (const action of ['create', 'apply']) {
      for (const [index, placeholder] of [null, ''].entries()) {
        const name = `plain_${action}_${index}`;
        const result = await collections[action]({ values: { name, template: 'general', sql: placeholder } });
        expect(result.status).toBe(200);
        expect((await repo.findOne({ filterByTk: name })).get('sql')).toBeFalsy();
      }
      for (const [index, definition] of [{ sql }, { template: 'general', sql }, { template: 'tree', sql }].entries()) {
        const name = `wrongType_${action}_${index}`;
        const result = await collections[action]({ values: { name, ...definition } });
        expect(result.status).toBe(400);
        expect(await repo.findOne({ filterByTk: name })).toBeFalsy();
      }
    }

    const batch = await collections.create({
      values: [
        { name: 'firstPlain', template: 'general', sql: null },
        { name: 'secondPlain', template: 'general', sql },
      ],
    });
    expect(batch.status).toBe(400);
    expect(db.hasCollection('firstPlain')).toBe(false);
    expect(await repo.findOne({ filterByTk: 'firstPlain' })).toBeFalsy();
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

  it('edits ordinary options with or without an explicit SQL query', async () => {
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
    expect((await stored()).get()).toMatchObject({ sql, note: 'Q1', label: 'Quarterly', template: 'sql' });
    expect((await edit({ 'options.note': 'Q2' })).status).toBe(200);
    expect((await stored()).get()).toMatchObject({ sql, note: 'Q2' });

    const updatedSQL = 'select 3 as total';
    expect((await edit({ options: { label: 'Updated' }, sql: updatedSQL })).status).toBe(200);
    expect((await edit({ 'options.sql': 'select 4 as total', 'options.note': 'discard' })).status).toBe(400);
    expect((await edit({ sql: 'not a query', options: { note: 'discard' } })).status).toBe(400);
    expect((await stored()).get()).toMatchObject({ sql: updatedSQL, note: 'Q2', label: 'Updated' });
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
