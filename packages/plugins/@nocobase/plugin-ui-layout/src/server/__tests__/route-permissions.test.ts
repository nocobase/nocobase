/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer, type MockServer } from '@nocobase/test';
import type { BelongsToManyRepository } from '@nocobase/database';
import { DEFAULT_ADMIN_UI_LAYOUT, DEFAULT_MOBILE_UI_LAYOUT } from '../../constants';

describe('Role route assignments', () => {
  let app: MockServer;

  afterEach(async () => {
    await app?.destroy();
  });

  it('loads both layouts and updates only the selected routes without requiring route management', async () => {
    app = await createMockServer({ registerActions: true, acl: true, plugins: ['nocobase'] });
    const roles = app.db.getRepository('roles');
    const snippets = ['pm.*', '!pm.routes', '!pm.routes.mobile'];
    await roles.create({ values: { name: 'assigner', snippets } });
    await roles.create({ values: { name: 'target', allowNewMenu: false } });
    const user = await app.db.getRepository('users').create({ values: { roles: ['assigner'] } });
    const client = await app.agent().login(user, 'assigner');
    expect((await client.resource('desktopRoutes').list()).status).toBe(403);

    const createRoute = async (uid: string, type: string) => {
      const route = await app.db.getRepository('desktopRoutes').create({
        values: { title: uid, type, schemaUid: 'assign-' + uid },
      });
      const id = route.get('id');
      await app.db.getRepository<BelongsToManyRepository>('desktopRoutes.uiLayouts', id).set({ tk: [uid] });
      return { id, type };
    };
    const desktop = await createRoute(DEFAULT_ADMIN_UI_LAYOUT.uid, 'page');
    const mobile = await createRoute(DEFAULT_MOBILE_UI_LAYOUT.uid, 'flowPage');
    const targets = async (layout: string) => {
      const result = await client.resource('desktopRoutes').listRolePermissionTargets({ layout });
      expect(result.status).toBe(200);
      return result.body.data;
    };
    expect(await targets(DEFAULT_ADMIN_UI_LAYOUT.uid)).toEqual([expect.objectContaining(desktop)]);
    expect(await targets(DEFAULT_MOBILE_UI_LAYOUT.uid)).toEqual([expect.objectContaining(mobile)]);

    const assigned = client.resource('roles.desktopRoutes', 'target');
    expect((await assigned.add({ values: [mobile.id] })).status).toBe(200);
    expect((await assigned.add({ values: [desktop.id] })).status).toBe(200);
    expect((await assigned.remove({ values: [desktop.id] })).status).toBe(200);
    expect((await assigned.list({ paginate: false })).body.data).toEqual([expect.objectContaining(mobile)]);
    expect((await roles.findOne({ filterByTk: 'assigner' })).get('snippets')).toEqual([...snippets].sort());
  });
});
