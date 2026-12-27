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

  it('keeps similar order codes distinct for scalar and composite source keys', async () => {
    const orders = db.collection({
      name: 'orders',
      autoGenId: false,
      filterTargetKey: ['code', 'year'],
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
