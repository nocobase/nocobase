/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer, type ExtendedAgent, type MockServer } from '@nocobase/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

describe('aiConversations access', () => {
  let app: MockServer;
  let owner: ExtendedAgent;
  let other: ExtendedAgent;
  let ownerId: number;
  let sessionId: string;

  beforeAll(async () => {
    app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
    await app.pm.enable('ai');
    if (!app.pm.get('action-export')) {
      await app.pm.enable('action-export');
    }
    const users = app.db.getRepository('users');
    const ownerUser = await users.create({ values: { nickname: 'Conversation owner' } });
    const otherUser = await users.create({ values: { nickname: 'Other user' } });
    ownerId = ownerUser.id;
    owner = await app.agent().login(ownerId);
    other = await app.agent().login(otherUser.id);
    const conversation = await app.db.getRepository('aiConversations').create({
      values: { userId: ownerId, title: 'Private chat' },
    });
    sessionId = conversation.sessionId;
  });

  afterAll(async () => {
    await app?.db.clean({ drop: true });
    await app?.destroy();
  });

  it('lets the owner read a conversation by primary key and by session filter', async () => {
    const resource = owner.resource('aiConversations');
    const byKey = await resource.get({ filterByTk: sessionId });
    expect(byKey.status).toBe(200);
    expect(byKey.body.data).toMatchObject({ sessionId, title: 'Private chat' });

    const byFilter = await resource.get({ filter: { sessionId }, fields: ['llmActiveState'] });
    expect(byFilter.body.data.llmActiveState).toBe('idle');
    expect(byFilter.body.data.title).toBeUndefined();
  });

  it('hides private conversations from other users querying by primary key', async () => {
    const response = await other.resource('aiConversations').get({ filterByTk: sessionId });
    expect(response.status).toBe(200);
    expect(response.body.data).toBeNull();
  });

  it('enforces ownership even when the caller supplies a user filter', async () => {
    const response = await other.resource('aiConversations').get({ filter: { sessionId, userId: ownerId } });
    expect(response.status).toBe(200);
    expect(response.body.data).toBeNull();
  });

  it('restricts queries without an explicit session ID to the current user', async () => {
    const response = await other.resource('aiConversations').get({ filter: { title: 'Private chat' } });
    expect(response.status).toBe(200);
    expect(response.body.data).toBeNull();
  });

  it('requires authentication', async () => {
    const response = await app.agent().resource('aiConversations').get({ filterByTk: sessionId });
    expect([401, 403]).toContain(response.status);
  });

  it('allows only assigned users to read the state of a workflow conversation', async () => {
    const conversation = await app.db.getRepository('aiConversations').create({
      values: { category: 'task', llmActiveState: 'invoking' },
    });
    await app.db.getRepository('aiWorkflowTasks').create({
      values: {
        workflowTitle: 'Review',
        nodeTitle: 'AI employee',
        status: 'processing',
        sessionId: conversation.sessionId,
        jobId: 1,
        executionId: 1,
        nodeId: 1,
        workflowId: 1,
        users: [ownerId],
      },
    });
    const filter = { sessionId: conversation.sessionId };
    const assigned = await owner.resource('aiConversations').get({ filter });
    expect(assigned.body.data).toMatchObject({ ...filter, llmActiveState: 'invoking' });

    const unassigned = await other.resource('aiConversations').get({ filter });
    expect(unassigned.status).toBe(200);
    expect(unassigned.body.data).toBeNull();
  });

  it('does not allow logged-in users to export conversations through the generic export action', async () => {
    const columns = [
      { dataIndex: ['sessionId'], defaultTitle: 'sessionId' },
      { dataIndex: ['title'], defaultTitle: 'title' },
      { dataIndex: ['options'], defaultTitle: 'options' },
    ];

    const exportedByOther = await other.resource('aiConversations').export({
      filter: { userId: ownerId },
      title: 'export',
      values: { columns },
    });
    expect(exportedByOther.status).toBe(403);

    const exportedByOwner = await owner.resource('aiConversations').export({
      title: 'export',
      values: { columns },
    });
    expect(exportedByOwner.status).toBe(403);
  });
});
