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
  stepUpInput,
  stepUpSchema,
  tags,
  sessionSecurity,
  sessionErrors,
} from '@nocobase/app-plugin-verification/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `POST /api/verification/stepUpTokens`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const router = new Hono<AuthEnv>();

    const auth = container.resolve(authenticationToken);
    const service = () => container.resolve(verificationServiceToken);
    router.onError(handleVerificationError).post(
      '/verification/stepUpTokens',
      noVerificationCache,
      auth.required(),
      requireSignInSession(),
      describeRoute({
        tags,
        summary: 'Exchange a code for a step-up credential',
        operationId: 'verificationIssueStepUpToken',
        description:
          'Requires the current person’s session and the code sent to their verified phone for this purpose. The credential is returned once.',
        security: sessionSecurity,
        ...cliRoute({
          action: 'verification.stepUpTokens/create',
          hidden: true,
        }),
        responses: {
          200: dataResponse(stepUpSchema),
          ...sessionErrors,
          503: apiErrorResponse(503),
        },
      }),
      apiValidator('json', stepUpInput),
      async (context) =>
        context.json({
          data: await service().issueStepUp({
            ...context.req.valid('json'),
            userId: context.get('auth')!.user.id,
          }),
        }),
    );
    return new Hono().route('/', router);
  });

export default route;
