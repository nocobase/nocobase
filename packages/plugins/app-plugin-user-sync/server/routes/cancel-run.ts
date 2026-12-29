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
  requestText,
  actorOf,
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
  emptyResponse,
} from '@nocobase/app-server/router';
import { describeAudit } from '@nocobase/audit';
import { Hono } from 'hono';

const userSyncCancelRun: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const authz = container.resolve(authorizationToken);
    const runs = container.resolve(runServiceToken);
    const router = new Hono<UserSyncEnv>()
      .onError(userSyncErrorHandler(config))
      .post(
        '/userSync/runs/:runId/cancel',
        container.resolve(authenticationToken).required({ scopedKeys: true }),
        authz.middleware(),
        authz.guard(USER_SYNC_MANAGE),
        describeRoute({
          ...cliRoute(false),
          operationId: 'userSyncCancelRun',
          summary: 'Cancel a sync',
          description: `Discards the draft and its choices. Nothing was written. A draft that is gone already is no error. ${userSyncDescription}`,
          tags: ['UserSync'],
          security: userSyncSecurity,

          responses: {
            204: emptyResponse(),
            ...apiErrorResponses,
            409: apiErrorResponse(
              409,
              'The sync is being written (`USER_SYNC_WRITING`) or belongs to somebody else (`USER_SYNC_RUN_SUPERSEDED`).',
            ),
          },
        }),
        describeAudit(false),
        apiValidator('param', RunParamsSchema),
        async (context) => {
          await runs.cancel(
            requestText(context),
            context.req.valid('param').runId,
            actorOf(context),
          );
          return context.body(null, 204);
        },
      );
    return new Hono().route('/', router);
  });

export default userSyncCancelRun;
