import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import {
  apiErrorHandler,
  apiErrorResponse,
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  DemoSignInAccountSchema,
  tags,
  createAccountSignIn,
} from '@nocobase/app-plugin-demo-mode/server/route-kit/accounts';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { type AppApiRouteContribution } from '@nocobase/app-server/router';
/** `GET /api/demoMode/accounts`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const router = new Hono<AuthEnv>();
    if (!container.has(authenticationToken)) return new Hono();

    const auth = container.resolve(authenticationToken);
    const service = createAccountSignIn(app);
    router.onError(apiErrorHandler).get(
      '/demoMode/accounts',
      auth.optional(),
      describeRoute({
        tags,
        summary: 'List the system accounts visitors may enter',
        operationId: 'demoModeListAccounts',
        security: [],
        description:
          'Enabled person accounts a visitor may enter without a password, including existing administrators and accounts created outside the dataset. Passwords are never returned. Empty outside Demo Mode or when quick sign-in is switched off.',
        responses: {
          200: listResponse(DemoSignInAccountSchema),
          500: apiErrorResponse(500),
        },
      }),
      async (context) => {
        const data = await service.list(context.req.raw.headers);
        return context.json({ data, meta: { total: data.length } });
      },
    );
    return new Hono().route('/', router);
  });
export default route;
