/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { MockServer } from '@nocobase/test';
import { createFlowEngineMockServer } from './test-utils';

describe('flowModels:save', () => {
  let app: MockServer;
  const block = { uid: 'block', parentId: 'outer', subKey: 'items', subType: 'array', use: 'DetailsBlockModel' };
  const grid = { uid: 'grid', parentId: block.uid, subKey: 'grid', subType: 'object', use: 'DetailsGridModel' };
  const field = { uid: 'field', parentId: grid.uid, subKey: 'items', subType: 'array', use: 'DetailsItemModel' };
  const save = (data: object, params = {}) => app.agent().post('/api/flowModels:save').query(params).send(data);
  const settings = (data: object) => save({ ...data, stepParams: { layout: { colon: false } } }, { updateOnly: true });
  const destroy = (uid: string) => app.agent().post('/api/flowModels:destroy').query({ filterByTk: uid }).expect(200);
  const read = async () => {
    const { body } = await app.agent().get('/api/flowModels:findOne').query({ uid: 'outer' }).expect(200);
    return body.data.subModels?.items?.[0];
  };

  beforeEach(async () => {
    app = await createFlowEngineMockServer({
      resourcer: { prefix: '/api' },
      plugins: ['error-handler', 'flow-engine'],
    });
    await save({ uid: 'outer', use: 'BlockGridModel' }).expect(200);
  });

  afterEach(async () => {
    await app.destroy();
  });

  it('rejects stale settings without recreating a deleted block, grid or field', async () => {
    await save({ ...block, subModels: { grid: { ...grid, subModels: { items: [field] } } } }).expect(200);
    await destroy(block.uid);
    const message = '区块或网格已变更或删除，请刷新页面后再保存。';
    for (const model of [grid, block]) {
      const { body } = await settings(model).set('X-Locale', 'zh-CN').expect(409);
      expect(body.errors[0].message).toBe(message);
    }
    const { body } = await save(field, { requireParent: true }).set('X-Locale', 'zh-CN').expect(409);
    expect(body.errors[0].message).toBe(message);
    const english = await settings(grid).set('X-Locale', 'en-US').expect(409);
    expect(english.body.errors[0].message).toBe(
      'The block or grid has changed or been deleted. Refresh the page before saving again.',
    );
    for (const uid of [block.uid, grid.uid, field.uid]) {
      expect(await app.db.getRepository('flowModels').findOne({ filterByTk: uid })).toBeFalsy();
      expect(await app.db.getRepository('flowModelTreePath').count({ filter: { descendant: uid } })).toBe(0);
    }
  });

  it('supports creating the block and grid separately and editing settings without resending children', async () => {
    await save(grid, { requireParent: true }).expect(409);
    await save(block, { requireParent: true }).expect(200);
    await save(grid, { requireParent: true }).expect(200);
    await save(field, { requireParent: true }).expect(200);
    await settings(block).expect(200);
    await settings(grid).expect(200);
    const stepParams = { layout: { colon: false } };
    expect(await read()).toMatchObject({
      uid: block.uid,
      stepParams,
      subModels: { grid: { uid: grid.uid, stepParams, subModels: { items: [{ uid: field.uid }] } } },
    });
  });

  it('requires the original parent and slot when saving settings', async () => {
    await save({ ...block, subModels: { grid } }).expect(200);
    await settings({ ...grid, parentId: 'outer' }).expect(409);
    await settings({ ...grid, subKey: 'items' }).expect(409);
    expect((await read()).subModels.grid).toMatchObject({ uid: grid.uid, parentId: block.uid, subKey: 'grid' });
  });

  it('does not overwrite a replacement grid with a different UID or type', async () => {
    await save({ ...block, subModels: { grid } }).expect(200);
    await destroy(grid.uid);
    await save({ ...grid, uid: 'replacement' }, { requireParent: true }).expect(200);
    await settings(grid).expect(409);
    expect((await read()).subModels.grid.uid).toBe('replacement');
    await destroy('replacement');
    await save({ ...grid, use: 'ReferenceFormGridModel' }, { requireParent: true }).expect(200);
    await settings(grid).expect(409);
    expect((await read()).subModels.grid.use).toBe('ReferenceFormGridModel');
  });
});
