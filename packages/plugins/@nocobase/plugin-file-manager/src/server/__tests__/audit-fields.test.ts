/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import path from 'path';
import type { MockServer } from '@nocobase/test';
import { createDirectUploadStorage, getApp } from '.';

describe('attachment audit fields', () => {
  let app: MockServer;

  beforeEach(async () => {
    app = await getApp({ acl: true });
  });

  afterEach(() => app.destroy());

  it.each(['create', 'upload'])('uses the signed-in user for %s without writing associated users', async (action) => {
    if (action === 'upload') {
      await createDirectUploadStorage(app, { isDefault: true });
    }
    const users = app.db.getRepository('users');
    const actor = await users.create({ values: { name: 'Uploader' } });
    const other = await users.create({ values: { name: 'Other' } });
    const count = await users.count();
    const agent = await app.agent().login(actor);
    const response = await agent.resource('attachments')[action]({
      values: {
        title: 'Document',
        createdById: other.id,
        updatedById: other.id,
        createdBy: { id: other.id, name: 'Ignored' },
        updatedBy: { name: 'Ignored' },
      },
      updateAssociationValues: ['createdBy', 'updatedBy'],
    });
    expect(response.status).toBe(200);
    const saved = await app.db.getRepository('attachments').findOne({ filterByTk: response.body.data.id });
    expect(saved.get()).toMatchObject({ createdById: actor.id, updatedById: actor.id });
    expect((await other.reload()).get('name')).toBe('Other');
    expect(await users.count()).toBe(count);
  });

  it('requires a file for local upload and records the signed-in uploader', async () => {
    const actor = await app.db.getRepository('users').create({ values: { name: 'Uploader' } });
    const agent = await app.agent().login(actor);
    const attachments = app.db.getRepository('attachments');
    const rejected = await agent.resource('attachments').upload({ values: { title: 'Document' } });
    expect(rejected.status).toBe(415);
    expect(await attachments.count()).toBe(0);

    const uploaded = await agent.resource('attachments').upload({ file: path.resolve(__dirname, './files/text.txt') });
    expect(uploaded.status).toBe(200);
    const saved = await attachments.findById(uploaded.body.data.id);
    expect(saved.get()).toMatchObject({ createdById: actor.id, updatedById: actor.id });
    expect(saved.get('storageId')).toBeTruthy();
    expect(saved.get('filename')).toBeTruthy();
  });
});
