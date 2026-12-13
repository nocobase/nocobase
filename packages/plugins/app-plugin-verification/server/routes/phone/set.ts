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
  apiErrorResponse,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  verificationServiceToken,
  phoneInput,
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
/** `PUT /api/verification/me/phone`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const router = new Hono<AuthEnv>();

    const auth = container.resolve(authenticationToken);
    const service = () => container.resolve(verificationServiceToken);
    router.onError(handleVerificationError).put(
      '/verification/me/phone',
      noVerificationCache,
      auth.required(),
      requireSignInSession(),
      describeRoute({
        tags,
        summary: 'Bind or change my verified phone',
        operationId: 'verificationSetMyPhone',
        description:
          'Requires the current person’s session and a code sent to the new phone. To replace an existing verified phone, also supply a verification.changePhone credential in the X-Verification-Token header.',
        security: sessionSecurity,
        ...cliRoute({ action: 'verification.phone/update', hidden: true }),
        responses: {
          200: dataResponse(phoneSchema),
          ...sessionErrors,
          409: apiErrorResponse(409),
        },
      }),
      apiValidator('json', phoneInput),
      async (context) =>
        context.json({
          data: await service().bindPhone({
            ...context.req.valid('json'),
            userId: context.get('auth')!.user.id,
            token: context.req.header('X-Verification-Token'),
          }),
        }),
    );
    return new Hono().route('/', router);
  });

export default route;
