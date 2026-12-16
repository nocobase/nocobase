import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import {
  handleVerificationError,
  noVerificationCache,
} from '@nocobase/app-plugin-verification/server/route-kit';
import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import {
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  verificationServiceToken,
  phoneSchema,
  tags,
  sessionSecurity,
  sessionErrors,
} from '@nocobase/app-plugin-verification/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `GET /api/verification/me/phone`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const router = new Hono<AuthEnv>();

    const auth = container.resolve(authenticationToken);
    const service = () => container.resolve(verificationServiceToken);
    router.onError(handleVerificationError).get(
      '/verification/me/phone',
      noVerificationCache,
      auth.required(),
      requireSignInSession(),
      describeRoute({
        tags,
        summary: 'Get my verified phone',
        operationId: 'verificationGetMyPhone',
        description:
          'Requires the current person’s session. The reply gives only the last four digits.',
        security: sessionSecurity,
        ...cliRoute({ action: 'verification.phone/read', hidden: true }),
        responses: { 200: dataResponse(phoneSchema), ...sessionErrors },
      }),
      async (context) =>
        context.json({
          data: await service().getPhone(context.get('auth')!.user.id),
        }),
    );
    return new Hono().route('/', router);
  });

export default route;
