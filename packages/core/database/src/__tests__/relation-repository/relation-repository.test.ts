/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockDatabase, MockDatabase } from '@nocobase/database';

describe('relation repository', () => {
  let db: MockDatabase;
  beforeEach(async () => {
    db = await createMockDatabase();
  });

  afterEach(async () => {
    await db.clean({ drop: true });
    await db.close();
  });

  async function createOrderCollections(filterTargetKey: string | string[]) {
    const orders = db.collection({
      name: 'orders',
      autoGenId: false,
      filterTargetKey,
      fields: [
        { type: 'string', name: 'code', primaryKey: true },
        { type: 'integer', name: 'year' },
        { type: 'hasMany', name: 'lines', sourceKey: 'code', foreignKey: 'orderCode' },
      ],
    });
    const lines = db.collection({
      name: 'lines',
      fields: [{ type: 'string', name: 'orderCode' }],
    });
    await db.sync();
    return { orders, lines };
  }

  it('keeps JSON text with a literal percent sign as a single source key on read and create', async () => {
    const { orders, lines } = await createOrderCollections('code');
    const key = { code: 'VAT%' };
    const serialized = JSON.stringify(key);
    for (const code of [key.code, serialized]) {
      await orders.repository.create({ values: { code } });
      await lines.repository.create({ values: { orderCode: code } });
    }

    const repo = db.getRepository('orders.lines', serialized);
    const rows = await repo.find();
    expect(rows.map((row) => row.get('orderCode'))).toEqual([serialized]);

    const created = await repo.create({ values: {} });
    const stored = await lines.repository.findOne({ filterByTk: created.get('id') });
    expect(stored.get('orderCode')).toBe(serialized);

    for (const sourceId of [key, encodeURIComponent(serialized)]) {
      const matches = await db.getRepository('orders.lines', sourceId).find();
      expect(matches.map((row) => row.get('orderCode'))).toEqual([key.code]);
    }
  });

  it('keeps similar order codes distinct for scalar and composite source keys', async () => {
    const { orders, lines } = await createOrderCollections(['code', 'year']);
    const codes = ['VAT%25', 'VAT%', '1%32', '12', '%31', '1'];
    for (const code of codes) {
      await orders.repository.create({ values: { code, year: 2026 } });
      await lines.repository.create({ values: { orderCode: code } });
    }

    for (const code of codes) {
      const key = { code, year: 2026 };
      const json = JSON.stringify(key);
      for (const sourceId of [code, key, json, encodeURIComponent(json)]) {
        const rows = await db.getRepository('orders.lines', sourceId).find();
        expect(
          rows.map((row) => row.get('orderCode')),
          JSON.stringify(sourceId),
        ).toEqual([code]);
      }
    }
  });

  it('accepts a composite primary key without an explicit filterTargetKey', async () => {
    const owners = db.collection({ name: 'owners', fields: [{ type: 'string', name: 'name' }] });
    const orders = db.collection({
      name: 'orders',
      autoGenId: false,
      fields: [
        { type: 'string', name: 'code', primaryKey: true },
        { type: 'integer', name: 'year', primaryKey: true },
        { type: 'belongsTo', name: 'owner', target: 'owners', foreignKey: 'ownerId' },
      ],
    });
    await db.sync();

    const key = { code: 'VAT%', year: 2026 };
    for (const year of [2025, 2026]) {
      const owner = await owners.repository.create({ values: { name: String(year) } });
      await orders.repository.create({ values: { code: key.code, year, ownerId: owner.get('id') } });
    }

    const json = JSON.stringify(key);
    for (const sourceId of [key, json, encodeURIComponent(json)]) {
      const owner = await db.getRepository('orders.owner', sourceId).find();
      expect(owner.get('name')).toBe('2026');
    }
  });

  it('should not convert string source id to number', async () => {
    db.collection({
      name: 'tags',
      fields: [{ type: 'string', name: 'name' }],
    });
    const User = db.collection({
      name: 'users',
      autoGenId: false,
      fields: [
        { type: 'string', name: 'name' },
        { type: 'hasMany', name: 'tags', sourceKey: 'name', target: 'tags', foreignKey: 'userId' },
      ],
    });
    await db.sync();
    await User.repository.create({
      values: { name: '123', tags: [{ name: 'tag1' }] },
    });
    const repo = db.getRepository('users.tags', '123');
    await expect(repo.find()).resolves.not.toThrow();
  });
});
