/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { UiSchemaRepository } from '@nocobase/plugin-ui-schema-storage';
import { createMockServer, MockServer } from '@nocobase/test';

describe('inherited template permissions', () => {
  let app: MockServer;

  beforeAll(async () => {
    app = await createMockServer({
      acl: true,
      plugins: ['acl', 'field-sort', 'users', 'auth', 'data-source-manager', 'ui-schema-storage', 'block-template'],
    });
  });

  afterAll(async () => {
    await app.destroy();
  });

  it('only saves the layout when the active role can configure the interface', async () => {
    const roles = app.db.getRepository('roles');
    await roles.create({ values: { name: 'designer', snippets: ['ui.*'] } });
    await roles.update({
      filterByTk: 'member',
      values: { strategy: { actions: ['view', 'create', 'update', 'destroy'] } },
    });
    const user = await app.db.getRepository('users').create({ values: { roles: ['member', 'designer'] } });
    const schemas = app.db.getRepository<UiSchemaRepository>('uiSchemas');
    const pageUid = 'template-page';
    await schemas.insert({ 'x-uid': pageUid, type: 'object' });
    const original = await schemas.getJsonSchema(pageUid);
    const params = {
      filterByTk: pageUid,
      position: 'beforeEnd',
      values: { schema: { 'x-uid': 'template-section', name: 'section', type: 'void' } },
    };

    const member = await app.agent().login(user, 'member');
    expect((await member.resource('blockTemplates').saveSchema(params)).status).toBe(403);
    expect(await schemas.getJsonSchema(pageUid)).toEqual(original);

    const designer = await app.agent().login(user, 'designer');
    expect((await designer.resource('blockTemplates').saveSchema(params)).status).toBe(200);
    expect(await schemas.getJsonSchema(pageUid)).toMatchObject({
      properties: { section: { 'x-uid': 'template-section' } },
    });
  });

  it('keeps template library management separate from layout configuration', async () => {
    const roles = app.db.getRepository('roles');
    await roles.create({ values: { name: 'inheritedManager', snippets: ['pm.ui-templates.inherited-v1'] } });
    await roles.create({ values: { name: 'layoutEditor', snippets: ['ui.*'] } });
    await roles.create({ values: { name: 'excludedManager', snippets: ['pm.*', '!pm.ui-templates.inherited-v1'] } });
    const user = await app.db
      .getRepository('users')
      .create({ values: { roles: ['inheritedManager', 'layoutEditor', 'member', 'excludedManager'] } });
    const library = (await app.agent().login(user, 'inheritedManager')).resource('blockTemplates');
    const editor = (await app.agent().login(user, 'layoutEditor')).resource('blockTemplates');
    const member = (await app.agent().login(user, 'member')).resource('blockTemplates');
    const excluded = (await app.agent().login(user, 'excludedManager')).resource('blockTemplates');
    const values = { key: 'test_desktop', title: 'Template', type: 'Desktop' };
    const filterByTk = values.key;
    for (const resource of [member, editor, excluded]) {
      expect((await resource.list()).status).toBe(403);
      expect((await resource.create({ values })).status).toBe(403);
      expect((await resource.destroy({ filterByTk })).status).toBe(403);
      expect((await resource.update({ filterByTk, values: { title: 'Edit' } })).status).toBe(403);
      expect((await resource.duplicate({ filterByTk, values: { title: 'Copy' } })).status).toBe(403);
    }
    expect((await library.create({ values: { ...values, uid: 'external-layout' } })).status).toBe(403);
    const created = await library.create({ values });
    expect(created.status).toBe(200);
    const schemas = app.db.getRepository<UiSchemaRepository>('uiSchemas');
    const layout = await schemas.getJsonSchema(created.body.data.uid, { includeAsyncNode: true });
    expect(layout.properties.blocks['x-initializer']).toBe('page:addBlock');
    expect((await library.list()).status).toBe(200);
    expect((await library.update({ filterByTk, values: { title: 'Renamed' } })).status).toBe(200);
    expect((await library.configure({ filterByTk, values: { configured: true } })).status).toBe(403);
    expect((await library.saveSchema({ filterByTk })).status).toBe(403);
    expect((await member.link({ values: {} })).status).toBe(403);
    expect((await library.link({ values: {} })).status).toBe(403);
    expect((await member.get({ filterByTk })).status).toBe(403);
    expect((await editor.get({ filterByTk })).status).toBe(200);
    expect((await editor.listConfigured()).body.data).toEqual([]);
    expect((await editor.configure({ filterByTk, values: { configured: true, title: 'Ignored' } })).status).toBe(200);
    expect((await editor.listConfigured()).body.data).toEqual([
      expect.objectContaining({ key: filterByTk, title: 'Renamed' }),
    ]);
    const copied = await library.duplicate({ filterByTk, values: { title: 'Copy' } });
    expect(copied.status).toBe(200);
    const copy = copied.body.data;
    expect(copy).toMatchObject({ title: 'Copy', configured: true });
    expect(copy.uid).not.toBe(created.body.data.uid);
    const copyLayout = await schemas.getJsonSchema(copy.uid, { includeAsyncNode: true });
    expect(copyLayout.properties.blocks['x-uid']).not.toBe(layout.properties.blocks['x-uid']);
    const link = {
      templateKey: filterByTk,
      templateBlockUid: layout.properties.blocks['x-uid'],
      blockUid: copyLayout.properties.blocks['x-uid'],
    };
    expect((await editor.link({ values: [link] })).status).toBe(200);
    expect(await app.db.getRepository('blockTemplateLinks').count({ filter: link })).toBe(1);
    expect((await library.destroy({ filterByTk: copy.key })).status).toBe(200);
    expect((await editor.get({ filterByTk })).body.data.uid).toBe(created.body.data.uid);
  });

  it('duplicates synchronous children while leaving asynchronous children on the source template', async () => {
    const schemas = app.db.getRepository<UiSchemaRepository>('uiSchemas');
    const key = 'template-with-popup';
    const uid = 'layout-with-popup';
    await schemas.insert({
      'x-uid': uid,
      'x-async': true,
      type: 'void',
      properties: {
        content: { 'x-uid': 'original-content', type: 'string', title: 'Content' },
        popup: { 'x-uid': 'original-popup', 'x-async': true, type: 'void' },
      },
    });
    await app.db.getRepository('blockTemplates').create({ values: { key, uid } });

    const root = await app.agent().login(1, 'root');
    const copy = await root.resource('blockTemplates').duplicate({ filterByTk: key, values: { title: 'Copy' } });
    expect(copy.status).toBe(200);
    const layout = await schemas.getJsonSchema(copy.body.data.uid, { includeAsyncNode: true });
    expect(Object.keys(layout.properties)).toEqual(['content']);
    expect(layout.properties.content.title).toBe('Content');
    expect(layout.properties.content['x-uid']).not.toBe('original-content');

    const source = await schemas.getJsonSchema(uid, { includeAsyncNode: true });
    expect(source.properties.popup['x-uid']).toBe('original-popup');
  });

  it('includes the inherited layout when an ordinary member views a page', async () => {
    const schemas = app.db.getRepository<UiSchemaRepository>('uiSchemas');
    const key = 'published-template';
    const uid = 'published-template-block';
    await schemas.insert({ 'x-uid': uid, type: 'void', 'x-component': 'CardItem' });
    await app.db
      .getRepository('blockTemplates')
      .create({ values: { key, uid, title: 'Published card', configured: true } });
    await schemas.insert({
      'x-uid': 'page-with-inherited-card',
      type: 'void',
      properties: {
        card: {
          type: 'void',
          version: '2.0',
          'x-uid': 'card-on-page',
          'x-template-root-uid': uid,
          'x-block-template-key': key,
        },
      },
    });
    const user = await app.db.getRepository('users').create({ values: { roles: ['member'] } });
    const member = await app.agent().login(user, 'member');
    const page = await member.get('/uiSchemas:getJsonSchema/page-with-inherited-card');
    expect(page.status).toBe(200);
    expect(page.body.data).toMatchObject({
      properties: { card: { 'x-template-root-uid': uid, 'x-block-template-key': key } },
      'x-template-infos': { [key]: { title: 'Published card' } },
      'x-template-schemas': { [uid]: { 'x-component': 'CardItem' } },
    });
    expect((await member.resource('blockTemplates').list()).status).toBe(403);
    expect(
      (await member.resource('blockTemplates').configure({ filterByTk: key, values: { configured: false } })).status,
    ).toBe(403);
  });

  it('preserves root access to the template library, editor and association resources', async () => {
    const root = await app.agent().login(1, 'root');
    const templates = root.resource('blockTemplates');
    const key = 'root-owned-template';
    expect((await templates.create({ values: { key, title: 'Root template' } })).status).toBe(200);
    expect((await templates.configure({ filterByTk: key, values: { configured: true } })).status).toBe(200);
    expect((await root.resource('blockTemplateLinks').list()).status).toBe(200);
    const links = await root.resource('blockTemplates.links', key).list({ paginate: false });
    expect(links.status).toBe(200);
    expect((await templates.destroy({ filterByTk: key })).status).toBe(200);
  });
});
