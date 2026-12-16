// @vitest-environment node
import { testEjectableRoutes } from '@nocobase/app-testing/server';
import packageMetadata from '../package.json' with { type: 'json' };
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import plugin from '../server/plugin.js';
testEjectableRoutes({
  units: packageMetadata.nocobase.ejectable.server,
  load: (file) => import(/* @vite-ignore */ `../${file}`),
  mounted: plugin.routes,
  authentication: authenticationToken,
  publicStatuses: { verificationSendCode: 400 },
});
