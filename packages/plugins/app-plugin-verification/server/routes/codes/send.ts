import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import {
  handleVerificationError,
  noVerificationCache,
  requirePerson,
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
  getClientAddress,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  verificationServiceToken,
  sendInput,
  timingSchema,
  tags,
  sessionErrors,
} from '@nocobase/app-plugin-verification/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `POST /api/verification/codes/send`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const router = new Hono<AuthEnv>();

    const auth = container.resolve(authenticationToken);
    const service = () => container.resolve(verificationServiceToken);
    router.onError(handleVerificationError).post(
      '/verification/codes/send',
      noVerificationCache,
      auth.optional(),
      requireSignInSession(),
      requirePerson(auth),
      describeRoute({
        tags,
        summary: 'Request a verification code',
        operationId: 'verificationSendCode',
        description:
          'Public scenes are anonymous and rate limited. Signed-in scenes act on the current person. The stepUp scene sends to their verified phone for the supplied purpose. HTTP 429 includes Retry-After and error.metadata.retryAt.',
        security: [],
        ...cliRoute({ action: 'verification.codes/send', hidden: true }),
        responses: {
          200: dataResponse(timingSchema),
          ...sessionErrors,
          429: apiErrorResponse(429),
          503: apiErrorResponse(503),
        },
      }),
      apiValidator('json', sendInput),
      async (context) => {
        const userId = context.get('auth')?.user.id;
        const { phone, ...input } = context.req.valid('json');
        return context.json({
          data: await service().send({
            ...input,
            target: phone,
            userId,
            clientAddress: userId
              ? undefined
              : auth.clientAddress(context.req.raw, getClientAddress(context)),
          }),
        });
      },
    );
    return new Hono().route('/', router);
  });

export default route;
