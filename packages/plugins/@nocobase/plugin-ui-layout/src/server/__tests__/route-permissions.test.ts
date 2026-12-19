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

describe('Route management permissions', () => {
  let app: MockServer;
  afterEach(async () => {
    await app?.destroy();
  });
  it('scopes route management to the selected desktop and mobile tabs', async () => {
    app = await createMockServer({ registerActions: true, acl: true, plugins: ['nocobase'] });
    const titles = ['Desktop only', 'Mobile only'];
    for (const [index, layout] of [DEFAULT_ADMIN_UI_LAYOUT, DEFAULT_MOBILE_UI_LAYOUT].entries()) {
      const route = await app.db
        .getRepository('desktopRoutes')
        .create({ values: { title: titles[index], type: 'flowPage', schemaUid: 'route-scope-' + index } });
      await app.db
        .getRepository<BelongsToManyRepository>('desktopRoutes.uiLayouts', route.get('id'))
        .set({ tk: [layout.uid] });
    }
    for (const [index, exclusions] of [
      [],
      ['!pm.routes.mobile'],
      ['!pm.routes.desktop'],
      ['!pm.routes.desktop', '!pm.routes.mobile'],
      ['!pm.routes'],
    ].entries()) {
      const name = 'layout_scope_' + index;
      await app.db.getRepository('roles').create({ values: { name, snippets: ['pm.*', ...exclusions] } });
      const user = await app.db.getRepository('users').create({ values: { roles: [name] } });
      const client = await app.agent().login(user, name);
      const response = await client.resource('desktopRoutes').list({ paginate: false });
      // Role administration must keep its own candidate list even when route management is restricted.
      for (const [position, layout] of [DEFAULT_ADMIN_UI_LAYOUT, DEFAULT_MOBILE_UI_LAYOUT].entries()) {
        const targets = await client.resource('desktopRoutes').listRolePermissionTargets({ layout: layout.uid });
        expect(targets.status).toBe(200);
        expect(targets.body.data).toEqual(
          expect.arrayContaining([expect.objectContaining({ title: titles[position], type: 'flowPage' })]),
        );
        expect(targets.body.data).not.toEqual(
          expect.arrayContaining([expect.objectContaining({ title: titles[1 - position] })]),
        );
      }
      if (index >= 3) {
        expect(response.status).toBe(403);
        continue;
      }
      expect(response.status).toBe(200);
      expect(
        response.body.data
          .map((r: { title: string }) => r.title)
          .filter((title: string) => titles.includes(title))
          .sort(),
      ).toEqual(index === 0 ? titles : [titles[index - 1]]);
      if (index > 0) {
        const other = index === 1 ? DEFAULT_MOBILE_UI_LAYOUT : DEFAULT_ADMIN_UI_LAYOUT;
        const filtered = await client
          .resource('desktopRoutes')
          .list({ filter: { 'uiLayouts.uid': other.uid }, paginate: false });
        expect(filtered.body.data).toEqual([]);
      }
    }
  });
});
