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

const userSyncGetRun: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const authz = container.resolve(authorizationToken);
    const runs = container.resolve(runServiceToken);
    const router = new Hono<UserSyncEnv>()
      .onError(userSyncErrorHandler(config))
      .get(
        '/userSync/runs/:runId',
        container.resolve(authenticationToken).required({ scopedKeys: true }),
        authz.middleware(),
        authz.guard(USER_SYNC_MANAGE),
        describeRoute({
          ...cliRoute(false),
          operationId: 'userSyncGetRun',
          summary: 'Get a sync',
          description: `Its state, or its result once it finished. ${userSyncDescription}`,
          tags: ['UserSync'],
          security: userSyncSecurity,
          'x-agent-read-opt-out': AGENT_READ_OPT_OUT,
          responses: {
            200: dataResponse(RunSchema),
            ...apiErrorResponses,
            404: apiErrorResponse(
              404,
              'No sync has this ID, or it was discarded (`USER_SYNC_RUN_NOT_FOUND`).',
            ),
          },
        }),
        apiValidator('param', RunParamsSchema),
        async (context) =>
          context.json({
            data: await runs.get(
              requestText(context),
              context.req.valid('param').runId,
            ),
          }),
      );
    return new Hono().route('/', router);
  });

export default userSyncGetRun;
