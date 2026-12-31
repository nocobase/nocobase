/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { MockServer } from '@nocobase/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MODELS } from '../../common/constants';
import { flattenFields } from '../../common/fields';
import type { AdminField, Issue } from '../../common/types';
import {
  type Agent,
  configure,
  createApp,
  createForm,
  createItem,
  publish,
  publishForm,
  type TestField,
  visit,
} from './helpers';

const { subForm, subTable } = MODELS;
const select = { fieldNames: { label: 'name' } };
const LINES: TestField = {
  name: 'lines',
  use: subTable,
  inner: [
    { name: 'lines.name', required: true },
    { name: 'lines.quantity', use: 'NumberFieldModel' },
    { name: 'lines.product', use: 'RecordSelectFieldModel', select },
  ],
};
const ALL: TestField[] = [
  { name: 'title' },
  { name: 'customer', use: subForm, inner: [{ name: 'customer.name' }] },
  { name: 'invoice', use: subForm, inner: [{ name: 'invoice.name' }] },
  LINES,
  { name: 'labels', use: subTable, inner: [{ name: 'labels.name' }] },
];

describe('sub-forms and sub-tables', () => {
  let app: MockServer;
  let admin: Agent;
  let key: string;
  let product: number;
  let hidden: number;

  const errorOf = (response: { body: { errors?: { code: string; fields?: object }[] } }) => response.body.errors?.[0];
  const rowsOf = async (name: string, options: object = {}) =>
    (await app.db.getRepository(name).find({ sort: ['id'], ...options })).map((row: { toJSON(): object }) =>
      row.toJSON(),
    );
  const form = (fields: TestField[], extra = {}) => publishForm(app, admin, fields, extra, 'orders');
  const issuesOf = async (fields: TestField[]): Promise<Issue[]> => {
    await configure(app, key, { items: fields.map((field) => createItem(field)) }, 'orders');
    return (await admin.get(`/publicFormsV2:get/${key}`)).body.data.issues;
  };

  beforeAll(async () => {
    ({ app, admin } = await createApp());
    const text = (name: string, extra = {}) => ({
      name,
      type: 'string',
      interface: 'input',
      uiSchema: { title: name },
      ...extra,
    });
    const to = (name: string, type: string, ui: string, target: string, extra: object) => ({
      name,
      type,
      interface: ui,
      target,
      uiSchema: { title: name },
      ...extra,
    });
    const count = (name: string) => ({ name, type: 'integer', interface: 'integer', uiSchema: { title: name } });
    const create = async (values: object) => {
      const { status, body } = await admin.resource('collections').create({ values });
      expect([status, body.errors]).toEqual([200, undefined]);
    };
    await create({ name: 'products', title: 'Products', fields: [text('name'), text('cost')] });
    await create({
      name: 'customers',
      title: 'Customers',
      createdBy: true,
      fields: [text('name'), text('code'), count('staff')],
    });
    await create({ name: 'invoices', fields: [text('name'), count('copies')] });
    await create({ name: 'labels', fields: [text('name'), text('note'), count('rank')] });
    await create({ name: 'codes', fields: [text('code', { unique: true }), text('name')] });
    await create({
      name: 'lines',
      title: 'Lines',
      fields: [
        text('name'),
        text('remark'),
        { name: 'quantity', type: 'integer', interface: 'integer', uiSchema: { title: 'quantity' } },
        { name: 'body', type: 'text', interface: 'richText', uiSchema: { title: 'body' } },
        to('product', 'belongsTo', 'm2o', 'products', { foreignKey: 'product_id', targetKey: 'id' }),
        to('photos', 'belongsToMany', 'attachment', 'attachments', {
          through: 'lines_photos',
          foreignKey: 'line_id',
          otherKey: 'file_id',
          targetKey: 'id',
        }),
      ],
    });
    await create({
      name: 'orders',
      title: 'Orders',
      fields: [
        text('title'),
        count('total'),
        to('customer', 'belongsTo', 'm2o', 'customers', { foreignKey: 'customer_id', targetKey: 'id' }),
        to('invoice', 'hasOne', 'oho', 'invoices', { foreignKey: 'order_id', sourceKey: 'id' }),
        to('lines', 'hasMany', 'o2m', 'lines', { foreignKey: 'order_id', sourceKey: 'id', targetKey: 'id' }),
        to('labels', 'belongsToMany', 'm2m', 'labels', {
          through: 'orders_labels',
          foreignKey: 'order_id',
          otherKey: 'label_id',
          targetKey: 'id',
        }),
        to('coded', 'belongsToMany', 'm2m', 'codes', {
          through: 'orders_codes',
          foreignKey: 'order_id',
          otherKey: 'code_id',
          targetKey: 'code',
        }),
        to('owner', 'belongsTo', 'm2o', 'users', { foreignKey: 'owner_id', targetKey: 'id' }),
        to('members', 'hasMany', 'o2m', 'users', { foreignKey: 'order_id', sourceKey: 'id', targetKey: 'id' }),
      ],
    });
    await admin.resource('collections.fields', 'lines').create({
      values: to('order', 'belongsTo', 'm2o', 'orders', { foreignKey: 'order_id', targetKey: 'id' }),
    });
    const products = await app.db.getRepository('products').create({ values: [{ name: 'Pump' }, { name: 'Hidden' }] });
    [product, hidden] = products.map((item: { get(name: string): number }) => item.get('id'));
    key = await createForm(admin, 'orders');
  });

  afterAll(async () => {
    await app?.destroy();
  });

  it('offers the fields of related records, except for keys, files, the way back and further levels', async () => {
    const { fields } = (await admin.get(`/publicFormsV2:fields/${key}`)).body.data as { fields: AdminField[] };
    const paths = flattenFields(fields).map(({ path }) => path);
    const inside = (name: string) => paths.filter((path) => path.startsWith(`${name}.`)).sort();
    expect(inside('lines')).toEqual(['lines.name', 'lines.product', 'lines.quantity', 'lines.remark']);
    expect(inside('customer')).toEqual(['customer.code', 'customer.name', 'customer.staff']);
    expect(inside('labels')).toEqual(['labels.name', 'labels.note', 'labels.rank']);
    const kinds = Object.fromEntries(fields.map((field) => [field.name, [field.kind, field.nested?.multiple]]));
    expect(kinds).toMatchObject({
      customer: ['relation', false],
      invoice: ['relation', false],
      lines: ['relation', true],
      labels: ['relation', true],
      // Records are linked by a value that visitors would enter.
      coded: ['relation', undefined],
      owner: ['relation', undefined],
    });
    expect(kinds.members).toBeUndefined();
    expect(JSON.stringify(fields)).not.toContain('"nested":{"target":"users"');
  });

  it('accepts zero as a number everywhere', async () => {
    const number = (name: string): TestField => ({ name, use: 'NumberFieldModel' });
    const visitor = await visit(
      app,
      await form([
        number('total'),
        { name: 'customer', use: subForm, inner: [number('customer.staff')] },
        { name: 'invoice', use: subForm, inner: [number('invoice.copies')] },
        { name: 'lines', use: subTable, inner: [number('lines.quantity')] },
        { name: 'labels', use: MODELS.subFormList, inner: [number('labels.rank')] },
      ]),
    );
    for (const zero of [0, '0']) {
      const response = await visitor.submit({
        total: zero,
        customer: { staff: zero },
        invoice: { copies: zero },
        lines: [{ quantity: zero }],
        labels: [{ rank: zero }],
      });
      expect([response.status, errorOf(response)]).toEqual([200, undefined]);
      const [order] = await rowsOf('orders', {
        sort: ['-id'],
        limit: 1,
        appends: ['customer', 'invoice', 'lines', 'labels'],
      });
      expect(order).toMatchObject({
        total: 0,
        customer: { staff: 0 },
        invoice: { copies: 0 },
        lines: [{ quantity: 0 }],
        labels: [{ rank: 0 }],
      });
    }
  });

  it('creates the related records together with the record', async () => {
    const visitor = await visit(app, await form(ALL));
    const response = await visitor.submit({
      title: 'A',
      customer: { name: 'Ann' },
      invoice: { name: 'I-1' },
      lines: [{ name: 'one', quantity: 2, product: String(product) }, { name: 'two' }],
      labels: [{ name: 'red' }, { name: 'blue' }],
    });
    expect(response.status).toBe(200);
    const [order] = await rowsOf('orders', {
      filter: { title: 'A' },
      appends: ['customer', 'invoice', 'lines', 'lines.product', 'labels'],
    });
    expect(order).toMatchObject({ customer: { name: 'Ann' }, invoice: { name: 'I-1' } });
    expect(order).toMatchObject({ customer: { createdById: null } });
    const byName = (a: { name: string }, b: { name: string }) => (a.name < b.name ? -1 : 1);
    expect([...order.lines].sort(byName)).toMatchObject([
      { name: 'one', quantity: 2, product: { name: 'Pump' } },
      { name: 'two', quantity: null, product: null },
    ]);
    expect(order.labels.map(({ name }: { name: string }) => name).sort()).toEqual(['blue', 'red']);
  });

  it('never changes or links records that exist, whatever is sent', async () => {
    const existing = await app.db.getRepository('orders').create({
      values: {
        title: 'Existing',
        customer: { name: 'Bob' },
        invoice: { name: 'I-0' },
        lines: [{ name: 'old' }],
        labels: [{ name: 'green' }],
      },
    });
    const orderId = existing.get('id');
    const snapshot = () =>
      rowsOf('orders', { filter: { id: orderId }, appends: ['customer', 'invoice', 'lines', 'labels'] });
    const [before] = await snapshot();
    const ids = { customer: before.customer.id, invoice: before.invoice.id, line: before.lines[0].id };
    const visitor = await visit(app, await form(ALL));
    const { status } = await visitor.submit({
      title: 'B',
      customer: { id: ids.customer, name: 'changed' },
      invoice: { id: ids.invoice, order_id: orderId, name: 'changed' },
      lines: [
        { id: ids.line, __is_stored__: true, name: 'changed', remark: 'x', order_id: orderId, order: { id: orderId } },
      ],
      labels: [{ id: before.labels[0].id, name: 'changed', orders_labels: { order_id: orderId } }],
    });
    expect(status).toBe(200);
    expect(await snapshot()).toEqual([before]);
    const [created] = await rowsOf('orders', { filter: { title: 'B' }, appends: ['customer', 'invoice', 'lines'] });
    expect(created.customer.id).not.toBe(ids.customer);
    expect(created.lines).toMatchObject([{ name: 'changed', remark: null }]);
    expect(created.lines[0].id).not.toBe(ids.line);

    for (const values of [
      { customer: ids.customer },
      { customer: [ids.customer] },
      { invoice: String(ids.invoice) },
      { lines: [ids.line] },
      { lines: ids.line },
      { lines: { name: 'x' } },
      { lines: [[{ name: 'x' }]] },
      { labels: [null] },
    ]) {
      const [name] = Object.keys(values);
      expect(errorOf(await visitor.submit({ title: 'C', ...values }))?.fields).toEqual({ [name]: 'INVALID' });
    }
    expect(await rowsOf('orders', { filter: { title: 'C' } })).toEqual([]);
  });

  it('checks every row like the form itself and names the row', async () => {
    const filter = { logic: '$and', items: [{ path: 'name', operator: '$ne', value: 'Hidden' }] };
    const inner = [
      { name: 'lines.name', required: true },
      { name: 'lines.quantity', use: 'NumberFieldModel' },
      { name: 'lines.product', use: 'RecordSelectFieldModel', select: { ...select, dataScope: { filter } } },
    ];
    const visitor = await visit(app, await form([{ name: 'title' }, { ...LINES, inner, rows: 3 }]));
    const lines = [{ name: 'ok', product: String(product) }, { quantity: 1.5 }, { name: 'x', product: String(hidden) }];
    expect(errorOf(await visitor.submit({ title: 'D', lines }))?.fields).toEqual({
      'lines.1.name': 'REQUIRED',
      'lines.1.quantity': 'INVALID',
      'lines.2.product': 'OPTION_UNAVAILABLE',
    });
    const rows = Array.from({ length: 4 }, () => ({ name: 'x' }));
    expect(errorOf(await visitor.submit({ title: 'D', lines: rows }))?.fields).toEqual({ lines: 'TOO_MANY' });
    expect(await rowsOf('orders', { filter: { title: 'D' } })).toEqual([]);

    const options = await visitor.options('lines.product');
    expect(options.body.data).toEqual([{ value: product, label: 'Pump' }]);
    for (const name of ['lines', 'lines.name', 'lines.product.name', 'product', 'customer']) {
      expect((await visitor.options(name)).status).toBe(400);
    }
  });

  it('requires what is required inside of a sub-form, even when the sub-form is missing', async () => {
    const customer = { name: 'customer', use: subForm, inner: [{ name: 'customer.name', required: true }] };
    const visitor = await visit(app, await form([{ name: 'title' }, customer]));
    for (const values of [{}, { customer: {} }, { customer: '' }, { customer: { name: '' } }]) {
      expect(errorOf(await visitor.submit({ title: 'E', ...values }))?.fields).toEqual({ 'customer.name': 'REQUIRED' });
    }
  });

  it('creates nothing for empty rows and an empty sub-form', async () => {
    const required = { name: 'labels', use: subTable, required: true, inner: [{ name: 'labels.name' }] };
    const visitor = await visit(app, await form([ALL[0], ALL[1], required]));
    const count = await app.db.getRepository('customers').count();
    expect(errorOf(await visitor.submit({ title: 'F', labels: [{}] }))?.fields).toEqual({ labels: 'REQUIRED' });
    expect((await visitor.submit({ title: 'F', customer: {}, labels: [{}, { name: 'x' }] })).status).toBe(200);
    expect(await app.db.getRepository('customers').count()).toBe(count);
    const [order] = await rowsOf('orders', { filter: { title: 'F' }, appends: ['labels'] });
    expect(order.labels).toHaveLength(1);
  });

  it('writes everything or nothing', async () => {
    await admin.resource('collections.fields', 'labels').update({
      filterByTk: 'note',
      values: { validation: { type: 'string', rules: [{ key: 'r', name: 'max', args: { limit: 3 } }] } },
    });
    const count = await app.db.getRepository('lines').count();
    const labels = { name: 'labels', use: subTable, inner: [{ name: 'labels.note' }] };
    const visitor = await visit(app, await form([ALL[0], LINES, labels]));
    const values = { title: 'G', lines: [{ name: 'x' }], labels: [{ note: 'too long' }] };
    expect((await visitor.submit(values)).status).toBe(400);
    expect(await rowsOf('orders', { filter: { title: 'G' } })).toEqual([]);
    expect(await app.db.getRepository('lines').count()).toBe(count);
  });

  it('shows visitors nothing about the related collections', async () => {
    const visitor = await visit(app, await form([{ name: 'title' }, LINES]));
    const { data } = (await visitor.open()).body;
    expect(JSON.stringify(data)).not.toMatch(/orders|products|order_id|product_id|remark|cost|photos/);
    expect(data.form.collections.map(({ name }: { name: string }) => name)).toEqual([
      'form',
      'lines__records',
      'lines/product__options',
    ]);
    expect(data.form.fields[1]).toMatchObject({
      kind: 'nested',
      nested: { multiple: true, fields: [{ name: 'name' }, { name: 'quantity' }, { name: 'product' }] },
    });
    const item = data.form.form.subModels.grid.subModels.items[1];
    expect(item.stepParams.publicFormsV2Settings).toEqual({ rows: { maxRows: 20 } });
    expect(item.subModels.field.subModels.columns.map(({ use }: { use: string }) => use)).toEqual(
      Array(3).fill(MODELS.column),
    );
  });

  it.each<[string, TestField, Partial<Issue>]>([
    ['an empty sub-table', { name: 'lines', use: subTable, inner: [] }, { code: 'NO_SUB_FIELDS', field: 'lines' }],
    [
      'the native component',
      { name: 'lines', use: 'SubTableFieldModel', inner: LINES.inner },
      { code: 'COMPONENT', field: 'lines' },
    ],
    ['a sub-table for one record', { name: 'customer', use: subTable, inner: [] }, { code: 'COMPONENT' }],
    ['new users', { name: 'owner', use: subForm, inner: [{ name: 'owner.nickname' }] }, { code: 'COMPONENT' }],
    ['new members', { name: 'members', use: subTable, inner: [] }, { code: 'FIELD_UNAVAILABLE' }],
    ['records with a key of their own', { name: 'coded', use: subTable, inner: [] }, { code: 'COMPONENT' }],
    [
      'files in a sub-table',
      { ...LINES, inner: [{ name: 'lines.photos', use: 'UploadFieldModel' }] },
      { code: 'FIELD_UNAVAILABLE', field: 'lines.photos' },
    ],
    [
      'foreign keys',
      { ...LINES, inner: [{ name: 'lines.order_id', use: 'NumberFieldModel' }] },
      { code: 'FIELD_UNAVAILABLE' },
    ],
    [
      'the relation that leads back',
      { ...LINES, inner: [{ name: 'lines.order', use: 'RecordSelectFieldModel', select }] },
      { code: 'FIELD_UNAVAILABLE' },
    ],
    [
      'a second level',
      { ...LINES, inner: [{ name: 'lines.product', use: subForm, inner: [{ name: 'lines.product.cost' }] }] },
      { code: 'COMPONENT', field: 'lines.product' },
    ],
    ['fields from elsewhere', { ...LINES, inner: [{ name: 'title' }] }, { code: 'FIELD_UNAVAILABLE', field: 'title' }],
    [
      'code in a sub-table',
      { ...LINES, inner: [{ name: 'lines.name', itemUse: 'TableJSFieldItemModel' }] },
      { code: 'CODE' },
    ],
    [
      'required columns that nobody can fill in',
      {
        ...LINES,
        inner: [
          {
            name: 'lines.name',
            item: { subTableColumnSettings: { pattern: { pattern: 'disabled' }, required: { required: true } } },
          },
        ],
      },
      { code: 'READ_ONLY', field: 'lines.name' },
    ],
  ])('refuses %s', async (_name, field, issue) => {
    expect(await issuesOf([field])).toContainEqual(expect.objectContaining({ level: 'error', ...issue }));
    expect(errorOf(await publish(admin, key))?.code).toBe('INVALID_DEFINITION');
  });

  it('asks before the nicknames of users in a sub-table become public', async () => {
    await admin.resource('collections.fields', 'labels').create({
      values: {
        name: 'keeper',
        type: 'belongsTo',
        interface: 'm2o',
        target: 'users',
        foreignKey: 'keeper_id',
        targetKey: 'id',
        uiSchema: { title: 'keeper' },
      },
    });
    const keeper = {
      name: 'labels.keeper',
      use: 'RecordSelectFieldModel',
      select: { fieldNames: { label: 'nickname' } },
    };
    expect(await issuesOf([{ name: 'labels', use: subTable, inner: [keeper] }])).toEqual([]);
    const { revision } = (await admin.get(`/publicFormsV2:get/${key}`)).body.data;
    const send = (values: object) => admin.post(`/publicFormsV2:publish/${key}`).send({ revision, ...values });
    expect(errorOf(await send({}))?.code).toBe('INVALID_DEFINITION');
    expect((await send({ publishUsers: true })).status).toBe(200);
  });

  it('closes the form when a field of the related records is gone', async () => {
    await admin.resource('collections.fields', 'invoices').create({
      values: { name: 'extra', type: 'string', interface: 'input', uiSchema: { title: 'extra' } },
    });
    const inner = [{ name: 'invoice.name' }, { name: 'invoice.extra' }];
    const created = await form([{ name: 'invoice', use: subForm, inner }]);
    await admin.resource('collections.fields', 'invoices').destroy({ filterByTk: 'extra' });
    const { problem } = (await admin.get(`/publicFormsV2:get/${created}`)).body.data;
    expect(problem).toEqual({ field: 'invoice.extra' });
    expect((await visit(app, created).then((visitor) => visitor.open())).body.data).toEqual({ status: 'closed' });
  });
});
