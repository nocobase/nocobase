/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { MockServer } from '@nocobase/test';
import { createApp } from '../index';

describe('collections repository', () => {
  let app: MockServer;
  let agent;
  let db;

  beforeEach(async () => {
    app = await createApp();
    db = app.db;

    agent = app.agent();
  });

  afterEach(async () => {
    await app.destroy();
  });

  it('should get foreign key after create belongs to association', async () => {
    await agent.resource('collections').create({
      values: {
        name: 'users',
        fields: [
          {
            type: 'string',
            name: 'name',
          },
        ],
      },
    });

    await agent.resource('collections').create({
      values: {
        name: 'posts',
        fields: [
          {
            type: 'string',
            name: 'title',
          },
        ],
      },
    });

    await agent.resource('collections.fields', 'posts').create({
      values: {
        name: 'user',
        type: 'belongsTo',
        target: 'users',
        foreignKey: 'userId',
        interface: 'm2o',
      },
    });

    // expect userId field exists in fields collection
    const foreignKeyRecord = await db.getRepository('fields').findOne({
      filter: {
        name: 'userId',
        collectionName: 'posts',
      },
    });

    expect(foreignKeyRecord).toBeDefined();
    expect(foreignKeyRecord.get('autoFill')).toBeUndefined();

    // fetch list meta
    const listMetaResp = await agent.resource('collections').listMeta({});
    expect(listMetaResp.status).toBe(200);

    // expect foreign key is added
    const data = listMetaResp.body.data;
    const postData = data.find((item) => item.name === 'posts');

    expect(postData.fields.find((field) => field.name === 'userId')).toBeDefined();
  });

  describe('UUID foreign keys', () => {
    beforeEach(async () => {
      await agent.resource('collections').create({
        values: {
          name: 'vendors',
          autoGenId: false,
          fields: [{ name: 'id', type: 'uuid', primaryKey: true }],
        },
      });
    });

    async function addVendorRelation() {
      const response = await agent.resource('collections.fields', 'products').create({
        values: { name: 'vendor', type: 'belongsTo', interface: 'm2o', target: 'vendors', foreignKey: 'vendorId' },
      });
      expect(response.status).toBe(200);
    }

    it('leaves a generated UUID foreign key empty when the relation is omitted', async () => {
      await agent.resource('collections').create({ values: { name: 'products' } });
      await addVendorRelation();

      const products = db.getRepository('products');
      const response = await agent.resource('products').create({ values: {} });
      expect(response.status).toBe(200);
      const product = await products.findOne({ filterByTk: response.body.data.id });
      expect(product.vendorId).toBeNull();

      const vendor = await db.getRepository('vendors').create({});
      const linked = await products.create({ values: { vendorId: vendor.id } });
      expect((await products.findOne({ filterByTk: linked.id, appends: ['vendor'] })).vendor.id).toBe(vendor.id);
    });

    it.each([true, false, undefined])('preserves autoFill=%s on an existing UUID foreign key', async (autoFill) => {
      await agent.resource('collections').create({
        values: { name: 'products', fields: [{ name: 'vendorId', type: 'uuid', autoFill }] },
      });
      await addVendorRelation();

      const field = await db
        .getRepository('fields')
        .findOne({ filter: { collectionName: 'products', name: 'vendorId' } });
      expect(field.get('isForeignKey')).toBe(true);
      expect(field.get('autoFill')).toBe(autoFill);

      const products = db.getRepository('products');
      const product = await products.create({});
      const saved = await products.findOne({ filterByTk: product.id });
      if (autoFill === false) {
        expect(saved.vendorId).toBeNull();
      } else {
        expect(saved.vendorId).toEqual(expect.any(String));
      }
    });
  });
});
