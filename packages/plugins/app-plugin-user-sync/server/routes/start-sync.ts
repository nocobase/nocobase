import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  runServiceToken,
  USER_SYNC_MANAGE,
  userSyncDescription,
  userSyncErrorHandler,
  userSyncSecurity,
  type UserSyncEnv,
  SourceParamsSchema,
  RunStartedSchema,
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
  dataResponse,
} from '@nocobase/app-server/router';
import { describeAudit } from '@nocobase/audit';
import { Hono } from 'hono';

const userSyncStartSync: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const authz = container.resolve(authorizationToken);
    const runs = container.resolve(runServiceToken);
    const router = new Hono<UserSyncEnv>()
      .onError(userSyncErrorHandler(config))
      .post(
        '/userSync/sources/:sourceId/startSync',
        container.resolve(authenticationToken).required({ scopedKeys: true }),
        authz.middleware(),
        authz.guard(USER_SYNC_MANAGE),
        describeRoute({
          ...cliRoute(false),
          operationId: 'userSyncStartSync',
          summary: 'Start a sync',
          description: `Reads the source in the background and discards the draft of any other sync. Nothing is written until the sync is confirmed. ${userSyncDescription}`,
          tags: ['UserSync'],
          security: userSyncSecurity,

          responses: {
            202: dataResponse(RunStartedSchema),
            ...apiErrorResponses,
            400: apiErrorResponse(
              400,
              'The source has a problem (`USER_SYNC_SOURCE_UNAVAILABLE`, with `metadata.problems`), does not sync users (`USER_SYNC_USERS_OFF`), or its settings cannot be used (`USER_SYNC_CONNECTION_FAILED`, with `metadata.code`).',
            ),
            404: apiErrorResponse(
              404,
              'No source has this ID (`USER_SYNC_SOURCE_NOT_FOUND`).',
            ),
            409: apiErrorResponse(
              409,
              'A sync is being written (`USER_SYNC_WRITING`), or somebody else started one at the same moment (`USER_SYNC_RUN_SUPERSEDED`).',
            ),
          },
        }),
        describeAudit({
          operationName: 'Start a sync',
          action: 'start',
          resource: 'resource:userSync',
          target: (context) => ({
            collection: 'userSync.sources',
            key: context.req.param('sourceId'),
          }),
        }),
        apiValidator('param', SourceParamsSchema),
        async (context) => {
          const data = await runs.start(
            requestText(context),
            context.req.valid('param').sourceId,
            actorOf(context),
          );
          return context.json({ data }, 202);
        },
      );
    return new Hono().route('/', router);
  });

export default userSyncStartSync;
