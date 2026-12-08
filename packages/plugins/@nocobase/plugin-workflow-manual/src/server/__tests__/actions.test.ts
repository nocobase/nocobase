/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import Database from '@nocobase/database';
import { EXECUTION_STATUS, JOB_STATUS } from '@nocobase/plugin-workflow';
import { getApp, sleep } from '@nocobase/plugin-workflow-test';
import { MockServer } from '@nocobase/test';

// NOTE: skipped because time is not stable on github ci, but should work in local
describe('workflow > instructions > manual > actions', () => {
  let app: MockServer;
  let root;
  let rootAgent;
  let userAgents;
  let db: Database;
  let PostRepo;
  let AnotherPostRepo;
  let WorkflowModel;
  let workflow;
  let UserRepo;
  let users;
  let ManualTaskModel;
  let UserTaskRepo;

  beforeEach(async () => {
    app = await getApp({
      plugins: ['users', 'auth', 'workflow-manual'],
    });
    // await app.getPlugin('auth').install();
    db = app.db;
    WorkflowModel = db.getCollection('workflows').model;
    PostRepo = db.getCollection('posts').repository;
    AnotherPostRepo = app.dataSourceManager.dataSources.get('another').collectionManager.getRepository('posts');
    UserRepo = db.getRepository('users');
    ManualTaskModel = db.getModel('workflowManualTasks');
    UserTaskRepo = db.getRepository('userWorkflowTasks');

    root = await UserRepo.findOne();
    rootAgent = await app.agent().login(root);
    users = await UserRepo.create({
      values: [
        { id: 2, nickname: 'a' },
        { id: 3, nickname: 'b' },
      ],
    });

    userAgents = await Promise.all(users.map((user) => app.agent().login(user)));

    workflow = await WorkflowModel.create({
      enabled: true,
      type: 'collection',
      config: {
        mode: 1,
        collection: 'posts',
      },
    });
  });

  afterEach(() => app.destroy());

  it('loads, saves, and completes a client-v2 custom form and advances the workflow', async () => {
    const config = {
      assignees: [users[0].id],
      mode: 0,
      forms: {
        task: {
          type: 'custom',
          interfaceVersion: 2,
          fields: [{ name: 'notes', title: 'Review notes', type: 'text', required: true }],
          actions: [
            { key: 'save', status: JOB_STATUS.PENDING },
            { key: 'terminate', status: JOB_STATUS.REJECTED },
            { key: 'continue', status: JOB_STATUS.RESOLVED },
          ],
        },
      },
    };
    const first = await workflow.createNode({ type: 'manual', config });
    const second = await workflow.createNode({
      type: 'manual',
      config: { ...config, assignees: [users[1].id], title: `{{$jobsMapByNodeKey.${first.key}.task.notes}}` },
      upstreamId: first.id,
    });
    await first.setDownstream(second);
    const mine = userAgents[0].resource('workflowManualTasks');
    const theirs = userAgents[1].resource('workflowManualTasks');
    await PostRepo.create({ values: { title: 'Review' } });
    await vi.waitFor(async () => expect((await mine.listMine()).body.data).toHaveLength(1), { timeout: 5000 });
    const [{ id }] = (await mine.listMine()).body.data;
    const params = { filterByTk: id, appends: ['node.config', 'node.title', 'job.status', 'execution.status'] };
    const detail = await mine.get(params);
    expect(detail.body.data).toMatchObject({ node: { config }, job: { status: 0 }, execution: { status: 0 } });
    expect((await theirs.get(params)).body.data).toBeFalsy();
    const submit = (resource, key: string, notes: string) =>
      resource.submit({ filterByTk: id, values: { result: { task: { notes }, _: key } } });
    expect((await submit(theirs, 'continue', 'Other')).status).toBe(403);
    expect((await submit(mine, 'save', 'Draft')).body.data).toMatchObject({
      status: 0,
      result: { task: { notes: 'Draft' } },
    });
    expect((await theirs.listMine()).body.data).toHaveLength(0);
    expect((await submit(mine, 'continue', 'Reviewed')).body.data).toMatchObject({
      status: 1,
      result: { task: { notes: 'Reviewed' }, _: 'continue' },
    });
    await vi.waitFor(async () => expect((await theirs.listMine()).body.data).toHaveLength(1), { timeout: 5000 });
    expect((await submit(mine, 'continue', 'Duplicate')).status).toBe(400);
    const [{ id: secondId, title }] = (await theirs.listMine()).body.data;
    expect(title).toBe('Reviewed');
    const rejected = await theirs.submit({
      filterByTk: secondId,
      values: { result: { task: { notes: 'Rejected' }, _: 'terminate' } },
    });
    expect(rejected.body.data.status).toBe(JOB_STATUS.REJECTED);
    await vi.waitFor(
      async () => {
        const finished = await theirs.get({ filterByTk: secondId, appends: ['execution.status'] });
        expect(finished.body.data.execution.status).toBe(EXECUTION_STATUS.REJECTED);
      },
      { timeout: 5000 },
    );
  });

  describe('listMine', () => {
    it('only list records by current user own', async () => {
      const n1 = await workflow.createNode({
        type: 'manual',
        config: {
          assignees: [users[0].id],
          forms: {
            f1: {
              type: 'custom',
              actions: [{ status: JOB_STATUS.RESOLVED, key: 'resolve' }],
            },
          },
        },
      });

      const n2 = await workflow.createNode({
        type: 'manual',
        config: {
          assignees: [users[1].id],
          forms: {
            f1: {
              type: 'custom',
              actions: [{ status: JOB_STATUS.RESOLVED, key: 'resolve' }],
            },
          },
        },
        upstreamId: n1.id,
      });
      await n1.setDownstream(n2);

      const post = await PostRepo.create({ values: { title: 't1' } });

      await sleep(500);

      const res1 = await userAgents[0].resource('workflowManualTasks').listMine();
      expect(res1.status).toBe(200);
      expect(res1.body.data.length).toBe(1);

      const res2 = await userAgents[1].resource('workflowManualTasks').listMine();
      expect(res2.status).toBe(200);
      expect(res2.body.data.length).toBe(0);

      const j1s = await ManualTaskModel.findAll({
        filter: { userId: users[0].id },
      });
      expect(j1s.length).toBe(1);

      const res3 = await userAgents[0].resource('workflowManualTasks').submit({
        filterByTk: j1s[0].get('id'),
        values: {
          result: { f1: { title: 't1' }, _: 'resolve' },
        },
      });
      expect(res3.status).toBe(202);

      await sleep(500);

      const res4 = await userAgents[0].resource('workflowManualTasks').listMine();
      expect(res4.status).toBe(200);
      expect(res4.body.data.length).toBe(1);

      const res5 = await userAgents[1].resource('workflowManualTasks').listMine();
      expect(res5.status).toBe(200);
      expect(res5.body.data.length).toBe(1);

      const res6 = await rootAgent.resource('workflowManualTasks').listMine();
      expect(res6.status).toBe(200);
      expect(res6.body.data.length).toBe(0);
    });
  });
});
