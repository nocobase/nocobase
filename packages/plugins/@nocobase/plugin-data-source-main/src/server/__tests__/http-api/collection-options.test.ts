/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { MockServer } from '@nocobase/test';
import { createApp } from '..';

describe('collection option allowlist', () => {
  let app: MockServer;
  let agent;

  beforeEach(async () => {
    app = await createApp();
    agent = app.agent();
  });

  afterEach(async () => {
    await app.destroy();
  });

  it('rejects internal collection options such as tableName on create', async () => {
    const response = await agent.resource('collections').create({
      values: {
        name: 'evilTableName',
        tableName: 'evil_table_name',
        fields: [{ name: 'title', type: 'string' }],
      },
    });

    expect(response.status).toBe(400);
    expect(response.body.errors?.[0]?.message).toContain('Unsupported collection option "tableName"');
    expect(app.db.getCollection('evilTableName')).toBeUndefined();
    expect(await app.db.getRepository('collections').findOne({ filter: { name: 'evilTableName' } })).toBeFalsy();
  });

  it('rejects unknown collection options', async () => {
    const response = await agent.resource('collections').create({
      values: {
        name: 'unknownOptionTarget',
        unknownCollectionOption: true,
      },
    });

    expect(response.status).toBe(400);
    expect(response.body.errors?.[0]?.message).toContain('Unsupported collection option "unknownCollectionOption"');
    expect(app.db.getCollection('unknownOptionTarget')).toBeUndefined();
  });

  it('rejects internal collection options nested in options', async () => {
    const response = await agent.resource('collections').create({
      values: {
        name: 'evilNestedOptions',
        options: { tableName: 'evil_nested_table' },
      },
    });

    expect(response.status).toBe(400);
    expect(response.body.errors?.[0]?.message).toContain('Unsupported collection option "tableName"');
    expect(app.db.getCollection('evilNestedOptions')).toBeUndefined();
  });

  it('rejects unsafe schema values on create and update', async () => {
    const schema = 'public"; COMMIT; CREATE TABLE evil_schema_table (id int); --';

    const create = await agent.resource('collections').create({
      values: { name: 'evilSchema', schema },
    });
    expect(create.status).toBe(400);
    expect(create.body.errors?.[0]?.message).toContain('Invalid collection option "schema"');
    expect(app.db.getCollection('evilSchema')).toBeUndefined();

    await agent.resource('collections').create({
      values: { name: 'safeSchema', schema: 'public' },
    });

    const update = await agent.resource('collections').update({
      filterByTk: 'safeSchema',
      values: { schema },
    });
    expect(update.status).toBe(400);
    expect(update.body.errors?.[0]?.message).toContain('Invalid collection option "schema"');

    const stored = await app.db.getRepository('collections').findOne({ filter: { name: 'safeSchema' } });
    expect(stored.get('schema')).not.toBe(schema);
  });

  it('rejects internal collection options on update', async () => {
    await agent.resource('collections').create({
      values: { name: 'updateTarget', fields: [{ name: 'title', type: 'string' }] },
    });

    const response = await agent.resource('collections').update({
      filterByTk: 'updateTarget',
      values: { tableName: 'evil_update_table' },
    });

    expect(response.status).toBe(400);
    expect(response.body.errors?.[0]?.message).toContain('Unsupported collection option "tableName"');
    const stored = await app.db.getRepository('collections').findOne({ filter: { name: 'updateTarget' } });
    expect(stored.get('tableName')).toBeUndefined();
  });

  it('rejects internal collection options through compound actions', async () => {
    const response = await agent.resource('collections').firstOrCreate({
      values: { name: 'evilFirstOrCreate', tableName: 'evil_first_or_create_table' },
      filterKeys: ['name'],
    });

    expect(response.status).toBe(400);
    expect(response.body.errors?.[0]?.message).toContain('Unsupported collection option "tableName"');
    expect(app.db.getCollection('evilFirstOrCreate')).toBeUndefined();
  });

  it('rejects internal collection options on apply', async () => {
    const response = await agent.resource('collections').apply({
      values: { name: 'evilApply', tableName: 'evil_apply_table' },
    });

    expect(response.status).toBe(400);
    expect(response.body.errors?.[0]?.message).toContain('Unsupported collection option "tableName"');
    expect(app.db.getCollection('evilApply')).toBeUndefined();

    const settingsResponse = await agent.resource('collections').apply({
      values: { name: 'evilApplySettings', settings: { tableName: 'evil_apply_settings_table' } },
    });
    expect(settingsResponse.status).toBe(400);
    expect(settingsResponse.body.errors?.[0]?.message).toContain('Unsupported collection option "tableName"');
    expect(app.db.getCollection('evilApplySettings')).toBeUndefined();
  });

  it('still allows supported collection options', async () => {
    const response = await agent.resource('collections').create({
      values: {
        name: 'allowedOptions',
        title: 'Allowed options',
        template: 'general',
        schema: 'public',
        autoGenId: false,
        createdAt: true,
        createdBy: true,
        updatedAt: true,
        updatedBy: true,
        fields: [{ name: 'title', type: 'string' }],
      },
    });

    expect(response.status).toBe(200);
    expect(app.db.getCollection('allowedOptions')).toBeDefined();
  });
});
