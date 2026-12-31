import { describe, expect, it } from 'vitest';

import enUS from '../../client/locales/en-US.js';
import zhCN from '../../client/locales/zh-CN.js';
import { appearanceRoutes } from '../../client/routes.js';
import plugin from '../../server/index.js';

describe('@nocobase/app-plugin-config', () => {
  it('declares only its selected Server capabilities', () => {
    expect(plugin).toMatchObject({
      packageName: '@nocobase/app-plugin-config',
      serviceProviders: expect.any(Array),
      database: {
        migrations: './database/migrations',
      },
    });
  });

  it('asks Appearance for a page grant', () => {
    expect(
      appearanceRoutes.routes.map(({ path, authz }) => [path, authz]),
    ).toEqual([
      [
        '/appearance',
        {
          resource: { type: 'page', id: 'settings.appearance' },
          action: 'access',
        },
      ],
    ]);
  });

  it('uses one short Appearance page name in the menu, breadcrumb, title and permissions', () => {
    const [route] = appearanceRoutes.routes;
    expect([route.navigation?.title, route.breadcrumb?.title]).toEqual([
      'sections.client.title',
      'sections.client.title',
    ]);
    expect([
      zhCN.sections.client.title,
      zhCN.access.settings.appearance,
    ]).toEqual(['外观', '外观']);
    expect([
      enUS.sections.client.title,
      enUS.access.settings.appearance,
    ]).toEqual(['Appearance', 'Appearance']);
  });
});
