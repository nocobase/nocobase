import { describe, expect, it } from 'vitest';

import { configRoutes } from '../../client/routes.js';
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

  it('opens its page to every signed-in person and offers roles nothing to grant', () => {
    expect(configRoutes.routes).toMatchObject([
      { path: '/config', auth: 'required', authz: 'skip' },
    ]);
  });
});
