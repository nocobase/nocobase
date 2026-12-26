/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer, type ExtendedAgent, type MockServer } from '@nocobase/test';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

describe('aiWorkflowTasks HTTP access', () => {
  let app: MockServer;
  let owner: ExtendedAgent;
  let other: ExtendedAgent;
  let ownerId: number;
  let victimId: number;
  let taskId: number;

  beforeAll(async () => {
    app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
    await app.pm.enable('ai');
    const users = app.db.getRepository('users');
    const ownerUser = await users.create({ values: { nickname: 'Task owner' } });
    const otherUser = await users.create({ values: { nickname: 'Other user' } });
    const victimUser = await users.create({ values: { nickname: 'Victim user' } });
    ownerId = ownerUser.id;
    victimId = victimUser.id;
    owner = await app.agent().login(ownerId);
    other = await app.agent().login(otherUser.id);

    const task = await app.db.getRepository('aiWorkflowTasks').create({
      values: {
        workflowTitle: 'Review',
        nodeTitle: 'AI employee',
        status: 'pending_acceptance',
        sessionId: randomUUID(),
        jobId: 1,
        executionId: 1,
        nodeId: 1,
        workflowId: 1,
        users: [ownerId],
      },
    });
    taskId = task.id;
  });

  afterAll(async () => {
    await app?.db.clean({ drop: true });
    await app?.destroy();
  });

  it('keeps the read and accept/reject actions available to logged-in users', async () => {
    const listed = await owner.resource('aiWorkflowTasks').list();
    expect(listed.status).toBe(200);
    expect(listed.body.data.map((row: any) => row.id)).toContain(taskId);

    const otherList = await other.resource('aiWorkflowTasks').list();
    expect(otherList.status).toBe(200);
    expect(otherList.body.data.map((row: any) => row.id)).not.toContain(taskId);
  });

  it('does not allow a logged-in user to create tasks with arbitrary users through updateAssociationValues', async () => {
    const response = await other.resource('aiWorkflowTasks').create({
      values: {
        workflowTitle: 'Injected task',
        users: [victimId],
      },
      updateAssociationValues: ['users'],
    });

    expect(response.status).toBe(403);
    const created = await app.db
      .getRepository('aiWorkflowTasks')
      .findOne({ filter: { workflowTitle: 'Injected task' } });
    expect(created).toBeFalsy();
  });

  it('does not allow a logged-in user to update task users through updateAssociationValues', async () => {
    const response = await other.resource('aiWorkflowTasks').update({
      filterByTk: taskId,
      values: { users: [victimId] },
      updateAssociationValues: ['users'],
    });

    expect(response.status).toBe(403);
    const task = await app.db.getRepository('aiWorkflowTasks').findOne({
      filterByTk: taskId,
      appends: ['users'],
    });
    expect(task.users.map((user: any) => user.id)).toEqual([ownerId]);
    const victim = await app.db.getRepository('users').findOne({ filterByTk: victimId });
    expect(victim.nickname).toBe('Victim user');
  });

  it('keeps generic create/update inaccessible to logged-in users without explicit permissions', async () => {
    expect(
      (
        await other.resource('aiWorkflowTasks').update({
          filterByTk: taskId,
          values: { workflowTitle: 'Changed by other user' },
        })
      ).status,
    ).toBe(403);
  });
});
