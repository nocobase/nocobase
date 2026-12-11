/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer, MockServer } from '@nocobase/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

describe('aiFiles access', () => {
  let app: MockServer;

  beforeAll(async () => {
    app = await createMockServer({
      registerActions: true,
      acl: true,
      plugins: ['nocobase'],
    });
    await app.pm.enable('ai');
  });

  afterAll(async () => {
    await app.db.clean({ drop: true });
    await app.destroy();
  });

  it('attributes AI files to the uploading user and keeps user records intact', async () => {
    const users = app.db.getRepository('users');
    const owner = await users.create({ values: { nickname: 'File owner' } });
    const other = await users.create({ values: { nickname: 'Reviewer' } });
    const userCount = await users.count();
    const agent = await app.agent().login(owner.id);
    const response = await agent.resource('aiFiles').create({
      values: {
        title: 'Document',
        filename: 'document.txt',
        createdBy: { id: other.id, nickname: 'Form value' },
        updatedBy: { nickname: 'Form value' },
        createdById: other.id,
        updatedById: other.id,
      },
      updateAssociationValues: ['createdBy', 'updatedBy'],
    });
    expect(response.status).toBe(200);
    const file = await app.db.getRepository('aiFiles').findOne({ filterByTk: response.body.data.id });
    expect(file.get()).toMatchObject({ title: 'Document', createdById: owner.id, updatedById: owner.id });
    expect((await other.reload()).get('nickname')).toBe('Reviewer');
    expect(await users.count()).toBe(userCount);
  });

  it('allows logged-in users to preview only their own files', async () => {
    const users = app.db.getRepository('users');
    const owner = await users.create({
      values: {
        nickname: 'AI file owner',
        username: 'ai-file-owner',
        email: 'ai-file-owner@example.com',
      },
    });
    const otherUser = await users.create({
      values: {
        nickname: 'Other user',
        username: 'ai-file-other',
        email: 'ai-file-other@example.com',
      },
    });
    const ownerAgent = await app.agent().login(owner.id);
    const createResponse = await ownerAgent.resource('aiFiles').create({
      values: {
        title: 'preview',
        filename: 'preview.png',
        mimetype: 'image/png',
      },
    });
    const previewUrl = createResponse.body.data.preview;
    const ownerPreviewResponse = await ownerAgent.get(previewUrl);

    expect(ownerPreviewResponse.statusCode).toBe(302);

    const otherAgent = await app.agent().login(otherUser.id);
    const otherPreviewResponse = await otherAgent.get(previewUrl);

    expect(otherPreviewResponse.statusCode).toBe(404);
  });

  it('uses aiFiles view ACL when serving file URLs', async () => {
    const owner = await app.db.getRepository('users').create({
      values: {
        nickname: 'AI file ACL owner',
        username: 'ai-file-acl-owner',
        email: 'ai-file-acl-owner@example.com',
      },
    });
    const ownerAgent = await app.agent().login(owner.id);
    const createResponse = await ownerAgent.resource('aiFiles').create({
      values: {
        title: 'acl-preview',
        filename: 'acl-preview.png',
        mimetype: 'image/png',
      },
    });
    const previewUrl = createResponse.body.data.preview;

    await app.db.getRepository('roles').create({
      values: {
        name: 'ai-file-no-view',
        title: 'AI file no view',
      },
    });
    await app.db.getRepository('rolesUsers').create({
      values: {
        userId: owner.id,
        roleName: 'ai-file-no-view',
      },
    });
    await app.cache.del(`roles:${owner.id}`);

    const deniedResponse = await ownerAgent.set('X-Role', 'ai-file-no-view').get(previewUrl);

    expect(deniedResponse.statusCode).toBe(403);
  });
});
