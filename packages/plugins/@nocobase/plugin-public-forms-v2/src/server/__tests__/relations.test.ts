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
import { MAX_TREE_OPTIONS, MODELS } from '../../common/constants';
import type { AdminField, FieldOption, Issue, ModelNode, PublicForm } from '../../common/types';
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

const { subFormList, subTable } = MODELS;
const select = { fieldNames: { label: 'name' } };
const PRODUCT: TestField = { name: 'parts.product', use: 'RecordSelectFieldModel', select };
const CHOOSE_LINES: TestField = { name: 'lines', use: 'RecordSelectFieldModel', select };
const CHOOSE_INVOICE: TestField = { name: 'invoice', use: 'RecordSelectFieldModel', select };

type Row = Record<string, unknown> & { id: number };

describe('more ways to fill in relations', () => {
  let app: MockServer;
  let admin: Agent;

  const errorOf = (response: { body: { errors?: { code: string; fields?: object }[] } }) => response.body.errors?.[0];
  const rowsOf = async (name: string, options: object = {}): Promise<Row[]> =>
    (await app.db.getRepository(name).find({ sort: ['id'], ...options })).map((row: { toJSON(): Row }) => row.toJSON());
  const add = async (name: string, values: object): Promise<number> =>
    (await app.db.getRepository(name).create({ values })).get('id') as number;
  const form = (fields: TestField[]) => publishForm(app, admin, [{ name: 'title' }, ...fields], {}, 'orders');
  const lastOrder = async (appends: string[] = []) => (await rowsOf('orders', { appends })).pop() as Row;
  const issuesOf = async (fields: TestField[]): Promise<Issue[]> => {
    const key = await createForm(admin, 'orders');
    await configure(app, key, { items: fields.map((field) => createItem(field)) }, 'orders');
    return (await admin.get(`/publicFormsV2:get/${key}`)).body.data.issues;
  };

  beforeAll(async () => {
    ({ app, admin } = await createApp(['field-m2m-array', 'collection-tree']));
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
    const create = async (values: object) => {
      const { status, body } = await admin.resource('collections').create({ values });
      expect([status, body.errors]).toEqual([200, undefined]);
    };
    await create({ name: 'products', title: 'Products', fields: [text('name')] });
    await create({
      name: 'parts',
      title: 'Parts',
      fields: [
        text('name', { unique: true }),
        text('note'),
        to('product', 'belongsTo', 'm2o', 'products', { foreignKey: 'product_id', targetKey: 'id' }),
      ],
    });
    await create({
      name: 'lines',
      title: 'Lines',
      fields: [text('name'), text('status', { defaultValue: 'new' }), text('remark')],
      updatedAt: true,
      createdAt: true,
      updatedBy: true,
    });
    await create({ name: 'invoices', fields: [text('name'), text('status', { defaultValue: 'new' })] });
    await create({
      name: 'areas',
      title: 'Areas',
      template: 'tree',
      tree: 'adjacencyList',
      fields: [
        text('name'),
        text('secret'),
        { name: 'parentId', type: 'bigInt', interface: 'integer', isForeignKey: true, uiSchema: { title: 'parentId' } },
        to('parent', 'belongsTo', 'm2o', 'areas', { foreignKey: 'parentId', targetKey: 'id', treeParent: true }),
        to('children', 'hasMany', 'o2m', 'areas', { foreignKey: 'parentId', sourceKey: 'id', treeChildren: true }),
      ],
    });
    await create({
      name: 'orders',
      title: 'Orders',
      fields: [
        text('title'),
        to('lines', 'hasMany', 'o2m', 'lines', { foreignKey: 'order_id', sourceKey: 'id', targetKey: 'id' }),
        to('invoice', 'hasOne', 'oho', 'invoices', { foreignKey: 'order_id', sourceKey: 'id' }),
        { name: 'part_ids', type: 'set', dataType: 'array', elementType: 'bigInt', isForeignKey: true },
        to('parts', 'belongsToArray', 'mbm', 'parts', { foreignKey: 'part_ids', targetKey: 'id' }),
        to('area', 'belongsTo', 'm2o', 'areas', { foreignKey: 'area_id', targetKey: 'id' }),
        to('areas', 'belongsToMany', 'm2m', 'areas', {
          through: 'orders_areas',
          foreignKey: 'order_id',
          otherKey: 'area_id',
          targetKey: 'id',
        }),
        to('members', 'hasMany', 'o2m', 'users', { foreignKey: 'order_id', sourceKey: 'id', targetKey: 'id' }),
      ],
    });
  });

  afterAll(async () => {
    await app.destroy();
  });

  it('describes what each relation can do', async () => {
    const key = await createForm(admin, 'orders');
    const { body } = await admin.get(`/publicFormsV2:fields/${key}`);
    const fields: AdminField[] = body.data.fields;
    const summary = Object.fromEntries(
      fields
        .filter(({ relation, nested }) => relation || nested)
        .map(({ name, kind, relation, nested }) => [
          name,
          [kind, relation?.isExclusive, relation?.isTree, nested?.multiple],
        ]),
    );
    // Users are never taken from others, so `members` is missing.
    expect(summary).toEqual({
      lines: ['relation', true, false, true],
      invoice: ['relation', true, false, false],
      parts: ['relation', false, false, true],
      area: ['relation', false, true, false],
      areas: ['relation', false, true, true],
    });
  });

  describe('sub-forms for several records', () => {
    it('create one record each, up to the limit', async () => {
      const inner = [{ name: 'lines.name', required: true }];
      const visitor = await visit(app, await form([{ name: 'lines', use: subFormList, rows: 2, inner }]));
      const before = (await rowsOf('lines')).length;
      const tooMany = await visitor.submit({ lines: [{ name: 'a' }, { name: 'b' }, { name: 'c' }] });
      expect(errorOf(tooMany)?.fields).toEqual({ lines: 'TOO_MANY' });
      const incomplete = await visitor.submit({ lines: [{ name: 'a' }, {}] });
      expect(errorOf(incomplete)?.fields).toEqual({ 'lines.1.name': 'REQUIRED' });
      expect(await rowsOf('lines')).toHaveLength(before);
      const lines = [{ name: 'a' }, { name: 'b', id: 1, remark: 'x', status: 'done' }];
      expect((await visitor.submit({ lines })).status).toBe(200);
      const saved = (await lastOrder(['lines'])).lines as Row[];
      expect(saved.map(({ name, remark, status }) => [name, remark, status])).toEqual([
        ['a', null, 'new'],
        ['b', null, 'new'],
      ]);
    });

    it('give visitors the fields inside of a grid', async () => {
      const inner = [{ name: 'lines.name' }];
      const visitor = await visit(app, await form([{ name: 'lines', use: subFormList, rows: 7, inner }]));
      const view: PublicForm = (await visitor.open()).body.data.form;
      const grid = view.form.subModels?.grid as ModelNode;
      const item = (grid.subModels?.items as ModelNode[])[1];
      const component = item.subModels?.field as ModelNode;
      const items = (component.subModels?.grid as ModelNode).subModels?.items as ModelNode[];
      expect(component.use).toBe(subFormList);
      expect(items.map(({ use }) => use)).toEqual([MODELS.item]);
      expect(JSON.stringify(item.stepParams)).toContain('"maxRows":7');
    });
  });

  describe('lists of keys', () => {
    it.each([subFormList, subTable])('create records with %s', async (use) => {
      const product = await add('products', { name: 'Pump' });
      const inner = [{ name: 'parts.name', required: true }, PRODUCT];
      const visitor = await visit(app, await form([{ name: 'parts', use, inner }]));
      const [first, second] = [`${use}-z`, `${use}-a`];
      const parts = [{ name: first, product: String(product), note: 'x', id: 1 }, { name: second }];
      expect((await visitor.submit({ parts })).status).toBe(200);
      const created = await rowsOf('parts', { filter: { name: [first, second] } });
      expect(created.map(({ name, product_id, note }) => [name, product_id, note])).toEqual([
        [first, product, null],
        [second, null, null],
      ]);
      const { part_ids } = await lastOrder();
      expect((part_ids as unknown[]).map(Number)).toEqual(created.map(({ id }) => id));
    });

    it('create nothing when one of the records is refused', async () => {
      const inner = [{ name: 'parts.name' }];
      const visitor = await visit(app, await form([{ name: 'parts', use: subTable, inner }]));
      const before = [await rowsOf('orders'), await rowsOf('parts')].map(({ length }) => length);
      const response = await visitor.submit({ parts: [{ name: 'same' }, { name: 'same' }] });
      expect(errorOf(response)?.code).toBe('SUBMIT_REJECTED');
      expect([await rowsOf('orders'), await rowsOf('parts')].map(({ length }) => length)).toEqual(before);
    });

    it('still accept existing records in a select field', async () => {
      const part = await add('parts', { name: 'existing' });
      const visitor = await visit(app, await form([{ name: 'parts', use: 'RecordSelectFieldModel', select }]));
      expect((await visitor.submit({ parts: [String(part)] })).status).toBe(200);
      expect(((await lastOrder()).part_ids as unknown[]).map(Number)).toEqual([part]);
    });
  });

  describe('trees', () => {
    const ONE = 'CascadeSelectFieldModel';
    const LIST = 'CascadeSelectListFieldModel';
    let asia: number;
    let china: number;
    let beijing: number;

    beforeAll(async () => {
      asia = await add('areas', { name: 'Asia', secret: 'top' });
      china = await add('areas', { name: 'China', secret: 'mid', parentId: asia });
      beijing = await add('areas', { name: 'Beijing', parentId: china });
      await add('areas', { name: 'Europe' });
    });

    it('are sent as a whole with nothing but keys and titles', async () => {
      const visitor = await visit(app, await form([{ name: 'area', use: ONE, select }]));
      const { body } = await visitor.options('area', '&search=nothing');
      const leaf = { value: beijing, label: 'Beijing' };
      const inner = { value: china, label: 'China', children: [leaf] };
      const [first, second] = body.data as FieldOption[];
      expect([first, second?.label]).toEqual([{ value: asia, label: 'Asia', children: [inner] }, 'Europe']);
      expect((await visitor.options('area', '&page=2')).body.data).toEqual([]);
      const view: PublicForm = (await visitor.open()).body.data.form;
      expect(view.collections.find(({ name }) => name === 'area__options')).toMatchObject({ template: 'tree' });
    });

    it('do not reveal a parent outside of the scope', async () => {
      const items = [{ path: 'name', operator: '$ne', value: 'China' }];
      const scoped = { ...select, dataScope: { filter: { logic: '$and', items } } };
      const visitor = await visit(app, await form([{ name: 'area', use: ONE, select: scoped }]));
      const { body } = await visitor.options('area');
      expect(body.data.map(({ label }: FieldOption) => label)).toEqual(['Asia', 'Beijing', 'Europe']);
      expect(JSON.stringify(body.data)).not.toContain('China');
      expect(errorOf(await visitor.submit({ area: String(china) }))?.fields).toEqual({ area: 'OPTION_UNAVAILABLE' });
      expect((await visitor.submit({ area: String(beijing) })).status).toBe(200);
      expect((await lastOrder()).area_id).toBe(beijing);
    });

    it('allow to choose several records', async () => {
      const visitor = await visit(app, await form([{ name: 'areas', use: LIST, select }]));
      expect((await visitor.submit({ areas: [String(beijing), String(asia)] })).status).toBe(200);
      const saved = (await lastOrder(['areas'])).areas as Row[];
      expect(saved.map(({ id }) => id).sort()).toEqual([asia, beijing].sort());
    });

    it('need a collection that is a tree and the matching component', async () => {
      const codes = async (field: TestField) => (await issuesOf([field])).map(({ code }) => code);
      expect(await codes({ name: 'parts', use: LIST, select })).toContain('COMPONENT');
      expect(await codes({ name: 'area', use: LIST, select })).toContain('COMPONENT');
      expect(await codes({ name: 'areas', use: LIST, select })).not.toContain('COMPONENT');
    });

    it('are searched on the server when they are too large', async () => {
      const visitor = await visit(app, await form([{ name: 'area', use: ONE, select }]));
      const names = Array.from({ length: MAX_TREE_OPTIONS }, (_, index) => ({ name: `Area ${index}` }));
      await app.db.getModel('areas').bulkCreate(names);
      expect((await visitor.options('area')).body.data).toHaveLength(40);
      const found: FieldOption[] = (await visitor.options('area', '&search=beij')).body.data;
      expect(found).toEqual([{ value: beijing, label: 'Beijing' }]);
      await app.db.getModel('areas').destroy({ where: { name: names.map(({ name }) => name) } });
    });
  });

  describe('records that belong to the submission', () => {
    it('must be confirmed before publishing', async () => {
      const key = await createForm(admin, 'orders');
      await configure(app, key, { items: [createItem(CHOOSE_LINES)] }, 'orders');
      const { revision } = (await admin.get(`/publicFormsV2:get/${key}`)).body.data;
      const send = (extra: object) => admin.post(`/publicFormsV2:publish/${key}`).send({ revision, ...extra });
      expect(errorOf(await send({ publishUsers: true }))?.code).toBe('INVALID_DEFINITION');
      expect(errorOf(await send({ publishLinks: 'true' }))?.code).toBe('INVALID_DEFINITION');
      expect((await send({ publishLinks: true })).status).toBe(200);
    });

    it('are only offered while they are free, and are linked without any other change', async () => {
      const order = await add('orders', { title: 'other' });
      const free = await add('lines', { name: 'free', status: 'done', remark: 'keep' });
      const linked = await add('lines', { name: 'linked', order_id: order });
      const visitor = await visit(app, await form([CHOOSE_LINES]));
      const offered = async () =>
        (await visitor.options('lines')).body.data.map(({ value }: FieldOption) => value) as number[];
      expect(await offered()).toContain(free);
      expect(await offered()).not.toContain(linked);
      const taken = await visitor.submit({ lines: [String(free), String(linked)] });
      expect(errorOf(taken)?.fields).toEqual({ lines: 'OPTION_UNAVAILABLE' });

      const [before] = await rowsOf('lines', { filter: { id: free } });
      expect((await visitor.submit({ lines: [String(free)] })).status).toBe(200);
      const { id } = await lastOrder();
      const [row] = await rowsOf('lines', { filter: { id: free } });
      expect(row).toEqual({ ...before, order_id: id, updatedAt: expect.anything() });
      expect((await rowsOf('lines', { filter: { id: linked } }))[0].order_id).toBe(order);
      expect(await offered()).not.toContain(free);
    });

    it('work for a single record as well', async () => {
      const invoice = await add('invoices', { name: 'A', status: 'paid' });
      const visitor = await visit(app, await form([CHOOSE_INVOICE]));
      expect((await visitor.submit({ invoice: String(invoice) })).status).toBe(200);
      const { id } = await lastOrder();
      expect((await rowsOf('invoices'))[0]).toMatchObject({ name: 'A', status: 'paid', order_id: id });
      const again = await visitor.submit({ invoice: String(invoice) });
      expect(errorOf(again)?.fields).toEqual({ invoice: 'OPTION_UNAVAILABLE' });
    });

    it('go to one of the visitors who submit at the same time', async () => {
      const line = await add('lines', { name: 'wanted' });
      const key = await form([CHOOSE_LINES]);
      const visitors = await Promise.all(Array.from({ length: 6 }, () => visit(app, key)));
      const before = (await rowsOf('orders')).length;
      const responses = await Promise.all(visitors.map((visitor) => visitor.submit({ lines: [String(line)] })));
      expect(responses.map(({ status }) => status).filter((status) => status === 200)).toHaveLength(1);
      const refused = responses.filter(({ status }) => status !== 200);
      expect(refused.map((response) => errorOf(response)?.fields)).toEqual(
        refused.map(() => ({ lines: 'OPTION_UNAVAILABLE' })),
      );
      expect(await rowsOf('orders')).toHaveLength(before + 1);
    });

    it('close the form when the relation starts to use another column', async () => {
      const key = await form([CHOOSE_LINES]);
      expect((await (await visit(app, key)).open()).body.data.status).not.toBe('closed');
      const saved = await app.db.getRepository('publicFormsV2').findOne({ filterByTk: key });
      const published = JSON.parse(JSON.stringify(saved.get('published')));
      published.definition.fields[1].relation.foreignKey = 'other_id';
      await saved.update({ published });
      expect((await (await visit(app, key)).open()).body.data).toEqual({ status: 'closed' });
    });
  });
});
