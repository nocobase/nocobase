import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { createAppAuthorization } from '@nocobase/app-plugin-authorization/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceContainer } from '@nocobase/service-provider';
import { expect, it } from 'vitest';
import { SchedulerAuthorizationProvider } from '../server/authorization.js';

it('publishes Schedules as a settings resource with an explicit high-risk management action', async () => {
  const authz = createAppAuthorization({});
  const container = new ServiceContainer();
  container.instance(authorizationToken, authz);
  await new SchedulerAuthorizationProvider({
    container,
  } as AppPluginApplication).boot();
  expect(authz.resources.get('scheduler.schedules')).toMatchObject({
    surface: 'settings',
    usedOn: ['settings.schedules'],
    actions: { read: expect.any(Object), manage: { risk: 'high' } },
  });
});
