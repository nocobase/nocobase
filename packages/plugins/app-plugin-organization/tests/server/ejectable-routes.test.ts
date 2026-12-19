import path from 'node:path';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { testEjectableRoutes } from '@nocobase/app-testing/server';
import { z } from 'zod';
import manifest from '../../package.json' with { type: 'json' };
import plugin, { organizationServiceToken } from '../../server/index.js';

testEjectableRoutes({
  units: manifest.nocobase.ejectable.server,
  load: (file) =>
    import(`../../server/routes/${path.basename(file, '.ts')}.ts`),
  mounted: plugin.routes,
  authentication: authenticationToken,
  authorization: authorizationToken,
  fixtures: new Map([
    [
      organizationServiceToken,
      {
        apiSchema: (_operation: string, shape: z.ZodRawShape) =>
          z.strictObject(shape),
        apiResponseSchema: (_operation: string, schema: z.ZodType) => schema,
      },
    ],
  ]),
});
