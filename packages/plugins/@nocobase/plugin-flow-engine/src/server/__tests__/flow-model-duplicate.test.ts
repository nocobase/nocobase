/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { MockServer } from '@nocobase/test';
import { vi } from 'vitest';
import FlowModelRepository from '../repository';
import { createFlowEngineMockServer } from './test-utils';

describe('flow-model duplicate', () => {
  let app: MockServer;
  let repository: FlowModelRepository;

  afterEach(async () => {
    await app.destroy();
  });

  beforeEach(async () => {
    app = await createFlowEngineMockServer({
      registerActions: true,
      plugins: ['flow-engine'],
    });
    repository = app.db.getCollection('flowModels').repository as FlowModelRepository;
  });

  it('should duplicate subtree and keep subtree linkage', async () => {
    // Build parent -> root(uid: 'root') -> actions(uid: 'act')
    const parent = {
      uid: 'parent',
      use: 'ParentModel',
      subModels: {
        items: [
          {
            uid: 'root',
            use: 'TestModel',
            subModels: {
              actions: {
                uid: 'act',
                use: 'ChildModel',
                stepParams: { refRoot: 'root' },
              },
            },
          },
        ],
      },
    } as any;

    const saved = await repository.insertModel(parent);
    expect(saved.uid).toBe('parent');
    expect(saved.subModels.items.length).toBe(1);
    expect(saved.subModels.items[0].uid).toBe('root');
    expect(saved.subModels.items[0].subModels.actions.uid).toBe('act');

    const duplicated = await repository.duplicate('root');
    expect(duplicated).toBeTruthy();
    expect(duplicated.uid).not.toBe('root');
    const newRootUid = duplicated.uid;

    // 保持子树内部关联，不强制要求根节点重新挂载到原父级
    expect(duplicated.subKey).toBe('items');
    expect(duplicated.subType).toBe('array');

    // child action should be under new root and parentId should be new root uid
    const newAction = duplicated.subModels.actions;
    expect(newAction).toBeTruthy();
    expect(newAction.uid).not.toBe('act');
    expect(newAction.parentId).toBe(newRootUid);

    // stepParams deep replacement: refRoot should point to new root uid
    expect(newAction.stepParams?.refRoot).toBe(newRootUid);
  });

  it('batches closure paths for a large copy and preserves group order, async descendants and creation hooks', async () => {
    const items = Array.from({ length: 200 }, (_, index) => ({
      uid: `item-${index}`,
      use: 'Item',
      stepParams: { index },
      subModels: { detail: { uid: `detail-${index}`, use: 'Detail', async: true } },
    }));
    await repository.insertModel({
      uid: 'source',
      use: 'Root',
      subModels: { items, toolbar: [{ uid: 'tool', use: 'Tool' }] },
    });

    const created = vi.fn();
    app.db.on('flowModels.afterSaveWithAssociations', created);
    const query = vi.spyOn(app.db.sequelize, 'query');
    const pathTable = app.db.getModel('flowModelTreePath').tableName.toLowerCase();
    const copy = await repository.duplicate('source');
    const pathSql = query.mock.calls
      .map(([sql]) => (typeof sql === 'string' ? sql : sql.query).toLowerCase())
      .filter((sql) => sql.includes(pathTable));
    query.mockRestore();
    expect(created).toHaveBeenCalledTimes(402);
    // 1,003 closure rows: one root batch, one batch for direct children and two for grandchildren.
    expect(pathSql.map((sql) => sql.trimStart().split(/\s+/)[0])).toEqual([
      'select',
      'insert',
      'insert',
      'insert',
      'insert',
      'select',
    ]);
    expect(copy.subModels.items.map((item: { stepParams: { index: number } }) => item.stepParams.index)).toEqual(
      items.map((item) => item.stepParams.index),
    );
    expect(copy.subModels.items[0].subModels?.detail).toBeUndefined();
    const full = await repository.findModelById(copy.uid, { includeAsyncNode: true });
    const last = full.subModels.items[199];
    const detail = last.subModels.detail;
    expect(detail.parentId).toBe(last.uid);
    const paths = app.db.getModel('flowModelTreePath');
    expect(await paths.count({ where: { ancestor: copy.uid } })).toBe(402);
    expect(await paths.findOne({ where: { ancestor: copy.uid, descendant: detail.uid }, raw: true })).toMatchObject({
      depth: 2,
      sort: null,
    });
    expect(await paths.findOne({ where: { ancestor: copy.uid, descendant: last.uid }, raw: true })).toMatchObject({
      depth: 1,
      sort: 200,
    });
    expect(
      await paths.findOne({ where: { ancestor: copy.uid, descendant: copy.subModels.toolbar[0].uid }, raw: true }),
    ).toMatchObject({
      depth: 1,
      sort: 1,
    });
  });

  it('exposes all ancestor paths to a child creation hook', async () => {
    await repository.insertModel({
      uid: 'root',
      use: 'Root',
      subModels: { item: { uid: 'parent', use: 'Parent', subModels: { detail: { uid: 'child', use: 'Child' } } } },
    });
    const observed: number[] = [];
    app.db.on('flowModels.beforeCreate', async (model, { transaction }) => {
      const { parentId } = FlowModelRepository.optionsToJson(model.get('options'));
      if (parentId) {
        observed.push(
          await app.db.getModel('flowModelTreePath').count({ where: { descendant: parentId }, transaction }),
        );
      }
    });
    await repository.duplicate('root');
    expect(observed).toEqual([1, 2]);
  });

  it('should duplicate when a node has multiple parents in tree path', async () => {
    const tree = {
      uid: 'tree-parent',
      use: 'ParentModel',
      subModels: {
        items: [
          {
            uid: 'tree-root',
            use: 'RootModel',
            subModels: {
              inner: {
                uid: 'p-in',
                use: 'InnerParentModel',
                subModels: {
                  child: {
                    uid: 'shared-child',
                    use: 'ChildModel',
                  },
                },
              },
            },
          },
        ],
      },
    } as any;

    await repository.insertModel(tree);

    const treePath = app.db.getCollection('flowModelTreePath').repository;
    await treePath.create({
      values: {
        ancestor: 'z-external-parent',
        descendant: 'shared-child',
        depth: 1,
      },
    });

    // A stale direct edge gives shared-child the same stored depth as its chosen parent, p-in.
    await treePath.update({
      filter: { ancestor: 'tree-root', descendant: 'shared-child' },
      values: { depth: 1 },
    });

    const duplicated = await repository.duplicate('tree-root');
    expect(duplicated).toBeTruthy();
    expect(duplicated.uid).not.toBe('tree-root');

    const newInner = duplicated.subModels.inner;
    expect(newInner).toBeTruthy();
    expect(newInner.uid).not.toBe('p-in');

    const newChild = newInner.subModels.child;
    expect(newChild).toBeTruthy();
    expect(newChild.uid).not.toBe('shared-child');
    expect(newChild.parentId).toBe(newInner.uid);
  });

  it('keeps nodes with cyclic legacy parent edges reachable in the copy', async () => {
    await repository.insertModel({
      uid: 'cycle-root',
      use: 'Root',
      subModels: { outer: { uid: 'outer', use: 'Outer', subModels: { inner: { uid: 'inner', use: 'Inner' } } } },
    });
    await app.db.getRepository('flowModelTreePath').create({
      values: { ancestor: 'inner', descendant: 'outer', depth: 1 },
    });

    const copy = await repository.duplicate('cycle-root');
    const rows = await repository.findNodesById(copy.uid, { includeAsyncNode: true });
    expect(rows).toHaveLength(3);
    expect(rows.map((row) => Number(row['depth'])).sort()).toEqual([0, 1, 2]);
    for (const row of rows.filter((row) => row['depth'] > 0)) {
      expect(FlowModelRepository.optionsToJson(row['options']).parentId).toBe(row['parent']);
    }
  });

  it('should duplicate async subtrees (async nodes are not returned by default)', async () => {
    const tree = {
      uid: 'dup-parent',
      use: 'ParentModel',
      subModels: {
        items: [
          {
            uid: 'dup-root',
            use: 'RootModel',
            subModels: {
              // 模拟弹窗/子页面等按需加载的异步子树
              page: {
                uid: 'dup-page',
                async: true,
                use: 'PageModel',
                subModels: {
                  content: {
                    uid: 'dup-page-content',
                    use: 'ContentModel',
                  },
                },
              },
            },
          },
        ],
      },
    } as any;

    await repository.insertModel(tree);

    const duplicated = await repository.duplicate('dup-root');
    expect(duplicated).toBeTruthy();
    expect(duplicated.uid).not.toBe('dup-root');

    // duplicate() 默认返回不包含 async 子树（与 findModelById 的默认行为一致）
    expect(duplicated.subModels?.page).toBeUndefined();

    // 需要显式 includeAsyncNode 才能读取到异步子树
    const duplicatedWithAsync = await repository.findModelById(duplicated.uid, { includeAsyncNode: true });
    const newPage = duplicatedWithAsync.subModels?.page;
    expect(newPage).toBeTruthy();
    expect(newPage.uid).not.toBe('dup-page');
    expect(newPage.parentId).toBe(duplicated.uid);

    const newContent = newPage.subModels?.content;
    expect(newContent).toBeTruthy();
    expect(newContent.uid).not.toBe('dup-page-content');
    expect(newContent.parentId).toBe(newPage.uid);
  });

  it('should overwrite uid fields embedded in node options when duplicating', async () => {
    const tree = {
      uid: 'dup-options-parent',
      use: 'ParentModel',
      subModels: {
        items: [
          {
            uid: 'dup-options-root',
            use: 'RootModel',
            subModels: {
              items: [
                {
                  uid: 'dup-options-item',
                  use: 'WrapperModel',
                  name: 'dup-options-item',
                  subModels: {
                    field: {
                      uid: 'dup-options-field',
                      use: 'FieldModel',
                      name: 'dup-options-field',
                      stepParams: {
                        popupSettings: {
                          openView: {
                            popupTemplateUid: 'popup-template-1',
                            popupTemplateMode: 'reference',
                          },
                        },
                      },
                    },
                  },
                },
              ],
            },
          },
        ],
      },
    } as any;

    await repository.insertModel(tree);
    const polluteNodeOptions = async (rowUid: string, values: Record<string, unknown>) => {
      const row = await repository.model.findByPk(rowUid);
      const options = FlowModelRepository.optionsToJson(row.get('options') || {});
      await row.update(
        {
          options: {
            ...options,
            ...values,
          },
        },
        {
          hooks: false,
        },
      );
    };
    await polluteNodeOptions('dup-options-root', {
      uid: 'dup-options-root',
      parent: 'stale-root-parent',
      parentId: 'stale-root-parent',
    });
    await polluteNodeOptions('dup-options-item', {
      uid: 'dup-options-item',
      parent: 'stale-item-parent',
      parentId: 'stale-item-parent',
    });
    await polluteNodeOptions('dup-options-field', {
      uid: 'dup-options-field',
      parent: 'stale-field-parent',
      parentId: 'stale-field-parent',
    });

    const duplicatedWithAsync = await repository.findModelById('dup-options-root', { includeAsyncNode: true });
    expect(duplicatedWithAsync.uid).toBe('dup-options-root');
    expect(duplicatedWithAsync.parentId).toBe('dup-options-parent');
    expect(duplicatedWithAsync.subModels.items[0].uid).toBe('dup-options-item');
    expect(duplicatedWithAsync.subModels.items[0].parentId).toBe('dup-options-root');
    expect(duplicatedWithAsync.subModels.items[0].subModels.field.uid).toBe('dup-options-field');
    expect(duplicatedWithAsync.subModels.items[0].subModels.field.parentId).toBe('dup-options-item');

    const duplicated = await repository.duplicate('dup-options-root');
    expect(duplicated).toBeTruthy();
    expect(duplicated.uid).not.toBe('dup-options-root');
    expect(duplicated.parentId).toBeUndefined();

    const duplicatedTree = await repository.findModelById(duplicated.uid, { includeAsyncNode: true });
    const newItem = duplicatedTree.subModels.items[0];
    expect(newItem).toBeTruthy();
    expect(newItem.uid).not.toBe('dup-options-item');
    expect(newItem.parentId).toBe(duplicated.uid);

    const newField = newItem.subModels.field;
    expect(newField).toBeTruthy();
    expect(newField.uid).not.toBe('dup-options-field');
    expect(newField.parentId).toBe(newItem.uid);
    expect(newField.stepParams?.popupSettings?.openView?.popupTemplateUid).toBe('popup-template-1');

    const originalTree = await repository.findModelById('dup-options-root', { includeAsyncNode: true });
    expect(originalTree.parentId).toBe('dup-options-parent');
    expect(originalTree.subModels.items[0].uid).toBe('dup-options-item');

    for (const duplicatedUid of [duplicatedTree.uid, newItem.uid, newField.uid]) {
      const row = await repository.model.findByPk(duplicatedUid);
      const options = FlowModelRepository.optionsToJson(row.get('options') || {});
      expect(options.uid).toBeUndefined();
    }
  });
});
