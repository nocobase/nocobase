import {
  authorizationToken,
  createAppAuthorization,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceContainer } from '@nocobase/service-provider';
import { expect, it } from 'vitest';

import {
  JOBS_EXAMPLE_SETTINGS,
  JobsExampleAuthorizationProvider,
} from '../server/authorization.js';

it('registers the schedules resource and maps legacy schedule grants', async () => {
  const authz = createAppAuthorization({ config: { plugins: [] } });
  const container = new ServiceContainer();
  container.instance(authorizationToken, authz);
  await new JobsExampleAuthorizationProvider({
    container,
  } as unknown as AppPluginApplication).boot();

  expect(authz.resources.get(JOBS_EXAMPLE_SETTINGS)).toMatchObject({
    surface: 'settings',
    actions: { manage: { title: expect.any(Object) } },
  });
  expect(
    authz.resources.normalize({
      resource: { type: 'settings', id: JOBS_EXAMPLE_SETTINGS },
      action: 'update',
    }),
  ).toEqual({
    resource: { type: 'resource', id: JOBS_EXAMPLE_SETTINGS },
    action: 'manage',
  });
});
