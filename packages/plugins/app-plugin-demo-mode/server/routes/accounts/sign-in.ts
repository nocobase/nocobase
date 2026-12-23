import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import {
  apiErrorHandler,
  apiErrorResponse,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  getClientAddress,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  DemoSignInAccountSchema,
  UsernameParam,
  tags,
  createAccountSignIn,
} from '@nocobase/app-plugin-demo-mode/server/route-kit/accounts';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { type AppApiRouteContribution } from '@nocobase/app-server/router';
/** `POST /api/demoMode/accounts/:username/signIn`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const router = new Hono<AuthEnv>();
    if (!container.has(authenticationToken)) return new Hono();

    const auth = container.resolve(authenticationToken);
    const service = createAccountSignIn(app);
    router.onError(apiErrorHandler).post(
      '/demoMode/accounts/:username/signIn',
      auth.optional(),
      describeRoute({
        tags,
        summary: 'Sign in as a system account in Demo Mode',
        operationId: 'demoModeSignInAccount',
        security: [],
        description:
          'Ends the request’s own session, if any, and creates a session without demo management access for the selected enabled person account. Requires Demo Mode and quick sign-in. Neither dataset ownership nor a known password is required.',
        responses: {
          200: dataResponse(DemoSignInAccountSchema),
          400: apiErrorResponse(
            400,
            'Authentication could not create the session (`DEMO_ACCOUNT_SIGN_IN_FAILED`).',
          ),
          403: apiErrorResponse(
            403,
            'A cookie-carrying request from another origin.',
          ),
          404: apiErrorResponse(
            404,
            'The account cannot be entered (`DEMO_ACCOUNT_NOT_FOUND`).',
          ),
          500: apiErrorResponse(500),
        },
      }),
      apiValidator('param', UsernameParam),
      async (context) => {
        const { account, cookies } = await service.signIn(
          context.req.raw,
          context.req.valid('param').username,
          getClientAddress(context),
        );
        for (const cookie of cookies)
          context.header('Set-Cookie', cookie, { append: true });
        return context.json({ data: account });
      },
    );
    return new Hono().route('/', router);
  });
export default route;
