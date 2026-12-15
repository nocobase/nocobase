/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { getApp } from '@nocobase/plugin-workflow-test';
import { MockServer } from '@nocobase/test';
import { EXECUTION_STATUS } from '../../constants';

describe('workflow audit fields', () => {
  let app: MockServer;

  beforeEach(async () => {
    app = await getApp();
  });

  afterEach(() => app.destroy());

  it('keeps assigned users on create and update without writing user attributes', async () => {
    const { db } = app;
    const users = db.getRepository('users');
    const creator = await users.create({ values: { nickname: 'Creator' } });
    const editor = await users.create({ values: { nickname: 'Editor' } });
    const workflow = await db.getModel('workflows').create({
      title: 'Record attribution',
      enabled: true,
      sync: true,
      type: 'collection',
      config: { mode: 1, collection: 'posts' },
    });
    const create = await workflow.createNode({
      type: 'create',
      config: {
        collection: 'comments',
        params: {
          values: {
            content: 'new',
            createdBy: { id: creator.id, nickname: 'Ignored' },
            updatedById: creator.id,
          },
        },
      },
    });
    const update = await workflow.createNode({
      type: 'update',
      upstreamId: create.id,
      config: {
        collection: 'comments',
        params: {
          filter: { id: `{{$jobsMapByNodeKey.${create.key}.id}}` },
          values: { content: 'edited', updatedBy: editor.id },
        },
      },
    });
    await create.setDownstream(update);

    await db.getRepository('posts').create({ values: { title: 'Trigger' } });
    const [execution] = await workflow.getExecutions();
    expect(execution.status).toBe(EXECUTION_STATUS.RESOLVED);
    const [created] = await execution.getJobs({ order: [['id', 'ASC']] });
    expect(created.result).toMatchObject({ createdById: creator.id, updatedById: creator.id });
    const comment = await db.getRepository('comments').findOne();
    expect(comment.get()).toMatchObject({ content: 'edited', createdById: creator.id, updatedById: editor.id });
    expect((await creator.reload()).get('nickname')).toBe('Creator');
  });
});
