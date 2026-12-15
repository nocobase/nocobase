/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { isPg, MockServer } from '@nocobase/test';
import { createApp } from '..';

describe('target collection', () => {
  let app: MockServer;

  function expectInvalidTarget(response: { status: number; body: unknown }) {
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ errors: [{ code: 'INVALID_TARGET_COLLECTION' }] });
  }

  beforeEach(async () => {
    app = await createApp();
    app.db.collection({
      name: 'assets',
      fields: [
        { type: 'string', name: 'title' },
        { type: 'bigInt', name: 'ownerId' },
      ],
    });
    app.db.collection({ name: 'places', fields: [{ type: 'string', name: 'title' }] });
    await app.db.sync();
  });

  afterEach(() => app.destroy());

  it('accepts the current collection and rejects unrelated or unknown targets', async () => {
    const assets = app.agent().resource('assets');
    const asset = await app.db.getRepository('assets').create({ values: { title: 'Desk' } });
    const key = { filterByTk: asset.id };
    const result = await assets.get({ ...key, targetCollection: 'assets' });
    expect(result.status).toBe(200);
    expect(result.body.data.title).toBe('Desk');
    for (const targetCollection of ['places', 'missing']) {
      expectInvalidTarget(await assets.get({ ...key, targetCollection }));
    }
    expectInvalidTarget(await assets.update({ ...key, targetCollection: 'places', values: { title: 'Chair' } }));
    for (const name of ['places', ['assets'], { name: 'assets' }]) {
      expectInvalidTarget(await assets.update({ ...key, values: { __collection: name, title: 'Chair' } }));
    }
    await expect(
      app.db.getRepository('assets').updateMany({
        targetCollection: 'places',
        records: [{ id: asset.id, title: 'Chair' }],
      }),
    ).rejects.toMatchObject({ code: 'INVALID_TARGET_COLLECTION' });
    expect((await asset.reload()).get('title')).toBe('Desk');
  });

  it('allows omitted selectors but rejects explicit empty values', async () => {
    const assets = app.agent().resource('assets');
    const repository = app.db.getRepository('assets');
    const asset = await repository.create({ values: { title: 'Desk' } });
    const key = { filterByTk: asset.id };
    expect((await assets.get(key)).status).toBe(200);
    expect((await assets.update({ ...key, values: { title: 'Chair' } })).status).toBe(200);

    expectInvalidTarget(await assets.get({ ...key, targetCollection: '' }));
    // The HTTP test client serializes null as an empty query value.
    await expect(repository.findOne({ ...key, targetCollection: null })).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_TARGET_COLLECTION',
    });
    for (const empty of ['', null]) {
      expectInvalidTarget(await assets.update({ ...key, values: { __collection: empty, title: 'Changed' } }));
    }
    expect((await asset.reload()).get('title')).toBe('Chair');
  });

  it('rejects empty row selectors before any batch update event', async () => {
    const assets = app.db.getRepository('assets');
    const first = await assets.create({ values: { title: 'Desk' } });
    const second = await assets.create({ values: { title: 'Chair' } });
    const updated = vi.fn();
    app.db.on('assets.afterUpdateWithAssociations', updated);
    for (const empty of ['', null]) {
      await expect(
        assets.updateMany({
          records: [
            { id: first.id, title: 'Edited' },
            { id: second.id, __collection: empty, title: 'Changed' },
          ],
        }),
      ).rejects.toMatchObject({ statusCode: 400, code: 'INVALID_TARGET_COLLECTION' });
    }
    expect(updated).not.toHaveBeenCalled();
    expect((await first.reload()).get('title')).toBe('Desk');
  });

  it('preserves the row results and events of ordinary array updates', async () => {
    const assets = app.db.getRepository('assets');
    const item = await assets.create({ values: { title: 'Desk' } });
    const updated = vi.fn();
    app.db.on('assets.afterUpdateWithAssociations', updated);
    const rows = await assets.update({
      values: [{ id: item.id, title: 'Chair' }],
      individualHooks: false,
    });
    expect(rows[0][0].get('title')).toBe('Chair');
    expect(updated).toHaveBeenCalledTimes(1);
  });

  describe.runIf(isPg())('inherited collections', () => {
    beforeEach(async () => {
      app.db.collection({
        name: 'vehicles',
        inherits: ['assets'],
        fields: [{ type: 'integer', name: 'mileage' }],
      });
      app.db.collection({ name: 'cars', inherits: ['vehicles'], fields: [{ type: 'string', name: 'plate' }] });
      app.db.collection({ name: 'buildings', inherits: ['assets'] });
      app.db.collection({
        name: 'owners',
        fields: [{ type: 'hasMany', name: 'assets', target: 'assets', foreignKey: 'ownerId' }],
      });
      await app.db.sync();
    });

    it('reads fields from a multilevel descendant through the parent', async () => {
      const car = await app.db.getRepository('cars').create({ values: { title: 'Car', plate: 'A' } });
      const assets = app.agent().resource('assets');
      const key = { filterByTk: car.id };
      const result = await assets.get({ ...key, targetCollection: 'cars' });
      expect(result.status).toBe(200);
      expect(result.body.data).toMatchObject({ __collection: 'cars', plate: 'A' });
    });

    it('rejects ancestors, siblings and conflicting descendant selectors', async () => {
      const car = await app.db.getRepository('cars').create({ values: { title: 'Car' } });
      const agent = app.agent();
      const key = { filterByTk: car.id };
      for (const targetCollection of ['assets', 'buildings']) {
        expectInvalidTarget(await agent.resource('vehicles').get({ ...key, targetCollection }));
      }
      const update = await agent.resource('assets').update({
        ...key,
        targetCollection: 'vehicles',
        values: { __collection: 'cars', title: 'Changed' },
      });
      expectInvalidTarget(update);
      expect((await car.reload()).get('title')).toBe('Car');
    });

    it('validates all row targets before running batch update hooks', async () => {
      const assets = app.db.getRepository('assets');
      const first = await assets.create({ values: { title: 'First' } });
      const second = await assets.create({ values: { title: 'Second' } });
      const updated = vi.fn();
      app.db.on('assets.afterUpdateWithAssociations', updated);
      await expect(
        assets.update({
          targetCollection: 'assets',
          values: [
            { id: first.id, title: 'Edited' },
            { id: second.id, __collection: 'vehicles', title: 'Changed' },
          ],
        }),
      ).rejects.toMatchObject({ code: 'INVALID_TARGET_COLLECTION' });
      expect(updated).not.toHaveBeenCalled();
      expect((await first.reload()).get('title')).toBe('First');
    });

    it('allows either child selector alone and rejects conflicting or empty pairs', async () => {
      const owner = await app.db.getRepository('owners').create({ values: {} });
      const car = await app.db.getRepository('cars').create({ values: { ownerId: owner.id, plate: 'A' } });
      const assets = app.agent().resource('owners.assets', owner.id);
      const key = { filterByTk: car.id };
      const byTarget = await assets.update({ ...key, targetCollection: 'cars', values: { plate: 'B' } });
      expect(byTarget.status).toBe(200);
      expect((await car.reload()).get('plate')).toBe('B');
      const byRecord = await assets.update({ ...key, values: { __collection: 'cars', plate: 'C' } });
      expect(byRecord.status).toBe(200);
      expect((await car.reload()).get('plate')).toBe('C');

      const updated = vi.fn();
      app.db.on('assets.afterUpdateWithAssociations', updated);
      for (const [targetCollection, __collection] of [
        ['assets', 'cars'],
        ['cars', 'assets'],
        ['', ''],
        ['', 'cars'],
        ['cars', ''],
        ['cars', null],
      ]) {
        expectInvalidTarget(await assets.update({ ...key, targetCollection, values: { __collection, plate: 'D' } }));
      }
      await expect(
        app.db.getRepository('owners.assets', owner.id).update({
          ...key,
          targetCollection: null,
          values: { __collection: 'cars', plate: 'D' },
        }),
      ).rejects.toMatchObject({ statusCode: 400, code: 'INVALID_TARGET_COLLECTION' });
      expect(updated).not.toHaveBeenCalled();
      expect((await car.reload()).get('plate')).toBe('C');
    });

    it('uses the association target hierarchy and keeps the owner filter', async () => {
      const cars = app.db.getRepository('cars');
      const car = await cars.create({ values: { plate: 'A' } });
      const other = await cars.create({ values: { plate: 'B' } });
      const owner = await app.db.getRepository('owners').create({ values: { assets: [{ id: car.id }] } });
      const assets = app.agent().resource('owners.assets', owner.id);
      const key = { filterByTk: car.id, targetCollection: 'cars' };
      const onParentUpdate = vi.fn();
      const onChildUpdate = vi.fn();
      app.db.on('assets.afterUpdateWithAssociations', onParentUpdate);
      app.db.on('cars.afterUpdateWithAssociations', onChildUpdate);
      const result = await assets.update({ ...key, values: { __collection: 'cars', plate: 'C' } });
      expect(result.status).toBe(200);
      expect((await car.reload()).get('plate')).toBe('C');
      expect(onParentUpdate).toHaveBeenCalledTimes(1);
      expect(onChildUpdate).not.toHaveBeenCalled();
      const outside = await assets.get({ filterByTk: other.id, targetCollection: 'cars' });
      expect(outside.status).toBe(200);
      expect(outside.body.data).toBeNull();
      expectInvalidTarget(await assets.get({ ...key, targetCollection: 'owners' }));
      const invalid = await assets.update({ filterByTk: car.id, values: { __collection: 'places', title: 'Changed' } });
      expectInvalidTarget(invalid);
    });
  });
});
