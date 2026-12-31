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
  ConfirmInputSchema,
  RunConfirmedSchema,
  requestText,
  actorOf,
} from '@nocobase/app-plugin-user-sync/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiValidator,
  dataResponse,
} from '@nocobase/app-server/router';
import { describeAudit } from '@nocobase/audit';
import { Hono } from 'hono';

const userSyncConfirmRun: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const authz = container.resolve(authorizationToken);
    const runs = container.resolve(runServiceToken);
    const router = new Hono<UserSyncEnv>()
      .onError(userSyncErrorHandler(config))
      .post(
        '/userSync/runs/:runId/confirm',
        container.resolve(authenticationToken).required({ scopedKeys: true }),
        authz.middleware(),
        authz.guard(USER_SYNC_MANAGE),
        describeRoute({
          ...userSyncCli,
          operationId: 'userSyncConfirmRun',
          summary: 'Confirm a sync',
          description: `Writes what the preview shows, in the background. With nothing to write the sync is finished at once. ${userSyncDescription}`,
          tags: ['UserSync'],
          security: userSyncSecurity,

          responses: {
            200: dataResponse(
              RunConfirmedSchema,
              'Nothing had to be written; the sync is finished.',
            ),
            202: dataResponse(RunConfirmedSchema, 'The sync is being written.'),
            ...apiErrorResponses,
            409: apiErrorResponse(
              409,
              'The sync was replaced or is no longer a draft (`USER_SYNC_RUN_SUPERSEDED`), its source changed (`USER_SYNC_RUN_SOURCE_CHANGED`), its preview was replaced (`USER_SYNC_PLAN_OUTDATED`), other settings kept changing (`USER_SYNC_SOURCE_CHANGED`), or the department to create for the source was deleted and another one has its name (`USER_SYNC_DEPARTMENT_NAME_TAKEN`).',
            ),
          },
        }),
        describeAudit({
          operationName: 'Confirm a sync',
          action: 'execute',
          resource: 'resource:userSync',
          target: (context) => ({
            collection: 'userSync.runs',
            key: context.req.param('runId'),
          }),
        }),
        apiValidator('param', RunParamsSchema),
        apiValidator('json', ConfirmInputSchema),
        async (context) => {
          const data = await runs.confirm(
            requestText(context),
            context.req.valid('param').runId,
            context.req.valid('json').planVersion,
            actorOf(context),
          );
          return context.json({ data }, data.status === 'writing' ? 202 : 200);
        },
      );
    return new Hono().route('/', router);
  });

export default userSyncConfirmRun;
