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

describe('Legacy route management permissions', () => {
  let app: MockServer;
  const desktop = [DEFAULT_ADMIN_UI_LAYOUT.uid, 'custom-desktop'];
  const mobile = [DEFAULT_MOBILE_UI_LAYOUT.uid, 'custom-mobile'];
  const all = [...desktop, ...mobile];

  beforeAll(async () => {
    app = await createMockServer({ registerActions: true, acl: true, plugins: ['nocobase'] });
    for (const layout of [DEFAULT_ADMIN_UI_LAYOUT, DEFAULT_MOBILE_UI_LAYOUT]) {
      const uid = 'custom-' + layout.layoutType;
      await app.db.getRepository('uiLayouts').create({
        values: { ...layout, uid, routeName: uid, routePath: '/' + uid },
      });
    }
    for (const uid of all) {
      const route = await app.db.getRepository('desktopRoutes').create({
        values: { title: uid, type: 'flowPage', schemaUid: 'route-' + uid },
      });
      await app.db
        .getRepository<BelongsToManyRepository>('desktopRoutes.uiLayouts', route.get('id'))
        .set({ tk: [uid] });
    }
  });

  afterAll(async () => {
    await app?.destroy();
  });

  it.each([
    { name: 'all', exclusions: [], allowed: all },
    { name: 'desktop', exclusions: ['!pm.routes.mobile'], allowed: desktop },
    { name: 'mobile', exclusions: ['!pm.routes.desktop'], allowed: mobile },
    { name: 'neither', exclusions: ['!pm.routes.desktop', '!pm.routes.mobile'], allowed: [] },
    { name: 'group', exclusions: ['!pm.routes'], allowed: [] },
  ])(
    'applies $name access to default and custom layouts without changing the role',
    async ({ name, exclusions, allowed }) => {
      const roles = app.db.getRepository('roles');
      const snippets = ['pm.*', ...exclusions];
      await roles.create({ values: { name, snippets } });
      const user = await app.db.getRepository('users').create({ values: { roles: [name] } });
      const client = await app.agent().login(user, name);
      const routes = client.resource('desktopRoutes');
      const response = await routes.list({ paginate: false });
      expect(response.status).toBe(allowed.length ? 200 : 403);
      if (allowed.length) {
        expect(response.body.data.map((r: { title: string }) => r.title).sort()).toEqual([...allowed].sort());
        for (const uid of all) {
          const scoped = await routes.list({ tree: true, filter: { 'uiLayouts.uid': uid }, paginate: false });
          expect(scoped.status).toBe(200);
          expect(scoped.body.data.map((r: { title: string }) => r.title)).toEqual(allowed.includes(uid) ? [uid] : []);
        }
      }
      const targets = await routes.listRolePermissionTargets({ layout: mobile[1] });
      expect(targets.status).toBe(200);
      expect(targets.body.data).toEqual([expect.objectContaining({ title: mobile[1] })]);
      expect((await roles.findOne({ filterByTk: name })).get('snippets')).toEqual([...snippets].sort());
    },
  );

  it('combines only roles that grant the route list', async () => {
    const admin = await app.db.getRepository('users').create({ values: { roles: ['admin'] } });
    const api = await app.agent().login(admin, 'admin');
    await api.resource('roles').setSystemRoleMode({ values: { roleMode: 'allow-use-union' } });
    const roles = app.db.getRepository('roles');
    await roles.create({ values: { name: 'primary', snippets: ['pm.*', '!pm.routes.mobile'] } });
    await roles.create({ values: { name: 'secondary', snippets: ['pm.acl.roles'] } });
    const user = await app.db.getRepository('users').create({ values: { roles: ['primary', 'secondary'] } });
    const client = await app.agent().login(user, '__union__');
    const list = async () => {
      const response = await client.resource('desktopRoutes').list({ paginate: false });
      expect(response.status).toBe(200);
      return response.body.data.map((r: { title: string }) => r.title).sort();
    };
    expect(await list()).toEqual([...desktop].sort());
    await roles.update({ filterByTk: 'secondary', values: { snippets: ['pm.*', '!pm.routes.desktop'] } });
    expect(await list()).toEqual([...all].sort());
  });
});
