import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  runServiceToken,
  USER_SYNC_MANAGE,
  userSyncCli,
  userSyncDescription,
  userSyncErrorHandler,
  userSyncSecurity,
  type UserSyncEnv,
  RunParamsSchema,
  CheckReviewInputSchema,
  requestText,
  actorOf,
  previewLimit,
} from '@nocobase/app-plugin-user-sync/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiValidator,
  emptyResponse,
} from '@nocobase/app-server/router';
import { describeAudit } from '@nocobase/audit';
import { Hono } from 'hono';

const userSyncCheckReview: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const authz = container.resolve(authorizationToken);
    const runs = container.resolve(runServiceToken);
    const router = new Hono<UserSyncEnv>()
      .onError(userSyncErrorHandler(config))
      .post(
        '/userSync/runs/:runId/checkReview',
        container.resolve(authenticationToken).required({ scopedKeys: true }),
        authz.middleware(),
        authz.guard(USER_SYNC_MANAGE),
        describeRoute({
          ...userSyncCli,
          operationId: 'userSyncCheckReview',
          summary: 'Check department choices',
          description: `Checks the choices about departments, also whether the new names are free. Nothing is saved. ${userSyncDescription}`,
          tags: ['UserSync'],
          security: userSyncSecurity,

          responses: {
            204: emptyResponse(),
            ...apiErrorResponses,
            400: apiErrorResponse(
              400,
              'A choice cannot be made (`USER_SYNC_CHOICE_INVALID`, with `metadata.kind` and `metadata.items`).',
            ),
            409: apiErrorResponse(
              409,
              'The sync was replaced or is no longer a draft (`USER_SYNC_RUN_SUPERSEDED`), or its source changed (`USER_SYNC_RUN_SOURCE_CHANGED`).',
            ),
            413: apiErrorResponse(
              413,
              'The choices take more than 8 MB (`BODY_TOO_LARGE`).',
            ),
          },
        }),
        describeAudit(false),
        previewLimit,
        apiValidator('param', RunParamsSchema),
        apiValidator('json', CheckReviewInputSchema),
        async (context) => {
          await runs.checkReview(
            requestText(context),
            context.req.valid('param').runId,
            context.req.valid('json').departments,
            actorOf(context),
          );
          return context.body(null, 204);
        },
      );
    return new Hono().route('/', router);
  });

export default userSyncCheckReview;
