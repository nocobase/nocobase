import { type AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceContainer } from '@nocobase/service-provider';
import {
  authorizationToken,
  createAppAuthorization,
} from '@nocobase/app-plugin-authorization/server';
import { describe, expect, it } from 'vitest';

import plugin from '../server/index.js';

describe('@nocobase/app-plugin-database-explorer', () => {
  it('declares only its selected Server capabilities', () => {
    expect(plugin).toMatchObject({
      packageName: '@nocobase/app-plugin-database-explorer',
      routes: expect.any(Array),
    });
  });

  it('registers metadata reads separately from the settings page', async () => {
    const authz = createAppAuthorization({});
    const container = new ServiceContainer();
    container.instance(authorizationToken, authz);
    const Provider = plugin.serviceProviders![0];
    await new Provider({ container } as AppPluginApplication).boot();
    expect(authz.resources.get('databaseExplorer')).toMatchObject({
      surface: 'settings',
      title: { key: 'authorization.title', ns: plugin.packageName },
      usedOn: ['settings.databaseExplorer'],
      actions: { read: expect.any(Object) },
    });
    expect(plugin.locales).toBeUndefined();
  });
});
