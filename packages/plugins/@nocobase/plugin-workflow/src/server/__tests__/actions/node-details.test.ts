/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { getApp } from '@nocobase/plugin-workflow-test';
import type { MockServer } from '@nocobase/test';

describe('workflow node details grid', () => {
  let app: MockServer;
  const save = (values: Record<string, unknown>) => app.agent().post('/api/flowModels:save').send(values);
  const block = { uid: 'details', parentId: 'outer', subKey: 'items', subType: 'array', use: 'NodeDetailsModel' };
  const grid = { uid: 'fields', parentId: block.uid, subKey: 'grid', subType: 'object', use: 'NodeDetailsGridModel' };
  const details = { ...block, subModels: { grid } };

  beforeEach(async () => {
    app = await getApp({ resourcer: { prefix: '/api' }, plugins: ['error-handler', 'flow-engine'] });
    await save({
      uid: 'page',
      use: 'ApprovalChildPageModel',
      subModels: {
        tabs: [
          {
            uid: 'tab',
            use: 'ApprovalChildPageTabModel',
            subModels: {
              grid: { uid: 'outer', use: 'ApprovalBlockGridModel', async: true },
            },
          },
        ],
      },
    }).expect(200);
  });

  afterEach(async () => {
    await app.destroy();
  });

  it('does not resurrect a deleted details block or its grid from stale settings', async () => {
    await save(details).expect(200);
    await app.agent().post('/api/flowModels:destroy').query({ filterByTk: block.uid }).expect(200);
    const gridSave = await save({ ...grid, stepParams: { gridSettings: {} } });
    const layoutSave = await save({ ...block, stepParams: { detailsSettings: { layout: { colon: false } } } });
    expect([gridSave.status, layoutSave.status]).toEqual([409, 409]);
    const field = { uid: 'trip', use: 'DetailsItemModel', parentId: grid.uid, subKey: 'items', subType: 'array' };
    const fieldSave = await save(field).set('X-Locale', 'zh-CN').expect(409);
    expect(fieldSave.body.errors[0].message).toContain('刷新');
    for (const uid of [block.uid, grid.uid, field.uid]) {
      expect(await app.db.getRepository('flowModels').findOne({ filterByTk: uid })).toBeFalsy();
      expect(await app.db.getRepository('flowModelTreePath').count({ filter: { descendant: uid } })).toBe(0);
    }
  });

  it('rejects an early grid save and lets the complete block create all paths', async () => {
    await save(grid).expect(409);
    await save(details).expect(200);
    await save({ ...grid, stepParams: { gridSettings: {} } }).expect(200);
    await save({ ...block, stepParams: { detailsSettings: { layout: { colon: false } } } }).expect(200);

    const paths = await app.db.getRepository('flowModelTreePath').find({
      filter: { descendant: grid.uid },
      sort: ['depth'],
    });
    expect(paths.map((row) => row.get('ancestor'))).toEqual(['fields', 'details', 'outer', 'tab', 'page']);
    const { body } = await app
      .agent()
      .get('/api/flowModels:findOne')
      .query({ parentId: 'tab', subKey: 'grid' })
      .expect(200);
    expect(body.data.subModels.items[0]).toMatchObject({
      uid: block.uid,
      stepParams: { detailsSettings: { layout: { colon: false } } },
      subModels: { grid: { uid: grid.uid } },
    });
  });

  it('keeps the replacement block and its reference grid when the old layout arrives late', async () => {
    await save(details).expect(200);
    await app.agent().post('/api/flowModels:destroy').query({ filterByTk: block.uid }).expect(200);
    await save({
      ...block,
      uid: 'replacement',
      subModels: { grid: { uid: 'reference', use: 'ReferenceFormGridModel' } },
    }).expect(200);

    const response = await save(block).set('X-Locale', 'zh-CN').expect(409);
    expect(response.body.errors[0].message).toContain('刷新');
    await save(grid).expect(409);
    const { body } = await app.agent().get('/api/flowModels:findOne').query({ uid: 'outer' }).expect(200);
    expect(body.data.subModels.items).toMatchObject([
      { uid: 'replacement', subModels: { grid: { uid: 'reference', use: 'ReferenceFormGridModel' } } },
    ]);
  });
});
