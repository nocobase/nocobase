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
  let otherId: number;
  let sessionId: string;
  const employee = { username: 'chat-assistant', nickname: 'Assistant', avatar: 'nocobase-015-male' };
  const modelSettings = { llmService: 'test-service', model: 'test-model' };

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
    otherId = otherUser.id;
    owner = await app.agent().login(ownerId);
    other = await app.agent().login(otherId);
    await app.db.getRepository('aiEmployees').create({
      values: { ...employee, about: 'Internal instructions', skillSettings: { skills: ['test'] } },
    });
    const conversations = app.db.getRepository('aiConversations');
    const portalName = 'admin';
    const conversation = await conversations.create({
      values: {
        userId: ownerId,
        portalName,
        title: 'Private chat',
        scope: 'sales',
        read: false,
        aiEmployeeUsername: employee.username,
        options: { systemMessage: 'Custom instructions', modelSettings: { ...modelSettings, temperature: 0.5 } },
      },
    });
    sessionId = conversation.sessionId;
    await conversations.create({ values: { userId: ownerId, portalName, title: 'Another chat', scope: 'support' } });
    await conversations.create({
      values: { userId: ownerId, portalName, title: 'Private subtask', scope: 'sales', from: 'sub-agent' },
    });
    await conversations.create({
      values: { userId: otherUser.id, portalName, title: 'Private notes', scope: 'sales' },
    });
    await conversations.create({
      values: { userId: ownerId, portalName: 'sales-portal', title: 'Private portal chat', scope: 'sales' },
    });
  });

  afterAll(async () => {
    await app?.db.clean({ drop: true });
    await app?.destroy();
  });

  it('supports chat history search, scope and pagination with only the employee summary and model selection', async () => {
    const resource = owner.resource('aiConversations');
    const response = await resource.list({
      filter: { title: { $includes: 'Private' }, scope: 'sales' },
      appends: ['aiEmployee'],
      sort: ['-createdAt'],
      page: 1,
      pageSize: 50,
    });
    expect(response.status).toBe(200);
    expect(response.body.meta).toMatchObject({ count: 1, page: 1, pageSize: 50 });
    expect(response.body.data).toHaveLength(1);
    const [row] = response.body.data;
    expect(row).toMatchObject({ sessionId, title: 'Private chat', scope: 'sales', read: false });
    expect(row.aiEmployee).toEqual(employee);
    expect(row.options).toEqual({ modelSettings });
    expect(row.user).toBeUndefined();

    const noMatch = await resource.list({ filter: { title: { $includes: 'Private' }, scope: 'support' } });
    expect(noMatch.body.data).toEqual([]);
  });

  it('lists only conversations in the requested portal for the same user and scope', async () => {
    const portalOwner = await app.agent().login(ownerId);
    portalOwner.set('x-portal', 'sales-portal');
    const response = await portalOwner.resource('aiConversations').list({ scope: 'sales', fields: ['title'] });
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([{ title: 'Private portal chat' }]);
  });

  it('paginates across scopes for the current user without adding associations by default', async () => {
    const page = await owner.resource('aiConversations').list({
      filter: { userId: ownerId },
      fields: ['sessionId', 'title', 'read'],
      except: ['read'],
      sort: ['title'],
      page: 2,
      pageSize: 1,
    });
    expect(page.status).toBe(200);
    expect(page.body.meta).toMatchObject({ count: 2, page: 2, totalPage: 2 });
    expect(page.body.data).toEqual([{ sessionId, title: 'Private chat' }]);

    const otherPage = await other.resource('aiConversations').list({ filter: { userId: ownerId } });
    expect(otherPage.status).toBe(200);
    expect(otherPage.body.data).toEqual([]);
  });

  it('keeps the same projection on non-paginated lists and conversation details', async () => {
    const resource = owner.resource('aiConversations');
    const listed = await resource.list({ scope: 'sales', paginate: false, appends: ['aiEmployee'] });
    const detail = await resource.get({ filterByTk: sessionId, appends: ['aiEmployee'] });
    expect(listed.status).toBe(200);
    expect(listed.body.data).toHaveLength(1);
    expect(detail.status).toBe(200);
    for (const row of [listed.body.data[0], detail.body.data]) {
      expect(row.sessionId).toBe(sessionId);
      expect(row.aiEmployee).toEqual(employee);
      expect(row.options).toEqual({ modelSettings });
    }
  });

  it.each([
    { appends: ['user'] },
    { appends: ['user.roles.users'] },
    { appends: ['aiEmployee', 'messages'] },
    { appends: ['aiEmployee.roles'] },
    { fields: ['title', 'user.nickname'] },
    { fields: ['aiEmployee.about'] },
    { fields: ['title'], except: ['title'] },
    { except: ['user.nickname'] },
    { filter: { 'user.nickname': 'Example' } },
    { filter: { user: { nickname: 'Example' } } },
    { filter: { from: 'sub-agent' } },
    { filter: { title: { $includes: 'Private', other: 'value' } } },
    { filter: { $or: [{ title: 'Private chat' }, { 'user.nickname': 'Example' }] } },
    { sort: ['-user.nickname'] },
  ])('rejects unsupported conversation queries on both list and get: %j', async (params) => {
    const resource = owner.resource('aiConversations');
    expect((await resource.list(params)).status).toBe(400);
    expect((await resource.get({ filterByTk: sessionId, ...params })).status).toBe(400);
  });

  it('applies the same association restrictions to administrators', async () => {
    const admin = await app.agent().login(1);
    const response = await admin.resource('aiConversations').list({ appends: ['user'] });
    expect(response.status).toBe(400);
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

  async function readUsersAndRoles() {
    const users = await app.db.getModel('users').findAll({ attributes: ['id', 'nickname'], order: ['id'], raw: true });
    const memberships = await app.db.getModel('rolesUsers').findAll({
      attributes: ['userId', 'roleName'],
      order: ['userId', 'roleName'],
      raw: true,
    });
    return { users, memberships };
  }

  describe('generic conversation uploads', () => {
    beforeAll(() => {
      // Resources inherit global actions at definition time. File Manager can load after AI in the test preset.
      const resource = app.resourcer.getResource('aiConversations');
      const upload = app.resourcer.getRegisteredHandler('upload');
      expect(upload).toBeTypeOf('function');
      if (!resource.actions.has('upload')) {
        resource.addAction('upload', upload);
      }
    });

    async function expectUploadDenied(values: Record<string, unknown>, updateAssociationValues?: string[]) {
      const conversations = app.db.getRepository('aiConversations');
      const count = await conversations.count();
      const before = await readUsersAndRoles();

      const response = await other.resource('aiConversations').upload({ values, updateAssociationValues });

      expect(response.status).toBe(403);
      expect(await conversations.count()).toBe(count);
      expect(await readUsersAndRoles()).toEqual(before);
    }

    it('denies uploads for signed-in users without upload permission', async () => {
      await expectUploadDenied({ title: 'Uploaded conversation' });
    });

    it('does not create a user or role membership', async () => {
      await expectUploadDenied({ user: { nickname: 'New participant', roles: ['member'] } });
    });

    it('does not update an existing user', async () => {
      await expectUploadDenied({ user: { id: ownerId, nickname: 'Renamed participant' } }, ['user']);
    });
  });

  it('lets the owner create, rename and delete a conversation', async () => {
    const resource = owner.resource('aiConversations');
    const created = await resource.create({ values: { aiEmployee: { username: employee.username } } });
    expect(created.status).toBe(200);
    const filterByTk = created.body.data.sessionId;
    expect(filterByTk).toBeTruthy();
    const conversations = app.db.getRepository('aiConversations');
    expect((await conversations.findOne({ filterByTk })).get('userId')).toBe(ownerId);

    const updated = await resource.update({ filterByTk, values: { title: 'Renamed chat' } });
    expect(updated.status).toBe(200);
    expect((await conversations.findOne({ filterByTk })).get('title')).toBe('Renamed chat');

    const deleted = await resource.destroy({ filterByTk });
    expect(deleted.status).toBe(200);
    expect(await conversations.findOne({ filterByTk })).toBeNull();
  });

  it('creates conversations for the signed-in user without writing supplied user associations', async () => {
    const before = await readUsersAndRoles();
    const created = await other.resource('aiConversations').create({
      values: {
        aiEmployee: { username: employee.username },
        userId: ownerId,
        user: { id: ownerId, nickname: 'Renamed participant' },
      },
      updateAssociationValues: ['user'],
    });
    expect(created.status).toBe(200);
    const filterByTk = created.body.data.sessionId;
    expect(filterByTk).toBeTruthy();
    const conversation = await app.db.getRepository('aiConversations').findOne({ filterByTk });
    expect(conversation.get('userId')).toBe(otherId);
    expect(await readUsersAndRoles()).toEqual(before);
  });
});
