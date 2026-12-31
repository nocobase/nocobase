/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { MockServer } from '@nocobase/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type Agent, createApp, PNG, publishForm, visit } from './helpers';

// Every case replays a reported way of abusing the original public forms plugin. The numbers refer to those reports.
describe('public-forms-v2: reported attacks', () => {
  let app: MockServer;
  let admin: Agent;
  let titleOnly: string;
  let withRelations: string;
  let target: { id: number };
  let lookup: { id: number };

  const snapshot = async () =>
    Object.fromEntries(
      await Promise.all(
        ['users', 'rolesUsers', 'storages', 'attachments', 'other_files', 'lookup'].map(async (name) => [
          name,
          ((await app.db.getCollection(name).model.findAll({ raw: true })) as unknown[])
            .map((row) => JSON.stringify(row))
            .sort(),
        ]),
      ),
    );
  const lastTicket = () => app.db.getRepository('tickets').findOne({ sort: ['-id'], appends: ['assignee', 'files'] });

  beforeAll(async () => {
    ({ app, admin } = await createApp());
    lookup = await app.db
      .getRepository('lookup')
      .create({ values: { name: 'Alpha', secret: 'SECRET', ssn: 'SSN', active: true } });
    target = await app.db.getRepository('users').create({
      values: {
        username: 'target',
        nickname: 'Target',
        email: 'target@example.com',
        phone: '13700000000',
        password: 'old-password',
      },
    });
    titleOnly = await publishForm(app, admin, [{ name: 'title' }]);
    withRelations = await publishForm(app, admin, [{ name: 'title' }, { name: 'employee' }, { name: 'assignee' }]);
  });

  afterAll(async () => {
    await app?.destroy();
  });

  describe('writing (F032, F033, F034, F035, F037, F038, F039, F040, F041, F044, F047)', () => {
    const nestedUser = { username: 'eve', email: 'eve@example.com', password: '123456', roles: [{ name: 'admin' }] };

    it.each([
      ['a new user with the admin role', { assignee: nestedUser }],
      ['a new author', { createdBy: nestedUser, updatedBy: nestedUser }],
      [
        'a new storage',
        { files: [{ title: 'x', storage: { name: 'evil', type: 'local', options: { documentRoot: '/tmp/x' } } }] },
      ],
      ['columns outside of the form', { note: 'NOTE', approved: true, employee_id: 1, createdById: 1, updatedById: 1 }],
    ])('ignores %s when the form only has a title', async (_name, extra) => {
      const visitor = await visit(app, titleOnly);
      const before = await snapshot();
      const response = await visitor.submit({ title: 'attack', ...extra });
      expect(response.status).toBe(200);
      expect(response.body.data).toMatchObject({ ok: true, success: { use: 'MarkdownBlockModel' } });
      expect(await snapshot()).toEqual(before);
      expect((await lastTicket()).toJSON()).toMatchObject({
        title: 'attack',
        note: null,
        assignee: null,
        employee_id: null,
        createdById: null,
        updatedById: null,
        files: [],
      });
    });

    it.each(['assignee', 'createdBy', 'employee'])(
      'never updates an existing record through updateAssociationValues[]=%s',
      async (field) => {
        const before = await snapshot();
        const id = field === 'employee' ? lookup.id : target.id;
        const nested = { id, password: 'new-password', nickname: 'Changed', secret: 'CHANGED', roles: ['admin'] };
        for (const key of [titleOnly, withRelations]) {
          const visitor = await visit(app, key);
          const query = `?updateAssociationValues[]=${field}&updateAssociationValues[]=${field}.roles`;
          await visitor.submit({ title: 'attack', [field]: nested }, query);
          expect(await snapshot()).toEqual(before);
        }
      },
    );

    it('rejects objects in published relations and accepts existing keys without echoing the record', async () => {
      const visitor = await visit(app, withRelations);
      for (const assignee of [nestedUser, { id: target.id }, [target.id], { $ne: null }]) {
        const response = await visitor.submit({ title: 'attack', assignee });
        expect(response.status).toBe(400);
        expect(response.body.errors[0].fields).toEqual({ assignee: 'INVALID' });
      }
      const response = await visitor.submit({ title: 'fine', assignee: target.id });
      expect(response.status).toBe(200);
      expect(JSON.stringify(response.body)).not.toContain('target');
      expect((await lastTicket()).get('assignee').get('id')).toBe(target.id);
    });

    it('cannot bind a form to users or other system collections', async () => {
      const names = ['users', 'roles', 'storages', 'attachments', 'other_files', 'workflows', 'publicFormsV2'];
      for (const collection of names) {
        const response = await admin.resource('publicFormsV2').create({ values: { title: 'x', collection } });
        expect([collection, response.status]).toEqual([collection, 400]);
      }
      const response = await admin.get('/publicFormsV2:targets');
      const available = response.body.data.targets[0].collections.map((item: { name: string }) => item.name);
      expect(available.sort()).toEqual(['lookup', 'tickets']);
    });

    it('lists the collections in the order of the data source, also after they were sorted by hand', async () => {
      const names = async () => {
        const response = await admin.get('/publicFormsV2:targets');
        return response.body.data.targets[0].collections.map((item: { name: string }) => item.name);
      };
      const [first, second] = await names();
      await admin.resource('collections').move({ sourceId: second, targetId: first });
      expect(await names()).toEqual([second, first]);
    });
  });

  describe('reading (F032, F034, F038, F043, F048)', () => {
    it('describes only the published fields and hides how they are configured', async () => {
      const { body } = await (await visit(app, withRelations)).open();
      expect(body.data.form.fields.map((field: { name: string }) => field.name)).toEqual([
        'title',
        'employee',
        'assignee',
      ]);
      expect(JSON.stringify(body)).not.toMatch(
        /users|lookup|tickets|nickname|dataScope|storage|note|approved|foreignKey/,
      );
    });

    it('returns keys and labels only, whatever the query asks for', async () => {
      const visitor = await visit(app, withRelations);
      const extra = '&appends[]=createdBy&appends[]=roles&fields[]=email&fields[]=secret&paginate=false&pageSize=1000';
      expect((await visitor.options('employee', extra)).body.data).toEqual([{ value: lookup.id, label: 'Alpha' }]);
      const users = (await visitor.options('assignee', extra)).body.data as object[];
      expect(users).toContainEqual({ value: target.id, label: 'Target' });
      expect(users.every((user) => Object.keys(user).sort().join() === 'label,value')).toBe(true);
    });

    it('does not let filters probe hidden columns', async () => {
      const visitor = await visit(app, withRelations);
      const all = (await visitor.options('assignee')).body.data;
      for (const prefix of ['a', '0', 'zzzzzz']) {
        const filter = encodeURIComponent(JSON.stringify({ password: { $startsWith: prefix } }));
        expect((await visitor.options('assignee', `&filter=${filter}`)).body.data).toEqual(all);
      }
      expect((await visitor.options('assignee', '&search=target@example')).body.data).toEqual([]);
      expect((await visitor.options('assignee', '&search[$ne]=x')).status).toBe(400);
      expect((await visitor.options('title')).status).toBe(400);
      expect((await visitor.options('note')).status).toBe(400);
    });

    it('accepts exact form keys only', async () => {
      const prefix = titleOnly.slice(0, 4);
      for (const query of [`filterByTk[$startsWith]=${prefix}`, 'filterByTk[$ne]=x', `filterByTk[]=${titleOnly}`, '']) {
        const response = await app.agent().get(`/publicFormsV2Access:open?${query}`);
        expect([query, response.status]).toEqual([query, 400]);
        expect(JSON.stringify(response.body)).not.toContain('session');
      }
      expect((await app.agent().get('/publicFormsV2Access:open/doesnotexist')).status).toBe(404);
    });
  });

  describe('using a session elsewhere (F036, F041, F042, F045, F046, F049)', () => {
    it.each([
      ['get', '/users:list'],
      ['get', '/users:list?appends[]=roles&paginate=false'],
      ['get', '/users:get?filterByTk=1'],
      ['get', '/lookup:list'],
      ['get', '/tickets:list'],
      ['get', '/storages:getBasicInfo'],
      ['get', '/storages:getBasicInfo/1'],
      ['get', '/storages:check?fileCollectionName=attachments'],
      ['get', '/map-configuration:get?type=amap'],
      ['post', '/vditor:check'],
      ['post', '/tickets:create'],
      ['post', '/users:create'],
      ['post', '/lookup:create'],
      ['post', '/attachments:create'],
      ['post', '/other_files:create'],
    ] as const)('%s %s is as closed as without a session', async (method, url) => {
      const visitor = await visit(app, withRelations);
      const before = await snapshot();
      const count = await app.db.getRepository('tickets').count();
      const withSession = await visitor.request(method, url);
      const anonymous = await app.agent()[method](url);
      expect(withSession.status).toBeGreaterThanOrEqual(400);
      expect(withSession.status).toBe(anonymous.status);
      expect(await snapshot()).toEqual(before);
      expect(await app.db.getRepository('tickets').count()).toBe(count);
    });

    it('has no publicSubmit action', async () => {
      const visitor = await visit(app, titleOnly);
      const response = await visitor.request('post', '/tickets:publicSubmit').send({ title: 'attack' });
      expect(response.status).toBeGreaterThanOrEqual(400);
    });

    it('rejects uploads to anything but a published file field', async () => {
      const visitor = await visit(app, withRelations);
      const before = await snapshot();
      for (const field of ['files', 'title', 'attachments', 'other_files']) {
        expect((await visitor.upload(field, PNG, 'a.png')).status).toBe(400);
      }
      const anonymous = await app.agent().post('/attachments:create').attach('file', PNG, 'a.png');
      const response = await visitor.request('post', '/attachments:create').attach('file', PNG, 'a.png');
      expect([anonymous.status, response.status]).toEqual([401, 401]);
      expect(await snapshot()).toEqual(before);
    });

    it('does not accept the session of another form', async () => {
      const visitor = await visit(app, withRelations);
      const response = await visitor
        .request('post', `/publicFormsV2Access:submit/${titleOnly}`)
        .send({ version: 1, values: { title: 'attack' } });
      expect(response.status).toBe(401);
    });

    it.each([
      'list',
      'get',
      'create',
      'update',
      'destroy',
      'publish',
      'saveAccess',
      'rename',
      'firstOrCreate',
      'updateOrCreate',
    ])('keeps publicFormsV2:%s away from visitors', async (action) => {
      const visitor = await visit(app, titleOnly);
      const response = await visitor.request('post', `/publicFormsV2:${action}/${titleOnly}`).send({ enabled: false });
      expect([401, 403, 404]).toContain(response.status);
    });

    it('has no generic actions, not even for administrators', async () => {
      for (const url of [
        `/publicFormsV2:update/${titleOnly}`,
        '/publicFormsV2:updateOrCreate',
        '/publicFormsV2:firstOrCreate',
        '/publicFormsV2Uploads:list',
        `/publicFormsV2/${titleOnly}/createdBy:create`,
      ]) {
        const response = await admin.post(url).send({ published: { fields: [{ name: 'note' }] } });
        expect([url, response.status]).toEqual([url, 404]);
      }
    });
  });
});
