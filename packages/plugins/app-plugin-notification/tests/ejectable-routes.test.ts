// @vitest-environment node
import { testEjectableRoutes } from '@nocobase/app-testing/server';
import packageMetadata from '../package.json' with { type: 'json' };
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import plugin from '../server/plugin.js';
import { notificationRuntimeToken } from '../server/runtime.js';
testEjectableRoutes({
  units: packageMetadata.nocobase.ejectable.server,
  load: (file) => import(/* @vite-ignore */ `../${file}`),
  mounted: plugin.routes,
  authentication: authenticationToken,
  authorization: authorizationToken,
  fixtures: new Map([[notificationRuntimeToken, { logs: {} }]]),
});
