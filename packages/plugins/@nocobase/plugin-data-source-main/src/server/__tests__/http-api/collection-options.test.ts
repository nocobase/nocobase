/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { snakeCase } from '@nocobase/database';
import { isPg, type MockServer } from '@nocobase/test';
import { uid } from '@nocobase/utils';
import { createApp } from '..';
import type { CollectionRepository } from '../../index';
import { createCollectionOptionValidator } from '../../collection-options';

describe('collection metadata identifier values', () => {
  const check = createCollectionOptionValidator('postgres');
  const invalid = 'two;parts';

  const samples: [string, Record<string, unknown>][] = [
    ['schema', { schema: invalid }],
    ['tableName', { tableName: invalid }],
    ['viewName', { viewName: invalid }],
    ['databaseView', { databaseView: 'public@' + invalid }],
    ['sortable.name', { sortable: { name: invalid } }],
    ['updatedAt', { updatedAt: invalid }],
    ['remoteServerName', { remoteServerName: invalid }],
    ['remoteTableName', { remoteTableName: 'sales.' + invalid }],
    ['remoteTableInfo.schema', { remoteTableInfo: { schema: invalid } }],
    ['remoteTableInfo.tableName', { remoteTableInfo: { tableName: invalid } }],
    ['indexes[0].name', { indexes: [{ name: invalid }] }],
    ['indexes[0].fields[0].name', { indexes: [{ fields: [{ name: invalid }] }] }],
    ['indexes[0].fields[0].order', { indexes: [{ fields: [{ name: 'id', order: invalid }] }] }],
    ['indexes[0].using', { indexes: [{ using: invalid }] }],
    ['schemaDelimiter', { schemaDelimiter: invalid }],
    ['engine', { engine: invalid }],
    ['indexes[0].type', { indexes: [{ type: 'R&D' }] }],
    ['charset', { charset: invalid }],
    ['collate', { collate: invalid }],
    ['settings.options.schema', { settings: { options: { schema: invalid } } }],
    ['options.tableName', { 'options.tableName': invalid }],
    ['fields[0].field', { fields: [{ field: invalid }] }],
    ['fields[0].columnName', { fields: [{ columnName: invalid }] }],
    ['fields[0].foreignKey.name', { fields: [{ foreignKey: { name: invalid } }] }],
    ['fields[0].references.model.tableName', { fields: [{ references: { model: { tableName: invalid } } }] }],
    ['fields[0].reverseField.field', { fields: [{ reverseField: { field: invalid } }] }],
    ['fields[0].children[0].columnName', { fields: [{ children: [{ columnName: invalid }] }] }],
    ['fields[0].options.through', { fields: [{ options: { through: invalid } }] }],
  ];

  it.each(samples)('reports the path for %s', (key, input) => {
    expect(check('collections', 'apply', input)).toBe('values.' + key);
  });

  it('validates association identifiers and actions in field endpoints', () => {
    for (const key of [
      'columnName',
      'field',
      'through',
      'sourceKey',
      'targetKey',
      'otherKey',
      'foreignKey',
      'onUpdate',
      'onDelete',
    ]) {
      for (const resource of ['fields', 'collections.fields']) {
        expect(check(resource, 'create', { [key]: invalid })).toBe('values.' + key);
      }
    }
    expect(check('fields', 'apply', { settings: { field: invalid } })).toBe('values.settings.field');
    expect(check('sqlCollection', 'update', { fields: [{ field: invalid }] })).toBe('values.fields[0].field');
    expect(check('sqlCollection', 'setFields', { fields: [{ name: 'total-' }] })).toBeUndefined();
    expect(check('sqlCollection', 'setFields', { fields: [{ field: invalid }] })).toBe('values.fields[0].field');
    expect(check('sqlCollection', 'setFields', { fields: [], sources: ['sales[0]'] })).toBeUndefined();
  });

  it('rejects malformed single identifiers, including types other than strings', () => {
    for (const input of [' ', ' a', 'b ', 'a;b', 'a"b', 'a\nb', 'a--b', 'a/b', 'a.b', 1, false, [], {}]) {
      for (const key of ['schema', 'tableName', 'viewName']) {
        expect(check('collections', 'create', { [key]: input })).toBe('values.' + key);
      }
    }
  });

  it('checks the stored name of a field index independently of its other options', () => {
    const index = { name: 'SKU @Shop' };
    const validate = (value: object) => check('fields', 'update', { index: value }, { index });
    expect(validate(index)).toBeUndefined();
    expect(validate({ name: 'New @Shop' })).toBe('values.index.name');
    expect(validate({ ...index, using: invalid })).toBe('values.index.using');
  });

  it('leaves application paths and display options to their owners', () => {
    const values = {
      fieldSort: ['-createdAt'],
      filterTargetKey: 'keys[0]',
      titleField: 'info[0].title',
      sortBy: '',
      fields: [{ type: 'hasMany', sortBy: '-scores[0].points', targetTitleField: 'profile[0].label' }],
    };
    expect(check('collections', 'create', values)).toBeUndefined();
  });

  it('checks the effective apply values without changing the input', () => {
    const input = {
      tableName: 'sales',
      settings: { tableName: invalid, fields: [{ field: invalid }] },
      fields: [{ field: 'total', settings: { field: invalid } }],
    };
    const snapshot = JSON.stringify(input);
    expect(check('collections', 'apply', input)).toBeUndefined();
    expect(JSON.stringify(input)).toBe(snapshot);
    expect(check('collections', 'apply', { ...input, schema: invalid })).toBe('values.schema');
    expect(check('collections', 'apply', { settings: { tableName: invalid } })).toBe('values.settings.tableName');
  });

  it('only interprets settings as modeling overrides in apply actions', () => {
    const settings = { name: 'Daily report', tableName: invalid, field: invalid };
    const field = { name: 'label', settings, interface: '@example/input@2', type: 'custom type' };
    const values = {
      settings,
      fields: [field],
      origin: '@example/plugin@1.2.3',
      from: 'file import',
      model: 'Plugin Model',
      repository: 'Plugin Repository',
      template: 'custom template',
    };
    for (const action of ['create', 'update', 'firstOrCreate', 'updateOrCreate']) {
      expect(check('collections', action, values)).toBeUndefined();
      expect(check('collections.fields', action, field)).toBeUndefined();
    }
    expect(check('collections', 'apply', { fields: [{ settings: { field: invalid } }] })).toBe(
      'values.fields[0].settings.field',
    );
    expect(check('collections', 'apply', { settings: { fields: [{ settings: { field: invalid } }] } })).toBe(
      'values.settings.fields[0].settings.field',
    );
    expect(check('collections', 'create', { options: { settings } })).toBeUndefined();
    expect(check('fields', 'apply', { settings: { field: invalid } })).toBe('values.settings.field');
  });

  it('checks identifier length in the units used by each dialect', () => {
    const create = (dialect: string, name: string) =>
      createCollectionOptionValidator(dialect)('collections', 'create', { tableName: name });
    expect(create('postgres', '字'.repeat(21))).toBeUndefined();
    expect(create('postgres', '字'.repeat(22))).toBe('values.tableName');
    for (const dialect of ['mysql', 'mariadb']) {
      expect(create(dialect, '字'.repeat(64))).toBeUndefined();
      expect(create(dialect, '字'.repeat(65))).toBe('values.tableName');
    }
  });

  it('accepts physical names and leaves SQL, defaults and plugin metadata untouched', () => {
    const values = {
      tableName: 'R&D Items #1',
      schema: '销售',
      viewName: 'Totals (archive)',
      databaseView: 'public@Totals (archive)',
      remoteTableName: 'public.R&D Orders #1',
      remoteTableInfo: { schema: 'public', tableName: 'R&D Orders #1' },
      indexes: [{ name: 'Retail #SKU', fields: ['id', { name: 'tenant', order: 'DESC' }] }],
      fields: [{ name: 'price', field: 'Price %', defaultValue: invalid, uiSchema: { name: invalid } }],
      sql: 'select 1 as total',
      settings: { options: { pluginOptions: { tableName: invalid } } },
    };
    expect(check('collections', 'apply', values)).toBeUndefined();
    for (const schemaDelimiter of ['', '.', '_', '__']) {
      expect(check('collections', 'create', { schemaDelimiter })).toBeUndefined();
    }
    for (const token of ['a#b', 'a+b']) {
      expect(check('collections', 'create', { engine: token })).toBe('values.engine');
    }
    expect(check('collections', 'create', { schema: '', view: false, sortable: false })).toBeUndefined();
    expect(check('collections', 'create', { schema: null, template: 'general' })).toBeUndefined();
    expect(check('orders', 'create', { tableName: invalid })).toBeUndefined();
    expect(check('collections', 'list', { tableName: invalid })).toBeUndefined();
  });

  describe('HTTP contract', () => {
    let app: MockServer;
    beforeEach(async () => {
      app = await createApp();
    });
    afterEach(async () => {
      await app.destroy();
    });

    it('accepts a legal physical table name, custom options and human-readable text', async () => {
      const name = 'orderBook';
      const created = await app
        .agent()
        .resource('collections')
        .create({
          values: {
            name,
            tableName: 'Order Book',
            origin: '@example/orders@1.2.3',
            from: 'import file',
            settings: { name: 'Daily report' },
            title: 'A;B',
            description: '字;句',
            inherit: false,
            customLabel: 'x;y',
          },
        });
      expect(created.status).toBe(200);
      const row = await app.db.getRepository('collections').findOne({ filterByTk: name });
      expect(row.get('tableName')).toBe('Order Book');
      const collection = app.db.getCollection(name);
      expect(collection.tableName()).toBe(collection.underscored ? snakeCase('Order Book') : 'Order Book');
      expect(row.get('customLabel')).toBe('x;y');
      expect(row.get('description')).toBe('字;句');
      const api = app.agent().resource('collections');
      const edit = await api.update({ filterByTk: name, values: { ...row.get(), title: 'Orders' } });
      expect(edit.status).toBe(200);
      await row.reload();
      expect(row.get('title')).toBe('Orders');
      expect(row.get('tableName')).toBe('Order Book');
      expect(row.get('origin')).toBe('@example/orders@1.2.3');
      expect(row.get('from')).toBe('import file');
      expect(row.get('settings')).toEqual({ name: 'Daily report' });
      expect(row.get('customLabel')).toBe('x;y');
    });

    it('preserves existing field names and custom field options', async () => {
      const name = 'orderLines';
      const api = app.agent().resource('collections');
      expect((await api.create({ values: { name } })).status).toBe(200);
      const fields = app.agent().resource('collections.fields', name);
      const values = { name: 'product-', type: 'string', field: 'Product Name', settings: { name: 'Display label' } };
      expect((await fields.create({ values })).status).toBe(200);
      const saved = await app.db
        .getRepository('fields')
        .findOne({ filter: { collectionName: name, name: values.name } });
      expect(saved.get('settings')).toEqual(values.settings);
      expect(saved.get('field')).toBe(values.field);
    });

    it.each([false, true])('preserves legacy mappings after reloading (replace options: %s)', async (replace) => {
      const name = 'oldCatalog';
      const tableName = 'Catalog @1';
      const field = 'Price @1';
      const repo = app.db.getRepository<CollectionRepository>('collections');
      const row = await repo.create({
        values: { name, tableName, title: 'Original', fields: [{ name: 'label', type: 'string', field }] },
        context: {},
      });
      const records = app.agent().resource(name);
      expect((await records.create({ values: { id: 1, label: 'Green' } })).status).toBe(200);
      const collections = app.agent().resource('collections');
      const fields = app.agent().resource('collections.fields', name);
      const values = { title: 'Edited', ...(replace && { options: { simplePaginate: true } }), tableName };
      const edit = { description: 'Edited', ...(replace && { options: { custom: true } }), field };
      expect((await collections.update({ filterByTk: name, values })).status).toBe(200);
      expect((await fields.update({ filterByTk: 'label', values: edit })).status).toBe(200);
      for (const change of [{ tableName: invalid }, { schema: invalid }]) {
        const result = await collections.update({
          filterByTk: name,
          values: { ...values, ...change, title: 'Rejected' },
        });
        expect(result.status).toBe(400);
        expect(result.body.errors[0].message).toContain('values.' + Object.keys(change)[0]);
      }
      await row.reload();
      const column = await app.db.getRepository('fields').findOne({ filter: { collectionName: name, name: 'label' } });
      expect(row.get()).toMatchObject({ title: 'Edited', tableName, ...(replace && { simplePaginate: true }) });
      expect(column.get()).toMatchObject({ description: 'Edited', field, ...(replace && { custom: true }) });
      app.db.removeCollection(name);
      await repo.load({ filter: { name } });
      const read = await records.list({ paginate: false });
      expect(read.status).toBe(200);
      expect(read.body.data[0].label).toBe('Green');
    });

    it('keeps unchanged index names and delimiters when editing a title', async () => {
      const name = 'legacyShop';
      const indexes = [{ name: 'Retail @SKU', fields: ['sku'] }];
      const values = { name, schemaDelimiter: '~', indexes, fields: [{ type: 'string', name: 'sku' }] };
      const row = await app.db.getRepository('collections').create({ values, context: {} });
      const api = app.agent().resource('collections');
      const edit = { filterByTk: name, values: { title: 'Shop', schemaDelimiter: '~', indexes } };
      expect((await api.update(edit)).status).toBe(200);
      const changed = [{ name: 'Other @SKU', fields: ['sku'] }];
      expect((await api.update({ filterByTk: name, values: { indexes: changed } })).status).toBe(400);
      await row.reload();
      expect(row.get()).toMatchObject(edit.values);
    });

    it('matches an unchanged table mapping by unique name or primary key only', async () => {
      const name = 'legacyOrders';
      const tableName = 'Orders @West';
      const row = await app.db.getRepository('collections').create({ values: { name, tableName }, context: {} });
      const api = app.agent().resource('collections');
      const key = row.get('key');
      const params = { filterKeys: ['key'], values: { key, name, tableName, title: 'Updated' } };
      expect((await api.update({ filter: { name }, values: { tableName, title: 'Edited' } })).status).toBe(200);
      expect((await api.update({ filter: { key }, values: { tableName, title: 'Edited' } })).status).toBe(200);
      expect((await api.firstOrCreate(params)).status).toBe(200);
      await row.reload();
      expect(row.get('title')).toBe('Edited');
      expect((await api.updateOrCreate(params)).status).toBe(200);
      expect((await api.update({ filter: { title: 'Updated' }, values: { tableName } })).status).toBe(400);
      expect((await api.updateOrCreate({ ...params, values: { ...params.values, key: uid() } })).status).toBe(400);
      await row.reload();
      expect(row.get()).toMatchObject(params.values);
    });

    it('accepts only the same stored mapping through wrappers, apply and field sync', async () => {
      const name = 'legacyInventory';
      const tableName = 'Inventory @1';
      const field = { name: 'qty', type: 'integer', interface: 'integer', field: 'Quantity @1' };
      await app.db.getRepository('collections').create({ values: { name, tableName, fields: [field] }, context: {} });
      const api = app.agent().resource('collections');
      for (const values of [{ options: { tableName } }, { 'options.tableName': tableName }]) {
        expect((await api.update({ filterByTk: name, values })).status).toBe(200);
      }
      expect(
        (await api.apply({ values: { name, settings: { tableName }, title: 'Stock', verify: false } })).status,
      ).toBe(200);
      const update = { filterKeys: ['name'], values: { name, tableName, title: 'Available' } };
      expect((await api.updateOrCreate(update)).status).toBe(200);
      const definition = { ...field, collectionName: name, description: 'Number of items' };
      expect((await app.agent().resource('fields').apply({ values: definition })).status).toBe(200);
      expect((await api.apply({ values: { name, tableName, fields: [field], verify: false } })).status).toBe(200);
      const sync = (fields: (typeof field & { description?: string })[]) =>
        api.setFields({ filterByTk: name, values: { fields } });
      expect((await sync([{ ...field, description: 'Total' }])).status).toBe(200);
      expect((await sync([field, { ...field, name: 'other' }])).status).toBe(400);
      expect((await sync([{ ...field, field: 'Quantity @2' }])).status).toBe(400);
      expect((await api.update({ filterByTk: name, values: { options: { tableName: 'Inventory @2' } } })).status).toBe(
        400,
      );
      expect((await api.create({ values: { name: 'anotherInventory', tableName } })).status).toBe(400);
      const row = await app.db.getRepository('collections').findOne({ filterByTk: name });
      expect(row.get('tableName')).toBe(tableName);
      expect(row.get('title')).toBe('Available');
      expect(app.db.getCollection(name).getField('other')).toBeUndefined();
    });

    it.runIf(isPg())('uses an existing schema and view with spaces and punctuation', async () => {
      const schema = 'Sales ' + uid(6);
      const viewName = 'R&D Totals (profit+loss)';
      const db = app.db.sequelize;
      await db.createSchema(schema, {});
      try {
        const view = app.db.utils.quoteTable(app.db.utils.addSchema(viewName, schema));
        await db.query(`CREATE VIEW ${view} AS SELECT 42 AS id`);
        const name = 'monthlyReport';
        const response = await app
          .agent()
          .resource('collections')
          .create({
            values: {
              name,
              template: 'view',
              view: true,
              schema,
              viewName,
              databaseView: schema + '@' + viewName,
              autoGenId: false,
              fields: [{ name: 'id', type: 'integer', primaryKey: true }],
            },
          });
        expect(response.status).toBe(200);
        expect((await app.db.getCollection(name).repository.findOne()).get('id')).toBe(42);
      } finally {
        await db.dropSchema(schema, {});
      }
    });

    it('validates creation including apply, wrappers and compound actions before saving', async () => {
      const api = app.agent().resource('collections');
      const name = 'invalidMetadata';
      const create = await api.create({ values: { name, tableName: invalid } });
      expect(create.status).toBe(400);
      expect(create.body.errors[0].message).toContain('values.tableName');
      expect(create.body.errors[0].message).not.toContain(invalid);
      expect((await api.create({ values: { name, schema: invalid } })).status).toBe(400);
      expect((await api.apply({ values: { name, settings: { options: { schema: invalid } } } })).status).toBe(400);
      const params = { filterKeys: ['name'], values: { name, options: { tableName: invalid } } };
      expect((await api.firstOrCreate(params)).status).toBe(400);
      expect((await api.updateOrCreate(params)).status).toBe(400);
      expect(app.db.getCollection(name)).toBeUndefined();
      expect(await app.db.getRepository('collections').findOne({ filterByTk: name })).toBeFalsy();
    });

    it('does not apply a partial update or replace fields when a nested identifier is invalid', async () => {
      const name = 'orderNotes';
      const api = app.agent().resource('collections');
      const created = await api.create({
        values: { name, title: 'Original', fields: [{ name: 'note', type: 'string' }] },
      });
      expect(created.status).toBe(200);
      const update = await api.update({ filterByTk: name, values: { title: 'Changed', schema: invalid } });
      expect(update.status).toBe(400);
      const set = await api.setFields({ filterByTk: name, values: { fields: [{ name: 'note', field: invalid }] } });
      expect(set.status).toBe(400);
      const add = await app
        .agent()
        .resource('fields')
        .apply({
          values: { collectionName: name, name: 'extra', interface: 'input', settings: { field: invalid } },
        });
      expect(add.status).toBe(400);
      const row = await app.db.getRepository('collections').findOne({ filterByTk: name });
      expect(row.get('title')).toBe('Original');
      expect(app.db.getCollection(name).getField('note')).toBeDefined();
      expect(app.db.getCollection(name).getField('extra')).toBeUndefined();
    });

    it('preflights all rows in a create batch', async () => {
      const values = [{ name: 'firstRow' }, { name: 'nextRow', fields: [{ name: 'company', field: invalid }] }];
      const response = await app.agent().resource('collections').create({ values });
      expect(response.status).toBe(400);
      expect(response.body.errors[0].message).toContain('values[1].fields[0].field');
      for (const { name } of values) {
        expect(app.db.getCollection(name)).toBeUndefined();
        expect(await app.db.getRepository('collections').findOne({ filterByTk: name })).toBeFalsy();
      }
    });
  });
});
