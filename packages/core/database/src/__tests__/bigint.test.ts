/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockDatabase, Database } from '@nocobase/database';

describe.skipIf(process.env['DB_DIALECT'] === 'sqlite')('collection', () => {
  let db: Database;

  beforeEach(async () => {
    db = await createMockDatabase({
      logging: console.log,
    });

    await db.clean({ drop: true });
  });

  afterEach(async () => {
    await db.close();
  });

  it('should using bigint for id field', async () => {
    const collection = db.collection({
      name: 'users',
      fields: [{ type: 'hasOne', name: 'profile' }],
    });

    await db.sync();
    const tableInfo = await db.sequelize.getQueryInterface().describeTable(collection.model.tableName);

    if (db.inDialect('mariadb')) {
      expect(tableInfo['id'].type).toBe('BIGINT(20)');
    } else {
      expect(tableInfo['id'].type).toBe('BIGINT');
    }

    const profile = db.collection({
      name: 'profiles',
      fields: [
        {
          type: 'belongsTo',
          name: 'user',
        },
      ],
    });

    await db.sync();

    const profileTableInfo = await db.sequelize.getQueryInterface().describeTable(profile.model.tableName);

    if (db.inDialect('mariadb')) {
      expect(profileTableInfo[profile.model.rawAttributes['userId'].field].type).toBe('BIGINT(20)');
    } else {
      expect(profileTableInfo[profile.model.rawAttributes['userId'].field].type).toBe('BIGINT');
    }
  });

  it('should handle with number bigger than javascript MAX_SAFE_INTEGER ', async () => {
    const Test = db.collection({
      name: 'test',
      autoGenId: false,
      fields: [
        {
          type: 'bigInt',
          name: 'id',
          primaryKey: true,
        },
      ],
    });

    await db.sync();

    await Test.repository.create({
      values: {
        id: '35809622393264128',
      },
    });

    const item = await Test.repository.findOne();

    expect(item.toJSON()['id']).toBe('35809622393264128');
  });

  it('should return number type when bigint is less than MAX_SAFE_INTEGER', async () => {
    const Test = db.collection({
      name: 'test',
      autoGenId: false,
      fields: [
        {
          type: 'bigInt',
          name: 'id',
          primaryKey: true,
        },
        {
          type: 'bigInt',
          name: 'id2',
        },
      ],
    });

    await db.sync();

    await Test.repository.create({
      values: [
        {
          id: '123456',
          id2: '35809622393264128',
        },
        {
          id: '35809622393264128',
          id2: '123456',
        },
      ],
    });

    const item = await Test.repository.findOne();

    expect(item.toJSON()['id']).toBe(123456);
    expect(item.id).toBe(123456);
    expect(item['id']).toBe(123456);

    const items = await Test.repository.find({
      raw: true,
    });

    expect(items[0]['id']).toBe(123456);
  });

  it.runIf(process.env.DB_DIALECT === 'mariadb')(
    'returns the stored auto-increment IDs and preserves decimal scale',
    async () => {
      const { model } = db.collection({
        name: 'payments',
        autoGenId: false,
        timestamps: false,
        fields: [
          { name: 'paymentId', field: 'payment_id', type: 'bigInt', primaryKey: true, autoIncrement: true },
          { name: 'amount', type: 'decimal', precision: 24, scale: 4 },
        ],
      });
      await db.sync();

      const values = [{ amount: '12.3400' }, { amount: '9007199254740993.0123' }];
      const payments = await model.bulkCreate(values);
      expect(payments.map((payment) => payment.get('paymentId'))).toEqual([1, 2]);
      const stored = await model.findAll({ order: [['paymentId', 'ASC']] });
      expect(stored.map((payment) => payment.get('amount'))).toEqual(values.map(({ amount }) => amount));

      await model.create({ paymentId: '9007199254741001' });
      const large = await model.bulkCreate(values);
      const latest = await model.findAll({ order: [['paymentId', 'DESC']], limit: 2 });
      const ids = latest.reverse().map((payment) => payment.get('paymentId'));
      expect(ids).toEqual(['9007199254741002', '9007199254741003']);
      expect(large.map((payment) => payment.get('paymentId'))).toEqual(ids);
    },
  );
});
