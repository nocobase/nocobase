// @vitest-environment node
import { testEjectableRoutes } from '@nocobase/app-testing/server';
import packageMetadata from '../package.json' with { type: 'json' };
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import plugin from '../server/plugin.js';
import { loggingToken } from '@nocobase/app-server/logging';
testEjectableRoutes({
  units: packageMetadata.nocobase.ejectable.server,
  load: (file) => import(/* @vite-ignore */ `../${file}`),
  mounted: plugin.routes,
  authentication: authenticationToken,
  authorization: authorizationToken,
  absent: [loggingToken],
});
