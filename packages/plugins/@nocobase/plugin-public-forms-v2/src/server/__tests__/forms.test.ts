/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { MockServer } from '@nocobase/test';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { FlowModelRepository } from '@nocobase/plugin-flow-engine';
import { SESSION_HEADER } from '../../common/constants';
import type PluginPublicFormsV2Server from '../plugin';
import {
  type Agent,
  createApp,
  PNG,
  publishForm,
  visit,
  Visitor,
  configure,
  createForm,
  createItem,
  publish,
} from './helpers';

describe('public-forms-v2', () => {
  let app: MockServer;
  let admin: Agent;
  let plugin: PluginPublicFormsV2Server;
  let active: { id: number };
  let inactive: { id: number };

  const saveAccess = (key: string, values: object) => admin.post(`/publicFormsV2:saveAccess/${key}`).send(values);
  const unlock = (key: string, password: unknown, ip = '198.51.100.1') =>
    app.agent().post(`/publicFormsV2Access:unlock/${key}`).set('X-Forwarded-For', ip).send({ password });
  const codeOf = (response: { body: { errors?: { code: string }[] } }) => response.body.errors?.[0].code;
  const fieldsOf = (response: { body: { errors?: { fields?: object }[] } }) => response.body.errors?.[0].fields;
  const count = () => app.db.getRepository('tickets').count();
  const last = (appends: string[] = []) => app.db.getRepository('tickets').findOne({ sort: ['-id'], appends });

  beforeAll(async () => {
    ({ app, admin } = await createApp());
    plugin = app.pm.get('public-forms-v2') as unknown as PluginPublicFormsV2Server;
    const repository = app.db.getRepository('lookup');
    active = (await repository.create({ values: { name: 'Active', active: true, secret: 's1' } })).toJSON();
    inactive = (await repository.create({ values: { name: 'Inactive', active: false, secret: 's2' } })).toJSON();
  });

  afterAll(async () => {
    await app.destroy();
  });

  describe('list pagination', () => {
    it('returns 50 by default and splits 205 forms into stable pages of 200 and 5', async () => {
      const model = app.db.getCollection('publicFormsV2').model;
      const collection = 'paginationFixture';
      const createdAt = new Date('2030-01-01T00:00:00.000Z');
      const rows = Array.from({ length: 205 }, (_, i) => ({ key: `paging${i}`, collection, createdAt }));
      try {
        await model.bulkCreate(rows);
        const load = async (query = '') => {
          const result = await admin.get(`/publicFormsV2:list${query}`);
          expect(result.status).toBe(200);
          expect(result.body.meta.count).toBe(205);
          return result.body.data.map((item: { key: string }) => item.key);
        };
        const expected = rows.map(({ key }) => key).reverse();
        expect(await load()).toEqual(expected.slice(0, 50));
        expect(await load('?pageSize=200&page=1')).toEqual(expected.slice(0, 200));
        expect(await load('?pageSize=200&page=2')).toEqual(expected.slice(200));
      } finally {
        await model.destroy({ where: { collection } });
      }
    });

    it.each([
      ['', 50],
      ['?pageSize=5', 5],
      ['?pageSize=10', 10],
      ['?pageSize=20', 20],
      ['?pageSize=50', 50],
      ['?pageSize=100', 100],
      ['?pageSize=200', 200],
      ['?pageSize=201', 200],
    ])('uses the requested page size for %s', async (query, size) => {
      const response = await admin.get(`/publicFormsV2:list${query}`);
      expect(response.status).toBe(200);
      expect(response.body.meta).toMatchObject({ page: 1, pageSize: size });
    });
  });

  describe('language', () => {
    const localeOf = async (header: string | undefined, current = '') => {
      const request = app.agent().get(`/publicFormsV2Access:locale/any?current=${current}`);
      return (await (header === undefined ? request : request.set('Accept-Language', header))).body.data;
    };

    it.each([
      ['zh-CN,zh;q=0.9,en;q=0.8', 'zh-CN'],
      ['zh-HK,zh;q=0.9,en;q=0.8', 'zh-CN'],
      ['en-GB,en;q=0.9', 'en-US'],
      ['fr-FR,fr;q=0.9,zh-CN;q=0.5', 'zh-CN'],
      ['ja-JP,ja;q=0.9', 'en-US'],
      ['../../etc', 'en-US'],
      [undefined, 'en-US'],
    ])('follows the browser: %s', async (header, lang) => {
      expect((await localeOf(header)).lang).toBe(lang);
    });

    it('sends the texts only when the page has others', async () => {
      const { resources } = await localeOf('zh-CN', 'en-US');
      expect(resources['public-forms-v2']['This form is closed']).toBe('表单已停止收集');
      expect(await localeOf('zh-CN', 'zh-CN')).toEqual({ lang: 'zh-CN' });
    });

    it('prefers a language that was enabled for the system', async () => {
      const settings = await app.db.getRepository('systemSettings').findOne();
      const before = settings.get('enabledLanguages');
      await settings.update({ enabledLanguages: ['zh-CN', 'ja-JP'] });
      expect((await localeOf('ja-JP,ja;q=0.9,en;q=0.8')).lang).toBe('ja-JP');
      expect((await localeOf('fr')).lang).toBe('zh-CN');
      await settings.update({ enabledLanguages: before });
    });
  });

  describe('publishing', () => {
    it('keeps the title of the form apart from the title of its block', async () => {
      const created = await createForm(admin);
      const design = JSON.stringify(
        await (app.db.getRepository('flowModels') as unknown as FlowModelRepository).findModelById(created),
      );
      expect(design).not.toContain('titleDescription');

      const form = { cardSettings: { titleDescription: { title: 'Block', description: 'Tell us' } } };
      const key = await publishForm(app, admin, [{ name: 'title' }], { form });
      const rename = (values: object) => admin.post(`/publicFormsV2:rename/${key}`).send(values);
      const seen = async () => {
        const { title, form: view } = (await (await visit(app, key)).open()).body.data.form;
        return [title, view.stepParams.cardSettings.titleDescription];
      };
      const block = { title: 'Block', description: 'Tell us' };
      expect(await seen()).toEqual(['Form', block]);
      // The name is not a part of what is published, so it changes at once and leaves nothing to publish.
      const { data } = (await rename({ title: ' Feedback ' })).body;
      expect(data).toMatchObject({ title: 'Feedback', dirty: false, draft: block });
      expect(await seen()).toEqual(['Feedback', block]);
      expect((await publish(admin, key)).body.data).toMatchObject({ title: 'Feedback', published: block });

      for (const values of [{ title: ' ' }, { title: { $ne: 1 } }, {}]) {
        expect(codeOf(await rename(values))).toBe('INVALID_REQUEST');
      }
      expect((await app.agent().post(`/publicFormsV2:rename/${key}`).send({ title: 'x' })).status).toBe(401);
    });

    it('shows visitors the published version until the next publication', async () => {
      const key = await publishForm(app, admin, [{ name: 'title', label: 'Name' }]);
      const visitor = await visit(app, key);
      const items = [{ name: 'title', label: 'Full name' }, { name: 'note' }].map((field) => createItem(field));
      await configure(app, key, { items });
      expect((await admin.get(`/publicFormsV2:get/${key}`)).body.data.dirty).toBe(true);
      expect((await visitor.open()).body.data.form.fields).toHaveLength(1);

      const published = await publish(admin, key);
      expect(published.body.data).toMatchObject({ dirty: false, publishedVersion: 2 });
      const outdated = await visitor.submit({ title: 'x' });
      expect([outdated.status, codeOf(outdated)]).toEqual([409, 'FORM_UPDATED']);
      const response = await visitor.open();
      expect(response.body.data.form.fields.map((field: { label: string }) => field.label)).toEqual([
        'Full name',
        'note',
      ]);
      expect((await visitor.submit({ title: 'x' })).status).toBe(200);
    });

    it('is closed before the first publication, while disabled and after deletion', async () => {
      const key = await createForm(admin);
      expect((await new Visitor(app, key).open()).body.data).toEqual({ status: 'closed' });
      expect((await saveAccess(key, { enabled: true })).status).toBe(400);
      expect(codeOf(await publish(admin, key))).toBe('INVALID_DEFINITION');

      await configure(app, key, { items: [createItem({ name: 'title' })] });
      await publish(admin, key);
      const visitor = await visit(app, key);
      expect((await visitor.submit({ title: 'x' })).status).toBe(200);

      await saveAccess(key, { enabled: false });
      expect(codeOf(await visitor.submit({ title: 'x' }))).toBe('CLOSED');
      expect((await new Visitor(app, key).open()).body.data).toEqual({ status: 'closed' });
      await saveAccess(key, { enabled: true });
      expect(codeOf(await visitor.submit({ title: 'x' }))).toBe('SESSION_EXPIRED');

      await admin.post(`/publicFormsV2:destroy?filterByTk=${key}`);
      expect((await new Visitor(app, key).open()).status).toBe(404);
      expect(await app.db.getRepository('flowModels').count({ filter: { uid: key } })).toBe(0);
    });

    it('closes the form when a published field no longer matches the collection', async () => {
      await admin.resource('collections').create({
        values: {
          name: 'changing',
          fields: [
            { name: 'title', type: 'string', interface: 'input' },
            { name: 'extra', type: 'string', interface: 'input' },
          ],
        },
      });
      const key = await publishForm(app, admin, [{ name: 'title' }, { name: 'extra' }], {}, 'changing');
      const visitor = await visit(app, key);
      expect((await visitor.submit({ title: 'x' })).status).toBe(200);
      await admin.resource('collections.fields', 'changing').destroy({ filterByTk: 'extra' });
      expect((await visitor.open()).body.data).toEqual({ status: 'closed' });
      const { body } = await admin.get('/publicFormsV2:list');
      const listed = body.data.find((item: { key: string }) => item.key === key);
      expect(listed.problem).toEqual({ field: 'extra' });
    });

    it('lists what can be published and never offers anything else', async () => {
      const key = await publishForm(app, admin, [{ name: 'title' }]);
      const { fields } = (await admin.get(`/publicFormsV2:fields/${key}`)).body.data;
      const names = fields.map((field: { name: string }) => field.name);
      expect(names).toEqual(expect.arrayContaining(['title', 'level', 'employee', 'tags', 'files']));
      for (const name of ['id', 'body', 'createdBy', 'updatedBy', 'createdById', 'employee_id', 'assignee_id']) {
        expect(names).not.toContain(name);
      }
    });

    it('is only managed by roles with the settings permission', async () => {
      const user = await app.db.getRepository('users').create({ values: { username: 'member', roles: ['member'] } });
      const member = await app.agent().login(user);
      const key = await publishForm(app, admin, [{ name: 'title' }]);
      for (const url of ['publicFormsV2:list', `publicFormsV2:get/${key}`, 'publicFormsV2:targets']) {
        expect([url, (await member.get(`/${url}`)).status]).toEqual([url, 403]);
      }
      expect((await member.post(`/publicFormsV2:publish/${key}`)).status).toBe(403);
      expect((await app.agent().get('/publicFormsV2:list')).status).not.toBe(200);
    });
  });

  describe('access', () => {
    afterEach(() => {
      app.environment.removeVariable('FORM_PASSWORD');
    });

    it('needs the password, stores only a hash and ends sessions when it changes', async () => {
      const key = await publishForm(app, admin, [{ name: 'title' }]);
      const early = await visit(app, key);
      const saved = await saveAccess(key, { password: 'open sesame' });
      expect(saved.body.data).toMatchObject({ hasPassword: true, passwordFromEnv: false });
      expect(JSON.stringify(saved.body)).not.toContain('sesame');
      const stored = await app.db.getRepository('publicFormsV2').findOne({ filter: { key } });
      expect(stored.get('password')).toMatch(/^scrypt\$/);

      expect(codeOf(await early.submit({ title: 'x' }))).toBe('SESSION_EXPIRED');
      const visitor = new Visitor(app, key);
      expect((await visitor.open()).body.data).toEqual({ status: 'password', title: 'Form' });
      expect(codeOf(await visitor.submit({ title: 'x' }))).toBe('SESSION_EXPIRED');
      expect(codeOf(await unlock(key, 'wrong'))).toBe('WRONG_PASSWORD');
      expect(codeOf(await unlock(key, { $ne: '' }))).toBe('WRONG_PASSWORD');

      visitor.session = (await unlock(key, 'open sesame')).body.data.session;
      expect((await visitor.submit({ title: 'x' })).status).toBe(200);
      const again = await visitor.request('get', `/publicFormsV2Access:open/${key}`);
      expect(again.body.data).toMatchObject({ status: 'open', session: visitor.session });
      const tampered = await app
        .agent()
        .get(`/publicFormsV2Access:open/${key}`)
        .set(SESSION_HEADER, `${visitor.session}x`);
      expect(tampered.body.data).toEqual({ status: 'password', title: 'Form' });
    });

    it('reads the password from an environment variable and refuses an unset one', async () => {
      const key = await publishForm(app, admin, [{ name: 'title' }]);
      const saved = await saveAccess(key, { password: '{{ $env.FORM_PASSWORD }}' });
      expect(saved.body.data).toMatchObject({ hasPassword: true, passwordFromEnv: true });
      for (const guess of ['{{ $env.FORM_PASSWORD }}', 'undefined', '']) {
        expect(codeOf(await unlock(key, guess))).toBe('WRONG_PASSWORD');
      }
      app.environment.setVariable('FORM_PASSWORD', 'from env');
      expect((await unlock(key, 'from env')).body.data.status).toBe('open');
    });

    it('limits password guesses per visitor, whatever address they claim to have', async () => {
      const key = await publishForm(app, admin, [{ name: 'title' }]);
      await saveAccess(key, { password: 'right' });
      const guess = (index: number) => unlock(key, `wrong ${index}`, `10.0.0.${index}, 198.51.100.7`);
      const codes = (await Promise.all(Array.from({ length: 14 }, (_, index) => guess(index)))).map(codeOf);
      expect(codes.filter((code) => code === 'WRONG_PASSWORD')).toHaveLength(10);
      expect(codes.filter((code) => code === 'TOO_MANY_REQUESTS')).toHaveLength(4);
      expect(codeOf(await unlock(key, 'right', '198.51.100.7'))).toBe('TOO_MANY_REQUESTS');
      expect((await unlock(key, 'right', '198.51.100.8')).status).toBe(200);
    });

    it('rejects sessions that expired, were changed or belong to another form', async () => {
      const [first, second] = [
        await publishForm(app, admin, [{ name: 'title' }]),
        await publishForm(app, admin, [{ name: 'title' }]),
      ];
      const visitor = await visit(app, first);
      const [payload, signature] = visitor.session.split('.');
      const [key, id] = JSON.parse(Buffer.from(payload, 'base64url').toString());
      const forged = Buffer.from(JSON.stringify([key, id, Date.now() + 1e9])).toString('base64url');
      for (const session of ['', 'x', 'x.y', `${forged}.${signature}`, `${payload}.${signature}.x`]) {
        const response = await app
          .agent()
          .post(`/publicFormsV2Access:submit/${first}`)
          .set(SESSION_HEADER, session)
          .send({ version: 1, values: { title: 'x' } });
        expect([session, response.status]).toEqual([session, 401]);
      }
      const other = new Visitor(app, second);
      other.session = visitor.session;
      expect(codeOf(await other.submit({ title: 'x' }))).toBe('SESSION_EXPIRED');

      await app.db.getRepository('publicFormsV2').update({ filter: { key: first }, values: { sessionMinutes: 0 } });
      expect(codeOf(await (await visit(app, first)).submit({ title: 'x' }))).toBe('SESSION_EXPIRED');
    });

    it('limits submissions per address and per form', async () => {
      const key = await publishForm(app, admin, [{ name: 'title' }]);
      await saveAccess(key, { ipHourlyLimit: 2, formHourlyLimit: 3 });
      const visitor = await visit(app, key);
      const submit = async (ip: string) =>
        codeOf(await visitor.submit({ title: 'x' }).set('X-Forwarded-For', `1.2.3.4, ${ip}`)) ?? 'ok';
      const results = [];
      for (const ip of ['203.0.113.1', '203.0.113.1', '203.0.113.1', '203.0.113.2', '203.0.113.3']) {
        results.push(await submit(ip));
      }
      expect(results).toEqual(['ok', 'ok', 'TOO_MANY_REQUESTS', 'ok', 'TOO_MANY_REQUESTS']);
      expect((await saveAccess(key, { ipHourlyLimit: 0 })).status).toBe(400);
    });
  });

  describe('values', () => {
    it('validates every value against the published field', async () => {
      const key = await publishForm(app, admin, [
        { name: 'title', required: true },
        { name: 'level', options: ['low'] },
        { name: 'amount' },
        { name: 'approved' },
      ]);
      const visitor = await visit(app, key);
      const before = await count();
      const cases: [object, object][] = [
        [{}, { title: 'REQUIRED' }],
        [{ title: { $ne: 1 } }, { title: 'INVALID' }],
        [{ title: 'x'.repeat(256) }, { title: 'TOO_LONG' }],
        [{ title: 'x', level: 'high' }, { level: 'OPTION_UNAVAILABLE' }],
        [
          { title: 'x', amount: '1; drop', approved: 'yes' },
          { amount: 'INVALID', approved: 'INVALID' },
        ],
      ];
      for (const [values, fields] of cases) {
        const response = await visitor.submit(values);
        expect([values, codeOf(response), fieldsOf(response)]).toEqual([values, 'INVALID_FIELDS', fields]);
      }
      expect(await count()).toBe(before);

      const valid = { title: 'ok', level: 'low', amount: '123456789012345678', approved: true };
      expect((await visitor.submit(valid)).status).toBe(200);
      const record = await last();
      expect(record.get()).toMatchObject({ title: 'ok', level: 'low', approved: true });
      expect(String(record.get('amount'))).toBe('123456789012345678');
      expect(record.get('createdById')).toBeNull();
    });

    it('does not make a signed-in visitor the author', async () => {
      const key = await publishForm(app, admin, [{ name: 'title' }]);
      const visitor = await visit(app, key);
      const response = await admin
        .post(`/publicFormsV2Access:submit/${key}`)
        .set(SESSION_HEADER, visitor.session)
        .send({ version: 1, values: { title: 'signed in' } });
      expect(response.status).toBe(200);
      expect((await last()).get()).toMatchObject({ title: 'signed in', createdById: null });
    });

    it('offers and accepts only relation records inside the scope', async () => {
      const select = {
        dataScope: { filter: { logic: '$and', items: [{ path: 'active', operator: '$isTruly', value: true }] } },
      };
      const key = await publishForm(app, admin, [
        { name: 'employee', select },
        { name: 'tags', select },
      ]);
      const visitor = await visit(app, key);
      for (const field of ['employee', 'tags']) {
        expect((await visitor.options(field)).body.data).toEqual([{ value: active.id, label: 'Active' }]);
      }
      expect((await visitor.options('employee', '&search=act')).body.data).toHaveLength(1);
      expect((await visitor.options('employee', '&search=s1')).body.data).toHaveLength(0);

      const outside = await visitor.submit({ employee: inactive.id, tags: [active.id, inactive.id] });
      expect(fieldsOf(outside)).toEqual({ employee: 'OPTION_UNAVAILABLE', tags: 'OPTION_UNAVAILABLE' });
      const inside = await visitor.submit({ employee: active.id, tags: [active.id, active.id] });
      expect(inside.status).toBe(200);
      const record = await last(['employee', 'tags']);
      expect(record.get('employee').get('id')).toBe(active.id);
      expect(record.get('tags').map((item: { get(name: string): unknown }) => item.get('id'))).toEqual([active.id]);
    });

    it('does not reveal why the database refused a submission', async () => {
      await admin.resource('collections').create({
        values: {
          name: 'codes',
          fields: [{ name: 'code', type: 'string', interface: 'input', unique: true }],
        },
      });
      const key = await publishForm(app, admin, [{ name: 'code' }], {}, 'codes');
      const visitor = await visit(app, key);
      expect((await visitor.submit({ code: 'taken' })).status).toBe(200);
      const response = await visitor.submit({ code: 'taken' });
      expect(response.body).toEqual({
        errors: [{ code: 'SUBMIT_REJECTED', message: 'The submission was rejected' }],
      });
    });
  });

  describe('files', () => {
    const file = { types: ['png', 'txt'], maxCount: 2, maxSizeMB: 1 };

    it('checks the content, the size and the field', async () => {
      const visitor = await visit(
        app,
        await publishForm(app, admin, [{ name: 'title' }, { name: 'files', files: file }]),
      );
      const attempts: [Buffer, string, string][] = [
        [Buffer.from('<script>alert(1)</script>'), 'a.html', 'FILE_TYPE_NOT_ALLOWED'],
        [Buffer.from('<svg onload="alert(1)"/>'), 'a.svg', 'FILE_TYPE_NOT_ALLOWED'],
        [Buffer.from('<script>alert(1)</script>'), 'a.png', 'FILE_TYPE_NOT_ALLOWED'],
        [PNG, 'a.jpg', 'FILE_TYPE_NOT_ALLOWED'],
        [Buffer.concat([PNG, Buffer.alloc(1024 * 1024)]), 'a.png', 'FILE_TOO_LARGE'],
      ];
      for (const [content, name, code] of attempts) {
        expect([name, codeOf(await visitor.upload('files', content, name))]).toEqual([name, code]);
      }
      expect(codeOf(await visitor.upload('title', PNG, 'a.png'))).toBe('INVALID_REQUEST');
      expect(await app.db.getRepository('attachments').count({ filter: { extname: { $in: ['.html', '.svg'] } } })).toBe(
        0,
      );
    });

    it('attaches an upload once, and only for the session that made it', async () => {
      const key = await publishForm(app, admin, [{ name: 'files', files: file }]);
      const [visitor, other] = [await visit(app, key), await visit(app, key)];
      const upload = async () => (await visitor.upload('files', PNG, '../../照片.png')).body.data;
      const first = await upload();
      expect(Object.keys(first).sort()).toEqual(['id', 'name', 'size']);
      expect(first.name).toBe('照片.png');

      expect(fieldsOf(await other.submit({ files: [first.id] }))).toEqual({ files: 'FILE_UNAVAILABLE' });
      expect(fieldsOf(await visitor.submit({ files: [1] }))).toEqual({ files: 'FILE_UNAVAILABLE' });
      expect((await visitor.submit({ files: [first.id] })).status).toBe(200);
      const [attached] = (await last(['files'])).get('files');
      expect(attached.get()).toMatchObject({ title: '照片', extname: '.png', mimetype: 'image/png' });

      const second = await upload();
      expect(fieldsOf(await visitor.submit({ files: [first.id, second.id] }))).toEqual({ files: 'FILE_UNAVAILABLE' });
      expect(fieldsOf(await visitor.submit({ files: [first.id] }))).toEqual({ files: 'FILE_UNAVAILABLE' });
      expect((await visitor.submit({ files: [second.id] })).status).toBe(200);
      const many = [await upload(), await upload(), await upload()].map((item) => item.id);
      expect(fieldsOf(await visitor.submit({ files: many }))).toEqual({ files: 'TOO_MANY' });
    });

    it('accepts one of two parallel submissions with the same file', async () => {
      const visitor = await visit(app, await publishForm(app, admin, [{ name: 'files', files: file }]));
      const { id } = (await visitor.upload('files', PNG, 'a.png')).body.data;
      const responses = await Promise.all([1, 2, 3].map(() => visitor.submit({ files: [id] })));
      expect(responses.map((response) => response.status).sort()).toEqual([200, 400, 400]);
    });

    it('deletes uploads that were never submitted and keeps the others', async () => {
      const visitor = await visit(app, await publishForm(app, admin, [{ name: 'files', files: file }]));
      const used = (await visitor.upload('files', PNG, 'used.png')).body.data;
      await visitor.upload('files', PNG, 'unused.png');
      await visitor.submit({ files: [used.id] });
      const titles = async () =>
        (await app.db.getRepository('attachments').find({ filter: { title: { $in: ['used', 'unused'] } } })).map(
          (item: { get(name: string): string }) => item.get('title'),
        );
      await plugin.files.cleanUp();
      expect((await titles()).sort()).toEqual(['unused', 'used']);
      await plugin.files.cleanUp(Date.now() + 25 * 60 * 60 * 1000);
      expect(await titles()).toEqual(['used']);
      expect(await app.db.getRepository('publicFormsV2Uploads').count()).toBe(0);
    });
  });

  describe('workflows', () => {
    const createWorkflow = async (type: string, config: object, nodes: object[] = []) => {
      const workflow = await app.db.getRepository('workflows').create({
        values: { title: type, type, enabled: true, sync: true, config: { collection: 'tickets', ...config } },
      });
      for (const node of nodes) {
        await workflow.createNode(node);
      }
      return workflow;
    };
    const executions = (workflow: { get(name: string): unknown }) =>
      app.db.getRepository('executions').find({ filter: { key: workflow.get('key') } });

    it('starts the workflows of the published form and those that apply to every submission', async () => {
      const [bound, unbound, always, event] = [
        await createWorkflow('action', { appends: ['employee'] }),
        await createWorkflow('action', {}),
        await createWorkflow('action', { global: true, actions: ['create'] }),
        await createWorkflow('collection', { mode: 1 }),
      ];
      const key = await publishForm(app, admin, [{ name: 'title' }, { name: 'employee' }], {
        submit: {
          formTriggerWorkflowsActionSettings: { setTriggerWorkflows: { group: [{ workflowKey: bound.get('key') }] } },
        },
      });
      const listed = (await admin.get(`/publicFormsV2:fields/${key}`)).body.data.workflows;
      expect(listed.map((item: { always: boolean }) => item.always)).toEqual([false, false, true]);

      const visitor = await visit(app, key);
      const query = `?triggerWorkflows=${unbound.get('key')}`;
      expect((await visitor.submit({ title: 'flow', employee: active.id }, query)).status).toBe(200);
      const [execution] = await executions(bound);
      expect(execution.get('context')).toMatchObject({
        data: { title: 'flow', employee: { name: 'Active' } },
        user: null,
      });
      expect(await executions(unbound)).toHaveLength(0);
      expect(await executions(always)).toHaveLength(1);
      await vi.waitFor(async () => expect(await executions(event)).toHaveLength(1), { timeout: 5000 });
      for (const workflow of [bound, unbound, always, event]) {
        await workflow.update({ enabled: false });
      }
    });

    it('lets a pre-action workflow reject a submission', async () => {
      const workflow = await createWorkflow('request-interception', { global: true, actions: ['create'] }, [
        { type: 'end', config: { endStatus: -1 } },
      ]);
      const visitor = await visit(app, await publishForm(app, admin, [{ name: 'title' }]));
      const before = await count();
      const response = await visitor.submit({ title: 'x' });
      expect([response.status, codeOf(response)]).toEqual([400, 'SUBMIT_REJECTED']);
      expect(await count()).toBe(before);
      await workflow.update({ enabled: false });
      expect((await visitor.submit({ title: 'x' })).status).toBe(200);
    });
  });
});
