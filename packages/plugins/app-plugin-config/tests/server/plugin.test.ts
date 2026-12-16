import { describe, expect, it } from 'vitest';

import { configRoutes, appearanceRoutes } from '../../client/routes.js';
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

  it('asks Interface and appearance for a page grant', () => {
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

  it('opens the read-only configuration page to every signed-in person and offers roles nothing to grant for it', () => {
    expect(configRoutes.routes).toMatchObject([
      { path: '/config', auth: 'required', authz: 'skip' },
    ]);
  });
});
