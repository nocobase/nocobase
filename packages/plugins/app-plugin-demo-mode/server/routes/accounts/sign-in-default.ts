import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import {
  apiErrorHandler,
  apiErrorResponse,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  getClientAddress,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  DemoDefaultSignInSchema,
  tags,
  createAccountSignIn,
} from '@nocobase/app-plugin-demo-mode/server/route-kit/accounts';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { type AppApiRouteContribution } from '@nocobase/app-server/router';
/** `POST /api/demoMode/accounts/signInDefault`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const router = new Hono<AuthEnv>();
    if (!container.has(authenticationToken)) return new Hono();

    const auth = container.resolve(authenticationToken);
    const service = createAccountSignIn(app);
    router.onError(apiErrorHandler).post(
      '/demoMode/accounts/signInDefault',
      auth.optional(),
      describeRoute({
        tags,
        summary: 'Enter the demo as Super Admin',
        operationId: 'demoModeSignInDefaultAccount',
        security: [],
        description:
          'Creates a session without demo management access for an existing enabled Super Admin when an anonymous visitor opens the home page, a protected route or a guest route in Demo Mode. Existing sessions are retained. Does nothing outside Demo Mode, with quick sign-in disabled or when no enabled Super Admin exists.',
        responses: {
          200: dataResponse(DemoDefaultSignInSchema),
          400: apiErrorResponse(400),
          403: apiErrorResponse(403),
          500: apiErrorResponse(500),
        },
      }),
      async (context) => {
        const cookies = await service.signInDefault(
          context.req.raw,
          getClientAddress(context),
        );
        for (const cookie of cookies)
          context.header('Set-Cookie', cookie, { append: true });
        return context.json({ data: { signedIn: cookies.length > 0 } });
      },
    );
    return new Hono().route('/', router);
  });
export default route;
