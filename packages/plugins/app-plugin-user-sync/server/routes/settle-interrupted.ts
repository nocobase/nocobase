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
  RunSchema,
  requestText,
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
import { describeAudit } from '@nocobase/audit';
import { Hono } from 'hono';

const userSyncSettleInterrupted: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const authz = container.resolve(authorizationToken);
    const runs = container.resolve(runServiceToken);
    const router = new Hono<UserSyncEnv>()
      .onError(userSyncErrorHandler(config))
      .post(
        '/userSync/runs/:runId/settleInterrupted',
        container.resolve(authenticationToken).required({ scopedKeys: true }),
        authz.middleware(),
        authz.guard(USER_SYNC_MANAGE),
        describeRoute({
          ...cliRoute(false),
          operationId: 'userSyncSettleInterrupted',
          summary: 'End an interrupted sync',
          description: `Ends a sync whose writing stopped, for instance because the service restarted, and keeps what was written. Any other sync is answered unchanged. ${userSyncDescription}`,
          tags: ['UserSync'],
          security: userSyncSecurity,

          responses: {
            200: dataResponse(RunSchema),
            ...apiErrorResponses,
            404: apiErrorResponse(
              404,
              'No sync has this ID, or it was discarded (`USER_SYNC_RUN_NOT_FOUND`).',
            ),
          },
        }),
        describeAudit(false),
        apiValidator('param', RunParamsSchema),
        async (context) => {
          const data = await runs.settle(
            requestText(context),
            context.req.valid('param').runId,
          );
          return context.json({ data });
        },
      );
    return new Hono().route('/', router);
  });

export default userSyncSettleInterrupted;
