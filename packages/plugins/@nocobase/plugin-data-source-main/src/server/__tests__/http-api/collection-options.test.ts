/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { MockServer } from '@nocobase/test';
import { createApp } from '..';
import { createCollectionOptionValidator } from '../../collection-options';

describe('collection metadata identifier values', () => {
  const check = createCollectionOptionValidator('postgres');
  const invalid = 'two;parts';

  const samples: [string, Record<string, unknown>][] = [
    ['name', { name: invalid }],
    ['schema', { schema: invalid }],
    ['tableName', { tableName: invalid }],
    ['viewName', { viewName: invalid }],
    ['databaseView', { databaseView: 'public@' + invalid }],
    ['sources[1]', { sources: ['orders', invalid] }],
    ['inherits[1]', { inherits: ['orders', invalid] }],
    ['filterTargetKey[1]', { filterTargetKey: ['id', invalid] }],
    ['titleField', { titleField: invalid }],
    ['sortable.scopeKey', { sortable: { scopeKey: invalid } }],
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
    ['charset', { charset: invalid }],
    ['collate', { collate: invalid }],
    ['repository', { repository: invalid }],
    ['model', { model: invalid }],
    ['settings.options.schema', { settings: { options: { schema: invalid } } }],
    ['options.tableName', { 'options.tableName': invalid }],
    ['fields[0].field', { fields: [{ field: invalid }] }],
    ['fields[0].source', { fields: [{ source: 'orders.' + invalid }] }],
    ['fields[0].foreignKey.name', { fields: [{ foreignKey: { name: invalid } }] }],
    ['fields[0].references.model.tableName', { fields: [{ references: { model: { tableName: invalid } } }] }],
    ['fields[0].reverseField.target', { fields: [{ reverseField: { target: invalid } }] }],
    ['fields[0].children[0].name', { fields: [{ children: [{ name: invalid }] }] }],
    ['fields[0].options.through', { fields: [{ options: { through: invalid } }] }],
  ];

  it.each(samples)('reports the path for %s', (key, input) => {
    expect(check('collections', 'apply', input)).toBe('values.' + key);
  });

  it('validates association identifiers and actions in field endpoints', () => {
    for (const key of [
      'collectionName',
      'name',
      'field',
      'through',
      'target',
      'sourceKey',
      'targetKey',
      'otherKey',
      'foreignKey',
      'as',
      'sortBy',
      'onUpdate',
      'onDelete',
    ]) {
      for (const resource of ['fields', 'collections.fields']) {
        expect(check(resource, 'create', { [key]: invalid })).toBe('values.' + key);
      }
    }
    expect(check('fields', 'apply', { settings: { field: invalid } })).toBe('values.settings.field');
    expect(check('collections', 'apply', {}, invalid)).toBe('filterByTk');
    expect(check('sqlCollection', 'update', { fields: [{ name: invalid }] })).toBe('values.fields[0].name');
  });

  it('rejects malformed single identifiers, including types other than strings', () => {
    for (const input of [' ', 'bad name', 'a;b', 'a"b', 'a\nb', 'a--b', 'a/b', 'a.b', 1, false, [], {}]) {
      for (const key of ['schema', 'tableName', 'viewName']) {
        expect(check('collections', 'create', { [key]: input })).toBe('values.' + key);
      }
    }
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

  it('respects qualified references and does not parse free text or arbitrary plugin objects', () => {
    const values = {
      name: 'monthlySales',
      tableName: 'sales_2026',
      schema: '销售',
      databaseView: 'sales-eu@monthly',
      description: 'a;b',
      title: 'A and B',
      sql: 'select 1 as total',
      model: 'SalesModel',
      repository: 'SalesRepository',
      origin: '@nocobase/plugin-example',
      from: 'dbsync',
      namespace: 'sales',
      dataCategory: 'business',
      isThrough: false,
      underscored: false,
      uiManageable: true,
      dumpRules: { group: 'sales' },
      engine: 'InnoDB',
      charset: 'utf8mb4',
      collate: 'utf8mb4_unicode_ci',
      schemaDelimiter: '.',
      remoteTableName: 'sales-eu.orders',
      sources: ['orders'],
      inherits: ['base', 'parent'],
      filterTargetKey: ['id', 'tenant'],
      indexes: [{ name: 'by_id', fields: ['id', { name: 'tenant', order: 'DESC' }] }],
      fields: [
        {
          name: 'id',
          field: 'id',
          source: 'orders.id',
          onDelete: 'SET NULL',
          defaultValue: invalid,
          uiSchema: { name: invalid },
          validation: { rules: [{ name: invalid }] },
        },
      ],
      settings: { options: { pluginOptions: { tableName: invalid } } },
    };
    expect(check('collections', 'create', { schema: '', view: false, sortable: false })).toBeUndefined();
    expect(check('collections', 'create', { schema: null, template: 'general' })).toBeUndefined();
    const snapshot = JSON.stringify(values);
    expect(check('collections', 'apply', values)).toBeUndefined();
    expect(JSON.stringify(values)).toBe(snapshot);
    expect(check('orders', 'create', { name: invalid })).toBeUndefined();
    expect(check('collections', 'list', { name: invalid })).toBeUndefined();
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
            tableName: 'order_book',
            title: 'A;B',
            description: '字;句',
            inherit: false,
            customLabel: 'x;y',
          },
        });
      expect(created.status).toBe(200);
      const row = await app.db.getRepository('collections').findOne({ filterByTk: name });
      expect(row.get('tableName')).toBe('order_book');
      expect(app.db.getCollection(name).tableName()).toBe('order_book');
      expect(row.get('customLabel')).toBe('x;y');
      expect(row.get('description')).toBe('字;句');
      const api = app.agent().resource('collections');
      const edit = await api.update({ filterByTk: name, values: { ...row.get(), title: 'Orders' } });
      expect(edit.status).toBe(200);
      await row.reload();
      expect(row.get('title')).toBe('Orders');
      expect(row.get('tableName')).toBe('order_book');
      expect(row.get('customLabel')).toBe('x;y');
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
      const values = [{ name: 'firstRow' }, { name: 'nextRow', fields: [{ name: 'company', target: invalid }] }];
      const response = await app.agent().resource('collections').create({ values });
      expect(response.status).toBe(400);
      expect(response.body.errors[0].message).toContain('values[1].fields[0].target');
      for (const { name } of values) {
        expect(app.db.getCollection(name)).toBeUndefined();
        expect(await app.db.getRepository('collections').findOne({ filterByTk: name })).toBeFalsy();
      }
    });
  });
});
