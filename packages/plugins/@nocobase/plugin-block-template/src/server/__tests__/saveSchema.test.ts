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
});
