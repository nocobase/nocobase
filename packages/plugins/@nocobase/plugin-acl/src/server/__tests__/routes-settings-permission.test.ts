/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer } from '@nocobase/test';
import Migration from '../migrations/20261220132300-routes-settings-permission';

it('keeps the route group and mobile permissions independent when retiring the classic tab switches', async () => {
  const app = await createMockServer({ plugins: ['nocobase'], acl: true, registerActions: true });
  try {
    const roles = app.db.getRepository('roles');
    const desktop = '!pm.routes.desktop';
    const mobile = '!pm.routes.mobile';
    const cases = [
      { name: 'desktop', old: [desktop], keep: ['pm.*'], allowed: true },
      { name: 'mobile', old: [mobile], keep: ['pm.*', '!pm.mobile'], allowed: true },
      {
        name: 'tabs',
        old: [desktop, mobile],
        keep: ['pm.*', '!pm.routes.mobile.extra', '!pm.ui-templates.templates', '!pm.ui-templates.reference-v1'],
        allowed: true,
      },
      { name: 'group', old: [mobile], keep: ['pm.*', '!pm.routes'], allowed: false },
      { name: 'off', old: [desktop, mobile], keep: ['!pm.*', '!pm.routes', '!ui.*'], allowed: false },
    ];
    for (const { name, old, keep } of cases) {
      await roles.create({ values: { name, snippets: [...old, ...keep] } });
    }
    const context = {
      app,
      db: app.db,
      sequelize: app.db.sequelize,
      queryInterface: app.db.sequelize.getQueryInterface(),
    };
    const migration = new Migration(context);
    await migration.up();
    await migration.up();
    for (const { name, keep, allowed } of cases) {
      expect((await roles.findOne({ filterByTk: name })).get('snippets'), name).toEqual([...keep].sort());
      expect(app.acl.getRole(name).snippets, name).toEqual(new Set(keep));
      const user = await app.db.getRepository('users').create({ values: { roles: [name] } });
      const agent = await app.agent().login(user, name);
      expect((await agent.resource('desktopRoutes').list()).status, name).toBe(allowed ? 200 : 403);
    }
  } finally {
    await app.destroy();
  }
});
