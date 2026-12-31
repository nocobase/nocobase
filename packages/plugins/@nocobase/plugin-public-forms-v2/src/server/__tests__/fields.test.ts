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
import { type Agent, createApp, createForm, publishForm, type TestField, visit } from './helpers';

const FIELDS: TestField[] = [
  { name: 'title' },
  { name: 'share', use: 'PercentFieldModel' },
  { name: 'seconds', use: 'DateTimeTzFieldModel' },
  { name: 'millis', use: 'DateTimeTzFieldModel' },
  { name: 'tint', use: 'ColorFieldModel' },
  { name: 'topics', use: 'RecordSelectFieldModel', select: { fieldNames: { label: 'name' } } },
];

describe('percent, unix timestamp, color and many to many (array)', () => {
  let app: MockServer;
  let admin: Agent;
  let key: string;
  let ids: (string | number)[];

  beforeAll(async () => {
    ({ app, admin } = await createApp(['field-m2m-array']));
    const timestamp = (name: string, accuracy: string) => ({
      name,
      type: 'unixTimestamp',
      interface: 'unixTimestamp',
      accuracy,
      uiSchema: { title: name, 'x-component-props': { showTime: true } },
    });
    const array = (name: string, target: string) => ({
      name,
      type: 'belongsToArray',
      interface: 'mbm',
      target,
      targetKey: 'id',
      foreignKey: `${name}_ids`,
      uiSchema: { title: name },
    });
    const id = {
      name: 'id',
      type: 'bigInt',
      interface: 'integer',
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
      uiSchema: { title: 'ID' },
    };
    const name = { name: 'name', type: 'string', interface: 'input', uiSchema: { title: 'Name' } };
    const active = { name: 'active', type: 'boolean', interface: 'checkbox', uiSchema: { title: 'Active' } };
    for (const values of [
      { name: 'subjects', autoGenId: false, fields: [id, name, active] },
      { name: 'papers', autoGenId: false, template: 'file', fields: [id] },
    ]) {
      const { status, body } = await admin.resource('collections').create({ values });
      expect([status, body.errors]).toEqual([200, undefined]);
    }
    for (const values of [
      { name: 'share', type: 'float', interface: 'percent', uiSchema: { title: 'share' } },
      timestamp('seconds', 'second'),
      timestamp('millis', 'millisecond'),
      { name: 'tint', type: 'string', interface: 'color', uiSchema: { title: 'tint' } },
      array('topics', 'subjects'),
      array('documents', 'papers'),
    ]) {
      const { status, body } = await admin.resource('collections.fields', 'tickets').create({ values });
      expect([status, body.errors]).toEqual([200, undefined]);
    }
    const subjects = app.db.getRepository('subjects');
    await subjects.create({
      values: [
        { name: 'A', active: true },
        { name: 'B', active: true },
        { name: 'C', active: false },
      ],
    });
    ids = (await subjects.find({ sort: ['name'] })).map((record) => record.get('id'));
    const filter = { logic: '$and', items: [{ path: 'active', operator: '$isTruly' }] };
    const select = { fieldNames: { label: 'name' }, dataScope: { filter } };
    key = await publishForm(
      app,
      admin,
      FIELDS.map((field) => (field.name === 'topics' ? { ...field, select } : field)),
    );
  });

  afterAll(() => app.destroy());

  it('are offered, but not their foreign keys or arrays of files', async () => {
    const created = await createForm(admin);
    const { fields } = (await admin.get(`/publicFormsV2:fields/${created}`)).body.data;
    const kinds = Object.fromEntries(fields.map((field: { name: string; kind: string }) => [field.name, field.kind]));
    expect(kinds).toMatchObject({
      share: 'percent',
      seconds: 'datetime',
      millis: 'datetime',
      tint: 'color',
      topics: 'relation',
    });
    expect(Object.keys(kinds)).not.toEqual(expect.arrayContaining(['topics_ids']));
    expect(Object.keys(kinds)).not.toEqual(expect.arrayContaining(['documents']));
  });

  it('are saved like in any other form', async () => {
    const visitor = await visit(app, key);
    const time = '2026-01-02T03:04:05.678Z';
    const { status, body } = await visitor.submit({
      title: 'all',
      share: 0.125,
      seconds: time,
      millis: time,
      tint: '#1677FF4d',
      topics: [ids[1], ids[0]],
    });
    expect([status, body.errors]).toEqual([200, undefined]);
    const record = await app.db.getRepository('tickets').findOne({ filter: { title: 'all' }, appends: ['topics'] });
    expect(record.get('share')).toBe(0.125);
    expect(new Date(record.get('seconds')).toISOString()).toBe('2026-01-02T03:04:05.000Z');
    expect(new Date(record.get('millis')).toISOString()).toBe(time);
    expect(record.get('tint')).toBe('#1677FF4d');
    expect(record.get('topics_ids').map(String).sort()).toEqual([ids[0], ids[1]].map(String).sort());
    expect(
      record
        .get('topics')
        .map((topic: { name: string }) => topic.name)
        .sort(),
    ).toEqual(['A', 'B']);
  });

  it('accept fractions of a percent', async () => {
    const visitor = await visit(app, key);
    expect((await visitor.submit({ title: 'tiny', share: 1e-7 })).status).toBe(200);
    const record = await app.db.getRepository('tickets').findOne({ filter: { title: 'tiny' } });
    expect(record.get('share')).toBeCloseTo(1e-7, 12);
  });

  it.each([
    ['share', '12%', 'INVALID'],
    ['share', { $gt: 1 }, 'INVALID'],
    ['seconds', 1767323045, 'INVALID'],
    ['seconds', 'yesterday', 'INVALID'],
    ['tint', 'red', 'INVALID'],
    ['tint', '#fff;background:url(//example.com)', 'INVALID'],
    ['topics', 'A', 'INVALID'],
    ['topics', [{ name: 'new' }], 'INVALID'],
    ['topics', [{ id: 1, name: 'changed' }], 'INVALID'],
    ['topics', ['999999'], 'OPTION_UNAVAILABLE'],
  ])('refuse %s: %j', async (name, value, code) => {
    const visitor = await visit(app, key);
    const { status, body } = await visitor.submit({ title: 'bad', [name]: value });
    expect(status).toBe(400);
    expect(JSON.stringify(body)).toContain(`"${name}":"${code}"`);
    expect(await app.db.getRepository('tickets').count({ filter: { title: 'bad' } })).toBe(0);
  });

  it('only link and offer records inside the data scope', async () => {
    const visitor = await visit(app, key);
    const options = (await visitor.options('topics')).body.data;
    expect(options.map(({ label }: { label: string }) => label)).toEqual(['A', 'B']);
    expect((await visitor.submit({ title: 'scope', topics: [ids[0], ids[2]] })).status).toBe(400);
    expect(await app.db.getRepository('subjects').count()).toBe(3);
  });

  it('do not reveal the real collection of the array', async () => {
    const { data } = (await visit(app, key).then((visitor) => visitor.open())).body;
    expect(JSON.stringify(data)).not.toMatch(/subjects|topics_ids|foreignKey/);
  });
});
