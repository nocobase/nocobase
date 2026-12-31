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
import type { Issue } from '../../common/types';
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

describe('publishing what was configured', () => {
  let app: MockServer;
  let admin: Agent;
  let key: string;

  type Design = Parameters<typeof configure>[2];
  const issuesOf = async (design: Design): Promise<Issue[]> => {
    await configure(app, key, design);
    return (await admin.get(`/publicFormsV2:get/${key}`)).body.data.issues;
  };
  const errorsOf = async (field: TestField) => issuesOf({ items: [createItem(field)] });
  const errorOf = (response: { body: { errors?: { code: string; fields?: object }[] } }) => response.body.errors?.[0];
  const rule = (actions: object[], condition: object = { logic: '$and', items: [] }) => ({
    eventSettings: { linkageRules: { value: [{ key: 'r', title: 'Rule', enable: true, condition, actions }] } },
  });

  beforeAll(async () => {
    ({ app, admin } = await createApp());
    key = await createForm(admin);
  });

  afterAll(async () => {
    await app?.destroy();
  });

  it('starts with an empty form of the collection, which cannot be published yet', async () => {
    const created = await createForm(admin);
    const { body } = await admin.get(`/publicFormsV2:get/${created}`);
    expect(body.data).toMatchObject({ title: 'Form', dirty: true, published: null, draft: { fields: [] } });
    expect(body.data.issues).toEqual([{ level: 'error', code: 'NO_FIELDS' }]);
  });

  it('points out required fields that are not on the form, but does not insist', async () => {
    const text = (name: string, validation?: object) => ({
      name,
      type: 'string',
      interface: 'input',
      uiSchema: { title: name },
      validation,
    });
    const code = text('code', { type: 'string', rules: [{ key: 'r', name: 'required' }] });
    await admin.resource('collections').create({ values: { name: 'orders', fields: [code, text('title')] } });
    const created = await createForm(admin, 'orders');
    await configure(app, created, { items: [createItem({ name: 'title' })] }, 'orders');
    const { body } = await admin.get(`/publicFormsV2:get/${created}`);
    expect(body.data.issues).toEqual([{ level: 'warning', code: 'FIELD_MISSING', field: 'code' }]);
  });

  it('ignores groups without conditions in a data scope', async () => {
    const created = await createForm(admin);
    const condition = { path: 'active', operator: '$isTruly' };
    const filter = { logic: '$and', items: [{ logic: '$or', items: [] }, condition] };
    await configure(app, created, { items: [createItem({ name: 'employee', select: { dataScope: { filter } } })] });
    const { draft } = (await admin.get(`/publicFormsV2:get/${created}`)).body.data;
    expect(draft.fields[0].relation.scope).toEqual({ logic: '$and', items: [condition] });
  });

  it('gives visitors a rebuilt form without any private setting', async () => {
    const filter = { logic: '$and', items: [{ path: 'secret', operator: '$eq', value: 'PRIVATE' }] };
    const created = await publishForm(
      app,
      admin,
      [
        {
          name: 'title',
          label: 'Subject',
          item: { editItemSettings: { label: { label: 'Subject' }, unknown: { value: 'PRIVATE' } } },
          component: { futureSettings: { step: { value: 'PRIVATE' } } },
        },
        { name: 'employee', select: { dataScope: { filter }, sortingRule: { sort: [{ field: 'secret' }] } } },
        { name: 'files' },
        { name: 'level' },
      ],
      { form: { cardSettings: { titleDescription: { title: 'Request' }, future: { value: ['PRIVATE'] } } } },
    );
    const { data } = (await visit(app, created).then((visitor) => visitor.open())).body;
    const text = JSON.stringify(data);
    expect(text).not.toMatch(/PRIVATE|secret|lookup|tickets|attachments|futureSettings|dataScope|"approved"/);
    const [form, employee, files] = data.form.collections;
    expect(form.fields.map((field: { name: string }) => field.name)).toEqual(['title', 'employee', 'files', 'level']);
    expect(employee).toMatchObject({ name: 'employee__options', filterTargetKey: 'key', titleField: 'title' });
    expect(files).toMatchObject({ name: 'files__files', template: 'file' });
    expect(form.fields[3].uiSchema.enum).toHaveLength(2);
    expect(data.form.form.use).toBe('PublicFormV2BlockModel');

    const issues: Issue[] = (await admin.get(`/publicFormsV2:get/${created}`)).body.data.issues;
    expect(issues.every(({ level, code }) => level === 'warning' && code === 'IGNORED')).toBe(true);
    expect(issues.map(({ detail }) => detail).sort()).toEqual([
      'cardSettings.future',
      'editItemSettings.unknown',
      'futureSettings.step',
    ]);
  });

  it.each<[string, TestField, Partial<Issue>]>([
    ['system fields', { name: 'createdBy' }, { code: 'FIELD_UNAVAILABLE', field: 'createdBy' }],
    ['rich text', { name: 'body', use: 'RichTextFieldModel' }, { code: 'FIELD_UNAVAILABLE', field: 'body' }],
    ['foreign keys', { name: 'employee_id' }, { code: 'FIELD_UNAVAILABLE' }],
    ['fields of related records', { name: 'employee.secret' }, { code: 'FIELD_UNAVAILABLE' }],
    ['sub-forms', { name: 'employee', use: 'SubFormFieldModel' }, { code: 'COMPONENT', detail: 'SubFormFieldModel' }],
    ['JavaScript fields', { name: 'title', use: 'JSEditableFieldModel' }, { code: 'COMPONENT' }],
    [
      'quick creation in the dropdown',
      { name: 'employee', select: { quickCreate: { quickCreate: 'quickAdd' } } },
      { code: 'QUICK_CREATE' },
    ],
    [
      'quick creation in a popup',
      { name: 'employee', select: { quickCreate: { quickCreate: 'modalAdd' } } },
      { code: 'QUICK_CREATE' },
    ],
    ['private titles', { name: 'employee', select: { fieldNames: { label: 'createdById' } } }, { code: 'TITLE_FIELD' }],
    ['user names', { name: 'assignee', select: { fieldNames: { label: 'username' } } }, { code: 'TITLE_FIELD' }],
    [
      'read-only relations',
      { name: 'employee', item: { editItemSettings: { pattern: { pattern: 'disabled' } } } },
      { code: 'READ_ONLY' },
    ],
    [
      'required fields that nobody can fill in',
      { name: 'title', item: { editItemSettings: { pattern: { pattern: 'disabled' }, required: { required: true } } } },
      { code: 'READ_ONLY' },
    ],
    [
      'an input as the component of a displayed field',
      { name: 'title', item: { editItemSettings: { pattern: { pattern: 'readPretty' } } } },
      { code: 'COMPONENT' },
    ],
    [
      'broken validation rules',
      {
        name: 'title',
        item: {
          editItemSettings: {
            validation: { validation: { type: 'string', rules: [{ name: 'pattern', args: { regex: '(' } }] } },
          },
        },
      },
      { code: 'RULES' },
    ],
    ['unknown options', { name: 'level', options: ['other'] }, { code: 'RULES' }],
  ])('refuses %s', async (_name, field, issue) => {
    expect(await errorsOf(field)).toContainEqual(expect.objectContaining({ level: 'error', ...issue }));
    expect(errorOf(await publish(admin, key))?.code).toBe('INVALID_DEFINITION');
  });

  it.each([
    [{ path: 'createdBy.email', operator: '$includes', value: 'a' }],
    [{ path: 'name', operator: '$startsWith', value: 'a' }],
    [{ path: 'name', operator: '$eq', value: '' }],
    [{ path: 'name', operator: '$eq', value: { $ne: null } }],
    [{ path: 'createdById', operator: '$eq', value: '{{ctx.user.id}}' }],
    [{}],
  ])('refuses a data scope with a condition it does not understand: %j', async (condition) => {
    const filter = { logic: '$and', items: [{ logic: '$or', items: [condition] }] };
    expect(await errorsOf({ name: 'employee', select: { dataScope: { filter } } })).toContainEqual(
      expect.objectContaining({ code: 'SCOPE', field: 'employee' }),
    );
  });

  it('refuses code, variables and other blocks', async () => {
    const items = [createItem({ name: 'title' })];
    const codes = async (design: Partial<Design>) => (await issuesOf({ items, ...design })).map(({ code }) => code);
    expect(await codes({ items: [...items, { use: 'JSItemModel' }] })).toEqual(['CODE']);
    expect(await codes({ items: [...items, { use: 'TableBlockModel' }] })).toEqual(['ITEM']);
    expect(await codes({ items: [{ ...items[0], flowRegistry: { x: { steps: { a: { use: 'runjs' } } } } }] })).toEqual([
      'CODE',
    ]);
    expect(await codes({ success: 'Hello {{ctx.user.email}}' })).toEqual(['VARIABLE']);
    expect(await codes({ success: '{% for a in b %}' })).toEqual(['VARIABLE']);
    expect(await codes({ success: '{{t("Thanks", {"ns": "client"})}}' })).toEqual([]);
    expect(
      await codes({ grid: rule([{ key: 'a', name: 'linkageRunjs', params: { value: { script: '1' } } }]) }),
    ).toEqual(['CODE']);
    const code = { code: 'return 1', version: 'v2' };
    const assign = (value: unknown, targetPath = 'title') => ({
      formModelSettings: { assignRules: { value: [{ key: 'a', enable: true, targetPath, mode: 'default', value }] } },
    });
    expect(await codes({ grid: assign(code) })).toEqual(['CODE']);
    expect(await codes({ grid: assign('{{ ctx.user.email }}') })).toEqual(['VARIABLE']);
    expect(await codes({ grid: assign('{{ ctx.formValues.note }}') })).toEqual(['VARIABLE']);
    expect(await codes({ grid: assign(true, 'approved') })).toEqual(['LINKAGE']);
    expect(await codes({ grid: assign('{{ ctx.formValues.title }}') })).toEqual([]);
  });

  it('points out that visitors can change a fixed value', async () => {
    const items = [createItem({ name: 'title' })];
    const assign = (mode: string) => ({
      formModelSettings: {
        assignRules: { value: [{ key: 'a', enable: true, targetPath: 'title', mode, value: 'A' }] },
      },
    });
    expect(await issuesOf({ items, grid: assign('default') })).toEqual([]);
    expect(await issuesOf({ items, grid: assign('assign') })).toEqual([
      { level: 'warning', code: 'FIXED_VALUE', field: 'title' },
    ]);
  });

  describe('read-only fields', () => {
    const patternOf = (pattern: string, required = false) => ({
      item: { editItemSettings: { pattern: { pattern }, required: { required } } },
    });
    const assign = (targetPath: string, value: unknown, more: object = {}) => ({
      formModelSettings: {
        assignRules: { value: [{ key: targetPath, enable: true, targetPath, mode: 'assign', value, ...more }] },
      },
    });

    it.each([
      ['disabled', 'InputFieldModel'],
      ['readPretty', 'DisplayTextFieldModel'],
    ])('store the fixed value, whatever a visitor sends (%s)', async (pattern, use) => {
      const items = [createItem({ name: 'title', use, ...patternOf(pattern, true) }), createItem({ name: 'level' })];
      expect(await issuesOf({ items, grid: assign('title', 'FIXED') })).toEqual([]);
      expect((await publish(admin, key)).status).toBe(200);
      const visitor = await visit(app, key);
      const { form } = (await visitor.open()).body.data.form;
      const [title] = form.subModels.grid.subModels.items;
      expect(title.stepParams.editItemSettings.pattern).toEqual({ pattern });
      for (const values of [{ title: 'FORGED', level: 'low' }, { level: 'low' }]) {
        expect((await visitor.submit(values)).status).toBe(200);
        const record = await app.db.getRepository('tickets').findOne({ sort: ['-id'] });
        expect([record.get('title'), record.get('level')]).toEqual(['FIXED', 'low']);
      }
    });

    it('omits old click-to-open settings and their popup when publishing display fields', async () => {
      const title = createItem({
        name: 'title',
        use: 'DisplayTextFieldModel',
        ...patternOf('readPretty'),
        component: {
          displayFieldSettings: { clickToOpen: { clickToOpen: true } },
          popupSettings: { openView: { collectionName: 'tickets' } },
        },
      });
      expect(await issuesOf({ items: [title, createItem({ name: 'level' })] })).toEqual([]);
      expect((await publish(admin, key)).status).toBe(200);
      const visitor = await visit(app, key);
      const { form } = (await visitor.open()).body.data.form;
      const [item] = form.subModels.grid.subModels.items;
      expect(item.stepParams.editItemSettings.pattern.pattern).toBe('readPretty');
      expect(item.subModels.field.stepParams).not.toHaveProperty('displayFieldSettings');
      expect(item.subModels.field.stepParams).not.toHaveProperty('popupSettings');
    });

    it('never store what is sent for a field without a value', async () => {
      const items = [createItem({ name: 'title', ...patternOf('disabled') }), createItem({ name: 'level' })];
      expect(await issuesOf({ items })).toEqual([]);
      await publish(admin, key);
      expect((await (await visit(app, key)).submit({ title: 'FORGED', level: 'low' })).status).toBe(200);
      const record = await app.db.getRepository('tickets').findOne({ sort: ['-id'] });
      expect([record.get('title'), record.get('level')]).toEqual([null, 'low']);
    });

    it('need a value that depends on nothing and would be accepted', async () => {
      const title = createItem({ name: 'title', ...patternOf('disabled') });
      const items = [title, createItem({ name: 'level', ...patternOf('disabled') })];
      const refused = { level: 'error', code: 'READ_ONLY' };
      const condition = {
        logic: '$and',
        items: [{ path: '{{ ctx.formValues.level }}', operator: '$eq', value: 'low' }],
      };
      const linked = rule([
        { key: 'a', name: 'linkageAssignField', params: { value: [{ targetPath: 'title', value: 'A' }] } },
      ]);
      const hidden = rule([
        { key: 'a', name: 'linkageSetFieldProps', params: { value: { fields: [title.uid], state: 'hidden' } } },
      ]);
      for (const grid of [
        assign('title', '{{ ctx.formValues.level }}'),
        assign('title', 'A', { condition }),
        linked,
        { ...assign('title', 'A'), ...hidden },
        assign('title', 'x'.repeat(256)),
      ]) {
        expect(await issuesOf({ items, grid })).toContainEqual({ ...refused, field: 'title' });
      }
      expect(await issuesOf({ items, grid: assign('level', 'other') })).toContainEqual({ ...refused, field: 'level' });
    });

    it('can be filled in when a linkage rule enables them', async () => {
      const title = createItem({ name: 'title', ...patternOf('disabled') });
      const enable = { fields: [title.uid], state: 'enabled' };
      const grid = rule([{ key: 'a', name: 'linkageSetFieldProps', params: { value: enable } }]);
      expect(await issuesOf({ items: [title], grid })).toEqual([]);
      await publish(admin, key);
      expect((await (await visit(app, key)).submit({ title: 'typed' })).status).toBe(200);
      expect((await app.db.getRepository('tickets').findOne({ sort: ['-id'] })).get('title')).toBe('typed');
    });
  });

  it('publishes the height and the linkage rules of the block', async () => {
    const items = [createItem({ name: 'level' })];
    const blockHeight = { heightMode: 'specifyValue', height: 400 };
    const card = (action: object) => ({
      cardSettings: {
        blockHeight,
        linkageRules: {
          value: [
            { key: 'r', title: 'Rule', enable: true, condition: { logic: '$and', items: [] }, actions: [action] },
          ],
        },
      },
    });
    const hide = { key: 'a', name: 'linkageSetBlockProps', params: { value: 'hidden' } };
    expect(await issuesOf({ items, form: card({ key: 'a', name: 'linkageRunjs' }) })).toMatchObject([{ code: 'CODE' }]);
    expect(await issuesOf({ items, form: card({ key: 'a', name: 'other' }) })).toMatchObject([{ code: 'LINKAGE' }]);
    expect(await issuesOf({ items, form: card(hide) })).toEqual([]);
    await publish(admin, key);
    const { form } = (await (await visit(app, key)).open()).body.data.form;
    expect(form.stepParams.cardSettings.blockHeight).toEqual(blockHeight);
    expect(form.stepParams.cardSettings.linkageRules.value).toMatchObject([{ actions: [hide] }]);
  });

  it('does not insist on a required field that a linkage rule can hide', async () => {
    const [level, title] = [
      createItem({ name: 'level', required: true }),
      createItem({ name: 'title', required: true }),
    ];
    const hide = {
      key: 'a',
      name: 'linkageSetFieldProps',
      params: { value: { fields: [title.uid], state: 'hidden' } },
    };
    const condition = {
      logic: '$and',
      items: [{ path: '{{ ctx.formValues.level }}', operator: '$eq', value: 'low' }],
    };
    expect(await issuesOf({ items: [level, title], grid: rule([hide], condition) })).toEqual([]);
    await publish(admin, key);
    const visitor = await visit(app, key);
    const { form } = (await visitor.open()).body.data.form;
    expect(form.subModels.grid.stepParams.eventSettings.linkageRules.value).toHaveLength(1);
    expect((await visitor.submit({ level: 'low' })).status).toBe(200);
    expect(errorOf(await visitor.submit({ title: 'x' }))?.fields).toEqual({ level: 'REQUIRED' });
  });

  it('enforces the validation rules of the form on the server', async () => {
    const rules = [
      { name: 'min', args: { limit: 3 } },
      { name: 'pattern', args: { regex: '/^[A-Z]+$/' } },
    ];
    const item = { editItemSettings: { validation: { validation: { type: 'string', rules } } } };
    const created = await publishForm(app, admin, [{ name: 'title', item }]);
    const visitor = await visit(app, created);
    for (const title of ['AB', 'abcd']) {
      expect(errorOf(await visitor.submit({ title }))?.fields).toEqual({ title: 'INVALID' });
    }
    expect((await visitor.submit({ title: 'ABCD' })).status).toBe(200);
  });

  it('limits how many records can be chosen and pages through the options', async () => {
    const rows = Array.from({ length: 45 }, (_, index) => ({ name: `N${String(index).padStart(2, '0')}` }));
    await app.db.getRepository('lookup').create({ values: rows });
    const select = {
      allowMultiple: { allowMultiple: false },
      sortingRule: { sort: [{ field: 'name', direction: 'desc' }] },
    };
    const visitor = await visit(app, await publishForm(app, admin, [{ name: 'tags', select }]));
    const pages = [(await visitor.options('tags')).body.data, (await visitor.options('tags', '&page=2')).body.data];
    expect(pages.map((page) => page.length)).toEqual([40, 5]);
    expect(pages[0][0].label).toBe('N44');
    expect((await visitor.options('tags', '&page=0')).status).toBe(400);
    const [first, second] = pages[0].map((option: { value: number }) => option.value);
    expect(errorOf(await visitor.submit({ tags: [first, second] }))?.fields).toEqual({ tags: 'TOO_MANY' });
    expect((await visitor.submit({ tags: [first] })).status).toBe(200);
  });

  it('publishes exactly what was looked at, and user nicknames only on purpose', async () => {
    await configure(app, key, { items: [createItem({ name: 'title' }), createItem({ name: 'assignee' })] });
    const { revision } = (await admin.get(`/publicFormsV2:get/${key}`)).body.data;
    const send = (values: object) => admin.post(`/publicFormsV2:publish/${key}`).send(values);
    expect(errorOf(await send({ revision }))?.code).toBe('INVALID_DEFINITION');
    expect(errorOf(await send({ publishUsers: true }))?.code).toBe('DRAFT_CHANGED');
    await configure(app, key, { items: [createItem({ name: 'title' }), createItem({ name: 'note' })] });
    expect(errorOf(await send({ revision, publishUsers: true }))?.code).toBe('DRAFT_CHANGED');
    await configure(app, key, { items: [createItem({ name: 'title' }), createItem({ name: 'assignee' })] });
    const current = (await admin.get(`/publicFormsV2:get/${key}`)).body.data.revision;
    expect((await send({ revision: current, publishUsers: true })).status).toBe(200);
  });

  it('shows changes of the configuration to visitors only after publishing', async () => {
    const created = await publishForm(app, admin, [{ name: 'title' }]);
    await configure(app, created, { items: [createItem({ name: 'title' }), createItem({ name: 'employee' })] });
    expect((await admin.get(`/publicFormsV2:get/${created}`)).body.data.draft.fields).toHaveLength(2);
    expect((await visit(app, created).then((visitor) => visitor.open())).body.data.form.fields).toHaveLength(1);
  });
});
