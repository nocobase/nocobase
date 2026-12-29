import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  runServiceToken,
  USER_SYNC_MANAGE,
  userSyncDescription,
  userSyncErrorHandler,
  userSyncSecurity,
  type UserSyncEnv,
  RunParamsSchema,
  RunReviewSchema,
  requestText,
  AGENT_READ_OPT_OUT,
} from '@nocobase/app-plugin-user-sync/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiValidator,
  dataResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const userSyncGetReview: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const authz = container.resolve(authorizationToken);
    const runs = container.resolve(runServiceToken);
    const router = new Hono<UserSyncEnv>()
      .onError(userSyncErrorHandler(config))
      .get(
        '/userSync/runs/:runId/review',
        container.resolve(authenticationToken).required({ scopedKeys: true }),
        authz.middleware(),
        authz.guard(USER_SYNC_MANAGE),
        describeRoute({
          ...cliRoute(false),
          operationId: 'userSyncGetReview',
          summary: 'List the users to review',
          description: `Every user of the source that matches an account and was not linked automatically, with what can be chosen. ${userSyncDescription}`,
          tags: ['UserSync'],
          security: userSyncSecurity,
          'x-agent-read-opt-out': AGENT_READ_OPT_OUT,
          responses: {
            200: dataResponse(RunReviewSchema),
            ...apiErrorResponses,
            404: apiErrorResponse(
              404,
              'No sync has this ID, or it was discarded (`USER_SYNC_RUN_NOT_FOUND`).',
            ),
            409: apiErrorResponse(
              409,
              'The sync was replaced or is no longer a draft (`USER_SYNC_RUN_SUPERSEDED`), its source changed (`USER_SYNC_RUN_SOURCE_CHANGED`).',
            ),
          },
        }),
        apiValidator('param', RunParamsSchema),
        async (context) =>
          context.json({
            data: await runs.review(
              requestText(context),
              context.req.valid('param').runId,
            ),
          }),
      );
    return new Hono().route('/', router);
  });

export default userSyncGetReview;
