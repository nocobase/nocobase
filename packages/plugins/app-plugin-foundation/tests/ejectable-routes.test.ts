// @vitest-environment node
import path from 'node:path';

import { validateEjectableManifest } from '@nocobase/app-testing/cli';
import { testEjectableRoutes } from '@nocobase/app-testing/server';
import { expect, it } from 'vitest';
import packageMetadata from '../package.json' with { type: 'json' };
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import plugin from '../server/plugin.js';

testEjectableRoutes({
  units: packageMetadata.nocobase.ejectable.server,
  load: (file) => import(/* @vite-ignore */ `../${file}`),
  mounted: plugin.routes,
  authentication: authenticationToken,
  authorization: authorizationToken,
});

it('declares a valid ejectable manifest', async () => {
  expect(
    await validateEjectableManifest(path.resolve(import.meta.dirname, '..')),
  ).toEqual([]);
});
