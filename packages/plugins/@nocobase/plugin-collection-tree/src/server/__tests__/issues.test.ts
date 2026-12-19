/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Database } from '@nocobase/database';
import { MockServer, createMockServer } from '@nocobase/test';

describe('issues', async () => {
  let app: MockServer;
  let db: Database;
  beforeEach(async () => {
    app = await createMockServer({
      plugins: ['collection-tree'],
    });
    db = app.db;
    db.collection({
      name: 'tree',
      tree: 'adjacency-list',
      fields: [
        {
          type: 'string',
          name: 'name',
        },
        {
          type: 'belongsTo',
          name: 'parent',
          foreignKey: 'parentId',
          treeParent: true,
          onDelete: 'CASCADE',
        },
        {
          type: 'hasMany',
          name: 'children',
          foreignKey: 'parentId',
          treeChildren: true,
          onDelete: 'CASCADE',
        },
      ],
    });
    await db.sync();
  });

  afterEach(async () => {
    await db.clean({ drop: true });
    await app.destroy();
  });

  it('should not set itself as parent', async () => {
    expect.assertions(1);
    const root = await db.getRepository('tree').create({
      values: {
        name: 'root',
      },
    });
    try {
      await root.update({
        parentId: root.get('id'),
      });
    } catch (error) {
      expect(error.message).toBe('Cannot set itself as the parent node');
    }
  });

  it('should not set descendant as parent', async () => {
    expect.assertions(1);
    const root = await db.getRepository('tree').create({
      values: {
        name: 'root',
      },
    });
    const child = await db.getRepository('tree').create({
      values: {
        name: 'child',
        parentId: root.get('id'),
      },
    });

    try {
      await root.update({
        parentId: child.get('id'),
      });
    } catch (error) {
      expect(error.message).toBe('Cannot set a descendant node as the parent node');
    }
  });

  it.skipIf(!process.env.DB_DIALECT || process.env.DB_DIALECT === 'sqlite')(
    'rejects one of two concurrent moves that would form a cycle',
    async () => {
      const repo = db.getRepository('tree');
      const a = await repo.create({ values: { name: 'A' } });
      const b = await repo.create({ values: { name: 'B' } });

      // Both transactions must have loaded their original row before either validates the move.
      let ready = 0;
      let release: () => void;
      const bothLoaded = new Promise<void>((resolve) => {
        release = resolve;
      });
      db.getModel('tree').beforeUpdate(() => {
        if (++ready === 2) {
          release();
        }
        return bothLoaded;
      });

      const results = await Promise.allSettled([
        repo.update({ filterByTk: a.id, values: { parentId: b.id } }),
        repo.update({ filterByTk: b.id, values: { parentId: a.id } }),
      ]);
      expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
      expect(results).toContainEqual({
        status: 'rejected',
        reason: new Error('Cannot set a descendant node as the parent node'),
      });
      const roots = await repo.find({ tree: true });
      expect(roots).toHaveLength(1);
      const children = roots[0].get('children');
      expect(children).toHaveLength(1);
      const [child] = children;
      expect(child.get('parentId')).toEqual(roots[0].id);
      expect(new Set([roots[0].id, child.id])).toEqual(new Set([a.id, b.id]));
    },
  );

  it('stops a cyclic cascade and leaves the records and paths intact', async () => {
    const repo = db.getRepository('tree');
    const a = await repo.create({ values: { name: 'A' } });
    const b = await repo.create({ values: { name: 'B', parentId: a.id } });
    await db.getModel('tree').update({ parentId: b.id }, { where: { id: a.id }, hooks: false });

    // Bound the test even if the cycle guard regresses.
    let visits = 0;
    db.on('tree.beforeDestroy', () => {
      if (++visits > 3) {
        throw new Error('Unexpected repeated cascade');
      }
    });
    await expect(repo.destroy({ filterByTk: a.id })).rejects.toThrow(
      `Cycle detected in tree: ${a.id} -> ${b.id} -> ${a.id}`,
    );
    expect(await repo.count()).toBe(2);
    expect(await db.getRepository('main_tree_path').count()).toBe(2);
  });

  it('can delete a subtree below a cycle without deleting the cyclic ancestors', async () => {
    const repo = db.getRepository('tree');
    const a = await repo.create({ values: { name: 'A' } });
    const b = await repo.create({ values: { name: 'B', parentId: a.id } });
    const c = await repo.create({ values: { name: 'C', parentId: b.id } });
    await repo.create({ values: { name: 'D', parentId: c.id } });
    await db.getModel('tree').update({ parentId: b.id }, { where: { id: a.id }, hooks: false });

    await repo.destroy({ filterByTk: c.id });
    expect((await repo.find({ sort: ['id'] })).map((row) => row.id)).toEqual([a.id, b.id]);
    expect(await db.getRepository('main_tree_path').count()).toBe(2);
  });

  it('cascades a batch of healthy roots without repeating ancestor queries for their descendants', async () => {
    const repo = db.getRepository('tree');
    const a = await repo.create({ values: { name: 'A' } });
    const b = await repo.create({ values: { name: 'B', parentId: a.id } });
    await repo.create({ values: { name: 'C', parentId: b.id } });
    const d = await repo.create({ values: { name: 'D' } });
    await repo.create({ values: { name: 'E', parentId: d.id } });

    const findParent = vi.spyOn(repo, 'findOne');
    await repo.destroy({ filterByTk: [a.id, d.id] });
    expect(findParent).not.toHaveBeenCalled();
    findParent.mockRestore();
    expect(await repo.count()).toBe(0);
    expect(await db.getRepository('main_tree_path').count()).toBe(0);
  });

  it('uses the configured parent key for indirect moves and cyclic cascades', async () => {
    const collection = db.collection({
      name: 'categories',
      tree: 'adjacency-list',
      fields: [
        { type: 'belongsTo', name: 'parent', foreignKey: 'categoryId', treeParent: true, onDelete: 'CASCADE' },
        { type: 'hasMany', name: 'children', foreignKey: 'categoryId', treeChildren: true, onDelete: 'CASCADE' },
      ],
    });
    await db.sync();
    const repo = collection.repository;
    const a = await repo.create({ values: {} });
    const b = await repo.create({ values: { categoryId: a.id } });
    const c = await repo.create({ values: { categoryId: b.id } });
    await expect(repo.update({ filterByTk: a.id, values: { categoryId: c.id } })).rejects.toThrow(
      'Cannot set a descendant node as the parent node',
    );

    await collection.model.update({ categoryId: c.id }, { where: { id: a.id }, hooks: false });
    db.on('categories.beforeDestroy', () => {
      throw new Error('The cycle must be rejected before cascading');
    });
    await expect(repo.destroy({ filterByTk: a.id })).rejects.toThrow(
      `Cycle detected in categories: ${a.id} -> ${c.id} -> ${b.id} -> ${a.id}`,
    );
  });

  it('preserves SET NULL behavior when removing a node in a cycle', async () => {
    const collection = db.collection({
      name: 'categories',
      tree: 'adjacency-list',
      fields: [
        { type: 'belongsTo', name: 'parent', foreignKey: 'parentId', treeParent: true, onDelete: 'SET NULL' },
        { type: 'hasMany', name: 'children', foreignKey: 'parentId', treeChildren: true, onDelete: 'SET NULL' },
      ],
    });
    await db.sync();
    const repo = collection.repository;
    const a = await repo.create({ values: {} });
    const b = await repo.create({ values: { parentId: a.id } });
    await collection.model.update({ parentId: b.id }, { where: { id: a.id }, hooks: false });

    await repo.destroy({ filterByTk: a.id });
    expect(await repo.count()).toBe(1);
    expect((await repo.findOne({ filterByTk: b.id })).get('parentId')).toBeNull();
  });

  it('should report cycle path when listing dirty tree data', async () => {
    expect.assertions(1);
    const root = await db.getRepository('tree').create({
      values: {
        name: 'root',
      },
    });
    const child = await db.getRepository('tree').create({
      values: {
        name: 'child',
        parentId: root.get('id'),
      },
    });

    await db.getModel('tree').update(
      {
        parentId: child.get('id'),
      },
      {
        where: {
          id: root.get('id'),
        },
        hooks: false,
      },
    );

    try {
      await db.getRepository('tree').find({
        tree: true,
        filter: {
          id: [root.get('id'), child.get('id')],
        },
      });
    } catch (error) {
      expect(error.message).toBe(
        `Cycle detected in tree: ${root.get('id')} -> ${child.get('id')} -> ${root.get('id')}`,
      );
    }
  });
});
